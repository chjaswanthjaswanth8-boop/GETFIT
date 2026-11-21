import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';

const router = Router();

// GET STEPS AND HISTORY
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    const target = req.user.target_steps || 10000;

    // Today's steps
    let todayRecord = await dbGet('SELECT * FROM steps WHERE user_id = ? AND date = ?', [userId, today]);
    if (!todayRecord) {
      todayRecord = {
        date: today,
        steps_count: 0,
        target_steps: target,
        distance_km: 0,
        calories_burned: 0
      };
    }

    // 7-day history
    const history = await dbAll(
      `SELECT date, steps_count, target_steps, distance_km, calories_burned 
       FROM steps 
       WHERE user_id = ? 
       ORDER BY date DESC 
       LIMIT 30`,
      [userId]
    );

    res.json({
      today: todayRecord,
      history: history.reverse()
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch steps: ' + err.message });
  }
});

// ADD OR UPDATE STEPS (supporting manual add or device sensor syncing)
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { steps, delta, date } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const targetSteps = req.user.target_steps || 10000;

    let existing = await dbGet('SELECT * FROM steps WHERE user_id = ? AND date = ?', [userId, targetDate]);

    let newCount = 0;
    if (existing) {
      if (delta !== undefined) {
        newCount = Math.max(0, existing.steps_count + Number(delta));
      } else if (steps !== undefined) {
        newCount = Number(steps);
      } else {
        newCount = existing.steps_count;
      }

      const distanceKm = parseFloat(((newCount * 0.78) / 1000).toFixed(2)); // avg stride 0.78m
      const caloriesBurned = Math.round(newCount * 0.04); // ~0.04 kcal per step

      await dbRun(
        `UPDATE steps SET
          steps_count = ?,
          distance_km = ?,
          calories_burned = ?,
          updated_at = datetime('now')
        WHERE id = ?`,
        [newCount, distanceKm, caloriesBurned, existing.id]
      );
    } else {
      newCount = delta !== undefined ? Number(delta) : Number(steps || 0);
      const distanceKm = parseFloat(((newCount * 0.78) / 1000).toFixed(2));
      const caloriesBurned = Math.round(newCount * 0.04);

      await dbRun(
        `INSERT INTO steps (user_id, date, steps_count, target_steps, distance_km, calories_burned)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, targetDate, newCount, targetSteps, distanceKm, caloriesBurned]
      );
    }

    const updated = await dbGet('SELECT * FROM steps WHERE user_id = ? AND date = ?', [userId, targetDate]);
    res.json({ steps: updated });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update steps: ' + err.message });
  }
});

// UPDATE DAILY STEP TARGET
router.put('/target', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { target_steps } = req.body;

    if (!target_steps) {
      return res.status(400).json({ error: 'target_steps is required' });
    }

    await dbRun('UPDATE users SET target_steps = ? WHERE id = ?', [target_steps, userId]);
    const today = new Date().toISOString().split('T')[0];
    await dbRun('UPDATE steps SET target_steps = ? WHERE user_id = ? AND date = ?', [target_steps, userId, today]);

    res.json({ message: 'Target updated', target_steps });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update step target: ' + err.message });
  }
});

export default router;

