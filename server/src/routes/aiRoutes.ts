import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { dbGet, dbAll, dbRun } from '../db';
import { askFitnessAssistant, analyzeFoodImage, analyzeFitnessPhoto, compareBodyProgress } from '../aiService';
import { uploadImage } from '../storageService';

const router = Router();

const uploadPath = path.resolve(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadPath),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `ai-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }
});

// 1. AI FOOD IMAGE ANALYSIS
router.post('/food/analyze-image', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please provide a food photograph' });
    }

    const imagePath = req.file.path;
    const imageUrl = await uploadImage(imagePath, req.file.filename, req.file.mimetype, 'food');
    const customApiKey = req.headers['x-custom-api-key'] as string;

    const result = await analyzeFoodImage(imagePath, req.file.mimetype, customApiKey);

    res.json({
      ...result,
      image_url: imageUrl
    });
  } catch (err: any) {
    console.error('Food AI analyze error:', err);
    res.status(500).json({ error: 'Food image analysis failed: ' + err.message });
  }
});

// 2. AI FITNESS PHOTO ANALYSIS (Body Progress, Workout Posture, Exercise Identification)
router.post('/fitness/analyze-image', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please provide a fitness photograph' });
    }

    const category = (req.body.category || 'workout_posture') as 'body_progress' | 'workout_posture' | 'exercise_id';
    const imagePath = req.file.path;
    const imageUrl = await uploadImage(imagePath, req.file.filename, req.file.mimetype, 'fitness');
    const customApiKey = req.headers['x-custom-api-key'] as string;

    const result = await analyzeFitnessPhoto(imagePath, category, undefined, req.file.mimetype, customApiKey);

    res.json({
      ...result,
      image_url: imageUrl
    });
  } catch (err: any) {
    console.error('Fitness AI analyze error:', err);
    res.status(500).json({ error: 'Fitness photo analysis failed: ' + err.message });
  }
});

// 3. AI FITNESS POSTURE ANALYSIS SHORTCUT
router.post('/fitness/analyze-posture', authenticateToken, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please provide an exercise posture photo' });
    }

    const imagePath = req.file.path;
    const imageUrl = await uploadImage(imagePath, req.file.filename, req.file.mimetype, 'food');
    const customApiKey = req.headers['x-custom-api-key'] as string;

    const result = await analyzeFitnessPhoto(imagePath, 'workout_posture', undefined, req.file.mimetype, customApiKey);

    res.json({
      ...result,
      image_url: imageUrl
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Posture analysis failed: ' + err.message });
  }
});

// 4. AI FITNESS COMPARE IMAGES
router.post('/fitness/compare-images', authenticateToken, async (req: AuthRequest, res: Response) => {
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

    const filePathA = path.resolve(__dirname, '..', '..', photoA.image_url.replace(/^\//, ''));
    const filePathB = path.resolve(__dirname, '..', '..', photoB.image_url.replace(/^\//, ''));

    const comparison = await compareBodyProgress(
      filePathA,
      filePathB,
      photoA.date,
      photoB.date,
      photoA.weight_kg,
      photoB.weight_kg
    );

    res.json({
      comparison,
      photoA,
      photoB
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Image comparison failed: ' + err.message });
  }
});

// 5. FOOD PHOTO HISTORY
router.get('/food/history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const date = req.query.date as string;

    let query = 'SELECT * FROM meals WHERE user_id = ?';
    const params: any[] = [userId];

    if (date) {
      query += ' AND date = ?';
      params.push(date);
    }
    query += ' ORDER BY date DESC, id DESC';

    const meals = await dbAll(query, params);
    res.json({ meals, count: meals.length });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch food history: ' + err.message });
  }
});

// 6. FITNESS PHOTO HISTORY
router.get('/fitness/photo-history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const category = req.query.category as string;

    let query = 'SELECT * FROM body_progress WHERE user_id = ?';
    const params: any[] = [userId];

    if (category) {
      query += ' AND posture_notes LIKE ?';
      params.push(`%${category}%`);
    }
    query += ' ORDER BY date DESC, id DESC';

    const photos = await dbAll(query, params);
    res.json({ photos, count: photos.length });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch fitness history: ' + err.message });
  }
});

// 7. AI FITNESS ASSISTANT CHAT
router.post('/chat', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { message, customApiKey } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'User message is required' });
    }

    const today = new Date().toISOString().split('T')[0];
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    // 1. Pull Real Steps
    const stepRow = await dbGet('SELECT steps_count, target_steps FROM steps WHERE user_id = ? AND date = ?', [userId, today]);
    const todaySteps = stepRow ? stepRow.steps_count : 0;
    const targetSteps = req.user.target_steps || 10000;

    // 2. Pull Real Nutrition
    const meals = await dbAll('SELECT calories, protein, carbs, fat FROM meals WHERE user_id = ? AND date = ?', [userId, today]);
    let todayCalories = 0;
    let todayProtein = 0;
    let todayCarbs = 0;
    let todayFat = 0;
    for (const m of meals) {
      todayCalories += m.calories;
      todayProtein += m.protein;
      todayCarbs += m.carbs;
      todayFat += m.fat;
    }

    // 3. Pull Real Water
    const waterRow = await dbGet('SELECT SUM(amount_ml) as total FROM water_logs WHERE user_id = ? AND date = ?', [userId, today]);
    const todayWater = waterRow && waterRow.total ? waterRow.total : 0;
    const targetWater = req.user.target_water || 3500;

    // 4. Pull Real Workout Status
    const todaySplit = await dbGet('SELECT title, is_rest_day FROM workouts WHERE user_id = ? AND day_of_week = ?', [userId, dayOfWeek]);
    const workoutLog = await dbGet('SELECT completed FROM workout_logs WHERE user_id = ? AND date = ?', [userId, today]);
    const todayWorkoutTitle = todaySplit ? todaySplit.title : 'Rest Day';
    const todayWorkoutDone = workoutLog ? Boolean(workoutLog.completed) : false;

    // 5. Pull Active Reminders
    const reminders = await dbAll('SELECT title, time FROM reminders WHERE user_id = ? AND is_active = 1', [userId]);
    const activeReminders = reminders.map(r => `${r.title} (${r.time})`);

    // Call AI with real database stats
    const answer = await askFitnessAssistant(
      message,
      {
        name: req.user.name,
        goal: req.user.goal,
        weight: req.user.weight,
        height: req.user.height,
        todayCalories: Math.round(todayCalories),
        targetCalories: req.user.target_calories || 2300,
        todayProtein: Math.round(todayProtein),
        targetProtein: req.user.target_protein || 150,
        todayCarbs: Math.round(todayCarbs),
        targetCarbs: req.user.target_carbs || 260,
        todayFat: Math.round(todayFat),
        targetFat: req.user.target_fat || 65,
        todaySteps,
        targetSteps,
        todayWater,
        targetWater,
        todayWorkoutDone,
        todayWorkoutTitle,
        activeReminders
      },
      customApiKey
    );

    res.json({
      answer,
      timestamp: new Date().toISOString(),
      live_stats_used: {
        calories: `${Math.round(todayCalories)}/${req.user.target_calories || 2300} kcal`,
        protein: `${Math.round(todayProtein)}/${req.user.target_protein || 150}g`,
        water: `${todayWater}/${targetWater} ml`,
        steps: `${todaySteps}/${targetSteps}`,
        workout: todayWorkoutDone ? 'Done' : 'Pending'
      }
    });
  } catch (err: any) {
    console.error('AI chat error:', err);
    res.status(500).json({ error: 'AI Assistant error: ' + err.message });
  }
});

export default router;
