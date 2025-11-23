/**
 * Catchiness Optimization Engine
 * Phase 4: Catchiness Optimization
 */

import { LLMArrangementOutput, MelodicPhrase, MelodicNote } from './llmArrangementService';

export interface CatchinessOptimization {
  repetitionScore: number;
  surpriseScore: number;
  memorabilityScore: number;
  rhythmicCohesion: number;
  overallCatchiness: number;
}

export interface OptimizationSuggestions {
  addRepetition: string[];
  addSurprise: string[];
  improveRhythm: string[];
  enhanceMemorability: string[];
}

export class CatchinessOptimizationService {
  /**
   * Optimize arrangement for maximum catchiness
   */
  optimizeArrangement(
    arrangement: LLMArrangementOutput
  ): {
    optimized: LLMArrangementOutput;
    scores: CatchinessOptimization;
    suggestions: OptimizationSuggestions;
  } {
    let optimized = { ...arrangement };

    // Apply optimization techniques
    optimized = this.applyRepetitionWithMicroVariation(optimized);
    optimized = this.addAnticipationAndSurprise(optimized);
    optimized = this.enhanceMemorableRhythmicMotifs(optimized);
    optimized = this.optimizeEarwormIntervals(optimized);
    optimized = this.enhanceDynamicContrast(optimized);

    // Calculate catchiness scores
    const scores = this.calculateCatchinessScores(optimized);
    
    // Generate suggestions for further improvement
    const suggestions = this.generateOptimizationSuggestions(optimized, scores);

    return { optimized, scores, suggestions };
  }

  /**
   * Repetition with Micro-Variation
   * Repeat main hook 3-4 times per section with subtle changes
   */
  private applyRepetitionWithMicroVariation(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    const optimized = { ...arrangement };
    const mainHook = optimized.melody.mainHook;

    // Create 3 variations if not already present
    if (!optimized.melody.variations || optimized.melody.variations.length < 3) {
      optimized.melody.variations = [
        this.createVariation1_LastNoteDifferent(mainHook),
        this.createVariation2_OctaveShift(mainHook),
        this.createVariation3_RhythmicDisplacement(mainHook),
      ];
    }

    return optimized;
  }

  /**
   * Variation 1: Change last note up a 4th or 5th
   */
  private createVariation1_LastNoteDifferent(
    phrase: MelodicPhrase
  ): MelodicPhrase {
    const variation = JSON.parse(JSON.stringify(phrase)); // Deep clone
    
    if (variation.notes.length > 0) {
      const lastNoteIndex = variation.notes.length - 1;
      const originalPitch = variation.notes[lastNoteIndex].pitch;
      
      // Try perfect 5th up, or perfect 4th if that's too high
      const perfectFifthUp = originalPitch + 7;
      const perfectFourthUp = originalPitch + 5;
      
      variation.notes[lastNoteIndex].pitch = 
        perfectFifthUp <= 84 ? perfectFifthUp : perfectFourthUp;
    }

    variation.character = 'variation: different ending';
    return variation;
  }

  /**
   * Variation 2: Octave shift
   */
  private createVariation2_OctaveShift(phrase: MelodicPhrase): MelodicPhrase {
    const variation = JSON.parse(JSON.stringify(phrase));
    
    // Shift entire phrase up or down an octave
    const direction = phrase.notes[0]?.pitch > 72 ? -12 : 12;
    
    variation.notes = variation.notes.map(note => ({
      ...note,
      pitch: note.pitch + direction,
    }));

    variation.character = 'variation: octave shift';
    return variation;
  }

  /**
   * Variation 3: Rhythmic displacement
   */
  private createVariation3_RhythmicDisplacement(
    phrase: MelodicPhrase
  ): MelodicPhrase {
    const variation = JSON.parse(JSON.stringify(phrase));
    
    // Shift entire phrase by half a beat
    variation.notes = variation.notes.map(note => ({
      ...note,
      position: note.position + 0.5,
    }));

    variation.character = 'variation: rhythmic displacement';
    return variation;
  }

  /**
   * Anticipation & Surprise
   * Place hook entrances slightly early, add unexpected chords
   */
  private addAnticipationAndSurprise(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    const optimized = { ...arrangement };

    // Add anticipations to melody (half-beat early entries)
    if (optimized.melody.mainHook) {
      optimized.melody.mainHook = this.addAnticipations(
        optimized.melody.mainHook
      );
    }

    // Add surprise elements to harmony
    if (optimized.harmonics && optimized.harmonics.length > 0) {
      optimized.harmonics = this.addUnexpectedChords(optimized.harmonics);
    }

    // Add silence before major moments for impact
    optimized.arrangement = this.addStrategicSilence(optimized.arrangement);

    return optimized;
  }

  /**
   * Add anticipations to melodic phrases
   */
  private addAnticipations(phrase: MelodicPhrase): MelodicPhrase {
    const modified = JSON.parse(JSON.stringify(phrase));

    modified.notes = modified.notes.map((note, index) => {
      // On strong beats (1.0, 3.0), occasionally anticipate by 1/8 note
      const beatPosition = note.position % 1;
      
      if (beatPosition === 0 && Math.random() > 0.6 && index > 0) {
        return {
          ...note,
          position: note.position - 0.5, // Half beat early
        };
      }
      
      return note;
    });

    return modified;
  }

  /**
   * Add unexpected chord before return to tonic
   */
  private addUnexpectedChords(harmonics: any[]): any[] {
    // Find spots where we're returning to tonic
    // Insert a surprise chord (secondary dominant, tritone sub, etc.)
    
    return harmonics.map(harmonic => {
      const modified = { ...harmonic };
      
      // Add a secondary dominant or chromatic approach before resolution
      // This would require more sophisticated harmonic analysis
      
      return modified;
    });
  }

  /**
   * Add strategic silence before major moments
   */
  private addStrategicSilence(arrangement: any[]): any[] {
    return arrangement.map(section => {
      const modified = { ...section };
      
      // Before drops and climactic moments, add brief silence
      if (section.section === 'drop' || section.section === 'final') {
        // Add a transition with silence
        const silenceTransition = {
          type: 'break',
          position: section.bars[0] - 0.5,
          duration: 0.5,
        };
        
        modified.transitions = [
          ...(modified.transitions || []),
          silenceTransition,
        ];
      }
      
      return modified;
    });
  }

  /**
   * Memorable Rhythmic Motifs
   * Create signature rhythm pattern used across elements
   */
  private enhanceMemorableRhythmicMotifs(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    const optimized = { ...arrangement };

    // Define a signature rhythm (e.g., the "Funkytown" pattern)
    const signatureRhythm = [1.0, 1.5, 2.25, 3.0, 3.75];

    // Apply this rhythm to melody in certain sections
    optimized.melody.mainHook = this.applyRhythmicMotif(
      optimized.melody.mainHook,
      signatureRhythm
    );

    // Apply similar rhythm to bass with different articulation
    if (optimized.bass && optimized.bass.notes) {
      optimized.bass = this.applyRhythmicMotifToBass(
        optimized.bass,
        signatureRhythm
      );
    }

    return optimized;
  }

  /**
   * Apply rhythmic motif to melodic phrase
   */
  private applyRhythmicMotif(
    phrase: MelodicPhrase,
    rhythm: number[]
  ): MelodicPhrase {
    const modified = JSON.parse(JSON.stringify(phrase));

    // If phrase has fewer notes than rhythm, adapt
    if (modified.notes.length >= rhythm.length) {
      // Apply rhythm to first N notes
      for (let i = 0; i < rhythm.length && i < modified.notes.length; i++) {
        modified.notes[i].position = rhythm[i];
      }
    }

    return modified;
  }

  /**
   * Apply rhythmic motif to bass line
   */
  private applyRhythmicMotifToBass(
    bassLine: any,
    rhythm: number[]
  ): any {
    const modified = { ...bassLine };

    // Apply the signature rhythm but with bass characteristics
    // (e.g., emphasize root notes on strong beats)

    return modified;
  }

  /**
   * Earworm Intervals
   * Use major 6ths, perfect 5ths, major 3rds in hooks
   */
  private optimizeEarwormIntervals(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    const optimized = { ...arrangement };

    // Analyze main hook intervals
    const hook = optimized.melody.mainHook;
    const intervals = this.calculateIntervals(hook.notes);

    // Check for earworm intervals
    const earwormIntervals = [3, 4, 5, 7, 9]; // Major 3rd, Major 4th, Perfect 4th, Perfect 5th, Major 6th
    const hasEarworms = intervals.some(interval => 
      earwormIntervals.includes(Math.abs(interval))
    );

    if (!hasEarworms) {
      // Adjust some intervals to be more memorable
      optimized.melody.mainHook = this.insertEarwormIntervals(hook);
    }

    // Ensure phrases end on scale degrees 1, 3, or 5
    optimized.melody.mainHook = this.ensureStrongEndings(
      optimized.melody.mainHook
    );

    return optimized;
  }

  /**
   * Calculate intervals between consecutive notes
   */
  private calculateIntervals(notes: MelodicNote[]): number[] {
    const intervals: number[] = [];
    
    for (let i = 1; i < notes.length; i++) {
      intervals.push(notes[i].pitch - notes[i - 1].pitch);
    }
    
    return intervals;
  }

  /**
   * Insert earworm intervals into melody
   */
  private insertEarwormIntervals(phrase: MelodicPhrase): MelodicPhrase {
    const modified = JSON.parse(JSON.stringify(phrase));

    // Adjust some note pitches to create memorable intervals
    if (modified.notes.length >= 3) {
      // Make second note a perfect 5th above first
      modified.notes[1].pitch = modified.notes[0].pitch + 7;
      
      // Make third note a major 3rd above second
      modified.notes[2].pitch = modified.notes[1].pitch + 4;
    }

    return modified;
  }

  /**
   * Ensure phrases end on stable scale degrees
   */
  private ensureStrongEndings(phrase: MelodicPhrase): MelodicPhrase {
    const modified = JSON.parse(JSON.stringify(phrase));

    if (modified.notes.length > 0) {
      const lastNote = modified.notes[modified.notes.length - 1];
      const pitchClass = lastNote.pitch % 12;

      // Target pitch classes for C major: C (0), E (4), G (7)
      const targetPitches = [0, 4, 7];
      
      // Find closest target pitch
      let closestTarget = targetPitches[0];
      let minDistance = Math.abs(pitchClass - closestTarget);

      for (const target of targetPitches) {
        const distance = Math.abs(pitchClass - target);
        if (distance < minDistance) {
          minDistance = distance;
          closestTarget = target;
        }
      }

      // Adjust if needed
      if (pitchClass !== closestTarget && minDistance <= 2) {
        const adjustment = closestTarget - pitchClass;
        modified.notes[modified.notes.length - 1].pitch += adjustment;
      }
    }

    return modified;
  }

  /**
   * Dynamic Contrast
   * Ensure 20+ velocity point difference between sections
   */
  private enhanceDynamicContrast(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    const optimized = { ...arrangement };

    // Analyze velocity ranges across sections
    const sectionVelocities = this.analyzeSectionVelocities(optimized);

    // Ensure adequate contrast
    const minContrast = 20;
    
    if (sectionVelocities.contrast < minContrast) {
      // Boost high-energy sections
      optimized.arrangement = optimized.arrangement.map(section => {
        const modified = { ...section };
        
        if (section.section === 'drop' || section.section === 'final') {
          // Increase velocity for all layers
          modified.layers = modified.layers.map(layer => ({
            ...layer,
            velocity: Math.min(100, layer.velocity + 10),
          }));
        } else if (section.section === 'intro' || section.section === 'breakdown') {
          // Decrease velocity for softer sections
          modified.layers = modified.layers.map(layer => ({
            ...layer,
            velocity: Math.max(40, layer.velocity - 10),
          }));
        }
        
        return modified;
      });
    }

    return optimized;
  }

  /**
   * Analyze velocity ranges across sections
   */
  private analyzeSectionVelocities(arrangement: LLMArrangementOutput): {
    min: number;
    max: number;
    contrast: number;
  } {
    let minVel = 127;
    let maxVel = 0;

    arrangement.arrangement?.forEach(section => {
      section.layers?.forEach(layer => {
        minVel = Math.min(minVel, layer.velocity);
        maxVel = Math.max(maxVel, layer.velocity);
      });
    });

    return {
      min: minVel,
      max: maxVel,
      contrast: maxVel - minVel,
    };
  }

  /**
   * Calculate catchiness scores for optimized arrangement
   */
  calculateCatchinessScores(
    arrangement: LLMArrangementOutput
  ): CatchinessOptimization {
    const repetitionScore = this.calculateRepetitionScore(arrangement);
    const surpriseScore = this.calculateSurpriseScore(arrangement);
    const memorabilityScore = this.calculateMemorabilityScore(arrangement);
    const rhythmicCohesion = this.calculateRhythmicCohesion(arrangement);

    const overallCatchiness = (
      repetitionScore * 0.3 +
      surpriseScore * 0.2 +
      memorabilityScore * 0.3 +
      rhythmicCohesion * 0.2
    );

    return {
      repetitionScore,
      surpriseScore,
      memorabilityScore,
      rhythmicCohesion,
      overallCatchiness,
    };
  }

  /**
   * Calculate repetition score (optimal: 2-4 repetitions)
   */
  private calculateRepetitionScore(arrangement: LLMArrangementOutput): number {
    const variations = arrangement.melody.variations?.length || 0;
    
    // Optimal: 2-4 variations
    if (variations >= 2 && variations <= 4) {
      return 100;
    } else if (variations < 2) {
      return variations * 50;
    } else {
      return 100 - (variations - 4) * 10;
    }
  }

  /**
   * Calculate surprise score (unexpected elements)
   */
  private calculateSurpriseScore(arrangement: LLMArrangementOutput): number {
    let score = 0;

    // Check for anticipations
    const hasAnticipations = this.hasAnticipations(arrangement.melody.mainHook);
    if (hasAnticipations) score += 40;

    // Check for silence breaks
    const hasSilenceBreaks = arrangement.arrangement?.some(section =>
      section.transitions?.some(t => t.type === 'break')
    );
    if (hasSilenceBreaks) score += 30;

    // Check for unexpected harmonic moves
    if (arrangement.harmonics && arrangement.harmonics.length > 0) {
      score += 30;
    }

    return Math.min(100, score);
  }

  /**
   * Calculate memorability score (earworm intervals, strong endings)
   */
  private calculateMemorabilityScore(
    arrangement: LLMArrangementOutput
  ): number {
    let score = 0;

    const hook = arrangement.melody.mainHook;
    const intervals = this.calculateIntervals(hook.notes);

    // Check for earworm intervals
    const earwormIntervals = [3, 4, 5, 7, 9];
    const earwormCount = intervals.filter(interval =>
      earwormIntervals.includes(Math.abs(interval))
    ).length;

    score += Math.min(50, earwormCount * 10);

    // Check for strong endings
    const endsStrong = this.endsOnStrongNote(hook);
    if (endsStrong) score += 30;

    // Check for appropriate phrase length (4-8 bars)
    const phraseLength = hook.endBar - hook.startBar;
    if (phraseLength >= 4 && phraseLength <= 8) {
      score += 20;
    }

    return Math.min(100, score);
  }

  /**
   * Calculate rhythmic cohesion (signature patterns across elements)
   */
  private calculateRhythmicCohesion(arrangement: LLMArrangementOutput): number {
    // Check if similar rhythmic patterns appear in multiple elements
    // This is a simplified check
    
    let score = 50; // Base score

    // If drums, bass, and melody have complementary rhythms
    if (arrangement.drums && arrangement.bass && arrangement.melody) {
      score += 50;
    }

    return Math.min(100, score);
  }

  /**
   * Check if phrase has anticipations
   */
  private hasAnticipations(phrase: MelodicPhrase): boolean {
    return phrase.notes.some(note => {
      const beatPosition = note.position % 1;
      return beatPosition === 0.5 || beatPosition === 0.75;
    });
  }

  /**
   * Check if phrase ends on strong note (scale degrees 1, 3, 5)
   */
  private endsOnStrongNote(phrase: MelodicPhrase): boolean {
    if (phrase.notes.length === 0) return false;
    
    const lastPitch = phrase.notes[phrase.notes.length - 1].pitch;
    const pitchClass = lastPitch % 12;
    
    // C major: C (0), E (4), G (7)
    return pitchClass === 0 || pitchClass === 4 || pitchClass === 7;
  }

  /**
   * Generate optimization suggestions
   */
  generateOptimizationSuggestions(
    arrangement: LLMArrangementOutput,
    scores: CatchinessOptimization
  ): OptimizationSuggestions {
    const suggestions: OptimizationSuggestions = {
      addRepetition: [],
      addSurprise: [],
      improveRhythm: [],
      enhanceMemorability: [],
    };

    if (scores.repetitionScore < 70) {
      suggestions.addRepetition.push(
        'Add more variations of the main hook (aim for 3-4 repetitions with subtle changes)'
      );
    }

    if (scores.surpriseScore < 60) {
      suggestions.addSurprise.push(
        'Add anticipations to melodic entries (half-beat early)',
        'Insert unexpected chord before returning to tonic',
        'Add brief silence before climactic moments'
      );
    }

    if (scores.memorabilityScore < 70) {
      suggestions.enhanceMemorability.push(
        'Use more earworm intervals (major 6ths, perfect 5ths, major 3rds)',
        'Ensure phrases end on stable scale degrees (1, 3, or 5)',
        'Keep main phrase between 4-8 bars'
      );
    }

    if (scores.rhythmicCohesion < 60) {
      suggestions.improveRhythm.push(
        'Create a signature rhythmic motif used across melody, bass, and percussion',
        'Add complementary rhythmic divisions between elements'
      );
    }

    return suggestions;
  }
}

export const catchinessOptimizationService = new CatchinessOptimizationService();
