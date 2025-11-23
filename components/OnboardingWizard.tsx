import React, { useState } from 'react';
import type { ApiConfig } from '../types';

interface OnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (config: Partial<ApiConfig>) => void;
}

const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ isOpen, onClose, onComplete }) => {
  const [step, setStep] = useState(1);
  const [apiKey, setApiKey] = useState('');

  if (!isOpen) return null;

  const totalSteps = 4;

  const handleComplete = () => {
    onComplete({ apiKey });
    localStorage.setItem('aiMusicStudioOnboardingCompleted', 'true');
    onClose();
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">Welcome to AI Music Studio!</h2>
            <p className="text-on-surface">
              This powerful tool helps you analyze audio and generate new musical ideas using AI.
            </p>
            <div className="bg-surface-variant p-4 rounded-lg space-y-2">
              <h3 className="font-semibold text-on-surface">Key Features:</h3>
              <ul className="list-disc list-inside text-on-surface-muted space-y-1">
                <li>Upload and analyze audio files to understand their musical characteristics</li>
                <li>Generate new MIDI compositions based on your preferences</li>
                <li>Machine learning system that adapts to your taste</li>
                <li>Build a library of your sessions and creations</li>
              </ul>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">API Configuration</h2>
            <p className="text-on-surface">
              AI Music Studio uses Google Gemini AI to power its analysis and generation features.
            </p>
            <div className="bg-surface-variant p-4 rounded-lg space-y-3">
              <label className="block">
                <span className="text-on-surface font-medium">Gemini API Key:</span>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key..."
                  className="w-full mt-2 px-3 py-2 bg-surface border border-outline rounded text-on-surface"
                />
              </label>
              <p className="text-sm text-on-surface-muted">
                Don't have an API key?{' '}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Get one for free here
                </a>
              </p>
            </div>
            <p className="text-xs text-on-surface-muted">
              Your API key is stored locally in your browser and never sent to any third parties.
            </p>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">How It Works</h2>
            <div className="space-y-4">
              <div className="bg-surface-variant p-4 rounded-lg">
                <h3 className="font-semibold text-on-surface mb-2">1. Upload & Analyze</h3>
                <p className="text-on-surface-muted text-sm">
                  Upload audio or MIDI files to analyze their musical properties: BPM, key, mood, instruments, and more.
                </p>
              </div>
              <div className="bg-surface-variant p-4 rounded-lg">
                <h3 className="font-semibold text-on-surface mb-2">2. Generate Music</h3>
                <p className="text-on-surface-muted text-sm">
                  Use AI to generate new MIDI compositions based on analyzed music or custom prompts.
                </p>
              </div>
              <div className="bg-surface-variant p-4 rounded-lg">
                <h3 className="font-semibold text-on-surface mb-2">3. Provide Feedback</h3>
                <p className="text-on-surface-muted text-sm">
                  Like or dislike generations to train the AI to match your preferences over time.
                </p>
              </div>
              <div className="bg-surface-variant p-4 rounded-lg">
                <h3 className="font-semibold text-on-surface mb-2">4. Build Your Library</h3>
                <p className="text-on-surface-muted text-sm">
                  All your analyses and generations are saved in your session library for easy access.
                </p>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">You're All Set!</h2>
            <p className="text-on-surface">
              You're ready to start creating with AI Music Studio.
            </p>
            <div className="bg-surface-variant p-4 rounded-lg space-y-2">
              <h3 className="font-semibold text-on-surface">Quick Tips:</h3>
              <ul className="list-disc list-inside text-on-surface-muted space-y-1">
                <li>Use <kbd className="px-2 py-1 bg-surface rounded text-xs">Ctrl+K</kbd> to open the command palette</li>
                <li>Enable the Learning System to personalize AI generations</li>
                <li>Use bulk import to quickly analyze multiple files</li>
                <li>Export your data regularly to backup your preferences</li>
              </ul>
            </div>
            <p className="text-sm text-on-surface-muted">
              You can always access help and settings from the cards below.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Progress indicator */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-on-surface-muted">
                Step {step} of {totalSteps}
              </span>
              <button
                onClick={onClose}
                className="text-on-surface-muted hover:text-on-surface"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="w-full bg-surface-variant rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {/* Step content */}
          <div className="mb-6">{renderStep()}</div>

          {/* Navigation */}
          <div className="flex justify-between">
            <button
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
              className="px-4 py-2 bg-surface-variant text-on-surface-variant rounded hover:bg-surface-variant/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            {step < totalSteps ? (
              <button
                onClick={() => setStep(step + 1)}
                className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90 transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleComplete}
                className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90 transition-colors"
              >
                Get Started
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;
