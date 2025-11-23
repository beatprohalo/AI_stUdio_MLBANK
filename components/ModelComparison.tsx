import React, { useState } from 'react';
import type { MidiGenerationResult, ApiConfig, GeminiModel } from '../types';
import { Spinner } from './LoadingStates';

interface ModelComparisonProps {
  prompt: string;
  onGenerate: (model: GeminiModel) => Promise<MidiGenerationResult>;
  apiConfig: ApiConfig;
}

interface ComparisonResult {
  model: GeminiModel;
  result?: MidiGenerationResult;
  error?: string;
  duration: number;
}

export const ModelComparison: React.FC<ModelComparisonProps> = ({
  prompt,
  onGenerate,
  apiConfig,
}) => {
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [isComparing, setIsComparing] = useState(false);

  const models: GeminiModel[] = [
    'gemini-2.0-flash-exp' as GeminiModel,
    'gemini-1.5-pro' as GeminiModel,
    'gemini-1.5-flash' as GeminiModel,
  ];

  const compareModels = async () => {
    setIsComparing(true);
    setResults([]);

    const comparisonPromises = models.map(async (model) => {
      const startTime = performance.now();
      try {
        const result = await onGenerate(model);
        const duration = performance.now() - startTime;
        return { model, result, duration };
      } catch (error) {
        const duration = performance.now() - startTime;
        return {
          model,
          error: error instanceof Error ? error.message : 'Unknown error',
          duration,
        };
      }
    });

    const comparisonResults = await Promise.all(comparisonPromises);
    setResults(comparisonResults);
    setIsComparing(false);
  };

  return (
    <div className="bg-surface border border-outline rounded-lg p-6">
      <h3 className="text-lg font-semibold text-on-surface mb-4">Model Comparison</h3>
      
      <div className="mb-4">
        <p className="text-sm text-on-surface-muted mb-2">
          Compare outputs from different AI models using the same prompt.
        </p>
        <button
          onClick={compareModels}
          disabled={isComparing || !prompt}
          className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isComparing ? 'Comparing Models...' : 'Compare All Models'}
        </button>
      </div>

      {isComparing && (
        <div className="flex items-center justify-center py-8">
          <Spinner size="lg" />
        </div>
      )}

      {results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {results.map((result) => (
            <div key={result.model} className="border border-outline rounded-lg p-4">
              <div className="mb-3">
                <h4 className="font-semibold text-on-surface">{result.model}</h4>
                <div className="text-xs text-on-surface-muted mt-1">
                  {result.duration.toFixed(0)}ms
                </div>
              </div>

              {result.error ? (
                <div className="text-sm text-error">{result.error}</div>
              ) : result.result ? (
                <div className="space-y-2">
                  <div className="text-sm text-on-surface-muted">
                    {result.result.description.substring(0, 100)}...
                  </div>
                  <div className="text-xs space-y-1">
                    <div>Tracks: {result.result.tracks.length}</div>
                    <div>
                      Notes: {result.result.tracks.reduce((acc, t) => acc + t.notes.length, 0)}
                    </div>
                    {result.result.bpm && <div>BPM: {result.result.bpm}</div>}
                  </div>
                  <button className="w-full mt-2 px-3 py-1 text-sm bg-surface-variant text-on-surface-variant rounded hover:bg-surface-variant/90">
                    Preview
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
