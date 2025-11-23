import React, { useState } from 'react';
import { audioPreviewService } from '../services/audioPreviewService';
import type { MidiGenerationResult } from '../types';
import { Spinner } from './LoadingStates';

interface AudioPreviewPlayerProps {
  result: MidiGenerationResult;
  className?: string;
}

export const AudioPreviewPlayer: React.FC<AudioPreviewPlayerProps> = ({ result, className = '' }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handlePlay = async () => {
    try {
      setIsLoading(true);
      await audioPreviewService.playMidi(result);
      setIsPlaying(true);
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to play audio:', error);
      setIsLoading(false);
    }
  };

  const handleStop = () => {
    audioPreviewService.stop();
    setIsPlaying(false);
  };

  const handleExportWav = async () => {
    try {
      setIsLoading(true);
      const blob = await audioPreviewService.exportToWav(result);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${result.description.substring(0, 50).replace(/[^a-z0-9]/gi, '_')}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to export WAV:', error);
      setIsLoading(false);
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {isLoading ? (
        <Spinner size="sm" />
      ) : (
        <>
          {!isPlaying ? (
            <button
              onClick={handlePlay}
              className="p-2 bg-primary text-on-primary rounded-full hover:bg-primary/90 transition-colors"
              title="Play preview"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
              </svg>
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="p-2 bg-error text-on-error rounded-full hover:bg-error/90 transition-colors"
              title="Stop"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
              </svg>
            </button>
          )}
          <button
            onClick={handleExportWav}
            disabled={isLoading}
            className="p-2 bg-surface-variant text-on-surface-variant rounded hover:bg-surface-variant/90 transition-colors disabled:opacity-50"
            title="Export as WAV"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
};
