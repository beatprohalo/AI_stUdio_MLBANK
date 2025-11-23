import React, { useState, useEffect, useCallback } from 'react';
import AppWithProvider from './App';
import OnboardingWizard from './components/OnboardingWizard';
import { CommandPalette } from './components/CommandPalette';
import { ThemeToggle } from './components/ThemeToggle';
import { useKeyboardShortcuts, type KeyboardShortcut } from './hooks/useKeyboardShortcuts';
import { useToast } from './contexts/ToastContext';
import type { ApiConfig } from './types';

export const EnhancedApp: React.FC = () => {
  const [showOnboarding, setShowOnboarding] = useState(() => {
    const completed = localStorage.getItem('aiMusicStudioOnboardingCompleted');
    const hasApiKey = localStorage.getItem('aiMusicStudioApiKey');
    return !completed && !hasApiKey;
  });
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const { showToast } = useToast();

  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'k',
      ctrl: true,
      description: 'Open Command Palette',
      action: () => setShowCommandPalette(true),
    },
    {
      key: 'h',
      ctrl: true,
      description: 'Show Help / Onboarding',
      action: () => setShowOnboarding(true),
    },
    {
      key: '/',
      ctrl: true,
      description: 'Focus Search',
      action: () => {
        const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
        searchInput?.focus();
      },
    },
  ];

  useKeyboardShortcuts(shortcuts, true);

  // Close command palette with Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const handleOnboardingComplete = useCallback((config: Partial<ApiConfig>) => {
    if (config.apiKey) {
      localStorage.setItem('aiMusicStudioApiKey', config.apiKey);
      showToast('API key configured successfully!', 'success');
    }
    setShowOnboarding(false);
  }, [showToast]);

  return (
    <>
      {/* Theme toggle in header */}
      <div className="fixed top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      {/* Main App */}
      <AppWithProvider />

      {/* Onboarding */}
      <OnboardingWizard
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onComplete={handleOnboardingComplete}
      />

      {/* Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        shortcuts={shortcuts}
      />
    </>
  );
};
