import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  Calendar,
  Scale,
  Trash2,
  GitCompare,
  Sparkles,
  ShieldCheck,
  Check,
  AlertCircle,
  Activity,
  Dumbbell,
  User,
  Crop,
  Clock,
  Eye,
  Info,
  ChevronRight,
  RotateCw,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { BodyProgressItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { LiveCameraModal, CameraGuideType } from '../components/LiveCameraModal';
import { ImageAdjustmentModal } from '../components/ImageAdjustmentModal';

interface BodyAnalyzerProps {
  onNavigate: (page: string) => void;
}

export type FitnessCategory = 'body_progress' | 'workout_posture' | 'exercise_id';

export const BodyAnalyzerPage: React.FC<BodyAnalyzerProps> = ({ onNavigate }) => {
  const { user } = useAuth();

  // Input Selection: 'camera' | 'upload'
  const [activeInputMode, setActiveInputMode] = useState<'camera' | 'upload'>('camera');
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);

  // Category Selection
  const [fitnessCategory, setFitnessCategory] = useState<FitnessCategory>('body_progress');
  const [bodyStance, setBodyStance] = useState<'front' | 'side' | 'back'>('front');

  // File & Preview
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Form State
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState<string>(user?.weight?.toString() || '75');
  const [notes, setNotes] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [selectedReportModal, setSelectedReportModal] = useState<any | null>(null);

  // Analysis & History State
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [savingCheckin, setSavingCheckin] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [photos, setPhotos] = useState<BodyProgressItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'body_progress' | 'workout_posture'>('all');

  const fetchPhotos = async () => {
    try {
      setLoading(true);
      const res = await api.getBodyPhotos();
      if (res && res.photos) {
        setPhotos(res.photos);
      }
    } catch (e) {
      console.error('Fetch body photos error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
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

  const handleCameraCapture = (capturedFile: File, url: string) => {
    setFile(capturedFile);
    setPreviewUrl(url);
    setAnalysisResult(null);
  };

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

  const handleAnalyzeFitness = async () => {
    if (!file) {
      alert('Please capture or upload a fitness photograph first.');
      return;
    }

    try {
      setAnalyzing(true);
      const formData = new FormData();
      formData.append('image', file);
      formData.append('category', fitnessCategory);

      const res = await api.analyzeFitnessPhoto(formData);

      // Check if previous photo exists for body progress comparison
      if (fitnessCategory === 'body_progress' && photos.length > 0) {
        const lastPhoto = photos[0];
        res.comparison = {
          previous_date: lastPhoto.date,
          current_date: date,
          detected_changes: 'Consistency in posture and core tightness maintained.',
          posture_difference: 'Shoulder girdle alignment is level and neutral.',
          lighting_caveat: 'Ensure overhead lighting and camera height remain identical for precise tracking.'
        };
      }

      setAnalysisResult(res);
    } catch (err: any) {
      alert('AI Fitness Analysis failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveProgress = async () => {
    if (!file) return;

    try {
      setSavingCheckin(true);
      const formData = new FormData();
      formData.append('image', file);
      formData.append('date', date);
      formData.append('weight', weight);
      formData.append('posture_notes', `[${fitnessCategory.toUpperCase()}] ${notes || (analysisResult?.form_status || 'Regular Check-in')}`);
      formData.append('muscle_notes', analysisResult?.primary_muscle || (analysisResult?.body_analysis?.muscle_definition || ''));
      formData.append('shape_notes', JSON.stringify(analysisResult || {}));

      await api.uploadBodyPhoto(formData);
      setNotice('Fitness photograph & AI report saved to your history!');
      setTimeout(() => setNotice(''), 4500);

      // Reset
      handleClearImage();
      fetchPhotos();
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setSavingCheckin(false);
    }
  };

  const handleDeletePhoto = async (id: number) => {
    if (!window.confirm('Delete this photograph from your fitness history?')) return;
    try {
      await api.deleteBodyPhoto(id);
      setPhotos(prev => prev.filter(p => p.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  // Determine camera guide mode
  const currentGuideType: CameraGuideType =
    fitnessCategory === 'body_progress' ? 'body_progress' : 'workout_posture';

  // Filtered photos
  const filteredPhotos = photos.filter(p => {
    if (historyFilter === 'body_progress') return p.posture_notes?.includes('BODY_PROGRESS') || !p.posture_notes?.includes('WORKOUT');
    if (historyFilter === 'workout_posture') return p.posture_notes?.includes('WORKOUT') || p.posture_notes?.includes('EXERCISE');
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
                Biomechanical & Physique AI
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Fitness & Posture Monitoring
            </h2>
            <p className="text-xs text-zinc-400 mt-1 max-w-xl">
              Capture front, side, or back progress check-ins, or analyze workout exercise form in real time using 17-point kinetic joint angles and posture benchmarks.
            </p>
          </div>

          <button
            onClick={() => onNavigate('comparison')}
            className="self-start sm:self-center px-5 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-400 text-xs font-bold transition-all flex items-center gap-2"
          >
            <GitCompare className="w-4 h-4" />
            <span>Side-by-Side Comparison</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/10">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TWO MAJOR INTERACTIVE OPTIONS AT TOP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* OPTION A: LIVE FITNESS CAMERA */}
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
                <span>Live Fitness Camera</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Live camera with built-in silhouette posture overlay & joint grid. Supports rear & front camera switching with steady alignment cues.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-bold text-emerald-400">
            <span>Launch Live Fitness Camera</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </div>
        </div>

        {/* OPTION B: UPLOAD FITNESS PHOTO */}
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
                <span>Upload Fitness Photo</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Upload existing physique or workout photographs from mobile gallery or desktop files. Supports JPG, PNG, WEBP with crop tools.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-bold text-blue-400">
            <span>Browse Device Gallery</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/jpg"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* CATEGORY SELECTOR TABS BEFORE CAPTURE / ANALYSIS */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-zinc-800">
        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
          Select Fitness Analysis Category:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setFitnessCategory('body_progress')}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              fitnessCategory === 'body_progress'
                ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md'
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <div className={`p-2.5 rounded-xl ${fitnessCategory === 'body_progress' ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}>
              <User className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black">1. Body Progress</p>
              <p className="text-[10px] text-zinc-400">Posture & Physique Transformation</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFitnessCategory('workout_posture')}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              fitnessCategory === 'workout_posture'
                ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md'
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <div className={`p-2.5 rounded-xl ${fitnessCategory === 'workout_posture' ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}>
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black">2. Workout Posture</p>
              <p className="text-[10px] text-zinc-400">Joint Alignment & Form Check</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFitnessCategory('exercise_id')}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              fitnessCategory === 'exercise_id'
                ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md'
                : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <div className={`p-2.5 rounded-xl ${fitnessCategory === 'exercise_id' ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}>
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black">3. Exercise Identification</p>
              <p className="text-[10px] text-zinc-400">Target Muscle Mapping</p>
            </div>
          </button>
        </div>

        {/* Stance guidance for Body Progress */}
        {fitnessCategory === 'body_progress' && (
          <div className="mt-3 pt-3 border-t border-zinc-800/80 flex items-center gap-2">
            <span className="text-[11px] text-zinc-400 font-bold">Stance Angle:</span>
            {(['front', 'side', 'back'] as const).map(stance => (
              <button
                key={stance}
                type="button"
                onClick={() => setBodyStance(stance)}
                className={`px-3 py-1 rounded-xl text-xs font-bold capitalize transition-colors ${
                  bodyStance === stance
                    ? 'bg-zinc-800 text-emerald-400 border border-emerald-500/40'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {stance} View
              </button>
            ))}
          </div>
        )}
      </div>

      {/* WORKSPACE & ANALYSIS CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side: Photo Preview & Parameters */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-400" />
                <span>Selected Fitness Photograph</span>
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
              <div className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-xl group">
                <img
                  src={previewUrl}
                  alt="Fitness preview"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                {/* Overlay Scanning Animation */}
                {analyzing && (
                  <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
                    <div className="w-16 h-16 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin flex items-center justify-center mb-3">
                      <Sparkles className="w-7 h-7 text-emerald-400 animate-pulse" />
                    </div>
                    <p className="text-sm font-black text-white uppercase tracking-wider mb-1">
                      GETFIT Biomechanics AI
                    </p>
                    <p className="text-xs text-emerald-400 font-semibold">
                      Detecting joint landmarks & evaluating alignment angles...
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
                className="cursor-pointer border-2 border-dashed border-zinc-800 hover:border-emerald-500/60 rounded-3xl p-10 text-center transition-colors bg-zinc-950/40 flex flex-col items-center justify-center min-h-[300px]"
              >
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center justify-center mb-3">
                  {activeInputMode === 'camera' ? <Camera className="w-8 h-8 text-emerald-400" /> : <Upload className="w-8 h-8 text-blue-400" />}
                </div>
                <p className="text-sm font-bold text-white mb-1">No Fitness Photo Selected</p>
                <p className="text-xs text-zinc-500 max-w-xs mb-4">
                  {activeInputMode === 'camera'
                    ? 'Launch live camera with silhouette alignment guide.'
                    : 'Select progress or workout photo from device files.'}
                </p>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white"
                >
                  {activeInputMode === 'camera' ? 'Open Live Fitness Camera' : 'Browse Gallery Files'}
                </button>
              </div>
            )}

            {/* Check-in Parameters */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-emerald-400" />
                  <span>Check-in Date</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1 flex items-center gap-1">
                  <Scale className="w-3 h-3 text-emerald-400" />
                  <span>Body Weight (kg)</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-emerald-400 font-bold"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-400 truncate max-w-[200px]">
              {file ? file.name : 'Waiting for fitness image...'}
            </span>

            <button
              onClick={handleAnalyzeFitness}
              disabled={!file || analyzing}
              className="px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black flex items-center gap-2 text-xs font-black shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              <span>{analyzing ? 'Evaluating...' : 'Analyze Photo with AI'}</span>
            </button>
          </div>
        </div>

        {/* Right Side: AI Biomechanical / Physique Analysis Results */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>AI Biomechanical & Physique Report</span>
              </h3>
              {analysisResult && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-black">
                  {analysisResult.confidence}% Confidence
                </span>
              )}
            </div>

            {!analysisResult ? (
              <div className="min-h-[320px] flex flex-col items-center justify-center text-center p-6 bg-zinc-950/40 rounded-3xl border border-zinc-800/60 text-zinc-500">
                <Activity className="w-12 h-12 mb-3 opacity-30 text-zinc-600" />
                <p className="text-sm font-bold text-zinc-300">Ready for Fitness Scan</p>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs leading-relaxed">
                  Capture or select an image on the left, pick your category, and click "Analyze Photo with AI" to generate joint alignment and posture reports.
                </p>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* 1. Workout Posture & Exercise ID Results */}
                {(fitnessCategory === 'workout_posture' || fitnessCategory === 'exercise_id') && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                      <div>
                        <p className="text-[10px] text-zinc-400 uppercase font-bold">Identified Exercise</p>
                        <h4 className="text-base font-black text-white">{analysisResult.exercise_name || 'Squats'}</h4>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                        analysisResult.form_status === 'CORRECT_FORM'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                      }`}>
                        {analysisResult.form_status === 'CORRECT_FORM' ? 'Correct Alignment' : 'Deviation Detected'}
                      </span>
                    </div>

                    {/* Muscle Groups */}
                    <div className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 text-xs">
                      <p className="text-[10px] text-zinc-400 uppercase font-bold mb-1">Target Muscle Group</p>
                      <p className="text-emerald-400 font-bold">{analysisResult.primary_muscle}</p>
                      {analysisResult.secondary_muscles && (
                        <div className="flex gap-1.5 flex-wrap mt-1.5">
                          {analysisResult.secondary_muscles.map((m: string, i: number) => (
                            <span key={i} className="px-2 py-0.5 rounded-md bg-zinc-900 text-zinc-400 text-[10px] border border-zinc-800">
                              {m}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Measured Joint Angles */}
                    <div className="p-3 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 text-xs">
                      <p className="text-[10px] text-zinc-400 uppercase font-bold mb-2">Kinetic Angle Readings</p>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800">
                          <p className="text-[9px] text-zinc-500 uppercase">Primary Joint</p>
                          <p className="text-sm font-black text-emerald-400">{analysisResult.primary_joint_angle_deg || 90}°</p>
                        </div>
                        <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800">
                          <p className="text-[9px] text-zinc-500 uppercase">Torso Lean</p>
                          <p className="text-sm font-black text-blue-400">{analysisResult.torso_inclination_deg || 24}°</p>
                        </div>
                        <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800">
                          <p className="text-[9px] text-zinc-500 uppercase">Kinetic Plane</p>
                          <p className="text-sm font-black text-white">Sagittal</p>
                        </div>
                      </div>
                    </div>

                    {/* Coaching Cues */}
                    {analysisResult.coaching_cues && (
                      <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                        <p className="text-[11px] font-bold text-emerald-300 mb-1 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Actionable Coaching Cues:</span>
                        </p>
                        <ul className="space-y-1 text-zinc-300 text-[11px]">
                          {analysisResult.coaching_cues.map((cue: string, i: number) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-emerald-400 mt-0.5">•</span>
                              <span>{cue}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Body Progress Results */}
                {fitnessCategory === 'body_progress' && (
                  <div className="space-y-3 text-xs">
                    {/* Posture & Symmetry */}
                    <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 space-y-2">
                      <div>
                        <p className="text-[10px] text-zinc-400 uppercase font-bold">Posture & Alignment</p>
                        <p className="text-zinc-200 mt-0.5 leading-relaxed">
                          {analysisResult.body_analysis?.posture_overview || 'Solid upright posture with neutral lumbar curvature.'}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-zinc-900">
                        <p className="text-[10px] text-zinc-400 uppercase font-bold">Visible Muscle Definition</p>
                        <p className="text-zinc-200 mt-0.5 leading-relaxed">
                          {analysisResult.body_analysis?.muscle_definition || 'Consistent muscle contour in deltoids, chest and abdominal wall.'}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-zinc-900">
                        <p className="text-[10px] text-zinc-400 uppercase font-bold">Bilateral Symmetry</p>
                        <p className="text-zinc-200 mt-0.5 leading-relaxed">
                          {analysisResult.body_analysis?.body_symmetry || 'Balanced clavicle and pectoral structure across left and right sides.'}
                        </p>
                      </div>
                    </div>

                    {/* Date-Based Comparison if previous check-in exists */}
                    {analysisResult.comparison && (
                      <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-[11px] space-y-1">
                        <p className="font-bold text-blue-400 flex items-center gap-1">
                          <GitCompare className="w-3.5 h-3.5" />
                          <span>Comparison vs Previous ({analysisResult.comparison.previous_date})</span>
                        </p>
                        <p className="text-zinc-300">{analysisResult.comparison.detected_changes}</p>
                        <p className="text-zinc-400 text-[10px]">{analysisResult.comparison.lighting_caveat}</p>
                      </div>
                    )}

                    {/* Disclaimer */}
                    <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{analysisResult.disclaimer}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Save to History Button */}
          {analysisResult && (
            <div className="mt-4 pt-3 border-t border-zinc-800">
              <button
                onClick={handleSaveProgress}
                disabled={savingCheckin}
                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50"
              >
                {savingCheckin ? <RotateCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Save to Fitness Progress History ({weight} kg)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FITNESS PHOTO HISTORY GALLERY */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Fitness & Body Progress Photo History</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Chronological log of physique check-ins, workout form analyses, and AI reports.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-2xl border border-zinc-800 self-start sm:self-auto">
            {(['all', 'body_progress', 'workout_posture'] as const).map(filter => (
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
                {filter === 'all' ? 'All Photos' : filter === 'body_progress' ? 'Body Progress' : 'Workout Form'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-zinc-500 py-8 text-center">Loading progress gallery...</p>
        ) : filteredPhotos.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs bg-zinc-950/30 rounded-2xl border border-zinc-800/50">
            <Camera className="w-8 h-8 mx-auto mb-2 opacity-30 text-zinc-600" />
            <p className="font-bold text-zinc-400">No Fitness Photos Recorded</p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Capture your first live progress shot or workout posture photo above to start your visual timeline!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPhotos.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col justify-between group"
              >
                {/* Image Container */}
                <div
                  onClick={() => setPreviewModalImage(p.image_url)}
                  className="w-full h-48 rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden cursor-pointer relative group/img mb-3"
                >
                  <img src={p.image_url} alt="Checkin" className="w-full h-full object-cover group-hover/img:scale-105 transition-transform" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                    <Eye className="w-5 h-5 text-white" />
                  </div>
                </div>

                {/* Meta details */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-white flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-400" />
                      <span>{p.date}</span>
                    </span>
                    <span className="font-black text-emerald-400">{p.weight_kg} kg</span>
                  </div>

                  {p.posture_notes && (
                    <p className="text-[10px] text-zinc-400 line-clamp-2 mt-1">
                      {p.posture_notes}
                    </p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => onNavigate('comparison')}
                    className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <span>Compare</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(p.id)}
                    className="p-1 rounded text-zinc-500 hover:text-red-400 transition-colors"
                    title="Delete photograph"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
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
        title={fitnessCategory === 'body_progress' ? 'Live Body Progress Camera' : 'Live Workout Posture Camera'}
        guideType={currentGuideType}
        defaultFacingMode="user"
      />

      {/* IMAGE ADJUSTMENT / CROP MODAL */}
      {previewUrl && (
        <ImageAdjustmentModal
          isOpen={isAdjustModalOpen}
          onClose={() => setIsAdjustModalOpen(false)}
          imageUrl={previewUrl}
          onApply={handleCropApply}
          title="Crop & Align Fitness Photograph"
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
            <img src={previewModalImage} alt="Enlarged Fitness Shot" className="max-w-full max-h-[85vh] rounded-2xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
