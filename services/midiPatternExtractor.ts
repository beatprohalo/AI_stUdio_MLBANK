/**
 * MIDI Pattern Extraction Service
 * Extracts actual melodic intervals, rhythmic patterns, and other musical data
 * from uploaded MIDI files to teach the AI the user's musical style
 */

import type { MidiNote } from '../types';

export interface ExtractedMusicPatterns {
  melodic_intervals: number[][]; // Sequences of intervals between consecutive notes
  rhythmic_patterns: number[][]; // Sequences of note durations
  velocity_profile: { min: number; max: number; avg: number };
  note_density: number; // Notes per second
  pitch_range: { min: number; max: number };
}

/**
 * Extract melodic interval patterns from MIDI notes
 * Returns arrays of intervals that capture the melodic movement
 */
export function extractMelodicIntervals(notes: MidiNote[]): number[][] {
  if (notes.length < 2) return [];

  const sortedNotes = [...notes].sort((a, b) => a.time - b.time);
  const intervals: number[] = [];

  // Calculate intervals between consecutive notes
  for (let i = 1; i < sortedNotes.length; i++) {
    const interval = sortedNotes[i].note - sortedNotes[i - 1].note;
    intervals.push(interval);
  }

  // Group intervals into patterns of 4-8 notes
  const patterns: number[][] = [];
  const patternLengths = [4, 6, 8]; // Different pattern sizes

  patternLengths.forEach(length => {
    for (let i = 0; i <= intervals.length - length; i += length) {
      const pattern = intervals.slice(i, i + length);
      if (pattern.length === length) {
        patterns.push(pattern);
      }
    }
  });

  // Also capture the absolute note sequence (not just intervals)
  // This preserves the actual melodic shape
  const absolutePatterns: number[][] = [];
  for (let i = 0; i <= sortedNotes.length - 4; i += 4) {
    const noteGroup = sortedNotes.slice(i, i + 4);
    if (noteGroup.length >= 4) {
      // Normalize to root note = 0
      const root = noteGroup[0].note;
      const normalizedPattern = noteGroup.map(n => n.note - root);
      absolutePatterns.push(normalizedPattern);
    }
  }

  // Combine both types of patterns
  return [...patterns, ...absolutePatterns];
}

/**
 * Extract rhythmic patterns from MIDI notes
 * Returns arrays of note duration sequences
 */
export function extractRhythmicPatterns(notes: MidiNote[], bpm: number = 120): number[][] {
  if (notes.length < 2) return [];

  const sortedNotes = [...notes].sort((a, b) => a.time - b.time);
  const beatDuration = 60 / bpm; // Duration of one beat in seconds

  // Normalize durations relative to beat
  const normalizedDurations = sortedNotes.map(note => {
    return note.duration / beatDuration;
  });

  // Also capture inter-onset intervals (time between note starts)
  const iois: number[] = [];
  for (let i = 1; i < sortedNotes.length; i++) {
    const ioi = (sortedNotes[i].time - sortedNotes[i - 1].time) / beatDuration;
    iois.push(ioi);
  }

  // Group into rhythmic patterns
  const patterns: number[][] = [];
  const patternLength = 4;

  // Duration patterns
  for (let i = 0; i <= normalizedDurations.length - patternLength; i += patternLength) {
    const pattern = normalizedDurations.slice(i, i + patternLength);
    if (pattern.length === patternLength) {
      patterns.push(pattern);
    }
  }

  // IOI patterns (rhythm between notes)
  for (let i = 0; i <= iois.length - patternLength; i += patternLength) {
    const pattern = iois.slice(i, i + patternLength);
    if (pattern.length === patternLength) {
      patterns.push(pattern);
    }
  }

  return patterns;
}

/**
 * Extract velocity profile (dynamics) from MIDI notes
 */
export function extractVelocityProfile(notes: MidiNote[]): { min: number; max: number; avg: number } {
  if (notes.length === 0) {
    return { min: 64, max: 96, avg: 80 };
  }

  const velocities = notes.map(n => n.velocity);
  const min = Math.min(...velocities);
  const max = Math.max(...velocities);
  const avg = velocities.reduce((sum, v) => sum + v, 0) / velocities.length;

  return { min, max, avg };
}

/**
 * Calculate note density (notes per second)
 */
export function calculateNoteDensity(notes: MidiNote[]): number {
  if (notes.length < 2) return 0;

  const sortedNotes = [...notes].sort((a, b) => a.time - b.time);
  const duration = sortedNotes[sortedNotes.length - 1].time - sortedNotes[0].time;

  return duration > 0 ? notes.length / duration : 0;
}

/**
 * Get pitch range from MIDI notes
 */
export function getPitchRange(notes: MidiNote[]): { min: number; max: number } {
  if (notes.length === 0) {
    return { min: 60, max: 72 };
  }

  const pitches = notes.map(n => n.note);
  return {
    min: Math.min(...pitches),
    max: Math.max(...pitches)
  };
}

/**
 * Main function: Extract all musical patterns from MIDI notes
 */
export function extractAllPatterns(
  notes: MidiNote[],
  bpm: number = 120
): ExtractedMusicPatterns {
  console.log(`🎵 Extracting musical patterns from ${notes.length} notes...`);

  const melodic_intervals = extractMelodicIntervals(notes);
  const rhythmic_patterns = extractRhythmicPatterns(notes, bpm);
  const velocity_profile = extractVelocityProfile(notes);
  const note_density = calculateNoteDensity(notes);
  const pitch_range = getPitchRange(notes);

  console.log(`   ✅ Extracted ${melodic_intervals.length} melodic patterns`);
  console.log(`   ✅ Extracted ${rhythmic_patterns.length} rhythmic patterns`);
  console.log(`   ✅ Velocity range: ${velocity_profile.min}-${velocity_profile.max} (avg: ${velocity_profile.avg.toFixed(1)})`);
  console.log(`   ✅ Note density: ${note_density.toFixed(2)} notes/second`);
  console.log(`   ✅ Pitch range: ${pitch_range.min}-${pitch_range.max}`);

  return {
    melodic_intervals,
    rhythmic_patterns,
    velocity_profile,
    note_density,
    pitch_range
  };
}

/**
 * Merge multiple pattern extractions (when user uploads multiple MIDI files)
 */
export function mergePatterns(
  patterns1: ExtractedMusicPatterns,
  patterns2: ExtractedMusicPatterns
): ExtractedMusicPatterns {
  return {
    melodic_intervals: [...patterns1.melodic_intervals, ...patterns2.melodic_intervals],
    rhythmic_patterns: [...patterns1.rhythmic_patterns, ...patterns2.rhythmic_patterns],
    velocity_profile: {
      min: Math.min(patterns1.velocity_profile.min, patterns2.velocity_profile.min),
      max: Math.max(patterns1.velocity_profile.max, patterns2.velocity_profile.max),
      avg: (patterns1.velocity_profile.avg + patterns2.velocity_profile.avg) / 2
    },
    note_density: (patterns1.note_density + patterns2.note_density) / 2,
    pitch_range: {
      min: Math.min(patterns1.pitch_range.min, patterns2.pitch_range.min),
      max: Math.max(patterns1.pitch_range.max, patterns2.pitch_range.max)
    }
  };
}
