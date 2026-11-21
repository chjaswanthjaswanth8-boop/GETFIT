import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';

const router = Router();

// GET ALL REMINDERS WITH TODAY'S COMPLETION STATUS
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const reminders = await dbAll('SELECT * FROM reminders WHERE user_id = ? ORDER BY time ASC', [userId]);
    const completions = await dbAll('SELECT reminder_id FROM reminder_completions WHERE user_id = ? AND date = ?', [userId, today]);
    const completedSet = new Set(completions.map(c => c.reminder_id));

    const result = reminders.map(r => ({
      ...r,
      is_active: Boolean(r.is_active),
      completed_today: completedSet.has(r.id)
    }));

    res.json({ reminders: result });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch reminders: ' + err.message });
  }
});

// CREATE REMINDER
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { title, description, time, date, repeat_frequency, notification_type } = req.body;

    if (!title || !time) {
      return res.status(400).json({ error: 'Title and time are required' });
    }

    const ins = await dbRun(
      `INSERT INTO reminders (user_id, title, description, time, date, repeat_frequency, notification_type, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [userId, title, description || '', time, date || '', repeat_frequency || 'daily', notification_type || 'browser']
    );

    const saved = await dbGet('SELECT * FROM reminders WHERE id = ?', [ins.lastID]);
    res.status(201).json({
      reminder: {
        ...saved,
        is_active: true,
        completed_today: false
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create reminder: ' + err.message });
  }
});

// UPDATE REMINDER
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const { title, description, time, date, repeat_frequency, notification_type, is_active } = req.body;

    await dbRun(
      `UPDATE reminders SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        time = COALESCE(?, time),
        date = COALESCE(?, date),
        repeat_frequency = COALESCE(?, repeat_frequency),
        notification_type = COALESCE(?, notification_type),
        is_active = COALESCE(?, is_active)
      WHERE id = ? AND user_id = ?`,
      [
        title, description, time, date, repeat_frequency, notification_type,
        is_active !== undefined ? (is_active ? 1 : 0) : undefined,
        id, userId
      ]
    );

    const updated = await dbGet('SELECT * FROM reminders WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ reminder: updated });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update reminder: ' + err.message });
  }
});

// TOGGLE COMPLETE FOR TODAY
router.post('/:id/complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const reminderId = req.params.id;
    const today = new Date().toISOString().split('T')[0];

    const existing = await dbGet('SELECT id FROM reminder_completions WHERE reminder_id = ? AND user_id = ? AND date = ?', [reminderId, userId, today]);

    if (existing) {
      await dbRun('DELETE FROM reminder_completions WHERE id = ?', [existing.id]);
      res.json({ completed_today: false, message: 'Marked incomplete' });
    } else {
      await dbRun('INSERT INTO reminder_completions (reminder_id, user_id, date) VALUES (?, ?, ?)', [reminderId, userId, today]);
      res.json({ completed_today: true, message: 'Marked completed' });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update completion: ' + err.message });
  }
});

// DELETE REMINDER
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    await dbRun('DELETE FROM reminders WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Reminder deleted' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete reminder: ' + err.message });
  }
});

export default router;

