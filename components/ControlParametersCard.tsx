import React, { useState } from 'react';
import type { UserPreferences } from '../types';

interface ControlParametersCardProps {
  preferences: UserPreferences;
  onPreferencesChange: (preferences: UserPreferences) => void;
  onClose: () => void;
}

// Reusable Parameter Slider Component
interface ParameterSliderProps {
  label: string;
  description: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  leftLabel: string;
  rightLabel: string;
  unit?: string;
  presets?: { label: string; value: number; icon?: string }[];
}

const ParameterSlider: React.FC<ParameterSliderProps> = ({
  label,
  description,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.1,
  leftLabel,
  rightLabel,
  unit = '%',
  presets
}) => {
  const getLabel = (v: number): string => {
    const normalizedValue = (v - min) / (max - min);
    if (normalizedValue < 0.15) return 'Very Low';
    if (normalizedValue < 0.35) return 'Low';
    if (normalizedValue < 0.65) return 'Medium';
    if (normalizedValue < 0.85) return 'High';
    return 'Very High';
  };

  const getColor = (v: number): string => {
    const normalizedValue = (v - min) / (max - min);
    if (normalizedValue < 0.25) return 'text-blue-400';
    if (normalizedValue < 0.5) return 'text-green-400';
    if (normalizedValue < 0.75) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const displayValue = unit === 'octaves' ? value.toFixed(1) : Math.round(((value - min) / (max - min)) * 100);

  return (
    <div className="p-3 bg-surface/30 rounded-lg border border-surface-border/50">
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-semibold text-on-surface">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-bold ${getColor(value)}`}>
            {unit === 'octaves' ? `${displayValue} ${unit}` : getLabel(value)}
          </span>
          <span className="text-xs text-on-surface-muted font-mono">
            {unit === 'octaves' ? `${Math.round(((value - min) / (max - min)) * 100)}%` : `${displayValue}${unit}`}
          </span>
        </div>
      </div>
      
      <p className="text-xs text-on-surface-muted mb-3 leading-relaxed">
        {description}
      </p>

      {/* Preset Buttons */}
      {presets && presets.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {presets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => onChange(preset.value)}
              className={`px-2 py-1 text-xs rounded font-medium transition-all ${
                Math.abs(value - preset.value) < 0.05
                  ? 'bg-primary text-white shadow-md scale-105'
                  : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
              }`}
            >
              {preset.icon && `${preset.icon} `}{preset.label}
            </button>
          ))}
        </div>
      )}
      
      <div className="flex items-center space-x-3">
        <span className="text-xs text-on-surface-muted font-medium whitespace-nowrap">{leftLabel}</span>
        <div className="flex-1 relative">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface-border rounded-lg appearance-none cursor-pointer slider accent-primary"
          />
          {/* Visual progress indicator */}
          <div 
            className="absolute top-0 h-2 bg-primary/30 rounded-l-lg pointer-events-none"
            style={{ width: `${((value - min) / (max - min)) * 100}%` }}
          />
        </div>
        <span className="text-xs text-on-surface-muted font-medium whitespace-nowrap">{rightLabel}</span>
      </div>
    </div>
  );
};

const ControlParametersCard: React.FC<ControlParametersCardProps> = ({
  preferences,
  onPreferencesChange,
  onClose
}) => {
  const [localPreferences, setLocalPreferences] = useState<UserPreferences>(preferences);

  const handleParameterChange = (
    category: keyof UserPreferences,
    parameter: string,
    value: number
  ) => {
    setLocalPreferences(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [parameter]: value
      }
    }));
  };

  const handleApply = () => {
    onPreferencesChange(localPreferences);
    onClose();
  };

  const handleReset = () => {
    setLocalPreferences(preferences);
  };

  const getLabel = (value: number): string => {
    if (value < 0.15) return 'Very Low';
    if (value < 0.35) return 'Low';
    if (value < 0.65) return 'Medium';
    if (value < 0.85) return 'High';
    return 'Very High';
  };

  const getColor = (value: number): string => {
    if (value < 0.25) return 'text-blue-400';
    if (value < 0.5) return 'text-green-400';
    if (value < 0.75) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getIcon = (category: string): string => {
    switch (category) {
      case 'harmonic': return '🎹';
      case 'melodic': return '🎵';
      case 'dynamics': return '🎚️';
      default: return '⚙️';
    }
  };

  const handleResetToDefaults = () => {
    const defaults: UserPreferences = {
      harmonic: {
        complexity: 0.5,
        jazzInfluence: 0.3,
        modalFlavor: 0.4,
        chromaticism: 0.3
      },
      melodic: {
        motivicDevelopment: 0.6,
        contourVariety: 0.5,
        rhythmicComplexity: 0.4,
        range: 2.0
      },
      dynamics: {
        expressiveness: 0.6,
        microTiming: 0.4,
        accentuation: 0.5
      }
    };
    setLocalPreferences(defaults);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-bkg border border-outline rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-primary">Control Parameters</h2>
          <button
            onClick={onClose}
            className="text-on-surface-muted hover:text-on-surface transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6 p-3 bg-primary/10 rounded-lg border border-primary/30">
          <p className="text-sm text-on-surface leading-relaxed">
            <span className="font-semibold text-primary">Fine-tune your AI music generation.</span> These controls adjust harmonic, melodic, and dynamic characteristics. Use preset buttons for quick settings or drag sliders for precise control. Changes apply immediately to your next generation.
          </p>
        </div>

        <div className="space-y-8">
          {/* Harmonic Parameters */}
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🎹</span>
              <h3 className="text-lg font-bold text-primary">Harmonic Parameters</h3>
            </div>
            <div className="space-y-3">
              <ParameterSlider
                label="Harmonic Complexity"
                description="Controls chord sophistication: simple triads (low) → extended jazz chords (high)"
                value={localPreferences.harmonic.complexity}
                onChange={(v) => handleParameterChange('harmonic', 'complexity', v)}
                leftLabel="Simple"
                rightLabel="Complex"
                presets={[
                  { label: 'Basic', value: 0.2, icon: '🎵' },
                  { label: 'Pop', value: 0.5, icon: '🎸' },
                  { label: 'Jazz', value: 0.8, icon: '🎺' }
                ]}
              />

              <ParameterSlider
                label="Jazz Influence"
                description="Add jazz harmony: 7ths, 9ths, 11ths, 13ths, and altered chords"
                value={localPreferences.harmonic.jazzInfluence}
                onChange={(v) => handleParameterChange('harmonic', 'jazzInfluence', v)}
                leftLabel="None"
                rightLabel="Heavy"
                presets={[
                  { label: 'Classical', value: 0.1, icon: '🎻' },
                  { label: 'Light', value: 0.4, icon: '🎹' },
                  { label: 'Full Jazz', value: 0.9, icon: '🎷' }
                ]}
              />

              <ParameterSlider
                label="Modal Interchange"
                description="Borrowing chords from parallel modes for color and variety"
                value={localPreferences.harmonic.modalFlavor}
                onChange={(v) => handleParameterChange('harmonic', 'modalFlavor', v)}
                leftLabel="Strict"
                rightLabel="Free"
                presets={[
                  { label: 'Diatonic', value: 0.1, icon: '📏' },
                  { label: 'Moderate', value: 0.5, icon: '🎨' },
                  { label: 'Exotic', value: 0.9, icon: '🌍' }
                ]}
              />

              <ParameterSlider
                label="Chromaticism"
                description="Use of chromatic passing tones, neighbor tones, and chromatic movement"
                value={localPreferences.harmonic.chromaticism}
                onChange={(v) => handleParameterChange('harmonic', 'chromaticism', v)}
                leftLabel="Diatonic"
                rightLabel="Chromatic"
                presets={[
                  { label: 'Clean', value: 0.2, icon: '⚪' },
                  { label: 'Spicy', value: 0.5, icon: '🌶️' },
                  { label: 'Intense', value: 0.8, icon: '🔥' }
                ]}
              />
            </div>
          </div>

          {/* Melodic Parameters */}
          <div className="p-4 bg-secondary/5 rounded-lg border border-secondary/20">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🎵</span>
              <h3 className="text-lg font-bold text-secondary">Melodic Parameters</h3>
            </div>
            <div className="space-y-3">
              <ParameterSlider
                label="Motivic Development"
                description="How melodies develop: free improvisation (low) → structured theme & variation (high)"
                value={localPreferences.melodic.motivicDevelopment}
                onChange={(v) => handleParameterChange('melodic', 'motivicDevelopment', v)}
                leftLabel="Improv"
                rightLabel="Thematic"
                presets={[
                  { label: 'Free', value: 0.2, icon: '🎲' },
                  { label: 'Balanced', value: 0.5, icon: '⚖️' },
                  { label: 'Classical', value: 0.9, icon: '🎼' }
                ]}
              />

              <ParameterSlider
                label="Contour Variety"
                description="Diversity of melodic shapes: smooth stepwise motion (low) → varied leaps & patterns (high)"
                value={localPreferences.melodic.contourVariety}
                onChange={(v) => handleParameterChange('melodic', 'contourVariety', v)}
                leftLabel="Linear"
                rightLabel="Varied"
                presets={[
                  { label: 'Smooth', value: 0.3, icon: '〰️' },
                  { label: 'Mixed', value: 0.6, icon: '📈' },
                  { label: 'Dramatic', value: 0.9, icon: '⚡' }
                ]}
              />

              <ParameterSlider
                label="Rhythmic Complexity"
                description="Level of syncopation and rhythmic sophistication: on-beat (low) → heavily syncopated (high)"
                value={localPreferences.melodic.rhythmicComplexity}
                onChange={(v) => handleParameterChange('melodic', 'rhythmicComplexity', v)}
                leftLabel="Simple"
                rightLabel="Complex"
                presets={[
                  { label: 'Straight', value: 0.2, icon: '📏' },
                  { label: 'Groovy', value: 0.5, icon: '🎶' },
                  { label: 'Funky', value: 0.8, icon: '🕺' }
                ]}
              />

              <ParameterSlider
                label="Melodic Range"
                description="Octave span of melodic material (1-3 octaves)"
                value={localPreferences.melodic.range}
                onChange={(v) => handleParameterChange('melodic', 'range', v)}
                min={1}
                max={3}
                step={0.1}
                leftLabel="Narrow"
                rightLabel="Wide"
                unit="octaves"
                presets={[
                  { label: '1 Oct', value: 1.5, icon: '🎤' },
                  { label: '2 Oct', value: 2.0, icon: '🎹' },
                  { label: '3 Oct', value: 2.8, icon: '🎻' }
                ]}
              />
            </div>
          </div>

          {/* Dynamic Parameters */}
          <div className="p-4 bg-yellow-500/5 rounded-lg border border-yellow-500/20">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🎚️</span>
              <h3 className="text-lg font-bold text-yellow-400">Dynamic & Performance</h3>
            </div>
            <div className="space-y-3">
              <ParameterSlider
                label="Expressiveness"
                description="Dynamic range and emotional intensity: flat/mechanical (low) → highly expressive (high)"
                value={localPreferences.dynamics.expressiveness}
                onChange={(v) => handleParameterChange('dynamics', 'expressiveness', v)}
                leftLabel="Subtle"
                rightLabel="Dramatic"
                presets={[
                  { label: 'Flat', value: 0.2, icon: '📱' },
                  { label: 'Natural', value: 0.6, icon: '🎭' },
                  { label: 'Intense', value: 0.9, icon: '🔥' }
                ]}
              />

              <ParameterSlider
                label="Micro-timing (Humanization)"
                description="Timing variation: perfectly quantized (low) → natural human feel (high)"
                value={localPreferences.dynamics.microTiming}
                onChange={(v) => handleParameterChange('dynamics', 'microTiming', v)}
                leftLabel="Grid"
                rightLabel="Human"
                presets={[
                  { label: 'Robotic', value: 0.1, icon: '🤖' },
                  { label: 'Groove', value: 0.5, icon: '🎵' },
                  { label: 'Live Feel', value: 0.8, icon: '🎸' }
                ]}
              />

              <ParameterSlider
                label="Accentuation"
                description="Strength of accents on important beats and notes"
                value={localPreferences.dynamics.accentuation}
                onChange={(v) => handleParameterChange('dynamics', 'accentuation', v)}
                leftLabel="Soft"
                rightLabel="Strong"
                presets={[
                  { label: 'Gentle', value: 0.3, icon: '🌙' },
                  { label: 'Medium', value: 0.5, icon: '⭐' },
                  { label: 'Punchy', value: 0.8, icon: '💥' }
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center mt-8 pt-6 border-t border-surface-border">
          <button
            onClick={handleResetToDefaults}
            className="flex items-center gap-2 px-4 py-2 text-on-surface-muted hover:text-on-surface hover:bg-surface/50 rounded-lg transition-all"
            title="Reset all parameters to default values"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset to Defaults
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2 text-on-surface-muted hover:text-on-surface hover:bg-surface/50 rounded-lg transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary/80 transition-all shadow-lg hover:shadow-xl"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Apply Changes
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--color-primary);
          cursor: pointer;
          border: 2px solid var(--color-surface);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--color-primary);
          cursor: pointer;
          border: 2px solid var(--color-surface);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
      `}</style>
    </div>
  );
};

export default ControlParametersCard;
