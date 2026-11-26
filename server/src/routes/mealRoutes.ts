import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbRun, dbAll } from '../db';
import { analyzeFoodImage } from '../aiService';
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
    cb(null, `meal-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// GET MEALS FOR A SPECIFIC DATE
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];

    const meals = await dbAll('SELECT * FROM meals WHERE user_id = ? AND date = ? ORDER BY id ASC', [userId, date]);
    res.json({ date, meals });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch meals: ' + err.message });
  }
});

// AI FOOD IMAGE ANALYZER
router.post('/analyze-photo', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload or capture a food photo' });
    }

    const imagePath = req.file.path;
    const imageUrl = await uploadImage(imagePath, req.file.filename, req.file.mimetype, 'food');

    const analysis = await analyzeFoodImage(imagePath, req.file.mimetype);

    res.json({
      ...analysis,
      image_url: imageUrl
    });
  } catch (err: any) {
    console.error('Food analysis error:', err);
    res.status(500).json({ error: 'AI Food Analysis failed: ' + err.message });
  }
});

// ADD MEAL
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const {
      meal_type, food_name, portion_size,
      calories, protein, carbs, fat, fiber,
      image_url, confidence, date
    } = req.body;

    if (!meal_type || !food_name || calories === undefined) {
      return res.status(400).json({ error: 'Meal category, food name and calories are required' });
    }

    const mealDate = date || new Date().toISOString().split('T')[0];

    const result = await dbRun(
      `INSERT INTO meals (
        user_id, meal_type, food_name, portion_size,
        calories, protein, carbs, fat, fiber,
        image_url, confidence, date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, meal_type, food_name, portion_size || '1 serving',
        Number(calories), Number(protein || 0), Number(carbs || 0), Number(fat || 0), Number(fiber || 0),
        image_url || '', Number(confidence || 95), mealDate
      ]
    );

    const newMeal = await dbGet('SELECT * FROM meals WHERE id = ?', [result.lastID]);
    res.status(201).json({ meal: newMeal });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to save meal: ' + err.message });
  }
});

// UPDATE MEAL
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const mealId = req.params.id;
    const { meal_type, food_name, portion_size, calories, protein, carbs, fat, fiber } = req.body;

    await dbRun(
      `UPDATE meals SET
        meal_type = COALESCE(?, meal_type),
        food_name = COALESCE(?, food_name),
        portion_size = COALESCE(?, portion_size),
        calories = COALESCE(?, calories),
        protein = COALESCE(?, protein),
        carbs = COALESCE(?, carbs),
        fat = COALESCE(?, fat),
        fiber = COALESCE(?, fiber)
      WHERE id = ? AND user_id = ?`,
      [meal_type, food_name, portion_size, calories, protein, carbs, fat, fiber, mealId, userId]
    );

    const updated = await dbGet('SELECT * FROM meals WHERE id = ? AND user_id = ?', [mealId, userId]);
    res.json({ meal: updated });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update meal: ' + err.message });
  }
});

// DELETE MEAL
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const mealId = req.params.id;

    await dbRun('DELETE FROM meals WHERE id = ? AND user_id = ?', [mealId, userId]);
    res.json({ message: 'Meal deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete meal: ' + err.message });
  }
});

export default router;

