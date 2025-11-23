import React, { useState, useCallback } from 'react';
import { analyzeAudioFile } from '../services/geminiService';
import { analyzeMidiFile } from '../services/midiAnalysisService';
import type { AnalysisResult, ApiConfig } from '../types';
import { LoadingSpinner, UploadIcon } from './icons';
import AnalysisCharts from './AnalysisCharts';

interface FileUploadCardProps {
  onAnalysisComplete: (result: AnalysisResult, fileName: string) => void;
  onMidiLearning?: (description: string) => void;
  analysisResult: AnalysisResult | null;
  apiConfig: ApiConfig;
}

const FileUploadCard: React.FC<FileUploadCardProps> = ({ onAnalysisComplete, onMidiLearning, analysisResult, apiConfig }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setFile(event.target.files[0]);
    }
  };

  const handleAnalyze = useCallback(async () => {
    if (!file) {
      setError('Please select a file first.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const isMidiFile = file.name.toLowerCase().endsWith('.mid') || file.name.toLowerCase().endsWith('.midi');
      
      if (isMidiFile) {
        console.log('Processing MIDI file:', file.name);
        // Handle MIDI file analysis and learning
        const midiResult = await analyzeMidiFile(file, apiConfig);
        console.log('MIDI analysis result:', midiResult);
        
        // **CRITICAL: Store actual melodic patterns from uploaded file**
        if (midiResult.melodicIntervals && midiResult.melodicIntervals.length > 0) {
          console.log(`🎓 Learned ${midiResult.melodicIntervals.length} melodic intervals from ${file.name}`);
          console.log('   Sample intervals:', midiResult.melodicIntervals.slice(0, 10));
          
          // Store in localStorage so it persists
          const existingIntervals = localStorage.getItem('aiMusicStudioMelodicIntervals');
          const intervalsArray = existingIntervals ? JSON.parse(existingIntervals) : [];
          intervalsArray.push(...midiResult.melodicIntervals);
          // Keep only last 200 intervals to avoid bloat
          const trimmedIntervals = intervalsArray.slice(-200);
          localStorage.setItem('aiMusicStudioMelodicIntervals', JSON.stringify(trimmedIntervals));
        }
        
        // Store rhythmic patterns
        if (midiResult.rhythmicPattern && midiResult.rhythmicPattern.length > 0) {
          console.log(`🥁 Learned ${midiResult.rhythmicPattern.length} rhythmic values from ${file.name}`);
          const existingRhythms = localStorage.getItem('aiMusicStudioRhythmicPatterns');
          const rhythmsArray = existingRhythms ? JSON.parse(existingRhythms) : [];
          rhythmsArray.push(...midiResult.rhythmicPattern);
          const trimmedRhythms = rhythmsArray.slice(-100);
          localStorage.setItem('aiMusicStudioRhythmicPatterns', JSON.stringify(trimmedRhythms));
        }
        
        // Store note range
        if (midiResult.noteRange) {
          console.log(`🎹 Learned note range: ${midiResult.noteRange.min}-${midiResult.noteRange.max}`);
          localStorage.setItem('aiMusicStudioNoteRange', JSON.stringify(midiResult.noteRange));
        }
        
        // Store average notes per bar
        if (midiResult.avgNotesPerBar) {
          console.log(`📊 Learned note density: ${midiResult.avgNotesPerBar.toFixed(1)} notes/bar`);
          localStorage.setItem('aiMusicStudioNoteDensity', JSON.stringify(midiResult.avgNotesPerBar));
        }
        
        // Trigger learning from MIDI description
        if (onMidiLearning) {
          console.log('Triggering MIDI learning with description:', midiResult.description);
          onMidiLearning(midiResult.description);
          setSuccessMessage(`MIDI file analyzed! Learned ${midiResult.melodicIntervals?.length || 0} melodic patterns.`);
          setTimeout(() => setSuccessMessage(null), 3000);
        }
        
        // Convert MIDI analysis to AnalysisResult format for display
        const analysisResult: AnalysisResult = {
          bpm: midiResult.bpm,
          key: midiResult.key,
          mood: midiResult.mood,
          genre: midiResult.genre,
          chords: midiResult.chordProgression || [], // NOW DISPLAYS CHORD PROGRESSION!
          instruments: midiResult.instruments,
          tempoCategory: midiResult.bpm > 140 ? 'Fast' : midiResult.bpm > 120 ? 'Moderate' : 'Slow',
          loudness: -12, // Default for MIDI
          fingerprint: `midi-${Date.now()}` // Simple fingerprint for MIDI files
        };
        
        console.log('📊 MIDI Analysis Complete:');
        console.log(`   - Chord Progression: ${midiResult.chordProgression?.join(' → ') || 'None detected'}`);
        console.log(`   - Melodic Intervals: ${midiResult.melodicIntervals?.length || 0} intervals`);
        console.log(`   - Rhythmic Pattern: ${midiResult.rhythmicPattern?.length || 0} rhythm values`);
        console.log(`   - Note Range: ${midiResult.noteRange?.min}-${midiResult.noteRange?.max || 'Unknown'}`);
        
        onAnalysisComplete(analysisResult, file.name);
      } else {
        // Handle audio file analysis
        const result = await analyzeAudioFile(file.name, apiConfig);
        onAnalysisComplete(result, file.name);
      }
    } catch (err) {
      setError('Failed to analyze file. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [file, onAnalysisComplete, onMidiLearning, apiConfig]);

  return (
    <div className="bg-surface border border-surface-border rounded-lg p-6 mb-6 shadow-lg">
      <h2 className="text-xl font-bold text-secondary mb-4">1. Upload & Analyze Audio/MIDI</h2>
      <div className="flex items-center space-x-4">
        <label className="flex-1 block">
          <span className="sr-only">Choose file</span>
          <input type="file" onChange={handleFileChange} accept="audio/*,.mid,.midi"
            className="block w-full text-sm text-on-surface-muted
              file:mr-4 file:py-2 file:px-4
              file:rounded-full file:border-0
              file:text-sm file:font-semibold
              file:bg-primary/20 file:text-primary
              hover:file:bg-primary/30"
          />
        </label>
        <button
          onClick={handleAnalyze}
          disabled={isLoading || !file}
          className="flex items-center justify-center px-4 py-2 bg-primary text-bkg font-bold rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          {isLoading ? <LoadingSpinner /> : <UploadIcon />}
          <span>{isLoading ? 'Analyzing...' : 'Analyze'}</span>
        </button>
      </div>

      {error && <div className="mt-4 text-red-400">{error}</div>}
      
      {successMessage && (
        <div className="mt-4 text-center text-green-400 font-semibold transition-opacity duration-300">
          {successMessage}
        </div>
      )}

      {analysisResult && (
        <div className="mt-6">
          <h3 className="font-semibold text-on-surface mb-4 text-lg">Analysis Dashboard:</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-bkg/50 p-3 rounded text-center"><strong className="block text-secondary">Key</strong> {analysisResult.key}</div>
              <div className="bg-bkg/50 p-3 rounded text-center"><strong className="block text-secondary">Genre</strong> {analysisResult.genre}</div>
              <div className="bg-bkg/50 p-3 rounded text-center"><strong className="block text-secondary">Tempo Category</strong> {analysisResult.tempoCategory}</div>
              <div className="bg-bkg/50 p-3 rounded text-center col-span-1 md:col-span-3"><strong className="block text-secondary">Mood</strong> {analysisResult.mood}</div>
              <div className="bg-bkg/50 p-3 rounded col-span-1 md:col-span-3">
                <strong className="block text-secondary mb-2 text-center">Chord Progression</strong>
                <div className="flex justify-center items-center gap-2 flex-wrap">
                    {analysisResult.chords.map((chord, index) => (
                        <span key={index} className="px-3 py-1 bg-surface rounded-full text-sm font-mono text-on-surface">{chord}</span>
                    ))}
                </div>
              </div>
          </div>
          
          <AnalysisCharts analysisData={analysisResult} />

        </div>
      )}
    </div>
  );
};

export default FileUploadCard;