/**
 * AI-Powered Music Analysis Service
 * Phase 1: Algorithmic Analysis & Discovery
 */

import { Midi } from '@tonejs/midi';

export interface MusicalElement {
  id: string;
  type: 'melody' | 'chords' | 'bass' | 'rhythm';
  data: any;
  metadata: ElementMetadata;
  scores: DesirabilityScores;
}

export interface ElementMetadata {
  key: string;
  scale: string;
  bpm: number;
  timeSignature: string;
  duration: number; // in bars
  emotionalQuality: string[];
  genreIndicators: string[];
  complexityRating: 'beginner' | 'intermediate' | 'advanced';
}

export interface DesirabilityScores {
  hookPotential: number; // 1-10
  catchiness: number;
  emotionalArc: number;
  dynamicRange: number;
  voiceLeading: number;
  overall: number;
}

export interface MelodicAnalysis {
  contourDirection: 'ascending' | 'descending' | 'wave' | 'static';
  intervalicScore: number;
  leapQuality: number;
  phrasePeaks: number[];
  phraseValleys: number[];
}

export interface HarmonicAnalysis {
  progression: string[];
  tensionMap: number[];
  functionalHarmony: boolean;
  unexpectedMoves: number;
  resolutionPoints: number[];
}

export interface RhythmicAnalysis {
  complexityIndex: number;
  syncopationLevel: number;
  polyrhythmPresent: boolean;
  groovePattern: string;
  quantizationDeviation: number;
}

export class MusicAnalysisService {
  /**
   * Scan MIDI file and extract all discoverable elements
   */
  async scanMidiFile(midiData: ArrayBuffer): Promise<MusicalElement[]> {
    const midi = new Midi(midiData);
    const elements: MusicalElement[] = [];

    // Extract BPM and time signature
    const bpm = this.extractBPM(midi);
    const timeSignature = this.extractTimeSignature(midi);

    // Analyze each track
    for (const track of midi.tracks) {
      if (track.notes.length === 0) continue;

      // Determine track type
      const trackType = this.classifyTrack(track);

      if (trackType === 'melody') {
        const melodicElements = this.analyzeMelody(track, bpm, timeSignature);
        elements.push(...melodicElements);
      } else if (trackType === 'chords') {
        const harmonicElements = this.analyzeHarmony(track, bpm, timeSignature);
        elements.push(...harmonicElements);
      } else if (trackType === 'bass') {
        const bassElements = this.analyzeBass(track, bpm, timeSignature);
        elements.push(...bassElements);
      } else if (trackType === 'rhythm') {
        const rhythmElements = this.analyzeRhythm(track, bpm, timeSignature);
        elements.push(...rhythmElements);
      }
    }

    return elements;
  }

  /**
   * Pattern Recognition: Melodic Contour Analysis
   * Identifies phrases with strong directional movement
   */
  private analyzeMelodicContour(notes: any[]): MelodicAnalysis {
    const pitches = notes.map(n => n.midi);
    const intervals = [];

    for (let i = 1; i < pitches.length; i++) {
      intervals.push(pitches[i] - pitches[i - 1]);
    }

    // Detect overall contour direction
    const ascendingCount = intervals.filter(i => i > 0).length;
    const descendingCount = intervals.filter(i => i < 0).length;
    
    let contourDirection: 'ascending' | 'descending' | 'wave' | 'static';
    if (ascendingCount > descendingCount * 1.5) {
      contourDirection = 'ascending';
    } else if (descendingCount > ascendingCount * 1.5) {
      contourDirection = 'descending';
    } else if (ascendingCount > 0 && descendingCount > 0) {
      contourDirection = 'wave';
    } else {
      contourDirection = 'static';
    }

    // Find peaks and valleys
    const peaks: number[] = [];
    const valleys: number[] = [];

    for (let i = 1; i < pitches.length - 1; i++) {
      if (pitches[i] > pitches[i - 1] && pitches[i] > pitches[i + 1]) {
        peaks.push(i);
      }
      if (pitches[i] < pitches[i - 1] && pitches[i] < pitches[i + 1]) {
        valleys.push(i);
      }
    }

    // Calculate intervallic interest score
    const intervalicScore = this.calculateIntervalicScore(intervals);

    // Calculate leap quality (strategic use of large intervals)
    const leapQuality = this.calculateLeapQuality(intervals);

    return {
      contourDirection,
      intervalicScore,
      leapQuality,
      phrasePeaks: peaks,
      phraseValleys: valleys,
    };
  }

  /**
   * Intervallic Interest Score
   * Balanced stepwise motion with strategic leaps
   */
  private calculateIntervalicScore(intervals: number[]): number {
    let score = 0;
    const stepwiseCount = intervals.filter(i => Math.abs(i) <= 2).length;
    const leapCount = intervals.filter(i => Math.abs(i) > 2).length;

    // Good balance: 60-80% stepwise, 20-40% leaps
    const stepwiseRatio = stepwiseCount / intervals.length;
    if (stepwiseRatio >= 0.6 && stepwiseRatio <= 0.8) {
      score += 40;
    } else {
      score += 40 * (1 - Math.abs(stepwiseRatio - 0.7) / 0.3);
    }

    // Strategic leaps: perfect 4ths (5 semitones), 5ths (7), octaves (12)
    const strategicLeaps = intervals.filter(i => 
      Math.abs(i) === 5 || Math.abs(i) === 7 || Math.abs(i) === 12
    ).length;
    
    if (strategicLeaps > 0) {
      score += Math.min(30, strategicLeaps * 10);
    }

    // Variety bonus
    const uniqueIntervals = new Set(intervals.map(i => Math.abs(i))).size;
    score += Math.min(30, uniqueIntervals * 5);

    return Math.min(100, score);
  }

  /**
   * Leap Quality Assessment
   */
  private calculateLeapQuality(intervals: number[]): number {
    let quality = 0;
    const leaps = intervals.filter(i => Math.abs(i) > 2);

    if (leaps.length === 0) return 50; // Neutral for no leaps

    // Good leaps are followed by stepwise motion in opposite direction
    for (let i = 0; i < intervals.length - 1; i++) {
      if (Math.abs(intervals[i]) > 2) {
        const leap = intervals[i];
        const followUp = intervals[i + 1];
        
        // Opposite direction and stepwise?
        if (leap * followUp < 0 && Math.abs(followUp) <= 2) {
          quality += 20;
        }
      }
    }

    return Math.min(100, quality);
  }

  /**
   * Rhythmic Complexity Index
   * Detects syncopation, polyrhythms, groove deviations
   */
  private analyzeRhythmicComplexity(notes: any[]): RhythmicAnalysis {
    const onsets = notes.map(n => n.time);
    const durations = notes.map(n => n.duration);

    // Calculate quantization deviation (humanization)
    const quantizationDeviation = this.calculateQuantizationDeviation(onsets);

    // Detect syncopation
    const syncopationLevel = this.detectSyncopation(onsets);

    // Check for polyrhythms
    const polyrhythmPresent = this.detectPolyrhythms(onsets);

    // Identify groove pattern
    const groovePattern = this.identifyGroovePattern(onsets, durations);

    // Calculate overall complexity
    const complexityIndex = 
      (syncopationLevel * 0.4) +
      (polyrhythmPresent ? 30 : 0) +
      (quantizationDeviation * 0.3);

    return {
      complexityIndex: Math.min(100, complexityIndex),
      syncopationLevel,
      polyrhythmPresent,
      groovePattern,
      quantizationDeviation,
    };
  }

  /**
   * Harmonic Tension Mapping
   * Identifies effective tension/release patterns
   */
  private analyzeHarmonicTension(chords: any[]): HarmonicAnalysis {
    const progression: string[] = [];
    const tensionMap: number[] = [];
    let functionalHarmony = false;
    let unexpectedMoves = 0;
    const resolutionPoints: number[] = [];

    // Analyze chord progression
    for (let i = 0; i < chords.length; i++) {
      const chord = this.identifyChord(chords[i]);
      progression.push(chord.name);

      // Calculate tension level (0-100)
      const tension = this.calculateChordTension(chord);
      tensionMap.push(tension);

      // Check for resolution (high to low tension)
      if (i > 0 && tensionMap[i - 1] > 60 && tension < 40) {
        resolutionPoints.push(i);
      }

      // Detect unexpected moves
      if (i > 0) {
        const isExpected = this.isExpectedProgression(
          progression[i - 1],
          progression[i]
        );
        if (!isExpected) unexpectedMoves++;
      }
    }

    // Check for functional harmony patterns (I-IV-V, etc.)
    functionalHarmony = this.detectFunctionalHarmony(progression);

    return {
      progression,
      tensionMap,
      functionalHarmony,
      unexpectedMoves,
      resolutionPoints,
    };
  }

  /**
   * Catchiness Algorithm
   * Repetition with variation, memorable motifs
   */
  private calculateCatchiness(notes: any[]): number {
    let score = 0;

    // Find repeating motifs (2-8 note sequences)
    const motifs = this.findRepeatingMotifs(notes);
    
    // Motifs that repeat 2-4 times are catchiest
    const optimalMotifs = motifs.filter(m => 
      m.repetitions >= 2 && m.repetitions <= 4
    );
    score += Math.min(40, optimalMotifs.length * 10);

    // Check for subtle variations in repetitions
    const variationScore = this.analyzeMotifVariations(motifs);
    score += variationScore * 30;

    // Phrase length: 4-8 bars is most memorable
    const phraseLength = this.calculatePhraseLength(notes);
    if (phraseLength >= 4 && phraseLength <= 8) {
      score += 30;
    } else {
      score += 30 * (1 - Math.abs(phraseLength - 6) / 6);
    }

    return Math.min(100, score);
  }

  /**
   * Emotional Arc Detection
   * Phrases that build and resolve
   */
  private detectEmotionalArc(notes: any[]): number {
    const velocities = notes.map(n => n.velocity || 0.8);
    const pitches = notes.map(n => n.midi);

    // Calculate velocity trajectory
    const velocitySlope = this.calculateSlope(velocities);
    
    // Calculate pitch trajectory
    const pitchSlope = this.calculateSlope(pitches);

    // Look for build-and-release patterns
    let arcScore = 0;

    // Detect crescendo followed by decrescendo
    const midPoint = Math.floor(velocities.length / 2);
    const firstHalfVelocity = velocities.slice(0, midPoint);
    const secondHalfVelocity = velocities.slice(midPoint);

    const firstHalfSlope = this.calculateSlope(firstHalfVelocity);
    const secondHalfSlope = this.calculateSlope(secondHalfVelocity);

    // Build in first half, release in second half
    if (firstHalfSlope > 0 && secondHalfSlope < 0) {
      arcScore += 50;
    }

    // Similar pattern in pitch
    const firstHalfPitch = pitches.slice(0, midPoint);
    const secondHalfPitch = pitches.slice(midPoint);

    const firstHalfPitchSlope = this.calculateSlope(firstHalfPitch);
    const secondHalfPitchSlope = this.calculateSlope(secondHalfPitch);

    if (
      (firstHalfPitchSlope > 0 && secondHalfPitchSlope < 0) ||
      (firstHalfPitchSlope < 0 && secondHalfPitchSlope > 0)
    ) {
      arcScore += 50;
    }

    return Math.min(100, arcScore);
  }

  /**
   * Dynamic Range Analysis
   * Velocity spreads indicating expression
   */
  private analyzeDynamicRange(notes: any[]): number {
    const velocities = notes.map(n => n.velocity || 0.8);
    const minVel = Math.min(...velocities);
    const maxVel = Math.max(...velocities);
    const range = maxVel - minVel;

    // Good dynamic range: 0.3 - 0.6 (on 0-1 scale)
    let score = 0;
    if (range >= 0.3 && range <= 0.6) {
      score = 100;
    } else if (range > 0.6) {
      score = 80; // Very expressive but might be too much
    } else {
      score = (range / 0.3) * 100;
    }

    return Math.min(100, score);
  }

  /**
   * Voice Leading Quality
   * Smooth movement between chord tones
   */
  private analyzeVoiceLeading(chords: any[]): number {
    if (chords.length < 2) return 50;

    let totalMovement = 0;
    let awkwardJumps = 0;

    for (let i = 1; i < chords.length; i++) {
      const prevChord = chords[i - 1];
      const currChord = chords[i];

      // Calculate voice movement for each voice
      const movements = this.calculateVoiceMovement(prevChord, currChord);
      
      movements.forEach(movement => {
        totalMovement += Math.abs(movement);
        
        // Penalize awkward jumps (> 7 semitones in inner voices)
        if (Math.abs(movement) > 7) {
          awkwardJumps++;
        }
      });
    }

    // Smooth voice leading has minimal total movement
    const avgMovement = totalMovement / (chords.length - 1);
    let score = 100 - avgMovement * 2;

    // Penalize awkward jumps
    score -= awkwardJumps * 10;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate overall desirability scores for a musical element
   */
  calculateDesirabilityScores(
    element: any,
    type: 'melody' | 'chords' | 'bass' | 'rhythm'
  ): DesirabilityScores {
    const notes = element.notes || [];

    let hookPotential = 0;
    let catchiness = 0;
    let emotionalArc = 0;
    let dynamicRange = 0;
    let voiceLeading = 0;

    if (type === 'melody') {
      const contourAnalysis = this.analyzeMelodicContour(notes);
      const rhythmicAnalysis = this.analyzeRhythmicComplexity(notes);
      
      hookPotential = (
        contourAnalysis.intervalicScore * 0.4 +
        contourAnalysis.leapQuality * 0.3 +
        rhythmicAnalysis.complexityIndex * 0.3
      ) / 10;

      catchiness = this.calculateCatchiness(notes);
      emotionalArc = this.detectEmotionalArc(notes);
      dynamicRange = this.analyzeDynamicRange(notes);
      voiceLeading = 70; // N/A for single melody
    } else if (type === 'chords') {
      const harmonicAnalysis = this.analyzeHarmonicTension([element]);
      
      hookPotential = (
        (harmonicAnalysis.functionalHarmony ? 60 : 40) +
        harmonicAnalysis.unexpectedMoves * 10
      ) / 10;

      catchiness = harmonicAnalysis.resolutionPoints.length * 25;
      emotionalArc = this.detectEmotionalArc(notes);
      dynamicRange = this.analyzeDynamicRange(notes);
      voiceLeading = this.analyzeVoiceLeading([element]);
    }

    const overall = (
      hookPotential * 0.3 +
      catchiness * 0.25 +
      emotionalArc * 0.2 +
      dynamicRange * 0.15 +
      voiceLeading * 0.1
    );

    return {
      hookPotential: Math.min(10, hookPotential),
      catchiness: Math.min(100, catchiness),
      emotionalArc: Math.min(100, emotionalArc),
      dynamicRange: Math.min(100, dynamicRange),
      voiceLeading: Math.min(100, voiceLeading),
      overall: Math.min(100, overall),
    };
  }

  // Helper methods
  private extractBPM(midi: Midi): number {
    return midi.header.tempos[0]?.bpm || 120;
  }

  private extractTimeSignature(midi: Midi): string {
    const ts = midi.header.timeSignatures[0];
    return ts ? `${ts.timeSignature[0]}/${ts.timeSignature[1]}` : '4/4';
  }

  private classifyTrack(track: any): string {
    // Simple classification based on note density and range
    const noteCount = track.notes.length;
    const pitches = track.notes.map((n: any) => n.midi);
    const pitchRange = Math.max(...pitches) - Math.min(...pitches);

    if (track.instrument?.percussion) return 'rhythm';
    if (pitchRange < 12 && noteCount < 50) return 'bass';
    if (this.hasChordStructure(track.notes)) return 'chords';
    return 'melody';
  }

  private hasChordStructure(notes: any[]): boolean {
    // Check if multiple notes occur simultaneously
    const timeGroups = new Map<number, number>();
    notes.forEach(note => {
      const time = Math.round(note.time * 100) / 100;
      timeGroups.set(time, (timeGroups.get(time) || 0) + 1);
    });

    const simultaneousNotes = Array.from(timeGroups.values()).filter(count => count >= 3);
    return simultaneousNotes.length > notes.length * 0.3;
  }

  private analyzeMelody(track: any, bpm: number, timeSignature: string): MusicalElement[] {
    // Implementation for melody analysis
    return [];
  }

  private analyzeHarmony(track: any, bpm: number, timeSignature: string): MusicalElement[] {
    // Implementation for harmony analysis
    return [];
  }

  private analyzeBass(track: any, bpm: number, timeSignature: string): MusicalElement[] {
    // Implementation for bass analysis
    return [];
  }

  private analyzeRhythm(track: any, bpm: number, timeSignature: string): MusicalElement[] {
    // Implementation for rhythm analysis
    return [];
  }

  private calculateQuantizationDeviation(onsets: number[]): number {
    // Measure timing humanization
    return 0;
  }

  private detectSyncopation(onsets: number[]): number {
    // Detect off-beat emphasis
    return 0;
  }

  private detectPolyrhythms(onsets: number[]): boolean {
    // Check for conflicting rhythmic divisions
    return false;
  }

  private identifyGroovePattern(onsets: number[], durations: number[]): string {
    // Classify groove type
    return 'straight';
  }

  private identifyChord(notes: any): any {
    // Chord identification logic
    return { name: 'Unknown', notes: [] };
  }

  private calculateChordTension(chord: any): number {
    // Calculate harmonic tension level
    return 50;
  }

  private isExpectedProgression(chord1: string, chord2: string): boolean {
    // Check if progression follows common patterns
    return true;
  }

  private detectFunctionalHarmony(progression: string[]): boolean {
    // Detect I-IV-V type patterns
    return true;
  }

  private findRepeatingMotifs(notes: any[]): any[] {
    // Find repeating melodic patterns
    return [];
  }

  private analyzeMotifVariations(motifs: any[]): number {
    // Analyze how motifs vary on repetition
    return 0;
  }

  private calculatePhraseLength(notes: any[]): number {
    // Determine phrase length in bars
    return 4;
  }

  private calculateSlope(values: number[]): number {
    // Linear regression slope
    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = values.reduce((sum, y, x) => sum + x * y, 0);
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

    return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  }

  private calculateVoiceMovement(chord1: any, chord2: any): number[] {
    // Calculate semitone movement for each voice
    return [];
  }
}

export const musicAnalysisService = new MusicAnalysisService();
