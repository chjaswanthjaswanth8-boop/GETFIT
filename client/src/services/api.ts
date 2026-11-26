// Dynamic API base URL: Uses VITE_API_BASE_URL in production (Vercel) or relative /api in development
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
const API_BASE = rawBaseUrl ? `${rawBaseUrl.replace(/\/$/, '')}/api` : '/api';

/**
 * Normalizes media URLs for uploaded photos (avatars, background images, food images).
 * If the URL is already an absolute cloud URL (Supabase Storage), it is returned directly.
 * If it's a relative /uploads/... path, it attaches the backend base URL when deployed.
 */
export function getMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (rawBaseUrl && url.startsWith('/')) {
    return `${rawBaseUrl.replace(/\/$/, '')}${url}`;
  }
  return url;
}

export function getAuthToken(): string | null {
  return localStorage.getItem('getfit_token');
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('getfit_token', token);
  } else {
    localStorage.removeItem('getfit_token');
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const customKey = localStorage.getItem('getfit_custom_api_key');
  if (customKey) {
    headers['x-custom-api-key'] = customKey;
  }

  // If not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `HTTP error ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  register: (payload: any) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (payload: any) => apiRequest('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  uploadBackground: (formData: FormData) => apiRequest('/auth/upload-background', { method: 'POST', body: formData }),
  uploadAvatar: (formData: FormData) => apiRequest('/auth/upload-avatar', { method: 'POST', body: formData }),
  forgotPassword: (email: string) => apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  deleteAccount: () => apiRequest('/auth/delete-account', { method: 'DELETE' }),

  // Dashboard
  getDashboardToday: () => apiRequest('/dashboard/today'),

  // Meals
  getMeals: (date?: string) => apiRequest(`/meals${date ? `?date=${date}` : ''}`),
  getFoodHistory: (date?: string) => apiRequest(`/food/history${date ? `?date=${date}` : ''}`),
  addMeal: (meal: any) => apiRequest('/meals', { method: 'POST', body: JSON.stringify(meal) }),
  updateMeal: (id: number, meal: any) => apiRequest(`/meals/${id}`, { method: 'PUT', body: JSON.stringify(meal) }),
  deleteMeal: (id: number) => apiRequest(`/meals/${id}`, { method: 'DELETE' }),
  analyzeFoodPhoto: (formData: FormData) => apiRequest('/meals/analyze-photo', { method: 'POST', body: formData }),

  // Steps
  getSteps: () => apiRequest('/steps'),
  updateSteps: (payload: { steps?: number; delta?: number; date?: string }) => apiRequest('/steps', { method: 'POST', body: JSON.stringify(payload) }),
  updateStepTarget: (target_steps: number) => apiRequest('/steps/target', { method: 'PUT', body: JSON.stringify({ target_steps }) }),

  // Water
  getWater: (date?: string) => apiRequest(`/water${date ? `?date=${date}` : ''}`),
  addWater: (amount_ml: number, date?: string) => apiRequest('/water/add', { method: 'POST', body: JSON.stringify({ amount_ml, date }) }),
  resetWater: (date?: string) => apiRequest(`/water/reset${date ? `?date=${date}` : ''}`, { method: 'DELETE' }),
  updateWaterTarget: (target_water: number) => apiRequest('/water/target', { method: 'PUT', body: JSON.stringify({ target_water }) }),

  // Workouts
  getSplit: () => apiRequest('/workouts/split'),
  updateSplitDay: (day: string, payload: any) => apiRequest(`/workouts/split/${day}`, { method: 'PUT', body: JSON.stringify(payload) }),
  logWorkout: (payload: any) => apiRequest('/workouts/log', { method: 'POST', body: JSON.stringify(payload) }),
  getWorkoutHistory: () => apiRequest('/workouts/history'),
  getWorkoutAiAssistant: () => apiRequest('/workouts/ai-assistant'),

  // Body Progress & Fitness Photos
  getBodyPhotos: () => apiRequest('/body'),
  getFitnessHistory: (category?: string) => apiRequest(`/fitness/photo-history${category ? `?category=${category}` : ''}`),
  uploadBodyPhoto: (formData: FormData) => apiRequest('/body/upload', { method: 'POST', body: formData }),
  analyzeFitnessPhoto: (formData: FormData) => apiRequest('/body/analyze', { method: 'POST', body: formData }),
  deleteBodyPhoto: (id: number) => apiRequest(`/body/${id}`, { method: 'DELETE' }),
  compareBodyPhotos: (idA: number, idB: number) => apiRequest('/body/compare', { method: 'POST', body: JSON.stringify({ idA, idB }) }),

  // Reminders
  getReminders: () => apiRequest('/reminders'),
  createReminder: (reminder: any) => apiRequest('/reminders', { method: 'POST', body: JSON.stringify(reminder) }),
  updateReminder: (id: number, reminder: any) => apiRequest(`/reminders/${id}`, { method: 'PUT', body: JSON.stringify(reminder) }),
  deleteReminder: (id: number) => apiRequest(`/reminders/${id}`, { method: 'DELETE' }),
  toggleReminderComplete: (id: number) => apiRequest(`/reminders/${id}/complete`, { method: 'POST' }),

  // Analytics
  getAnalytics: (days: number = 7) => apiRequest(`/analytics?days=${days}`),

  // Notifications
  getNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id: number) => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'POST' }),
  deleteNotification: (id: number) => apiRequest(`/notifications/${id}`, { method: 'DELETE' }),

  // AI Assistant Chat
  chatWithAi: (message: string) => apiRequest('/ai/chat', { method: 'POST', body: JSON.stringify({ message }) })
};

