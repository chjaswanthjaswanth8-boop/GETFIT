import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbAll } from '../db';

const router = Router();

router.get('/today', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    // 1. Steps
    let stepRow = await dbGet('SELECT * FROM steps WHERE user_id = ? AND date = ?', [userId, today]);
    if (!stepRow) {
      stepRow = {
        steps_count: 0,
        target_steps: req.user.target_steps || 10000,
        distance_km: 0,
        calories_burned: 0
      };
    }

    // 2. Nutrition & Meals
    const meals = await dbAll('SELECT * FROM meals WHERE user_id = ? AND date = ? ORDER BY id ASC', [userId, today]);
    let caloriesConsumed = 0;
    let proteinConsumed = 0;
    let carbsConsumed = 0;
    let fatConsumed = 0;
    let fiberConsumed = 0;

    for (const m of meals) {
      caloriesConsumed += m.calories;
      proteinConsumed += m.protein;
      carbsConsumed += m.carbs;
      fatConsumed += m.fat;
      fiberConsumed += (m.fiber || 0);
    }

    // 3. Water Intake
    const waterRow = await dbGet('SELECT SUM(amount_ml) as total_water FROM water_logs WHERE user_id = ? AND date = ?', [userId, today]);
    const totalWater = waterRow && waterRow.total_water ? waterRow.total_water : 0;
    const targetWater = req.user.target_water || 3500;

    // 4. Workout Status
    const todaySplit = await dbGet('SELECT * FROM workouts WHERE user_id = ? AND day_of_week = ?', [userId, dayOfWeek]);
    const workoutLog = await dbGet('SELECT * FROM workout_logs WHERE user_id = ? AND date = ?', [userId, today]);
    let workoutExercises: any[] = [];
    if (todaySplit) {
      workoutExercises = await dbAll('SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY order_idx ASC', [todaySplit.id]);
    }

    // 5. Active Reminders & completion
    const allReminders = await dbAll('SELECT * FROM reminders WHERE user_id = ? AND is_active = 1', [userId]);
    const completions = await dbAll('SELECT reminder_id FROM reminder_completions WHERE user_id = ? AND date = ?', [userId, today]);
    const completedSet = new Set(completions.map(c => c.reminder_id));

    const remindersList = allReminders.map(r => ({
      ...r,
      completed_today: completedSet.has(r.id)
    }));

    // 6. Calculate daily fitness score percentage (0-100)
    // Component 1: Steps (weight 25%)
    const stepPct = Math.min(100, Math.round((stepRow.steps_count / (stepRow.target_steps || 10000)) * 100));
    // Component 2: Water (weight 25%)
    const waterPct = Math.min(100, Math.round((totalWater / targetWater) * 100));
    // Component 3: Protein/Calories (weight 25%)
    const proteinTarget = req.user.target_protein || 140;
    const nutritionPct = Math.min(100, Math.round((proteinConsumed / proteinTarget) * 100));
    // Component 4: Workout completion or Rest day (weight 25%)
    let workoutPct = 0;
    if (todaySplit && todaySplit.is_rest_day) {
      workoutPct = 100;
    } else if (workoutLog && workoutLog.completed) {
      workoutPct = 100;
    }

    const dailyScore = Math.round((stepPct * 0.25) + (waterPct * 0.25) + (nutritionPct * 0.25) + (workoutPct * 0.25));

    // Estimated total calories burned = BMR estimate + workout burn + step burn
    const bmr = 10 * (req.user.weight || 75) + 6.25 * (req.user.height || 175) - 5 * (req.user.age || 25) + 5;
    const workoutBurn = workoutLog ? (workoutLog.calories_burned || 300) : 0;
    const stepBurn = stepRow.calories_burned || Math.round(stepRow.steps_count * 0.04);
    const totalCaloriesBurned = Math.round(bmr + workoutBurn + stepBurn);

    res.json({
      date: today,
      day_of_week: dayOfWeek,
      daily_score: dailyScore,
      steps: {
        completed: stepRow.steps_count,
        target: stepRow.target_steps || 10000,
        distance_km: stepRow.distance_km,
        calories_burned: stepBurn,
        remaining: Math.max(0, (stepRow.target_steps || 10000) - stepRow.steps_count)
      },
      nutrition: {
        calories_consumed: Math.round(caloriesConsumed),
        target_calories: req.user.target_calories || 2300,
        protein: Math.round(proteinConsumed),
        target_protein: req.user.target_protein || 150,
        carbs: Math.round(carbsConsumed),
        target_carbs: req.user.target_carbs || 260,
        fat: Math.round(fatConsumed),
        target_fat: req.user.target_fat || 65,
        fiber: Math.round(fiberConsumed),
        meals_count: meals.length,
        meals
      },
      water: {
        consumed_ml: totalWater,
        target_ml: targetWater,
        remaining_ml: Math.max(0, targetWater - totalWater),
        percentage: waterPct,
        glasses: Math.round(totalWater / 250)
      },
      workout: {
        day: dayOfWeek,
        title: todaySplit ? todaySplit.title : 'Rest & Recovery',
        is_rest_day: todaySplit ? Boolean(todaySplit.is_rest_day) : true,
        completed: workoutLog ? Boolean(workoutLog.completed) : false,
        exercise_count: workoutExercises.length,
        exercises: workoutExercises
      },
      reminders: remindersList,
      total_calories_burned: totalCaloriesBurned
    });
  } catch (err: any) {
    console.error('Dashboard today error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard data: ' + err.message });
  }
});

export default router;

