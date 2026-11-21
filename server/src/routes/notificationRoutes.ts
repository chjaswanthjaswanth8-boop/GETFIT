import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';

const router = Router();

// GET ALL NOTIFICATIONS
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const notifications = await dbAll(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
      [userId]
    );

    const unreadCount = notifications.filter(n => !n.is_read).length;

    res.json({
      unread_count: unreadCount,
      notifications: notifications.map(n => ({ ...n, is_read: Boolean(n.is_read) }))
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch notifications: ' + err.message });
  }
});

// MARK SINGLE NOTIFICATION AS READ
router.post('/:id/read', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    await dbRun('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Marked as read' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update notification: ' + err.message });
  }
});

// MARK ALL AS READ
router.post('/read-all', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    await dbRun('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to mark all as read: ' + err.message });
  }
});

// DELETE NOTIFICATION
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    await dbRun('DELETE FROM notifications WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Notification deleted' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete notification: ' + err.message });
  }
});

export default router;

