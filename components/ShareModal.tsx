import React, { useState } from 'react';
import type { LibraryItem, LearnedPreferences } from '../types';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionData: {
    library: LibraryItem[];
    preferences: LearnedPreferences;
  };
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, sessionData }) => {
  const [shareUrl, setShareUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const generateShareLink = async () => {
    setIsGenerating(true);
    try {
      // Create shareable data package
      const shareData = {
        library: sessionData.library.slice(0, 10), // Limit to last 10 items
        preferences: sessionData.preferences,
        timestamp: new Date().toISOString(),
        version: '1.0',
      };

      // Convert to base64 for URL
      const encoded = btoa(JSON.stringify(shareData));
      const url = `${window.location.origin}?import=${encoded}`;
      setShareUrl(url);
    } catch (error) {
      console.error('Failed to generate share link:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    alert('Link copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-lg shadow-xl max-w-2xl w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-primary">Share Session</h2>
          <button onClick={onClose} className="text-on-surface-muted hover:text-on-surface">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-on-surface-muted">
            Share your session with others. This includes your last 10 library items and learned preferences.
          </p>

          {!shareUrl ? (
            <button
              onClick={generateShareLink}
              disabled={isGenerating}
              className="w-full px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90 disabled:opacity-50"
            >
              {isGenerating ? 'Generating...' : 'Generate Share Link'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-bkg rounded border border-outline">
                <code className="text-sm break-all text-on-surface">{shareUrl}</code>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyToClipboard}
                  className="flex-1 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90"
                >
                  Copy Link
                </button>
                <button
                  onClick={() => setShareUrl('')}
                  className="px-4 py-2 bg-surface-variant text-on-surface-variant rounded hover:bg-surface-variant/90"
                >
                  Generate New
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 p-3 bg-surface-variant rounded">
            <p className="text-sm text-on-surface-muted">
              <strong>Note:</strong> The share link contains your data encoded in the URL. Keep it private if your session contains sensitive information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
