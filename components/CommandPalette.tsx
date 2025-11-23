import React, { useState } from 'react';
import { formatShortcut, type KeyboardShortcut } from '../hooks/useKeyboardShortcuts';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  shortcuts: KeyboardShortcut[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, shortcuts }) => {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const filteredShortcuts = shortcuts.filter(
    (shortcut) =>
      shortcut.description.toLowerCase().includes(search.toLowerCase()) ||
      shortcut.key.toLowerCase().includes(search.toLowerCase())
  );

  const handleExecute = (action: () => void) => {
    action();
    onClose();
    setSearch('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-20">
      <div className="bg-surface rounded-lg shadow-xl max-w-2xl w-full mx-4 overflow-hidden">
        <div className="p-4 border-b border-outline">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search commands..."
            autoFocus
            className="w-full px-4 py-3 bg-bkg border border-outline rounded text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="max-h-96 overflow-y-auto">
          {filteredShortcuts.length === 0 ? (
            <div className="p-8 text-center text-on-surface-muted">
              No commands found matching "{search}"
            </div>
          ) : (
            <div>
              {filteredShortcuts.map((shortcut, index) => (
                <button
                  key={index}
                  onClick={() => handleExecute(shortcut.action)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-surface-variant transition-colors text-left"
                >
                  <span className="text-on-surface">{shortcut.description}</span>
                  <kbd className="px-2 py-1 bg-bkg border border-outline rounded text-xs text-on-surface-muted">
                    {formatShortcut(shortcut)}
                  </kbd>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="p-2 border-t border-outline bg-surface-variant">
          <p className="text-xs text-on-surface-muted text-center">
            Press <kbd className="px-1 bg-bkg rounded">Esc</kbd> to close
          </p>
        </div>
      </div>
    </div>
  );
};
