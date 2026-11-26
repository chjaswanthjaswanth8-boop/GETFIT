import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { dbGet, dbRun, dbAll } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { uploadImage } from '../storageService';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'getfit_super_secret_jwt_key_2026_fitness_ai';

// Multer storage for uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadPath = path.resolve(__dirname, '..', '..', 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

// Default workout split seeding
const DEFAULT_SPLIT = [
  {
    day: 'Monday',
    title: 'Chest & Triceps',
    is_rest: 0,
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 75, rest: 90, notes: 'Warm up thoroughly' },
      { name: 'Incline Dumbbell Press', sets: 3, reps: 10, weight: 26, rest: 75, notes: 'Focus on upper chest' },
      { name: 'Cable Chest Flyes', sets: 3, reps: 12, weight: 15, rest: 60, notes: 'Squeeze at peak' },
      { name: 'Triceps Rope Pushdowns', sets: 4, reps: 12, weight: 22, rest: 60, notes: 'Lock out elbows' }
    ]
  },
  {
    day: 'Tuesday',
    title: 'Back & Biceps',
    is_rest: 0,
    exercises: [
      { name: 'Conventional Deadlift', sets: 4, reps: 6, weight: 120, rest: 120, notes: 'Keep spine neutral' },
      { name: 'Wide Grip Lat Pulldown', sets: 4, reps: 10, weight: 60, rest: 75, notes: 'Drive elbows down' },
      { name: 'Seated Cable Row', sets: 3, reps: 10, weight: 55, rest: 60, notes: 'Full lat stretch' },
      { name: 'Barbell Biceps Curl', sets: 3, reps: 12, weight: 30, rest: 60, notes: 'Strict form, no swinging' }
    ]
  },
  {
    day: 'Wednesday',
    title: 'Shoulders & Core',
    is_rest: 0,
    exercises: [
      { name: 'Standing Overhead Barbell Press', sets: 4, reps: 8, weight: 50, rest: 90, notes: 'Brace core tightly' },
      { name: 'Dumbbell Lateral Raises', sets: 4, reps: 15, weight: 12, rest: 45, notes: 'Lead with elbows' },
      { name: 'Rear Delt Reverse Flyes', sets: 3, reps: 15, weight: 10, rest: 45, notes: 'Squeeze posterior delts' },
      { name: 'Hanging Leg Raises', sets: 3, reps: 15, weight: 0, rest: 45, notes: 'Controlled tempo' }
    ]
  },
  {
    day: 'Thursday',
    title: 'Legs & Calves',
    is_rest: 0,
    exercises: [
      { name: 'Barbell Back Squats', sets: 4, reps: 8, weight: 100, rest: 120, notes: 'Full depth below parallel' },
      { name: 'Romanian Deadlifts', sets: 3, reps: 10, weight: 80, rest: 90, notes: 'Hinge hips back' },
      { name: 'Leg Extensions', sets: 3, reps: 12, weight: 50, rest: 60, notes: 'Quad peak contraction' },
      { name: 'Standing Calf Raises', sets: 4, reps: 15, weight: 70, rest: 45, notes: 'Full ankle extension' }
    ]
  },
  {
    day: 'Friday',
    title: 'Chest & Arms Hypertrophy',
    is_rest: 0,
    exercises: [
      { name: 'Dumbbell Flat Bench Press', sets: 4, reps: 10, weight: 30, rest: 75, notes: 'Controlled eccentric' },
      { name: 'Dips (Weighted/Bodyweight)', sets: 3, reps: 12, weight: 0, rest: 60, notes: 'Lean forward slightly' },
      { name: 'Incline Dumbbell Bicep Curls', sets: 3, reps: 12, weight: 14, rest: 60, notes: 'Deep stretch' },
      { name: 'Overhead Tricep Extension', sets: 3, reps: 12, weight: 24, rest: 60, notes: 'Long head focus' }
    ]
  },
  {
    day: 'Saturday',
    title: 'Back & Functional Conditioning',
    is_rest: 0,
    exercises: [
      { name: 'Barbell Bent Over Row', sets: 4, reps: 8, weight: 70, rest: 90, notes: 'Pull to lower chest' },
      { name: 'Pull-ups', sets: 3, reps: 10, weight: 0, rest: 75, notes: 'Chin clearly over bar' },
      { name: 'Kettlebell Swings', sets: 4, reps: 20, weight: 20, rest: 45, notes: 'Explosive hip drive' }
    ]
  },
  {
    day: 'Sunday',
    title: 'Active Recovery & Mobility',
    is_rest: 1,
    exercises: [
      { name: 'Full Body Mobility Flow', sets: 1, reps: 20, weight: 0, rest: 0, notes: 'Focus on hips, ankles & t-spine' },
      { name: 'Light 45-min Walking', sets: 1, reps: 1, weight: 0, rest: 0, notes: 'Recovery zone 1 cardio' }
    ]
  }
];

// Default reminders
const DEFAULT_REMINDERS = [
  { title: 'Creatine Monohydrate (5g)', description: 'Take 5g with post-workout meal or juice', time: '18:00', repeat: 'daily' },
  { title: 'Hydration Target Check', description: 'Ensure at least 2.5L consumed by mid-day', time: '14:00', repeat: 'daily' },
  { title: 'Soak Almonds & Walnuts', description: 'Soak for morning nutrient absorption', time: '21:30', repeat: 'daily' },
  { title: 'Pre-Workout Fuel', description: 'Eat complex carbs 1 hr before training', time: '16:30', repeat: 'daily' }
];

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, age, height, weight, gender, goal } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existingUser = await dbGet('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const userAge = age ? parseInt(age) : 25;
    const userHeight = height ? parseFloat(height) : 175;
    const userWeight = weight ? parseFloat(weight) : 75;
    const userGoal = goal || 'muscle_gain';

    // Calculate smart default macro targets
    let targetCalories = 2300;
    let targetProtein = Math.round(userWeight * 2.0); // 2g per kg
    let targetCarbs = 260;
    let targetFat = 65;

    if (userGoal === 'weight_loss' || userGoal === 'fat_loss') {
      targetCalories = 1900;
      targetProtein = Math.round(userWeight * 2.2);
      targetCarbs = 180;
      targetFat = 55;
    } else if (userGoal === 'muscle_gain') {
      targetCalories = 2700;
      targetProtein = Math.round(userWeight * 2.2);
      targetCarbs = 330;
      targetFat = 75;
    }

    const result = await dbRun(
      `INSERT INTO users (
        email, password_hash, name, age, height, weight, gender, goal,
        background_image, target_calories, target_protein, target_carbs, target_fat, target_steps, target_water
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/uploads/default-bg.jpg', ?, ?, ?, ?, 10000, 3500)`,
      [email.toLowerCase().trim(), password_hash, name, userAge, userHeight, userWeight, gender || 'male', userGoal, targetCalories, targetProtein, targetCarbs, targetFat]
    );

    const userId = result.lastID;

    // Log initial weight
    const today = new Date().toISOString().split('T')[0];
    await dbRun('INSERT INTO weight_logs (user_id, weight_kg, date) VALUES (?, ?, ?)', [userId, userWeight, today]);

    // Seed default workout split
    for (const w of DEFAULT_SPLIT) {
      const workoutRes = await dbRun(
        'INSERT INTO workouts (user_id, day_of_week, title, is_rest_day, notes) VALUES (?, ?, ?, ?, ?)',
        [userId, w.day, w.title, w.is_rest, '']
      );
      for (let i = 0; i < w.exercises.length; i++) {
        const ex = w.exercises[i];
        await dbRun(
          'INSERT INTO workout_exercises (workout_id, name, target_sets, target_reps, weight_kg, rest_seconds, notes, order_idx) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [workoutRes.lastID, ex.name, ex.sets, ex.reps, ex.weight, ex.rest, ex.notes, i]
        );
      }
    }

    // Seed default reminders
    for (const r of DEFAULT_REMINDERS) {
      await dbRun(
        'INSERT INTO reminders (user_id, title, description, time, repeat_frequency, notification_type) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, r.title, r.description, r.time, r.repeat, 'browser']
      );
    }

    // Create welcome notification
    await dbRun(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, 'Welcome to GETFIT! 🔥', 'Your fitness journey starts now. Set your targets, analyze your meals, and log your workouts.', 'system']
    );

    const token = jwt.sign({ userId, email: email.toLowerCase().trim() }, JWT_SECRET, { expiresIn: '30d' });
    const user = await dbGet('SELECT id, email, name, age, height, weight, gender, goal, avatar, background_image, target_calories, target_protein, target_carbs, target_fat, target_steps, target_water, notifications_enabled FROM users WHERE id = ?', [userId]);

    res.status(201).json({ token, user });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Failed to create account: ' + err.message });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userRecord = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!userRecord) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ userId: userRecord.id, email: userRecord.email }, JWT_SECRET, { expiresIn: '30d' });

    const { password_hash, ...safeUser } = userRecord;
    res.json({ token, user: safeUser });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to login: ' + err.message });
  }
});

// GET CURRENT USER PROFILE
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// UPDATE USER PROFILE
router.put('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const {
      name, age, height, weight, gender, goal,
      target_calories, target_protein, target_carbs, target_fat,
      target_steps, target_water, notifications_enabled
    } = req.body;

    // Check if weight changed to record history
    if (weight && weight !== req.user.weight) {
      const today = new Date().toISOString().split('T')[0];
      await dbRun('INSERT INTO weight_logs (user_id, weight_kg, date) VALUES (?, ?, ?)', [userId, weight, today]);
    }

    await dbRun(
      `UPDATE users SET
        name = COALESCE(?, name),
        age = COALESCE(?, age),
        height = COALESCE(?, height),
        weight = COALESCE(?, weight),
        gender = COALESCE(?, gender),
        goal = COALESCE(?, goal),
        target_calories = COALESCE(?, target_calories),
        target_protein = COALESCE(?, target_protein),
        target_carbs = COALESCE(?, target_carbs),
        target_fat = COALESCE(?, target_fat),
        target_steps = COALESCE(?, target_steps),
        target_water = COALESCE(?, target_water),
        notifications_enabled = COALESCE(?, notifications_enabled)
      WHERE id = ?`,
      [
        name, age, height, weight, gender, goal,
        target_calories, target_protein, target_carbs, target_fat,
        target_steps, target_water, notifications_enabled,
        userId
      ]
    );

    const updatedUser = await dbGet('SELECT id, email, name, age, height, weight, gender, goal, avatar, background_image, target_calories, target_protein, target_carbs, target_fat, target_steps, target_water, notifications_enabled FROM users WHERE id = ?', [userId]);
    res.json({ user: updatedUser });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
});

// UPLOAD BACKGROUND IMAGE
router.post('/upload-background', authenticateToken, upload.single('background'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image file' });
    }

    const imageUrl = await uploadImage(req.file.path, req.file.filename, req.file.mimetype, 'backgrounds');
    await dbRun('UPDATE users SET background_image = ? WHERE id = ?', [imageUrl, req.user.id]);

    res.json({
      message: 'Background image updated successfully',
      background_image: imageUrl
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to upload background: ' + err.message });
  }
});

// UPLOAD PROFILE AVATAR
router.post('/upload-avatar', authenticateToken, upload.single('avatar'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an avatar image' });
    }

    const avatarUrl = await uploadImage(req.file.path, req.file.filename, req.file.mimetype, 'avatars');
    await dbRun('UPDATE users SET avatar = ? WHERE id = ?', [avatarUrl, req.user.id]);

    res.json({
      message: 'Avatar updated successfully',
      avatar: avatarUrl
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to upload avatar: ' + err.message });
  }
});

// FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await dbGet('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(404).json({ error: 'No user registered with this email' });
    }

    // In local/demo environment, provide a secure temporary reset code
    const tempCode = Math.floor(100000 + Math.random() * 900000).toString();
    res.json({
      message: `Password reset instructions prepared. Your verification code is: ${tempCode}`,
      code: tempCode
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Password reset error: ' + err.message });
  }
});

// EXPORT ALL USER DATA (JSON)
router.get('/export-data', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const user = req.user;
    const meals = await dbAll('SELECT * FROM meals WHERE user_id = ? ORDER BY date DESC', [userId]);
    const steps = await dbAll('SELECT * FROM steps WHERE user_id = ? ORDER BY date DESC', [userId]);
    const water = await dbAll('SELECT * FROM water_logs WHERE user_id = ? ORDER BY date DESC', [userId]);
    const workouts = await dbAll('SELECT * FROM workouts WHERE user_id = ?', [userId]);
    const workoutLogs = await dbAll('SELECT * FROM workout_logs WHERE user_id = ? ORDER BY date DESC', [userId]);
    const reminders = await dbAll('SELECT * FROM reminders WHERE user_id = ?', [userId]);
    const bodyProgress = await dbAll('SELECT * FROM body_progress WHERE user_id = ? ORDER BY date DESC', [userId]);
    const weightLogs = await dbAll('SELECT * FROM weight_logs WHERE user_id = ? ORDER BY date DESC', [userId]);

    const exportData = {
      export_date: new Date().toISOString(),
      platform: "GETFIT AI",
      user,
      meals,
      steps,
      water,
      workouts,
      workout_logs: workoutLogs,
      reminders,
      body_progress: bodyProgress,
      weight_logs: weightLogs
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=getfit-export-${userId}-${Date.now()}.json`);
    res.send(JSON.stringify(exportData, null, 2));
  } catch (err: any) {
    res.status(500).json({ error: 'Export failed: ' + err.message });
  }
});

// DELETE ACCOUNT
router.delete('/delete-account', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    await dbRun('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ message: 'Account and associated fitness data deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete account: ' + err.message });
  }
});

export default router;

