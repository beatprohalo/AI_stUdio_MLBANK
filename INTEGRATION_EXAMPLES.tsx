/**
 * Integration Example: Adding AI Music Discovery to Your App
 * 
 * This file shows how to integrate the AI Music Discovery & Generation system
 * into your existing music studio application.
 */

import React, { useState } from 'react';
import { AIMusicDiscoveryCard } from './components/AIMusicDiscoveryCard';
import { ElementViewerCard } from './components/ElementViewerCard';
import { WorkflowResult } from './services/musicGenerationWorkflow';

/**
 * Example 1: Simple Integration
 * Add the discovery card as a new tab or section
 */
export const SimpleIntegration: React.FC = () => {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">AI Music Studio</h1>
      
      {/* Add the discovery card */}
      <AIMusicDiscoveryCard />
    </div>
  );
};

/**
 * Example 2: Tabbed Interface
 * Integrate as a new tab in your existing layout
 */
export const TabbedIntegration: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate' | 'discover' | 'library'>('generate');

  return (
    <div className="container mx-auto p-6">
      {/* Tab Navigation */}
      <div className="flex gap-4 mb-6 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('generate')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'generate'
              ? 'border-b-2 border-purple-500 text-purple-600'
              : 'text-gray-600'
          }`}
        >
          Generate
        </button>
        <button
          onClick={() => setActiveTab('discover')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'discover'
              ? 'border-b-2 border-purple-500 text-purple-600'
              : 'text-gray-600'
          }`}
        >
          AI Discovery
        </button>
        <button
          onClick={() => setActiveTab('library')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'library'
              ? 'border-b-2 border-purple-500 text-purple-600'
              : 'text-gray-600'
          }`}
        >
          Library
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'generate' && (
        <div>
          {/* Your existing generation UI */}
          <p>Existing generation interface...</p>
        </div>
      )}

      {activeTab === 'discover' && (
        <AIMusicDiscoveryCard />
      )}

      {activeTab === 'library' && (
        <div>
          {/* Your existing library UI */}
          <p>Existing library interface...</p>
        </div>
      )}
    </div>
  );
};

/**
 * Example 3: Side-by-Side Layout
 * Show discovery alongside your existing generation
 */
export const SideBySideIntegration: React.FC = () => {
  const [generationResult, setGenerationResult] = useState<WorkflowResult | null>(null);

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">AI Music Studio</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Discovery */}
        <div>
          <AIMusicDiscoveryCard />
        </div>

        {/* Right: Element Analysis */}
        <div>
          {generationResult && (
            <ElementViewerCard elements={generationResult.discoveredElements} />
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Example 4: Modal/Overlay Integration
 * Open discovery as a modal over your existing UI
 */
export const ModalIntegration: React.FC = () => {
  const [showDiscovery, setShowDiscovery] = useState(false);

  return (
    <div className="container mx-auto p-6">
      {/* Your existing UI */}
      <div>
        <h1 className="text-3xl font-bold mb-6">Music Studio</h1>
        
        <button
          onClick={() => setShowDiscovery(true)}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium"
        >
          🎵 AI Discovery & Generation
        </button>
      </div>

      {/* Modal Overlay */}
      {showDiscovery && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">AI Music Discovery</h2>
              <button
                onClick={() => setShowDiscovery(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <AIMusicDiscoveryCard />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Example 5: Advanced Integration with State Management
 * Share results between components
 */
export const AdvancedIntegration: React.FC = () => {
  const [workflowResult, setWorkflowResult] = useState<WorkflowResult | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  // Find selected element
  const selectedElement = workflowResult?.discoveredElements.find(
    el => el.id === selectedElementId
  );

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">AI Music Studio Pro</h1>

      {/* Discovery Section */}
      <div className="mb-6">
        <AIMusicDiscoveryCard />
      </div>

      {/* Results Section */}
      {workflowResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Element List */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
              <h3 className="text-lg font-bold mb-4">Elements</h3>
              <div className="space-y-2">
                {workflowResult.discoveredElements.map((element, index) => (
                  <button
                    key={element.id}
                    onClick={() => setSelectedElementId(element.id)}
                    className={`w-full text-left p-3 rounded-lg transition-all ${
                      selectedElementId === element.id
                        ? 'bg-purple-100 dark:bg-purple-900/30'
                        : 'bg-gray-100 dark:bg-gray-700'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">
                        {element.type} #{index + 1}
                      </span>
                      <span className="text-sm text-purple-600">
                        {element.scores.hookPotential.toFixed(1)}/10
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Element Details */}
          <div className="lg:col-span-2">
            {selectedElement ? (
              <ElementViewerCard elements={[selectedElement]} />
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center text-gray-500">
                Select an element to view details
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Example 6: Integrate with Existing Generation Pipeline
 * Use discovered elements in your current workflow
 */
export const PipelineIntegration: React.FC = () => {
  const [discoveredElements, setDiscoveredElements] = useState<any[]>([]);

  const handleDiscoveryComplete = (result: WorkflowResult) => {
    // Store discovered elements
    setDiscoveredElements(result.discoveredElements);

    // Use in your existing generation
    const topElement = result.discoveredElements[0];
    if (topElement) {
      // Pass to your existing music generation
      generateMusicWithElement(topElement);
    }
  };

  const generateMusicWithElement = (element: any) => {
    // Your existing music generation logic
    console.log('Using discovered element:', element);
    
    // Example: Use the element's characteristics
    const params = {
      key: element.metadata.key,
      bpm: element.metadata.bpm,
      mood: element.metadata.emotionalQuality[0],
      hookScore: element.scores.hookPotential,
    };

    // Pass to your generation system
    // yourGenerationService.generate(params);
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Integrated Music Studio</h1>

      {/* Discovery feeds into your existing system */}
      <div className="space-y-6">
        <AIMusicDiscoveryCard />

        {discoveredElements.length > 0 && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <p className="text-green-800 dark:text-green-200">
              ✓ Discovered {discoveredElements.length} elements - now using in your pipeline!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Example 7: Full App Integration
 * Complete example showing how to add to App.tsx
 */
export const FullAppIntegration: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            AI Music Studio
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-6">
        <div className="space-y-6">
          {/* Your existing cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Traditional Generation</h2>
              <p className="text-gray-600 dark:text-gray-400">
                Your existing music generation interface...
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4">Style Transfer</h2>
              <p className="text-gray-600 dark:text-gray-400">
                Your existing style transfer interface...
              </p>
            </div>
          </div>

          {/* NEW: AI Discovery Card */}
          <AIMusicDiscoveryCard />

          {/* Your other existing cards */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">Library</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Your existing library interface...
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FullAppIntegration;
