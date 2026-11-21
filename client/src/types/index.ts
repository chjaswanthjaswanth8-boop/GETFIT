export interface User {
  id: number;
  email: string;
  name: string;
  age: number;
  height: number;
  weight: number;
  gender: string;
  goal: 'weight_loss' | 'muscle_gain' | 'fat_loss' | 'weight_maintenance' | 'general_fitness';
  avatar: string;
  background_image: string;
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
  target_steps: number;
  target_water: number;
  notifications_enabled: number | boolean;
  created_at?: string;
}

export interface Meal {
  id: number;
  user_id: number;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
  food_name: string;
  portion_size: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  image_url: string;
  confidence: number;
  date: string;
  created_at?: string;
}

export interface StepRecord {
  id?: number;
  date: string;
  steps_count: number;
  target_steps: number;
  distance_km: number;
  calories_burned: number;
}

export interface WaterLog {
  id: number;
  date: string;
  amount_ml: number;
  created_at: string;
}

export interface Exercise {
  id?: number;
  workout_id?: number;
  name: string;
  target_sets: number;
  target_reps: number;
  weight_kg: number;
  rest_seconds: number;
  notes?: string;
  order_idx?: number;
}

export interface WorkoutDay {
  id?: number;
  day_of_week: string;
  title: string;
  is_rest_day: boolean;
  notes?: string;
  exercises: Exercise[];
}

export interface WorkoutHistoryItem {
  id: number;
  date: string;
  workout_title: string;
  completed: boolean | number;
  duration_minutes: number;
  calories_burned: number;
  notes?: string;
}

export interface Reminder {
  id: number;
  user_id: number;
  title: string;
  description: string;
  time: string;
  date?: string;
  repeat_frequency: 'daily' | 'weekdays' | 'weekly' | 'custom' | 'once';
  notification_type: string;
  is_active: boolean;
  completed_today?: boolean;
}

export interface BodyProgressItem {
  id: number;
  user_id: number;
  date: string;
  image_url: string;
  weight_kg: number;
  posture_notes?: string;
  muscle_notes?: string;
  shape_notes?: string;
  ai_report?: string;
  created_at?: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'water' | 'workout' | 'supplement' | 'goal' | 'system';
  is_read: boolean;
  created_at: string;
}

export interface DashboardData {
  date: string;
  day_of_week: string;
  daily_score: number;
  steps: {
    completed: number;
    target: number;
    distance_km: number;
    calories_burned: number;
    remaining: number;
  };
  nutrition: {
    calories_consumed: number;
    target_calories: number;
    protein: number;
    target_protein: number;
    carbs: number;
    target_carbs: number;
    fat: number;
    target_fat: number;
    fiber: number;
    meals_count: number;
    meals: Meal[];
  };
  water: {
    consumed_ml: number;
    target_ml: number;
    remaining_ml: number;
    percentage: number;
    glasses: number;
  };
  workout: {
    day: string;
    title: string;
    is_rest_day: boolean;
    completed: boolean;
    exercise_count: number;
    exercises: Exercise[];
  };
  reminders: Reminder[];
  total_calories_burned: number;
}

