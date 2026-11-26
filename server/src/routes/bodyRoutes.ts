import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';
import { compareBodyProgress, analyzeFitnessPhoto } from '../aiService';
import { uploadImage } from '../storageService';

const router = Router();

const uploadPath = path.resolve(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadPath),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `progress-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }
});

// GET ALL BODY PROGRESS ENTRIES
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const photos = await dbAll('SELECT * FROM body_progress WHERE user_id = ? ORDER BY date DESC, id DESC', [userId]);
    res.json({ photos });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch body progress photos: ' + err.message });
  }
});

// AI FITNESS PHOTO ANALYZER
router.post('/analyze', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Fitness photo is required' });
    }

    const category = (req.body.category || 'workout_posture') as 'body_progress' | 'workout_posture' | 'exercise_id';
    const imagePath = req.file.path;
    const imageUrl = `/uploads/${req.file.filename}`;
    const customApiKey = req.headers['x-custom-api-key'] as string;

    const result = await analyzeFitnessPhoto(imagePath, category, undefined, req.file.mimetype, customApiKey);

    res.json({
      ...result,
      image_url: imageUrl
    });
  } catch (err: any) {
    console.error('Fitness photo analyze error:', err);
    res.status(500).json({ error: 'AI Fitness Analysis failed: ' + err.message });
  }
});

// UPLOAD BODY PROGRESS PHOTO
router.post('/upload', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Progress photo is required' });
    }

    const userId = req.user.id;
    const { date, weight, posture_notes, muscle_notes, shape_notes } = req.body;
    const photoDate = date || new Date().toISOString().split('T')[0];
    const imageUrl = await uploadImage(req.file.path, req.file.filename, req.file.mimetype, 'body');
    const weightVal = weight ? Number(weight) : (req.user.weight || 75);

    // If weight entered, update profile and weight log
    if (weight) {
      await dbRun('UPDATE users SET weight = ? WHERE id = ?', [weightVal, userId]);
      await dbRun('INSERT INTO weight_logs (user_id, weight_kg, date) VALUES (?, ?, ?)', [userId, weightVal, photoDate]);
    }

    const ins = await dbRun(
      `INSERT INTO body_progress (user_id, date, image_url, weight_kg, posture_notes, muscle_notes, shape_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, photoDate, imageUrl, weightVal, posture_notes || '', muscle_notes || '', shape_notes || '']
    );

    const saved = await dbGet('SELECT * FROM body_progress WHERE id = ?', [ins.lastID]);
    res.status(201).json({
      message: 'Body progress photo saved successfully',
      photo: saved
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to upload progress photo: ' + err.message });
  }
});

// COMPARE TWO DATES
router.post('/compare', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { idA, idB } = req.body;

    if (!idA || !idB) {
      return res.status(400).json({ error: 'Two progress photos (idA and idB) are required for comparison' });
    }

    const photoA = await dbGet('SELECT * FROM body_progress WHERE id = ? AND user_id = ?', [idA, userId]);
    const photoB = await dbGet('SELECT * FROM body_progress WHERE id = ? AND user_id = ?', [idB, userId]);

    if (!photoA || !photoB) {
      return res.status(404).json({ error: 'One or both photos could not be found' });
    }

    // Resolve physical file paths
    const filePathA = path.resolve(__dirname, '..', '..', photoA.image_url.replace(/^\//, ''));
    const filePathB = path.resolve(__dirname, '..', '..', photoB.image_url.replace(/^\//, ''));

    const comparisonReport = await compareBodyProgress(
      filePathA,
      filePathB,
      photoA.date,
      photoB.date,
      photoA.weight_kg,
      photoB.weight_kg
    );

    res.json({
      photoA,
      photoB,
      report: comparisonReport
    });
  } catch (err: any) {
    console.error('Body comparison error:', err);
    res.status(500).json({ error: 'Comparison failed: ' + err.message });
  }
});

// DELETE ENTRY
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    await dbRun('DELETE FROM body_progress WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Progress photo deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete photo: ' + err.message });
  }
});

export default router;

