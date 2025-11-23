/**
 * Producer Controls Mapper
 * Translates UserPreferences into powerful production controls
 * Gives Producer Mode real influence over every aspect of generation
 */

import type { UserPreferences } from '../types';

/**
 * Expanded producer controls interface with comprehensive parameters
 */
export interface ProducerControls {
  // HARMONIC CONTROLS
  chordsPerBar: number;           // 0.5 - 8 (half notes to rapid changes)
  harmonyComplexity: number;      // 0 - 1 (triads → extended jazz chords)
  voicingSpread: number;          // 0 - 1 (compact → wide spread voicings)
  voiceLeadingStrength: number;   // 0 - 1 (free → strict voice leading)
  modalInterchange: number;       // 0 - 1 (diatonic → free modal borrowing)
  chromaticDensity: number;       // 0 - 1 (diatonic → chromatic)
  
  // MELODIC CONTROLS
  melodicRange: number;           // 1 - 4 (octaves)
  melodicDensity: number;         // 0 - 1 (sparse → dense note placement)
  motifDevelopment: number;       // 0 - 1 (random → thematic development)
  contourVariation: number;       // 0 - 1 (smooth → varied shapes)
  rhythmicSyncopation: number;    // 0 - 1 (on-beat → heavily syncopated)
  ornamentationLevel: number;     // 0 - 1 (plain → heavily ornamented)
  
  // BASS CONTROLS
  bassMovement: number;           // 0 - 1 (static → walking/running)
  bassRange: number;              // 1 - 3 (octaves)
  bassRhythmicActivity: number;   // 0 - 1 (whole notes → 16th note patterns)
  
  // RHYTHM & GROOVE CONTROLS
  grooveIntensity: number;        // 0 - 1 (straight → high groove complexity)
  drumDensity: number;            // 0 - 1 (minimal → busy drum patterns)
  swingAmount: number;            // 0 - 1 (straight → full swing)
  polyrhythmLevel: number;        // 0 - 1 (simple → complex polyrhythms)
  
  // DYNAMICS & EXPRESSION CONTROLS
  velocityRange: number;          // 0 - 1 (flat → extreme dynamics)
  accentStrength: number;         // 0 - 1 (subtle → strong accents)
  articulationVariety: number;    // 0 - 1 (uniform → varied articulation)
  microTimingAmount: number;      // 0 - 1 (quantized → human feel)
  
  // STRUCTURE CONTROLS
  sectionContrast: number;        // 0 - 1 (similar → highly contrasting sections)
  transitionSmoothness: number;   // 0 - 1 (abrupt → smooth transitions)
  repetitionVsVariation: number;  // 0 - 1 (repetitive → constantly varying)
}

/**
 * Maps UserPreferences to ProducerControls with expanded influence
 * Each preference now controls multiple production parameters
 */
export function mapUserPreferencesToProducerControls(
  preferences: UserPreferences
): ProducerControls {
  // Extract preferences with defaults
  const harmonic = preferences.harmonic;
  const melodic = preferences.melodic;
  const dynamics = preferences.dynamics;
  
  // HARMONIC MAPPING (richer, more nuanced control)
  const chordsPerBar = 0.5 + (harmonic.complexity * 3.5); // 0.5 → 4 chords per bar
  const harmonyComplexity = Math.pow(harmonic.complexity, 0.8); // Non-linear for finer control
  const voicingSpread = 0.3 + (harmonic.complexity * 0.6) + (harmonic.jazzInfluence * 0.1);
  const voiceLeadingStrength = 0.5 + (harmonic.complexity * 0.3); // Stricter at high complexity
  const modalInterchange = harmonic.modalFlavor;
  const chromaticDensity = harmonic.chromaticism;
  
  // MELODIC MAPPING (more sophisticated control)
  const melodicRange = melodic.range; // Direct mapping (1-3 octaves)
  const melodicDensity = 0.3 + (melodic.contourVariety * 0.4) + (melodic.rhythmicComplexity * 0.3);
  const motifDevelopment = melodic.motivicDevelopment;
  const contourVariation = melodic.contourVariety;
  const rhythmicSyncopation = melodic.rhythmicComplexity;
  const ornamentationLevel = Math.min(1, melodic.contourVariety * 0.7 + harmonic.complexity * 0.3);
  
  // BASS MAPPING (new powerful controls)
  const bassMovement = 0.4 + (melodic.rhythmicComplexity * 0.4) + (harmonic.complexity * 0.2);
  const bassRange = Math.min(3, 1 + melodic.range * 0.5); // 1-3 octaves, influenced by melodic range
  const bassRhythmicActivity = 0.3 + (melodic.rhythmicComplexity * 0.5) + (harmonic.complexity * 0.2);
  
  // RHYTHM & GROOVE MAPPING (comprehensive groove control)
  const grooveIntensity = 0.3 + (melodic.rhythmicComplexity * 0.5) + (dynamics.accentuation * 0.2);
  const drumDensity = 0.4 + (melodic.rhythmicComplexity * 0.4) + (harmonic.complexity * 0.2);
  const swingAmount = harmonic.jazzInfluence * 0.7; // Jazz influence → swing
  const polyrhythmLevel = Math.min(1, melodic.rhythmicComplexity * 0.6 + harmonic.complexity * 0.4);
  
  // DYNAMICS & EXPRESSION MAPPING (human feel and expression)
  const velocityRange = dynamics.expressiveness;
  const accentStrength = dynamics.accentuation;
  const articulationVariety = 0.3 + (dynamics.expressiveness * 0.4) + (melodic.contourVariety * 0.3);
  const microTimingAmount = dynamics.microTiming;
  
  // STRUCTURE MAPPING (composition architecture)
  const sectionContrast = 0.4 + (melodic.motivicDevelopment * 0.3) + (harmonic.complexity * 0.3);
  const transitionSmoothness = 0.5 + (melodic.motivicDevelopment * 0.3);
  const repetitionVsVariation = 0.3 + (melodic.contourVariety * 0.4) + (melodic.motivicDevelopment * 0.3);
  
  return {
    // Harmonic
    chordsPerBar,
    harmonyComplexity,
    voicingSpread,
    voiceLeadingStrength,
    modalInterchange,
    chromaticDensity,
    
    // Melodic
    melodicRange,
    melodicDensity,
    motifDevelopment,
    contourVariation,
    rhythmicSyncopation,
    ornamentationLevel,
    
    // Bass
    bassMovement,
    bassRange,
    bassRhythmicActivity,
    
    // Rhythm & Groove
    grooveIntensity,
    drumDensity,
    swingAmount,
    polyrhythmLevel,
    
    // Dynamics & Expression
    velocityRange,
    accentStrength,
    articulationVariety,
    microTimingAmount,
    
    // Structure
    sectionContrast,
    transitionSmoothness,
    repetitionVsVariation
  };
}

/**
 * Get default producer controls (balanced/moderate settings)
 */
export function getDefaultProducerControls(): ProducerControls {
  return {
    // Harmonic
    chordsPerBar: 1.5,
    harmonyComplexity: 0.5,
    voicingSpread: 0.5,
    voiceLeadingStrength: 0.6,
    modalInterchange: 0.3,
    chromaticDensity: 0.3,
    
    // Melodic
    melodicRange: 2.0,
    melodicDensity: 0.5,
    motifDevelopment: 0.5,
    contourVariation: 0.5,
    rhythmicSyncopation: 0.4,
    ornamentationLevel: 0.4,
    
    // Bass
    bassMovement: 0.6,
    bassRange: 1.5,
    bassRhythmicActivity: 0.5,
    
    // Rhythm & Groove
    grooveIntensity: 0.6,
    drumDensity: 0.6,
    swingAmount: 0.2,
    polyrhythmLevel: 0.3,
    
    // Dynamics & Expression
    velocityRange: 0.6,
    accentStrength: 0.5,
    articulationVariety: 0.5,
    microTimingAmount: 0.4,
    
    // Structure
    sectionContrast: 0.5,
    transitionSmoothness: 0.6,
    repetitionVsVariation: 0.5
  };
}

/**
 * Convert ProducerControls to legacy format for backward compatibility
 */
export function toLegacyControls(controls: ProducerControls): {
  chordsPerBar: number;
  harmonyComplexity: number;
  grooveIntensity: number;
  melodicRange: number;
} {
  return {
    chordsPerBar: Math.round(controls.chordsPerBar * 10) / 10, // Round to 1 decimal
    harmonyComplexity: controls.harmonyComplexity,
    grooveIntensity: controls.grooveIntensity,
    melodicRange: controls.melodicRange
  };
}

/**
 * Log producer controls for debugging
 */
export function logProducerControls(controls: ProducerControls): void {
  console.log('🎛️ ======== PRODUCER CONTROLS ========');
  console.log('   🎹 HARMONIC:');
  console.log(`      Chords/Bar: ${controls.chordsPerBar.toFixed(1)}`);
  console.log(`      Complexity: ${(controls.harmonyComplexity * 100).toFixed(0)}%`);
  console.log(`      Voicing Spread: ${(controls.voicingSpread * 100).toFixed(0)}%`);
  console.log(`      Voice Leading: ${(controls.voiceLeadingStrength * 100).toFixed(0)}%`);
  console.log(`      Modal Interchange: ${(controls.modalInterchange * 100).toFixed(0)}%`);
  console.log(`      Chromaticism: ${(controls.chromaticDensity * 100).toFixed(0)}%`);
  
  console.log('   🎵 MELODIC:');
  console.log(`      Range: ${controls.melodicRange.toFixed(1)} octaves`);
  console.log(`      Density: ${(controls.melodicDensity * 100).toFixed(0)}%`);
  console.log(`      Motif Development: ${(controls.motifDevelopment * 100).toFixed(0)}%`);
  console.log(`      Contour Variation: ${(controls.contourVariation * 100).toFixed(0)}%`);
  console.log(`      Syncopation: ${(controls.rhythmicSyncopation * 100).toFixed(0)}%`);
  console.log(`      Ornamentation: ${(controls.ornamentationLevel * 100).toFixed(0)}%`);
  
  console.log('   🎸 BASS:');
  console.log(`      Movement: ${(controls.bassMovement * 100).toFixed(0)}%`);
  console.log(`      Range: ${controls.bassRange.toFixed(1)} octaves`);
  console.log(`      Rhythmic Activity: ${(controls.bassRhythmicActivity * 100).toFixed(0)}%`);
  
  console.log('   🥁 RHYTHM & GROOVE:');
  console.log(`      Groove Intensity: ${(controls.grooveIntensity * 100).toFixed(0)}%`);
  console.log(`      Drum Density: ${(controls.drumDensity * 100).toFixed(0)}%`);
  console.log(`      Swing: ${(controls.swingAmount * 100).toFixed(0)}%`);
  console.log(`      Polyrhythm: ${(controls.polyrhythmLevel * 100).toFixed(0)}%`);
  
  console.log('   🎚️ DYNAMICS & EXPRESSION:');
  console.log(`      Velocity Range: ${(controls.velocityRange * 100).toFixed(0)}%`);
  console.log(`      Accent Strength: ${(controls.accentStrength * 100).toFixed(0)}%`);
  console.log(`      Articulation Variety: ${(controls.articulationVariety * 100).toFixed(0)}%`);
  console.log(`      Micro-Timing: ${(controls.microTimingAmount * 100).toFixed(0)}%`);
  
  console.log('   🏗️ STRUCTURE:');
  console.log(`      Section Contrast: ${(controls.sectionContrast * 100).toFixed(0)}%`);
  console.log(`      Transition Smoothness: ${(controls.transitionSmoothness * 100).toFixed(0)}%`);
  console.log(`      Repetition vs Variation: ${(controls.repetitionVsVariation * 100).toFixed(0)}%`);
  console.log('=====================================');
}
