import React, { useState, useEffect } from 'react';
import {
  GitCompare,
  Sparkles,
  Download,
  Calendar,
  Scale,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { BodyProgressItem } from '../types';

export const BodyComparisonPage: React.FC = () => {
  const [photos, setPhotos] = useState<BodyProgressItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [photoAId, setPhotoAId] = useState<number | null>(null);
  const [photoBId, setPhotoBId] = useState<number | null>(null);
  const [comparing, setComparing] = useState<boolean>(false);
  const [comparisonResult, setComparisonResult] = useState<any | null>(null);

  const fetchPhotos = async () => {
    try {
      setLoading(true);
      const res = await api.getBodyPhotos();
      if (res && res.photos && res.photos.length > 0) {
        setPhotos(res.photos);
        // Automatically select the two most recent if available
        if (res.photos.length >= 2) {
          setPhotoAId(res.photos[1].id); // previous
          setPhotoBId(res.photos[0].id); // latest
        } else if (res.photos.length === 1) {
          setPhotoAId(res.photos[0].id);
          setPhotoBId(res.photos[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, []);

  const handleRunComparison = async () => {
    if (!photoAId || !photoBId) {
      alert('Please select two photos to compare');
      return;
    }

    try {
      setComparing(true);
      const res = await api.compareBodyPhotos(photoAId, photoBId);
      setComparisonResult(res.report);
    } catch (err: any) {
      alert('Comparison failed: ' + err.message);
    } finally {
      setComparing(false);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const photoA = photos.find(p => p.id === photoAId);
  const photoB = photos.find(p => p.id === photoBId);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 print:p-0">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Biomechanical Evaluation
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-1">
              Physique Progress Comparison (Date A vs Date B)
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Compare any two historical check-ins side by side. AI evaluates posture alignment, muscular hypertrophy, and symmetrical proportions.
            </p>
          </div>

          {comparisonResult && (
            <button
              onClick={handlePrintReport}
              className="self-start sm:self-center px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-white flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="glass-panel rounded-3xl p-6 border border-zinc-800 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
              Select Baseline / Previous Check-in (Photo A)
            </label>
            <select
              value={photoAId || ''}
              onChange={(e) => setPhotoAId(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="" disabled>Choose baseline check-in</option>
              {photos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.date} • {p.weight_kg} kg {p.posture_notes ? `(${p.posture_notes.substring(0, 30)}...)` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
              Select Current / Target Check-in (Photo B)
            </label>
            <select
              value={photoBId || ''}
              onChange={(e) => setPhotoBId(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="" disabled>Choose comparison check-in</option>
              {photos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.date} • {p.weight_kg} kg {p.posture_notes ? `(${p.posture_notes.substring(0, 30)}...)` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <p className="text-xs text-zinc-500">
            {photos.length < 2 && "Tip: Upload at least 2 photos in 'Body Analyzer' to perform meaningful comparisons."}
          </p>

          <button
            onClick={handleRunComparison}
            disabled={!photoAId || !photoBId || comparing}
            className="px-6 py-2.5 rounded-2xl bg-neon-btn text-xs font-bold flex items-center gap-2 disabled:opacity-40 shadow-lg shadow-emerald-500/20"
          >
            <Sparkles className="w-4 h-4" />
            <span>{comparing ? 'Analyzing Biomechanics...' : 'Run AI Comparison'}</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Visual Inspection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Photo A */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Photo A (Baseline)</span>
            {photoA && (
              <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                {photoA.date} • {photoA.weight_kg} kg
              </span>
            )}
          </div>

          <div className="h-80 sm:h-96 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 overflow-hidden flex items-center justify-center">
            {photoA ? (
              <img
                src={photoA.image_url}
                alt="Baseline"
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="text-xs text-zinc-600">Select Photo A above</p>
            )}
          </div>

          {photoA?.posture_notes && (
            <p className="mt-3 text-xs text-zinc-400 bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
              <strong>Notes:</strong> {photoA.posture_notes}
            </p>
          )}
        </div>

        {/* Photo B */}
        <div className="glass-panel rounded-3xl p-6 border border-zinc-800 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Photo B (Current)</span>
            {photoB && (
              <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                {photoB.date} • {photoB.weight_kg} kg
              </span>
            )}
          </div>

          <div className="h-80 sm:h-96 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 overflow-hidden flex items-center justify-center">
            {photoB ? (
              <img
                src={photoB.image_url}
                alt="Current"
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="text-xs text-zinc-600">Select Photo B above</p>
            )}
          </div>

          {photoB?.posture_notes && (
            <p className="mt-3 text-xs text-zinc-400 bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
              <strong>Notes:</strong> {photoB.posture_notes}
            </p>
          )}
        </div>
      </div>

      {/* AI Comparison Report Output */}
      {comparisonResult && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-500/30 space-y-6 animate-in fade-in duration-300">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                AI Progress Report
              </span>
              <h3 className="text-xl font-black text-white">
                Visible Changes: {comparisonResult.dateA} ➔ {comparisonResult.dateB}
              </h3>
            </div>
            <span className="text-xs text-zinc-400">
              {comparisonResult.is_ai_live ? 'Gemini 2.5 Live Vision Model' : 'Visual Heuristic Analysis'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                Posture & Biomechanics
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {comparisonResult.posture_analysis}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                Muscular Definition & Tone
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {comparisonResult.muscle_definition_analysis}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                Body Proportions & Waistline
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {comparisonResult.body_shape_analysis}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                Bilateral Symmetry
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {comparisonResult.symmetry_and_proportions}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">
              Coaching Summary
            </h4>
            <p className="text-xs text-zinc-200 leading-relaxed">
              {comparisonResult.overall_summary}
            </p>
          </div>

          {comparisonResult.recommendations && comparisonResult.recommendations.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Actionable Next Steps:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {comparisonResult.recommendations.map((rec: string, i: number) => (
                  <div key={i} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-500">
            <strong>Clinical Disclaimer:</strong> {comparisonResult.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
};

