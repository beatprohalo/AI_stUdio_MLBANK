import React, { useState } from 'react';
import { MUSICAL_STYLE_PROFILES } from '../services/advancedMusicService';
import type { MusicalStyleProfile } from '../types';

interface StyleProfileCardProps {
  onProfileSelect: (profile: MusicalStyleProfile) => void;
  onClose: () => void;
}

const StyleProfileCard: React.FC<StyleProfileCardProps> = ({
  onProfileSelect,
  onClose
}) => {
  const [selectedProfile, setSelectedProfile] = useState<MusicalStyleProfile | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const handleSelectProfile = (profile: MusicalStyleProfile) => {
    setSelectedProfile(profile);
  };

  const handleApplyProfile = () => {
    if (selectedProfile) {
      onProfileSelect(selectedProfile);
      onClose();
    }
  };

  const getComplexityLabel = (value: number): string => {
    if (value < 0.3) return 'Simple';
    if (value < 0.6) return 'Moderate';
    if (value < 0.8) return 'Complex';
    return 'Very Complex';
  };

  const getIntensityLabel = (value: number): string => {
    if (value < 0.3) return 'Subtle';
    if (value < 0.6) return 'Moderate';
    if (value < 0.8) return 'Strong';
    return 'Intense';
  };

  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      'Classical': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      'Jazz': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      'Urban': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
      'African': 'bg-green-500/20 text-green-300 border-green-500/30',
      'World': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      'Electronic': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      'Rock': 'bg-red-500/20 text-red-300 border-red-500/30',
      'Popular': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      'Contemporary': 'bg-gray-500/20 text-gray-300 border-gray-500/30'
    };
    return colors[category] || 'bg-primary/20 text-primary border-primary/30';
  };

  const categories = ['All', ...Array.from(new Set(MUSICAL_STYLE_PROFILES.map(p => p.category).filter(Boolean)))];
  const filteredProfiles = selectedCategory === 'All' 
    ? MUSICAL_STYLE_PROFILES 
    : MUSICAL_STYLE_PROFILES.filter(p => p.category === selectedCategory);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-bkg border-2 border-primary/30 rounded-xl p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-primary mb-1 flex items-center gap-2">
              🎭 Musical Style Profiles
            </h2>
            <p className="text-sm text-on-surface-muted">
              Choose a genre preset to automatically configure harmony, melody & rhythm
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-on-surface-muted hover:text-on-surface hover:bg-surface/50 p-2 rounded-lg transition-all"
            title="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Info Banner */}
        <div className="mb-6 p-4 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg border border-primary/30">
          <div className="flex items-start gap-3">
            <span className="text-2xl">💡</span>
            <div>
              <p className="text-sm text-on-surface font-medium mb-1">How Style Profiles Work</p>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                Each profile contains pre-configured musical characteristics. Select one to instantly apply professional settings 
                for harmonic complexity, melodic development, and dynamic expression tailored to that genre.
              </p>
            </div>
          </div>
        </div>

        {/* Category Filter */}
        <div className="mb-6">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-on-surface mr-2">Filter by Genre:</span>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all ${
                  selectedCategory === category
                    ? 'bg-primary text-white shadow-md scale-105'
                    : 'bg-surface text-on-surface-muted hover:bg-surface-hover border border-surface-border'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Profiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {filteredProfiles.map((profile) => (
            <div
              key={profile.id}
              className={`group border-2 rounded-xl p-4 cursor-pointer transition-all transform hover:scale-[1.02] ${
                selectedProfile?.id === profile.id
                  ? 'border-primary bg-gradient-to-br from-primary/20 to-secondary/10 shadow-lg shadow-primary/20'
                  : 'border-surface-border hover:border-primary/50 bg-surface/30 hover:bg-surface/50'
              }`}
              onClick={() => handleSelectProfile(profile)}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-3xl">{profile.emoji || '🎵'}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-on-surface truncate">{profile.name}</h3>
                    {profile.category && (
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full border mt-1 ${getCategoryColor(profile.category)}`}>
                        {profile.category}
                      </span>
                    )}
                  </div>
                </div>
                {selectedProfile?.id === profile.id && (
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                    <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-xs text-on-surface-muted mb-4 leading-relaxed line-clamp-2">{profile.description}</p>

              {/* Compact Stats Grid */}
              <div className="space-y-2">
                {/* Harmonic */}
                <div className="bg-bkg/50 rounded-lg p-2">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-xs">🎹</span>
                    <span className="text-xs font-semibold text-purple-300">Harmony</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Complex:</span>
                      <span className="text-on-surface font-medium">{getComplexityLabel(profile.characteristics.harmonic.complexity)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Jazz:</span>
                      <span className="text-on-surface font-medium">{getIntensityLabel(profile.characteristics.harmonic.jazzInfluence)}</span>
                    </div>
                  </div>
                </div>

                {/* Melodic */}
                <div className="bg-bkg/50 rounded-lg p-2">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-xs">🎵</span>
                    <span className="text-xs font-semibold text-cyan-300">Melody</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Rhythm:</span>
                      <span className="text-on-surface font-medium">{getIntensityLabel(profile.characteristics.melodic.rhythmicComplexity)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Range:</span>
                      <span className="text-on-surface font-medium">{profile.characteristics.melodic.range.toFixed(1)}oct</span>
                    </div>
                  </div>
                </div>

                {/* Dynamics */}
                <div className="bg-bkg/50 rounded-lg p-2">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-xs">🎚️</span>
                    <span className="text-xs font-semibold text-yellow-300">Dynamics</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Express:</span>
                      <span className="text-on-surface font-medium">{getIntensityLabel(profile.characteristics.dynamics.expressiveness)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Human:</span>
                      <span className="text-on-surface font-medium">{getIntensityLabel(profile.characteristics.dynamics.microTiming)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Expanded Detail View */}
        {selectedProfile && (
          <div className="mt-6 p-6 bg-surface-hover rounded-xl border border-primary/30 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{selectedProfile.emoji}</span>
                <div>
                  <h4 className="text-xl font-semibold text-on-surface">{selectedProfile.name}</h4>
                  <span className={`text-xs px-2 py-1 rounded-full ${getCategoryColor(selectedProfile.category)} inline-block mt-1`}>
                    {selectedProfile.category}
                  </span>
                </div>
              </div>
              <div className="text-primary">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                </svg>
              </div>
            </div>
            
            <p className="text-on-surface-muted mb-6">{selectedProfile.description}</p>

            {/* Harmonic Characteristics */}
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">🎹</span>
                <h5 className="font-semibold text-on-surface">Harmonic Characteristics</h5>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedProfile.characteristics.harmonic).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-on-surface-muted capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="text-primary font-medium">{Math.round(value * 100)}%</span>
                    </div>
                    <div className="h-2 bg-surface rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-500"
                        style={{ width: `${value * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Melodic Characteristics */}
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">🎵</span>
                <h5 className="font-semibold text-on-surface">Melodic Characteristics</h5>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedProfile.characteristics.melodic).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-on-surface-muted capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="text-primary font-medium">{Math.round(value * 100)}%</span>
                    </div>
                    <div className="h-2 bg-surface rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-500 to-cyan-600 transition-all duration-500"
                        style={{ width: `${value * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Characteristics */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">🎚️</span>
                <h5 className="font-semibold text-on-surface">Dynamic Characteristics</h5>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedProfile.characteristics.dynamics).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-on-surface-muted capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="text-primary font-medium">{Math.round(value * 100)}%</span>
                    </div>
                    <div className="h-2 bg-surface rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-yellow-500 to-yellow-600 transition-all duration-500"
                        style={{ width: `${value * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-surface-hover">
          <div className="text-sm text-on-surface-muted">
            {selectedProfile ? (
              <span>Selected: <span className="text-primary font-medium">{selectedProfile.name}</span></span>
            ) : (
              <span>Select a style profile to continue</span>
            )}
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 text-on-surface-muted hover:text-on-surface hover:bg-surface-hover rounded-lg transition-all duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleApplyProfile}
              disabled={!selectedProfile}
              className={`px-6 py-2.5 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${
                selectedProfile
                  ? 'bg-gradient-to-r from-primary to-secondary text-white hover:shadow-lg hover:scale-105'
                  : 'bg-surface-hover text-on-surface-muted cursor-not-allowed opacity-50'
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              Apply Style Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StyleProfileCard;
