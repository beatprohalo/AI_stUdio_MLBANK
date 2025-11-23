import React, { useState } from 'react';
import type { MidiGenerationResult, ApiConfig } from '../types';
import { Spinner, ProgressBar } from './LoadingStates';

interface BatchGenerationProps {
  basePrompt: string;
  onGenerate: (prompt: string) => Promise<MidiGenerationResult>;
  apiConfig: ApiConfig;
}

interface BatchResult {
  id: string;
  prompt: string;
  result?: MidiGenerationResult;
  error?: string;
  status: 'pending' | 'processing' | 'complete' | 'error';
}

export const BatchGeneration: React.FC<BatchGenerationProps> = ({
  basePrompt,
  onGenerate,
  apiConfig,
}) => {
  const [variations, setVariations] = useState<string[]>(['']);
  const [batchSize, setBatchSize] = useState(3);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const variationPrompts = [
    'more upbeat and energetic',
    'slower and more contemplative',
    'with jazzy harmonies',
    'minimalist and sparse',
    'rich and orchestral',
    'with syncopated rhythms',
    'ambient and atmospheric',
    'with complex counterpoint',
  ];

  const generateBatch = async () => {
    setIsGenerating(true);
    setProgress(0);

    // Create batch prompts
    const prompts = [];
    for (let i = 0; i < batchSize; i++) {
      const variation = variationPrompts[i % variationPrompts.length];
      prompts.push(`${basePrompt}, ${variation}`);
    }

    const batchResults: BatchResult[] = prompts.map((prompt, index) => ({
      id: `batch-${Date.now()}-${index}`,
      prompt,
      status: 'pending' as const,
    }));

    setResults(batchResults);

    // Process batch sequentially to avoid rate limits
    for (let i = 0; i < prompts.length; i++) {
      const resultId = batchResults[i].id;
      
      // Update status to processing
      setResults((prev) =>
        prev.map((r) => (r.id === resultId ? { ...r, status: 'processing' as const } : r))
      );

      try {
        const result = await onGenerate(prompts[i]);
        
        // Update with result
        setResults((prev) =>
          prev.map((r) =>
            r.id === resultId ? { ...r, result, status: 'complete' as const } : r
          )
        );
      } catch (error) {
        // Update with error
        setResults((prev) =>
          prev.map((r) =>
            r.id === resultId
              ? {
                  ...r,
                  error: error instanceof Error ? error.message : 'Unknown error',
                  status: 'error' as const,
                }
              : r
          )
        );
      }

      setProgress(((i + 1) / prompts.length) * 100);
    }

    setIsGenerating(false);
  };

  return (
    <div className="bg-surface border border-outline rounded-lg p-6">
      <h3 className="text-lg font-semibold text-on-surface mb-4">Batch Generation</h3>

      <div className="space-y-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-on-surface mb-2">
            Number of Variations
          </label>
          <input
            type="number"
            min="1"
            max="10"
            value={batchSize}
            onChange={(e) => setBatchSize(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
            disabled={isGenerating}
            className="w-full px-3 py-2 bg-bkg border border-outline rounded text-on-surface disabled:opacity-50"
          />
        </div>

        <button
          onClick={generateBatch}
          disabled={isGenerating || !basePrompt}
          className="w-full px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? 'Generating Batch...' : `Generate ${batchSize} Variations`}
        </button>

        {isGenerating && <ProgressBar progress={progress} label="Generating variations..." />}
      </div>

      {results.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium text-on-surface">Results</h4>
          {results.map((result) => (
            <div key={result.id} className="border border-outline rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="text-sm text-on-surface-muted">{result.prompt}</div>
                </div>
                <div className="ml-2">
                  {result.status === 'pending' && (
                    <span className="text-xs px-2 py-1 bg-surface-variant text-on-surface-variant rounded">
                      Pending
                    </span>
                  )}
                  {result.status === 'processing' && (
                    <Spinner size="sm" />
                  )}
                  {result.status === 'complete' && (
                    <span className="text-xs px-2 py-1 bg-green-500 text-white rounded">
                      Complete
                    </span>
                  )}
                  {result.status === 'error' && (
                    <span className="text-xs px-2 py-1 bg-error text-on-error rounded">
                      Error
                    </span>
                  )}
                </div>
              </div>

              {result.error && (
                <div className="text-sm text-error mt-2">{result.error}</div>
              )}

              {result.result && (
                <div className="mt-2 pt-2 border-t border-outline">
                  <div className="text-xs space-y-1 text-on-surface-muted">
                    <div>Tracks: {result.result.tracks.length}</div>
                    <div>
                      Notes: {result.result.tracks.reduce((acc, t) => acc + t.notes.length, 0)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
