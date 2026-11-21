import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Camera,
  UtensilsCrossed,
  Sparkles,
  Flame,
  Check,
  Trash2,
  Edit2,
  Plus,
  AlertCircle,
  Crop,
  RefreshCw,
  Clock,
  Calendar,
  X,
  Eye,
  Info,
  Scale
} from 'lucide-react';
import { api } from '../services/api';
import { Meal } from '../types';
import { LiveCameraModal } from '../components/LiveCameraModal';
import { ImageAdjustmentModal } from '../components/ImageAdjustmentModal';

interface FoodAnalyzerProps {
  onNavigate?: (page: string) => void;
}

export const FoodAnalyzerPage: React.FC<FoodAnalyzerProps> = () => {
  // Input Selection: 'camera' | 'upload'
  const [activeInputMode, setActiveInputMode] = useState<'camera' | 'upload'>('camera');
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);

  // File & Preview
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Analysis State
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loadingMeals, setLoadingMeals] = useState<boolean>(true);
  const [mealCategory, setMealCategory] = useState<'breakfast' | 'lunch' | 'dinner' | 'snacks'>('lunch');
  const [successNotice, setSuccessNotice] = useState<string>('');
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'today' | 'week' | 'all'>('today');

  // Editable fields for manual correction
  const [editedFoodName, setEditedFoodName] = useState('');
  const [editedPortion, setEditedPortion] = useState('');
  const [editedWeightG, setEditedWeightG] = useState<number>(250);
  const [editedCalories, setEditedCalories] = useState<number>(0);
  const [editedProtein, setEditedProtein] = useState<number>(0);
  const [editedCarbs, setEditedCarbs] = useState<number>(0);
  const [editedFat, setEditedFat] = useState<number>(0);
  const [editedFiber, setEditedFiber] = useState<number>(0);
  const [breakdownItems, setBreakdownItems] = useState<Array<{ item: string; portion: string; calories: number; protein: number; carbs?: number; fat?: number }>>([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPortion, setNewItemPortion] = useState('');
  const [newItemCals, setNewItemCals] = useState<number>(0);
  const [newItemProtein, setNewItemProtein] = useState<number>(0);
  const [showAddItem, setShowAddItem] = useState(false);

  const fetchMeals = async () => {
    try {
      setLoadingMeals(true);
      const res = await api.getMeals();
      if (res && res.meals) {
        setMeals(res.meals);
      }
    } catch (e) {
      console.error('Fetch meals error:', e);
    } finally {
      setLoadingMeals(false);
    }
  };

  useEffect(() => {
    fetchMeals();
  }, []);

  // Handle file chosen from device picker
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      // File validation
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(selected.type.toLowerCase())) {
        alert('Please choose a valid photograph format (JPG, JPEG, PNG, or WEBP).');
        return;
      }
      if (selected.size > 15 * 1024 * 1024) {
        alert('File size exceeds 15MB limit. Please choose a smaller photo.');
        return;
      }

      setFile(selected);
      const url = URL.createObjectURL(selected);
      setPreviewUrl(url);
      setAnalysisResult(null);
    }
  };

  // Handle capture from live camera
  const handleCameraCapture = (capturedFile: File, url: string) => {
    setFile(capturedFile);
    setPreviewUrl(url);
    setAnalysisResult(null);
  };

  // Handle image adjustment/crop
  const handleCropApply = (adjustedFile: File, newUrl: string) => {
    setFile(adjustedFile);
    setPreviewUrl(newUrl);
  };

  const handleClearImage = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl('');
    setAnalysisResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      alert('Please take a live photo or upload an image first.');
      return;
    }

    try {
      setAnalyzing(true);
      const formData = new FormData();
      formData.append('image', file);

      const res = await api.analyzeFoodPhoto(formData);
      setAnalysisResult(res);

      // Prepopulate editable form
      setEditedFoodName(res.food_name || 'Nutritious Meal');
      setEditedPortion(res.portion_size || '1 serving');
      setEditedWeightG(res.estimated_weight_g || 300);
      setEditedCalories(Number(res.calories) || 0);
      setEditedProtein(Number(res.protein) || 0);
      setEditedCarbs(Number(res.carbs) || 0);
      setEditedFat(Number(res.fat) || 0);
      setEditedFiber(Number(res.fiber) || 0);
      setBreakdownItems(res.breakdown || []);
    } catch (err: any) {
      alert('AI Food Analysis failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Add individual food item
  const handleAddBreakdownItem = () => {
    if (!newItemName.trim()) return;
    const itemToAdd = {
      item: newItemName.trim(),
      portion: newItemPortion.trim() || '1 portion',
      calories: Number(newItemCals) || 0,
      protein: Number(newItemProtein) || 0,
      carbs: 0,
      fat: 0
    };
    const updated = [...breakdownItems, itemToAdd];
    setBreakdownItems(updated);
    setEditedCalories(prev => prev + itemToAdd.calories);
    setEditedProtein(prev => prev + itemToAdd.protein);
    setNewItemName('');
    setNewItemPortion('');
    setNewItemCals(0);
    setNewItemProtein(0);
    setShowAddItem(false);
  };

  // Remove individual food item
  const handleRemoveBreakdownItem = (index: number) => {
    const itemToRemove = breakdownItems[index];
    setBreakdownItems(prev => prev.filter((_, i) => i !== index));
    if (itemToRemove) {
      setEditedCalories(prev => Math.max(0, prev - itemToRemove.calories));
      setEditedProtein(prev => Math.max(0, prev - itemToRemove.protein));
    }
  };

  const handleSaveMeal = async () => {
    try {
      await api.addMeal({
        meal_type: mealCategory,
        food_name: editedFoodName,
        portion_size: `${editedPortion} (~${editedWeightG}g)`,
        calories: editedCalories,
        protein: editedProtein,
        carbs: editedCarbs,
        fat: editedFat,
        fiber: editedFiber,
        image_url: analysisResult?.image_url || previewUrl || '',
        confidence: analysisResult?.confidence || 92
      });

      setSuccessNotice(`Meal "${editedFoodName}" (${editedCalories} kcal) saved to ${mealCategory}!`);
      setTimeout(() => setSuccessNotice(''), 4500);

      // Reset card
      handleClearImage();
      fetchMeals();
    } catch (err: any) {
      alert('Failed to save meal: ' + err.message);
    }
  };

  const handleDeleteMeal = async (id: number) => {
    if (!window.confirm('Delete this meal from your daily log?')) return;
    try {
      await api.deleteMeal(id);
      setMeals(prev => prev.filter(m => m.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  // Calculate totals
  const totalCals = meals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = meals.reduce((sum, m) => sum + m.protein, 0);
  const totalCarbs = meals.reduce((sum, m) => sum + m.carbs, 0);
  const totalFat = meals.reduce((sum, m) => sum + m.fat, 0);

  // Filter history
  const todayStr = new Date().toISOString().split('T')[0];
  const filteredMeals = meals.filter(m => {
    if (historyFilter === 'today') return m.date === todayStr;
    if (historyFilter === 'week') {
      const d = new Date(m.date);
      const now = new Date();
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 7;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                AI Vision + Micro-Nutrient Engine
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Food & Nutrition Monitoring
            </h2>
            <p className="text-xs text-zinc-400 mt-1 max-w-xl">
              Use live camera or device upload to scan meals. The GETFIT AI neural model identifies multi-ingredient dishes, estimates portions in grams, and computes precision macronutrients.
            </p>
          </div>

          {/* Today's Macro Quick Badges */}
          <div className="flex gap-2 flex-wrap">
            <div className="px-3.5 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-400 uppercase font-bold">Calories</p>
              <p className="text-sm font-black text-orange-400">{Math.round(totalCals)} kcal</p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-400 uppercase font-bold">Protein</p>
              <p className="text-sm font-black text-emerald-400">{Math.round(totalProtein)}g</p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-400 uppercase font-bold">Carbs</p>
              <p className="text-sm font-black text-blue-400">{Math.round(totalCarbs)}g</p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-400 uppercase font-bold">Fat</p>
              <p className="text-sm font-black text-amber-400">{Math.round(totalFat)}g</p>
            </div>
          </div>
        </div>
      </div>

      {successNotice && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/10 animate-in slide-in-from-top-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* TWO MAJOR INTERACTIVE OPTIONS AT TOP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* OPTION A: LIVE CAMERA */}
        <div
          onClick={() => {
            setActiveInputMode('camera');
            setIsCameraOpen(true);
          }}
          className={`glass-panel cursor-pointer rounded-3xl p-6 border transition-all duration-300 relative overflow-hidden group ${
            activeInputMode === 'camera'
              ? 'border-emerald-500/70 shadow-lg shadow-emerald-500/10 bg-zinc-900/60'
              : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/40'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Option A
              </span>
              <h3 className="text-lg font-black text-white font-display mt-2 flex items-center gap-2">
                <Camera className="w-5 h-5 text-emerald-400" />
                <span>Live Food Camera</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Open camera with plate positioning ring. Supports rear & front camera switching with instant freeze capture.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-bold text-emerald-400">
            <span>Tap to Launch Camera</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </div>
        </div>

        {/* OPTION B: UPLOAD PHOTO */}
        <div
          onClick={() => {
            setActiveInputMode('upload');
            if (fileInputRef.current) {
              fileInputRef.current.click();
            }
          }}
          className={`glass-panel cursor-pointer rounded-3xl p-6 border transition-all duration-300 relative overflow-hidden group ${
            activeInputMode === 'upload'
              ? 'border-emerald-500/70 shadow-lg shadow-emerald-500/10 bg-zinc-900/60'
              : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/40'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                Option B
              </span>
              <h3 className="text-lg font-black text-white font-display mt-2 flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-400" />
                <span>Upload Food Photo</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Pick existing meal photograph from device gallery or desktop files. Supports JPG, PNG, WEBP with crop tools.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-bold text-blue-400">
            <span>Tap to Browse Files</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/jpg"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* WORKSPACE & ANALYSIS CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side: Captured/Selected Photo Preview Box */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
                <span>Selected Meal Photograph</span>
              </h3>
              {previewUrl && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsAdjustModalOpen(true)}
                    className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1"
                    title="Crop or Rotate"
                  >
                    <Crop className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden sm:inline">Adjust</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold flex items-center gap-1"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Remove</span>
                  </button>
                </div>
              )}
            </div>

            {previewUrl ? (
              <div className="relative w-full h-72 sm:h-80 rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-xl group">
                <img
                  src={previewUrl}
                  alt="Meal preview"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                {/* Overlay Scanning Animation */}
                {analyzing && (
                  <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
                    <div className="w-16 h-16 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin flex items-center justify-center mb-3">
                      <Sparkles className="w-7 h-7 text-emerald-400 animate-pulse" />
                    </div>
                    <p className="text-sm font-black text-white uppercase tracking-wider mb-1">
                      GETFIT Vision Engine
                    </p>
                    <p className="text-xs text-emerald-400 font-semibold">
                      Decomposing dishes • Calculating portion mass & macros...
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div
                onClick={() => {
                  if (activeInputMode === 'camera') setIsCameraOpen(true);
                  else if (fileInputRef.current) fileInputRef.current.click();
                }}
                className="cursor-pointer border-2 border-dashed border-zinc-800 hover:border-emerald-500/60 rounded-3xl p-10 text-center transition-colors bg-zinc-950/40 flex flex-col items-center justify-center min-h-[280px]"
              >
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center justify-center mb-3">
                  {activeInputMode === 'camera' ? <Camera className="w-8 h-8 text-emerald-400" /> : <Upload className="w-8 h-8 text-blue-400" />}
                </div>
                <p className="text-sm font-bold text-white mb-1">No Food Photo Selected</p>
                <p className="text-xs text-zinc-500 max-w-xs mb-4">
                  {activeInputMode === 'camera'
                    ? 'Click to open live camera and capture your plate.'
                    : 'Click to select photograph from your device gallery.'}
                </p>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white"
                >
                  {activeInputMode === 'camera' ? 'Open Live Camera' : 'Browse Gallery Files'}
                </button>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-400 truncate max-w-[200px]">
              {file ? file.name : 'Waiting for food image...'}
            </span>

            <button
              onClick={handleAnalyze}
              disabled={!file || analyzing}
              className="px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black flex items-center gap-2 text-xs font-black shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              <span>{analyzing ? 'Analyzing Image...' : 'Analyze Food with AI'}</span>
            </button>
          </div>
        </div>

        {/* Right Side: AI Nutrition Breakdown & Manual Correction */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>AI Nutrition Breakdown & Portion Review</span>
              </h3>
              {analysisResult && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-black">
                  {analysisResult.confidence}% Confidence
                </span>
              )}
            </div>

            {!analysisResult ? (
              <div className="min-h-[300px] flex flex-col items-center justify-center text-center p-6 bg-zinc-950/40 rounded-3xl border border-zinc-800/60 text-zinc-500">
                <UtensilsCrossed className="w-12 h-12 mb-3 opacity-30 text-zinc-600" />
                <p className="text-sm font-bold text-zinc-300">Ready for Meal Scan</p>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs leading-relaxed">
                  Capture or select an image on the left and click "Analyze Food with AI" to receive portion weights and full macro measurements.
                </p>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Notice on AI Estimation */}
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Image analysis estimates nutrients using calibrated computer vision reference data. You can edit dish names, weights in grams, or nutrients below.
                  </span>
                </div>

                {/* Food Name & Portion Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">Identified Meal Title</label>
                    <input
                      type="text"
                      value={editedFoodName}
                      onChange={(e) => setEditedFoodName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-bold focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1 flex items-center gap-1">
                      <Scale className="w-3 h-3 text-emerald-400" />
                      <span>Weight (grams)</span>
                    </label>
                    <input
                      type="number"
                      value={editedWeightG}
                      onChange={(e) => setEditedWeightG(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-emerald-400 font-bold focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                {/* 4 Macro Editors */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-center">
                    <span className="text-[9px] uppercase font-bold text-orange-400">Calories</span>
                    <input
                      type="number"
                      value={editedCalories}
                      onChange={(e) => setEditedCalories(Number(e.target.value))}
                      className="w-full bg-transparent text-center font-black text-sm text-white focus:outline-none"
                    />
                    <span className="text-[9px] text-zinc-500">kcal</span>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-center">
                    <span className="text-[9px] uppercase font-bold text-emerald-400">Protein</span>
                    <input
                      type="number"
                      value={editedProtein}
                      onChange={(e) => setEditedProtein(Number(e.target.value))}
                      className="w-full bg-transparent text-center font-black text-sm text-white focus:outline-none"
                    />
                    <span className="text-[9px] text-zinc-500">grams</span>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-center">
                    <span className="text-[9px] uppercase font-bold text-blue-400">Carbs</span>
                    <input
                      type="number"
                      value={editedCarbs}
                      onChange={(e) => setEditedCarbs(Number(e.target.value))}
                      className="w-full bg-transparent text-center font-black text-sm text-white focus:outline-none"
                    />
                    <span className="text-[9px] text-zinc-500">grams</span>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-center">
                    <span className="text-[9px] uppercase font-bold text-amber-400">Fat</span>
                    <input
                      type="number"
                      value={editedFat}
                      onChange={(e) => setEditedFat(Number(e.target.value))}
                      className="w-full bg-transparent text-center font-black text-sm text-white focus:outline-none"
                    />
                    <span className="text-[9px] text-zinc-500">grams</span>
                  </div>
                </div>

                {/* Individual Food Items & Ingredients Breakdown */}
                <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 text-[11px] space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-zinc-300 flex items-center gap-1.5">
                      <span>Detected Food Items ({breakdownItems.length})</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddItem(!showAddItem)}
                      className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{showAddItem ? 'Cancel' : 'Add Item'}</span>
                    </button>
                  </div>

                  {showAddItem && (
                    <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2 animate-in fade-in">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Item name (e.g. Boiled Egg)"
                          value={newItemName}
                          onChange={(e) => setNewItemName(e.target.value)}
                          className="px-2 py-1 rounded bg-black border border-zinc-800 text-[11px] text-white"
                        />
                        <input
                          type="text"
                          placeholder="Portion (e.g. 50g)"
                          value={newItemPortion}
                          onChange={(e) => setNewItemPortion(e.target.value)}
                          className="px-2 py-1 rounded bg-black border border-zinc-800 text-[11px] text-white"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          placeholder="Calories (kcal)"
                          value={newItemCals || ''}
                          onChange={(e) => setNewItemCals(Number(e.target.value))}
                          className="px-2 py-1 rounded bg-black border border-zinc-800 text-[11px] text-white"
                        />
                        <input
                          type="number"
                          placeholder="Protein (g)"
                          value={newItemProtein || ''}
                          onChange={(e) => setNewItemProtein(Number(e.target.value))}
                          className="px-2 py-1 rounded bg-black border border-zinc-800 text-[11px] text-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddBreakdownItem}
                          className="px-3 py-1 rounded bg-emerald-500 text-black font-bold text-[11px]"
                        >
                          Add to Meal
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 divide-y divide-zinc-900">
                    {breakdownItems.map((item, idx) => (
                      <div key={idx} className="pt-1.5 flex items-center justify-between text-zinc-400">
                        <div>
                          <span className="text-white font-semibold">{item.item}</span>
                          <span className="text-zinc-500 text-[10px] ml-1.5">({item.portion})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-orange-400 font-bold">{item.calories} kcal</span>
                          <span className="text-emerald-400 font-bold">{item.protein}g P</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBreakdownItem(idx)}
                            className="p-1 text-zinc-500 hover:text-red-400"
                            title="Remove item"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meal Category Selection */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5">Select Meal Category</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['breakfast', 'lunch', 'dinner', 'snacks'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMealCategory(cat)}
                        className={`py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                          mealCategory === cat
                            ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Save Meal Button */}
          {analysisResult && (
            <div className="mt-4 pt-3 border-t border-zinc-800">
              <button
                onClick={handleSaveMeal}
                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Save Meal to Daily Dashboard ({editedCalories} kcal)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FOOD PHOTO & MEAL HISTORY SECTION */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Food & Nutrition Photo History</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Review previously captured meals, nutritional estimates, and timestamps.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-2xl border border-zinc-800 self-start sm:self-auto">
            {(['today', 'week', 'all'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setHistoryFilter(filter)}
                className={`px-3 py-1 rounded-xl text-xs font-bold capitalize transition-all ${
                  historyFilter === filter
                    ? 'bg-emerald-500 text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {filter === 'today' ? "Today" : filter === 'week' ? "Past 7 Days" : "All Time"}
              </button>
            ))}
          </div>
        </div>

        {loadingMeals ? (
          <p className="text-xs text-zinc-500 py-8 text-center">Loading meal records...</p>
        ) : filteredMeals.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs bg-zinc-950/30 rounded-2xl border border-zinc-800/50">
            <UtensilsCrossed className="w-8 h-8 mx-auto mb-2 opacity-30 text-zinc-600" />
            <p className="font-bold text-zinc-400">No Meals Logged for this Period</p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Use Live Camera or Upload Photo above to log your breakfast, lunch, dinner, or snacks!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMeals.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-all flex gap-3.5 relative group"
              >
                {/* Photo Thumbnail */}
                <div
                  onClick={() => m.image_url && setPreviewModalImage(m.image_url)}
                  className="w-20 h-20 rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden shrink-0 cursor-pointer relative group/thumb"
                >
                  {m.image_url ? (
                    <>
                      <img src={m.image_url} alt={m.food_name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                        <Eye className="w-4 h-4 text-white" />
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <UtensilsCrossed className="w-6 h-6" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                        {m.meal_type}
                      </span>
                      <span className="text-[10px] text-zinc-500">{m.date}</span>
                    </div>
                    <h4 className="text-xs font-bold text-white truncate mt-1">{m.food_name}</h4>
                    <p className="text-[10px] text-zinc-400 truncate">{m.portion_size}</p>
                  </div>

                  {/* Macros */}
                  <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/80 text-[10px] font-bold">
                    <span className="text-orange-400">{m.calories} kcal</span>
                    <span className="text-emerald-400">{m.protein}g P</span>
                    <span className="text-blue-400">{m.carbs}g C</span>
                    <span className="text-amber-400">{m.fat}g F</span>
                  </div>
                </div>

                {/* Delete Button */}
                <button
                  type="button"
                  onClick={() => handleDeleteMeal(m.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all absolute top-2 right-2"
                  title="Delete meal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LIVE CAMERA MODAL */}
      <LiveCameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
        title="Live Food Camera Scan"
        guideType="food_plate"
        defaultFacingMode="environment"
      />

      {/* IMAGE ADJUSTMENT / CROP MODAL */}
      {previewUrl && (
        <ImageAdjustmentModal
          isOpen={isAdjustModalOpen}
          onClose={() => setIsAdjustModalOpen(false)}
          imageUrl={previewUrl}
          onApply={handleCropApply}
          title="Crop & Align Food Photograph"
        />
      )}

      {/* ENLARGED PHOTO PREVIEW MODAL */}
      {previewModalImage && (
        <div
          onClick={() => setPreviewModalImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in"
        >
          <div className="relative max-w-2xl max-h-[90vh] bg-zinc-950 p-2 rounded-3xl border border-zinc-800 overflow-hidden shadow-2xl">
            <button
              onClick={() => setPreviewModalImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-white hover:bg-black transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewModalImage} alt="Enlarged Meal" className="max-w-full max-h-[85vh] rounded-2xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
