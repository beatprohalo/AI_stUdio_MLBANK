import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLearningSystem } from '../hooks/useLearningSystem';
import type { FeedbackAction, SnippetAnalysisResult, MidiGenerationResult, ExtractedPattern } from '../types';

interface LearningSystemContextType {
  isEnabled: boolean;
  confidence: number;
  sampleCount: number;
  preferences: Record<string, number>;
  toggleLearning: () => void;
  resetLearning: () => void;
  handleFeedback: (description: string, action: FeedbackAction) => void;
  learnFromSnippetAnalysis: (analysis: SnippetAnalysisResult) => void;
  learnFromMidiPattern: (result: MidiGenerationResult, action: 'like' | 'dislike') => void;
  handleBulkFeedback: (descriptions: string[], action: FeedbackAction) => void;
  learnFromExtractedPatterns: (patterns: ExtractedPattern[]) => void;
}

const LearningSystemContext = createContext<LearningSystemContextType | undefined>(undefined);

export const LearningSystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const learningSystem = useLearningSystem();

  return (
    <LearningSystemContext.Provider value={learningSystem}>
      {children}
    </LearningSystemContext.Provider>
  );
};

export const useLearningSystemContext = () => {
  const context = useContext(LearningSystemContext);
  if (!context) {
    throw new Error('useLearningSystemContext must be used within a LearningSystemProvider');
  }
  return context;
};
