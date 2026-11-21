import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';

const router = Router();

// GET WATER INTAKE FOR TODAY AND LOGS
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const target = req.user.target_water || 3500;

    const logs = await dbAll('SELECT * FROM water_logs WHERE user_id = ? AND date = ? ORDER BY id DESC', [userId, date]);
    const totalRow = await dbGet('SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?', [userId, date]);
    const totalMl = totalRow && totalRow.total ? totalRow.total : 0;

    // Past 7 days water intake for charts
    const weeklySummary = await dbAll(
      `SELECT date, SUM(amount_ml) as total_ml 
       FROM water_logs 
       WHERE user_id = ? 
       GROUP BY date 
       ORDER BY date DESC 
       LIMIT 7`,
      [userId]
    );

    res.json({
      date,
      total_ml: totalMl,
      target_ml: target,
      remaining_ml: Math.max(0, target - totalMl),
      percentage: Math.min(100, Math.round((totalMl / target) * 100)),
      glasses: Math.round(totalMl / 250),
      logs,
      weekly: weeklySummary.reverse()
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch water data: ' + err.message });
  }
});

// ADD WATER INTAKE
router.post('/add', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { amount_ml, date } = req.body;

    if (!amount_ml || Number(amount_ml) <= 0) {
      return res.status(400).json({ error: 'Valid water amount is required' });
    }

    const logDate = date || new Date().toISOString().split('T')[0];

    await dbRun(
      'INSERT INTO water_logs (user_id, date, amount_ml) VALUES (?, ?, ?)',
      [userId, logDate, Number(amount_ml)]
    );

    const totalRow = await dbGet('SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?', [userId, logDate]);
    const totalMl = totalRow ? totalRow.total : 0;
    const target = req.user.target_water || 3500;

    res.status(201).json({
      message: 'Water logged successfully',
      added_ml: Number(amount_ml),
      total_ml: totalMl,
      remaining_ml: Math.max(0, target - totalMl),
      percentage: Math.min(100, Math.round((totalMl / target) * 100))
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to add water: ' + err.message });
  }
});

// RESET TODAY'S WATER
router.delete('/reset', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];

    await dbRun('DELETE FROM water_logs WHERE user_id = ? AND date = ?', [userId, date]);
    res.json({ message: 'Water logs reset for date ' + date });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reset water logs: ' + err.message });
  }
});

// UPDATE WATER TARGET
router.put('/target', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { target_water } = req.body;

    if (!target_water || Number(target_water) <= 0) {
      return res.status(400).json({ error: 'Valid target_water (in ml) is required' });
    }

    await dbRun('UPDATE users SET target_water = ? WHERE id = ?', [Number(target_water), userId]);
    res.json({ message: 'Water target updated', target_water: Number(target_water) });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update water target: ' + err.message });
  }
});

export default router;

