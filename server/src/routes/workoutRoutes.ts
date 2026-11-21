import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';
import { suggestWorkoutAdjustments } from '../aiService';

const router = Router();

// GET 7-DAY WORKOUT SPLIT WITH EXERCISES
router.get('/split', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const split = await dbAll('SELECT * FROM workouts WHERE user_id = ?', [userId]);

    const result = [];
    for (const day of daysOrder) {
      let dayWorkout = split.find(w => w.day_of_week === day);
      if (dayWorkout) {
        const exercises = await dbAll('SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY order_idx ASC', [dayWorkout.id]);
        result.push({
          ...dayWorkout,
          is_rest_day: Boolean(dayWorkout.is_rest_day),
          exercises
        });
      } else {
        result.push({
          day_of_week: day,
          title: 'Rest Day',
          is_rest_day: true,
          notes: '',
          exercises: []
        });
      }
    }

    res.json({ split: result });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch split: ' + err.message });
  }
});

// UPDATE A SPECIFIC DAY IN THE SPLIT
router.put('/split/:day', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const day = req.params.day;
    const { title, is_rest_day, notes, exercises } = req.body;

    let existing = await dbGet('SELECT id FROM workouts WHERE user_id = ? AND day_of_week = ?', [userId, day]);

    let workoutId: number;
    if (existing) {
      workoutId = existing.id;
      await dbRun(
        'UPDATE workouts SET title = ?, is_rest_day = ?, notes = ? WHERE id = ?',
        [title, is_rest_day ? 1 : 0, notes || '', workoutId]
      );
      // Remove old exercises and re-insert
      await dbRun('DELETE FROM workout_exercises WHERE workout_id = ?', [workoutId]);
    } else {
      const ins = await dbRun(
        'INSERT INTO workouts (user_id, day_of_week, title, is_rest_day, notes) VALUES (?, ?, ?, ?, ?)',
        [userId, day, title, is_rest_day ? 1 : 0, notes || '']
      );
      workoutId = ins.lastID;
    }

    // Insert updated exercises
    if (Array.isArray(exercises)) {
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i];
        await dbRun(
          `INSERT INTO workout_exercises (workout_id, name, target_sets, target_reps, weight_kg, rest_seconds, notes, order_idx)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            workoutId,
            ex.name || 'Exercise',
            Number(ex.target_sets || 3),
            Number(ex.target_reps || 10),
            Number(ex.weight_kg || 0),
            Number(ex.rest_seconds || 60),
            ex.notes || '',
            i
          ]
        );
      }
    }

    const updatedExercises = await dbAll('SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY order_idx ASC', [workoutId]);

    res.json({
      message: `Workout split for ${day} updated successfully`,
      workout: {
        id: workoutId,
        day_of_week: day,
        title,
        is_rest_day: Boolean(is_rest_day),
        notes: notes || '',
        exercises: updatedExercises
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update workout day: ' + err.message });
  }
});

// LOG WORKOUT COMPLETION
router.post('/log', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { date, workout_title, duration_minutes, calories_burned, notes, completed } = req.body;
    const logDate = date || new Date().toISOString().split('T')[0];

    const existing = await dbGet('SELECT id FROM workout_logs WHERE user_id = ? AND date = ?', [userId, logDate]);

    if (existing) {
      await dbRun(
        `UPDATE workout_logs SET
          workout_title = ?,
          completed = ?,
          duration_minutes = ?,
          calories_burned = ?,
          notes = ?
        WHERE id = ?`,
        [workout_title, completed !== undefined ? (completed ? 1 : 0) : 1, duration_minutes || 45, calories_burned || 300, notes || '', existing.id]
      );
    } else {
      await dbRun(
        `INSERT INTO workout_logs (user_id, date, workout_title, completed, duration_minutes, calories_burned, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, logDate, workout_title, completed !== undefined ? (completed ? 1 : 0) : 1, duration_minutes || 45, calories_burned || 300, notes || '']
      );
    }

    // Create notification
    await dbRun(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, 'Workout Completed! 💪', `Awesome work crushing "${workout_title}". Rest, hydrate and hit your protein target.`, 'workout']
    );

    res.json({ message: 'Workout logged successfully', date: logDate });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to log workout: ' + err.message });
  }
});

// GET WORKOUT HISTORY
router.get('/history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const history = await dbAll('SELECT * FROM workout_logs WHERE user_id = ? ORDER BY date DESC LIMIT 60', [userId]);
    res.json({ history });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch workout history: ' + err.message });
  }
});

// AI WORKOUT ASSISTANT
router.get('/ai-assistant', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const split = await dbAll('SELECT * FROM workouts WHERE user_id = ?', [userId]);
    const recentLogs = await dbAll('SELECT * FROM workout_logs WHERE user_id = ? ORDER BY date DESC LIMIT 14', [userId]);

    const suggestions = await suggestWorkoutAdjustments(req.user.goal, split, recentLogs);
    res.json(suggestions);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate workout suggestions: ' + err.message });
  }
});

export default router;

