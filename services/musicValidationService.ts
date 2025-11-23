/**
 * Music Validation and Enhancement Service
 * Validates and improves generated MIDI to ensure musical quality
 */

import type { MidiGenerationResult, MidiNote, MidiTrack } from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  improvements: string[];
}

/**
 * Comprehensive validation of generated MIDI
 */
export function validateAndEnhanceMidi(
  result: MidiGenerationResult,
  expectedBars: number,
  expectedBPM: number,
  expectedKey?: string
): { result: MidiGenerationResult; validation: ValidationResult } {
  
  const validation: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    improvements: []
  };
  
  console.log('🔍 Validating generated MIDI...');
  
  // 1. Validate structure
  if (!result.tracks || result.tracks.length === 0) {
    validation.errors.push('No tracks found');
    validation.valid = false;
    return { result, validation };
  }
  
  // 2. Validate BPM
  if (!result.bpm || result.bpm < 40 || result.bpm > 240) {
    validation.warnings.push(`Invalid BPM: ${result.bpm}, setting to ${expectedBPM}`);
    result.bpm = expectedBPM;
  }
  
  // 3. Validate track structure
  for (const track of result.tracks) {
    if (!track.notes || track.notes.length === 0) {
      validation.warnings.push(`Track "${track.trackName || 'unnamed'}" has no notes`);
      continue;
    }
    
    // Validate note data
    for (let i = 0; i < track.notes.length; i++) {
      const note = track.notes[i];
      
      // Check required fields
      if (typeof note.note !== 'number' || typeof note.velocity !== 'number' ||
          typeof note.time !== 'number' || typeof note.duration !== 'number') {
        validation.errors.push(`Track "${track.trackName}": Note ${i} has invalid data structure`);
        validation.valid = false;
        continue;
      }
      
      // Validate ranges
      if (note.note < 21 || note.note > 108) {
        validation.warnings.push(`Track "${track.trackName}": Note ${i} out of piano range (${note.note})`);
        track.notes[i].note = Math.max(21, Math.min(108, note.note));
      }
      
      if (note.velocity < 1 || note.velocity > 127) {
        validation.warnings.push(`Track "${track.trackName}": Note ${i} has invalid velocity (${note.velocity})`);
        track.notes[i].velocity = Math.max(1, Math.min(127, note.velocity));
      }
      
      if (note.duration <= 0) {
        validation.warnings.push(`Track "${track.trackName}": Note ${i} has invalid duration (${note.duration})`);
        track.notes[i].duration = 0.25;
      }
      
      if (note.time < 0) {
        validation.warnings.push(`Track "${track.trackName}": Note ${i} has negative time (${note.time})`);
        track.notes[i].time = 0;
      }
    }
  }
  
  // 4. Validate duration and bar count
  const secondsPerBar = (60 / result.bpm) * 4;
  const expectedDuration = secondsPerBar * expectedBars;
  
  let maxTime = 0;
  let totalNotes = 0;
  
  for (const track of result.tracks) {
    if (!track.notes) continue;
    totalNotes += track.notes.length;
    for (const note of track.notes) {
      const noteEnd = note.time + note.duration;
      if (noteEnd > maxTime) maxTime = noteEnd;
    }
  }
  
  if (totalNotes < 8) {
    validation.errors.push(`Too few notes: ${totalNotes} (minimum 8 required)`);
    validation.valid = false;
  }
  
  const durationRatio = maxTime / expectedDuration;
  if (durationRatio < 0.5) {
    validation.errors.push(`Duration too short: ${maxTime.toFixed(1)}s (expected ${expectedDuration.toFixed(1)}s)`);
    validation.valid = false;
  } else if (durationRatio < 0.8) {
    validation.warnings.push(`Duration shorter than expected: ${maxTime.toFixed(1)}s vs ${expectedDuration.toFixed(1)}s`);
  }
  
  // 5. Check for musical coherence
  const coherenceIssues = checkMusicalCoherence(result);
  validation.warnings.push(...coherenceIssues);
  
  // 6. Apply improvements
  const improved = applyImprovements(result, expectedBars, result.bpm);
  validation.improvements = improved.improvements;
  
  console.log(`✅ Validation complete: ${validation.errors.length} errors, ${validation.warnings.length} warnings, ${validation.improvements.length} improvements`);
  
  return { result: improved.result, validation };
}

/**
 * Check for musical coherence issues
 */
function checkMusicalCoherence(result: MidiGenerationResult): string[] {
  const issues: string[] = [];
  
  for (const track of result.tracks) {
    if (!track.notes || track.notes.length < 2) continue;
    
    const trackName = track.trackName || 'unnamed';
    
    // Check for note variety
    const uniqueNotes = new Set(track.notes.map(n => n.note));
    if (uniqueNotes.size < 3) {
      issues.push(`Track "${trackName}": Very limited note variety (${uniqueNotes.size} unique notes)`);
    }
    
    // Check for extreme intervals
    for (let i = 1; i < track.notes.length; i++) {
      const interval = Math.abs(track.notes[i].note - track.notes[i-1].note);
      if (interval > 12) {
        issues.push(`Track "${trackName}": Large melodic leap detected (${interval} semitones)`);
        break; // Only report once per track
      }
    }
    
    // Check for velocity variation
    const velocities = track.notes.map(n => n.velocity);
    const velocityRange = Math.max(...velocities) - Math.min(...velocities);
    if (velocityRange < 10) {
      issues.push(`Track "${trackName}": Very static dynamics (velocity range: ${velocityRange})`);
    }
    
    // Check for rhythmic variety
    const durations = track.notes.map(n => n.duration);
    const uniqueDurations = new Set(durations.map(d => Math.round(d * 4) / 4)); // Round to quarter notes
    if (uniqueDurations.size < 2) {
      issues.push(`Track "${trackName}": Very static rhythm (${uniqueDurations.size} unique duration)`);
    }
  }
  
  return issues;
}

/**
 * Apply automatic improvements to the generated MIDI
 */
function applyImprovements(
  result: MidiGenerationResult,
  expectedBars: number,
  bpm: number
): { result: MidiGenerationResult; improvements: string[] } {
  
  const improvements: string[] = [];
  const enhanced = JSON.parse(JSON.stringify(result)); // Deep clone
  
  // 1. Sort notes by time in each track
  for (const track of enhanced.tracks) {
    if (!track.notes) continue;
    
    const originalLength = track.notes.length;
    track.notes.sort((a, b) => a.time - b.time);
    
    if (originalLength > 0) {
      improvements.push(`Sorted ${originalLength} notes by time in "${track.trackName || 'unnamed'}"`);
    }
  }
  
  // 2. Remove duplicate notes (same time and pitch)
  for (const track of enhanced.tracks) {
    if (!track.notes) continue;
    
    const originalLength = track.notes.length;
    const seen = new Set<string>();
    track.notes = track.notes.filter(note => {
      const key = `${note.time.toFixed(3)}-${note.note}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    
    const removed = originalLength - track.notes.length;
    if (removed > 0) {
      improvements.push(`Removed ${removed} duplicate notes from "${track.trackName || 'unnamed'}"`);
    }
  }
  
  // 3. Adjust overlapping notes (same pitch)
  for (const track of enhanced.tracks) {
    if (!track.notes || track.notes.length < 2) continue;
    
    let adjusted = 0;
    for (let i = 0; i < track.notes.length - 1; i++) {
      const current = track.notes[i];
      const next = track.notes[i + 1];
      
      // If same note overlaps, shorten current note
      if (current.note === next.note && 
          current.time + current.duration > next.time) {
        const overlap = (current.time + current.duration) - next.time;
        current.duration = Math.max(0.1, current.duration - overlap - 0.05);
        adjusted++;
      }
    }
    
    if (adjusted > 0) {
      improvements.push(`Adjusted ${adjusted} overlapping notes in "${track.trackName || 'unnamed'}"`);
    }
  }
  
  // 4. Enhance dynamic expression
  for (const track of enhanced.tracks) {
    if (!track.notes) continue;
    
    const velocities = track.notes.map(n => n.velocity);
    const velocityRange = Math.max(...velocities) - Math.min(...velocities);
    
    // If dynamics are too flat, add some variation
    if (velocityRange < 15 && track.notes.length > 5) {
      const avgVelocity = velocities.reduce((a, b) => a + b, 0) / velocities.length;
      
      for (let i = 0; i < track.notes.length; i++) {
        // Add gentle wave pattern to velocity
        const wave = Math.sin((i / track.notes.length) * Math.PI * 2) * 15;
        track.notes[i].velocity = Math.max(40, Math.min(100, 
          Math.round(avgVelocity + wave + (Math.random() - 0.5) * 10)
        ));
      }
      
      improvements.push(`Enhanced dynamic expression in "${track.trackName || 'unnamed'}"`);
    }
  }
  
  // 5. Add slight humanization (micro-timing)
  for (const track of enhanced.tracks) {
    if (!track.notes) continue;
    
    const trackName = track.trackName?.toLowerCase() || '';
    const isDrums = trackName.includes('drum') || trackName.includes('percussion');
    
    // Skip humanization for drums (they should be tight)
    if (isDrums) continue;
    
    for (const note of track.notes) {
      // Add subtle timing variation (±20ms)
      const timingVariation = (Math.random() - 0.5) * 0.04;
      note.time = Math.max(0, note.time + timingVariation);
    }
    
    improvements.push(`Applied subtle humanization to "${track.trackName || 'unnamed'}"`);
  }
  
  return { result: enhanced, improvements };
}

/**
 * Quick validation without enhancements
 */
export function quickValidateMidi(
  result: MidiGenerationResult,
  expectedBars: number,
  expectedBPM: number
): boolean {
  if (!result.tracks || result.tracks.length === 0) return false;
  
  let totalNotes = 0;
  let maxTime = 0;
  
  for (const track of result.tracks) {
    if (!track.notes) continue;
    totalNotes += track.notes.length;
    
    for (const note of track.notes) {
      if (typeof note.note !== 'number' || typeof note.time !== 'number') return false;
      maxTime = Math.max(maxTime, note.time + (note.duration || 0));
    }
  }
  
  const secondsPerBar = (60 / expectedBPM) * 4;
  const expectedDuration = secondsPerBar * expectedBars;
  
  return totalNotes >= 8 && maxTime >= expectedDuration * 0.5;
}
