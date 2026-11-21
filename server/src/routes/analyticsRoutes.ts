import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbAll } from '../db';

const router = Router();

// GET FITNESS ANALYTICS REPORT
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const days = parseInt((req.query.days as string) || '7', 10);

    // Generate date range
    const dates: string[] = [];
    const todayObj = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(todayObj);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    // Steps
    const stepsData = await dbAll(
      `SELECT date, steps_count, calories_burned, distance_km FROM steps WHERE user_id = ? AND date >= ? ORDER BY date ASC`,
      [userId, dates[0]]
    );
    const stepsMap = new Map(stepsData.map(s => [s.date, s]));

    // Meals / Nutrition
    const mealsData = await dbAll(
      `SELECT date, SUM(calories) as total_cals, SUM(protein) as total_protein, SUM(carbs) as total_carbs, SUM(fat) as total_fat
       FROM meals 
       WHERE user_id = ? AND date >= ? 
       GROUP BY date`,
      [userId, dates[0]]
    );
    const mealsMap = new Map(mealsData.map(m => [m.date, m]));

    // Water
    const waterData = await dbAll(
      `SELECT date, SUM(amount_ml) as total_water FROM water_logs WHERE user_id = ? AND date >= ? GROUP BY date`,
      [userId, dates[0]]
    );
    const waterMap = new Map(waterData.map(w => [w.date, w.total_water]));

    // Workouts
    const workoutData = await dbAll(
      `SELECT date, workout_title, completed, duration_minutes, calories_burned FROM workout_logs WHERE user_id = ? AND date >= ?`,
      [userId, dates[0]]
    );
    const workoutMap = new Map(workoutData.map(w => [w.date, w]));

    // Weight history
    const weightLogs = await dbAll(
      `SELECT date, weight_kg FROM weight_logs WHERE user_id = ? ORDER BY date ASC`,
      [userId]
    );

    // Merge daily trend
    const trend = dates.map(d => {
      const step = stepsMap.get(d) || { steps_count: 0, calories_burned: 0, distance_km: 0 };
      const meal = mealsMap.get(d) || { total_cals: 0, total_protein: 0, total_carbs: 0, total_fat: 0 };
      const water = waterMap.get(d) || 0;
      const workout = workoutMap.get(d);

      return {
        date: d,
        displayDate: new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        steps: step.steps_count,
        step_calories: step.calories_burned,
        calories_consumed: Math.round(meal.total_cals || 0),
        protein: Math.round(meal.total_protein || 0),
        carbs: Math.round(meal.total_carbs || 0),
        fat: Math.round(meal.total_fat || 0),
        water_ml: water,
        workout_done: workout ? Boolean(workout.completed) : false,
        workout_title: workout ? workout.workout_title : null
      };
    });

    // Summary calculations
    const totalSteps = trend.reduce((sum, item) => sum + item.steps, 0);
    const totalCals = trend.reduce((sum, item) => sum + item.calories_consumed, 0);
    const totalProtein = trend.reduce((sum, item) => sum + item.protein, 0);
    const totalWater = trend.reduce((sum, item) => sum + item.water_ml, 0);
    const workoutsCount = trend.filter(item => item.workout_done).length;

    res.json({
      period_days: days,
      averages: {
        daily_steps: Math.round(totalSteps / days),
        daily_calories: Math.round(totalCals / days),
        daily_protein: Math.round(totalProtein / days),
        daily_water_ml: Math.round(totalWater / days),
        workouts_completed: workoutsCount,
        workout_completion_rate: Math.round((workoutsCount / Math.max(1, days * 0.7)) * 100) // approx 5 days out of 7
      },
      targets: {
        steps: req.user.target_steps || 10000,
        calories: req.user.target_calories || 2300,
        protein: req.user.target_protein || 150,
        water_ml: req.user.target_water || 3500
      },
      trend,
      weight_history: weightLogs
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch analytics: ' + err.message });
  }
});

export default router;

