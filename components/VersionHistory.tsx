import React, { useState } from 'react';
import type { MidiGenerationResult } from '../types';

interface GenerationVersion {
  id: string;
  timestamp: Date;
  result: MidiGenerationResult;
  prompt: string;
  parentId?: string;
}

interface VersionHistoryProps {
  versions: GenerationVersion[];
  currentVersionId: string;
  onSelectVersion: (versionId: string) => void;
  onCompareVersions: (version1Id: string, version2Id: string) => void;
}

export const VersionHistory: React.FC<VersionHistoryProps> = ({
  versions,
  currentVersionId,
  onSelectVersion,
  onCompareVersions,
}) => {
  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  const handleVersionClick = (versionId: string) => {
    if (compareMode) {
      if (selectedForCompare.includes(versionId)) {
        setSelectedForCompare(selectedForCompare.filter((id) => id !== versionId));
      } else if (selectedForCompare.length < 2) {
        setSelectedForCompare([...selectedForCompare, versionId]);
      }
    } else {
      onSelectVersion(versionId);
    }
  };

  const handleCompare = () => {
    if (selectedForCompare.length === 2) {
      onCompareVersions(selectedForCompare[0], selectedForCompare[1]);
      setCompareMode(false);
      setSelectedForCompare([]);
    }
  };

  return (
    <div className="bg-surface border border-outline rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-on-surface">Version History</h3>
        <button
          onClick={() => {
            setCompareMode(!compareMode);
            setSelectedForCompare([]);
          }}
          className="px-3 py-1 bg-primary text-on-primary rounded text-sm hover:bg-primary/90"
        >
          {compareMode ? 'Cancel Compare' : 'Compare Versions'}
        </button>
      </div>

      {compareMode && (
        <div className="mb-3 p-2 bg-surface-variant rounded text-sm text-on-surface-muted">
          Select 2 versions to compare ({selectedForCompare.length}/2 selected)
        </div>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {versions.map((version) => (
          <button
            key={version.id}
            onClick={() => handleVersionClick(version.id)}
            className={`w-full text-left p-3 rounded border transition-colors ${
              version.id === currentVersionId
                ? 'border-primary bg-primary/10'
                : selectedForCompare.includes(version.id)
                ? 'border-secondary bg-secondary/10'
                : 'border-outline hover:bg-surface-variant'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="text-sm font-medium text-on-surface">
                  {version.result.description.substring(0, 50)}...
                </div>
                <div className="text-xs text-on-surface-muted mt-1">
                  {version.timestamp.toLocaleString()}
                </div>
                {version.parentId && (
                  <div className="text-xs text-on-surface-muted mt-1">
                    ↳ Variation of previous version
                  </div>
                )}
              </div>
              {version.id === currentVersionId && (
                <span className="text-xs px-2 py-1 bg-primary text-on-primary rounded">
                  Current
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {compareMode && selectedForCompare.length === 2 && (
        <button
          onClick={handleCompare}
          className="w-full mt-3 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary/90"
        >
          Compare Selected Versions
        </button>
      )}
    </div>
  );
};
