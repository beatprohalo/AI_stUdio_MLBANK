/**
 * Musical Element Viewer
 * Detailed visualization of discovered musical elements
 */

import React, { useState } from 'react';
import { MusicalElement } from '../services/musicAnalysis';

export const ElementViewerCard: React.FC<{ elements: MusicalElement[] }> = ({ elements }) => {
  const [selectedElement, setSelectedElement] = useState<MusicalElement | null>(
    elements[0] || null
  );

  if (elements.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center text-gray-500">
        No elements discovered yet
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
        Element Analysis
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Element List */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Discovered Elements
          </h3>
          {elements.map((element, index) => (
            <button
              key={element.id}
              onClick={() => setSelectedElement(element)}
              className={`w-full text-left p-3 rounded-lg transition-all ${
                selectedElement?.id === element.id
                  ? 'bg-purple-100 dark:bg-purple-900/30 border-2 border-purple-500'
                  : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-900 dark:text-white">
                  {element.type.charAt(0).toUpperCase() + element.type.slice(1)}
                </span>
                <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                  #{index + 1}
                </span>
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Score: {element.scores.overall.toFixed(0)}/100
              </div>
            </button>
          ))}
        </div>

        {/* Element Details */}
        {selectedElement && (
          <div className="md:col-span-2 space-y-4">
            {/* Metadata */}
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Musical Characteristics
              </h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Key:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {selectedElement.metadata.key} {selectedElement.metadata.scale}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">BPM:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {selectedElement.metadata.bpm}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Time:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {selectedElement.metadata.timeSignature}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Duration:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {selectedElement.metadata.duration} bars
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-600 dark:text-gray-400">Complexity:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {selectedElement.metadata.complexityRating}
                  </span>
                </div>
              </div>
            </div>

            {/* Emotional Quality */}
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Emotional Quality
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedElement.metadata.emotionalQuality.map((quality, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 rounded-full text-xs font-medium"
                  >
                    {quality}
                  </span>
                ))}
              </div>
            </div>

            {/* Genre Indicators */}
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Genre Indicators
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedElement.metadata.genreIndicators.map((genre, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>

            {/* Desirability Scores */}
            <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Desirability Analysis
              </h4>
              <div className="space-y-2">
                {[
                  { label: 'Hook Potential', value: selectedElement.scores.hookPotential, max: 10 },
                  { label: 'Catchiness', value: selectedElement.scores.catchiness, max: 100 },
                  { label: 'Emotional Arc', value: selectedElement.scores.emotionalArc, max: 100 },
                  { label: 'Dynamic Range', value: selectedElement.scores.dynamicRange, max: 100 },
                  { label: 'Voice Leading', value: selectedElement.scores.voiceLeading, max: 100 },
                ].map((score) => (
                  <div key={score.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 dark:text-gray-300">{score.label}</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {score.value.toFixed(1)}/{score.max}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                        style={{ width: `${(score.value / score.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ElementViewerCard;
