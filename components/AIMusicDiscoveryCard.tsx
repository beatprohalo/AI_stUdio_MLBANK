/**
 * AI Music Discovery & Generation Card
 * Main UI component for the discovery and generation system
 */

import React, { useState, useCallback } from 'react';
import { Music, Wand2, Download, Play, RefreshCw, Settings, Sparkles } from 'lucide-react';
import { 
  musicGenerationWorkflow, 
  MusicGenerationWorkflow,
  WorkflowResult, 
  WorkflowProgress,
  WorkflowOptions 
} from '../services/musicGenerationWorkflow';
import { MusicalElement } from '../services/musicAnalysis';

export const AIMusicDiscoveryCard: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<WorkflowProgress | null>(null);
  const [result, setResult] = useState<WorkflowResult | null>(null);
  const [options, setOptions] = useState<WorkflowOptions>({
    userGoal: 'catchy',
    targetBPM: 120,
    targetKey: 'C major',
    targetDuration: 32,
    optimizeForCatchiness: true,
  });

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setResult(null);
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setProgress(null);
    setResult(null);

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const workflow = new MusicGenerationWorkflow((p) => setProgress(p));
      
      const generationResult = await workflow.execute(arrayBuffer, options);
      setResult(generationResult);
    } catch (error) {
      console.error('Generation error:', error);
      alert(`Generation failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  }, [selectedFile, options]);

  const handleRegenerate = useCallback(async () => {
    if (!result) return;

    setIsProcessing(true);
    setProgress(null);

    try {
      const workflow = new MusicGenerationWorkflow((p) => setProgress(p));
      const newResult = await workflow.regenerate(result, options);
      setResult(newResult);
    } catch (error) {
      console.error('Regeneration error:', error);
      alert(`Regeneration failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  }, [result, options]);

  const handleDownload = useCallback(() => {
    if (!result) return;

    // Export MIDI
    const arrayBuffer = result.midi.toArray();
    const blob = new Blob([arrayBuffer], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-generated-music.mid';
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            AI Music Discovery & Generation
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Discover patterns and generate catchy arrangements with AI
          </p>
        </div>
      </div>

      {/* File Upload */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Upload MIDI File
        </label>
        <div className="relative">
          <input
            type="file"
            accept=".mid,.midi"
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer bg-gray-50 dark:bg-gray-700 focus:outline-none"
          />
        </div>
        {selectedFile && (
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Selected: {selectedFile.name}
          </p>
        )}
      </div>

      {/* Options */}
      <div className="mb-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Creative Goal
          </label>
          <select
            value={options.userGoal}
            onChange={(e) => setOptions({ ...options, userGoal: e.target.value as any })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="catchy">Catchy & Memorable</option>
            <option value="emotional">Emotional & Moving</option>
            <option value="energetic">Energetic & Uplifting</option>
            <option value="chill">Chill & Relaxing</option>
            <option value="aggressive">Aggressive & Intense</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              BPM
            </label>
            <input
              type="number"
              value={options.targetBPM}
              onChange={(e) => setOptions({ ...options, targetBPM: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              min={60}
              max={200}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Duration (bars)
            </label>
            <input
              type="number"
              value={options.targetDuration}
              onChange={(e) => setOptions({ ...options, targetDuration: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              min={8}
              max={128}
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.optimizeForCatchiness}
              onChange={(e) => setOptions({ ...options, optimizeForCatchiness: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Optimize for catchiness (recommended)
            </span>
          </label>
        </div>
      </div>

      {/* Progress */}
      {progress && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {progress.message}
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {progress.progress}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress.progress}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Phase: {progress.phase}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={handleGenerate}
          disabled={!selectedFile || isProcessing}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <Wand2 className="w-5 h-5" />
          {isProcessing ? 'Generating...' : 'Generate'}
        </button>

        {result && (
          <>
            <button
              onClick={handleRegenerate}
              disabled={isProcessing}
              className="px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 transition-all"
            >
              <RefreshCw className="w-5 h-5" />
            </button>

            <button
              onClick={handleDownload}
              className="px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
            >
              <Download className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-6">
          {/* Discovered Elements */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Discovered Elements ({result.discoveredElements.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.discoveredElements.slice(0, 4).map((element, index) => (
                <DiscoveredElementCard key={element.id} element={element} rank={index + 1} />
              ))}
            </div>
          </div>

          {/* Catchiness Scores */}
          {result.catchinessScores && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Catchiness Analysis
              </h3>
              <CatchinessScoreDisplay scores={result.catchinessScores} />
            </div>
          )}

          {/* Quality Check */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Quality Check
            </h3>
            <QualityCheckDisplay check={result.qualityCheck} />
          </div>

          {/* Optimization Suggestions */}
          {result.optimizationSuggestions && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Optimization Suggestions
              </h3>
              <OptimizationSuggestionsDisplay suggestions={result.optimizationSuggestions} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const DiscoveredElementCard: React.FC<{ element: MusicalElement; rank: number }> = ({
  element,
  rank,
}) => {
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'melody': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'chords': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'bass': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'rhythm': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-purple-300 dark:hover:border-purple-600 transition-all">
      <div className="flex items-center justify-between mb-2">
        <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(element.type)}`}>
          {element.type.toUpperCase()}
        </span>
        <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
          #{rank}
        </span>
      </div>
      
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600 dark:text-gray-400">Hook Score:</span>
          <span className="font-semibold text-gray-900 dark:text-white">
            {element.scores.hookPotential.toFixed(1)}/10
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600 dark:text-gray-400">Overall:</span>
          <span className="font-semibold text-gray-900 dark:text-white">
            {element.scores.overall.toFixed(0)}/100
          </span>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          {element.metadata.key} • {element.metadata.bpm} BPM
        </div>
      </div>
    </div>
  );
};

const CatchinessScoreDisplay: React.FC<{ scores: any }> = ({ scores }) => {
  const scoreItems = [
    { label: 'Repetition', value: scores.repetitionScore, color: 'blue' },
    { label: 'Surprise', value: scores.surpriseScore, color: 'purple' },
    { label: 'Memorability', value: scores.memorabilityScore, color: 'pink' },
    { label: 'Rhythm', value: scores.rhythmicCohesion, color: 'green' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {scoreItems.map((item) => (
        <div key={item.label} className="text-center">
          <div className={`w-20 h-20 mx-auto rounded-full border-4 border-${item.color}-500 flex items-center justify-center`}>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {item.value.toFixed(0)}
            </span>
          </div>
          <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            {item.label}
          </p>
        </div>
      ))}
      <div className="col-span-2 md:col-span-4 mt-4">
        <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">Overall Catchiness</p>
          <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">
            {scores.overallCatchiness.toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  );
};

const QualityCheckDisplay: React.FC<{ check: any }> = ({ check }) => {
  return (
    <div className={`p-4 rounded-lg border-2 ${check.passed ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'}`}>
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${check.passed ? 'bg-green-500' : 'bg-yellow-500'}`}>
          {check.passed ? '✓' : '!'}
        </div>
        <span className="font-semibold text-gray-900 dark:text-white">
          {check.passed ? 'Quality Check Passed' : 'Quality Check - Suggestions Available'}
        </span>
      </div>
      
      {check.suggestions.length > 0 && (
        <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
          {check.suggestions.map((suggestion: string, index: number) => (
            <li key={index} className="flex items-start gap-2">
              <span className="text-yellow-600 dark:text-yellow-400">→</span>
              {suggestion}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const OptimizationSuggestionsDisplay: React.FC<{ suggestions: any }> = ({ suggestions }) => {
  const allSuggestions = [
    ...suggestions.addRepetition,
    ...suggestions.addSurprise,
    ...suggestions.improveRhythm,
    ...suggestions.enhanceMemorability,
  ];

  if (allSuggestions.length === 0) {
    return (
      <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
        <p className="text-green-700 dark:text-green-300 font-medium">
          ✨ No optimization suggestions - arrangement is already great!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {allSuggestions.map((suggestion: string, index: number) => (
        <div key={index} className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm text-gray-700 dark:text-gray-300">
          <span className="text-blue-600 dark:text-blue-400 font-medium">💡</span> {suggestion}
        </div>
      ))}
    </div>
  );
};

export default AIMusicDiscoveryCard;
