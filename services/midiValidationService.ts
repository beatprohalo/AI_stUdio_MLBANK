import type { MidiGenerationResult } from '../types';

// Professional MIDI validation and enhancement
export const validateAndEnhanceMidi = (midiResult: MidiGenerationResult): MidiGenerationResult => {
  const enhancedTracks = midiResult.tracks.map(track => {
    const enhancedNotes = track.notes.map(note => {
      // Validate and enhance note properties
      const enhancedNote = {
        ...note,
        note: Math.max(0, Math.min(127, note.note)), // Ensure valid MIDI range (0-127)
        velocity: Math.max(1, Math.min(127, note.velocity)), // Ensure valid velocity
        time: Math.max(0, note.time), // Ensure non-negative time
        duration: Math.max(0.01, note.duration) // Ensure minimum duration (allow fast notes)
      };
      
      return enhancedNote;
    });
    
    // Sort notes by time to ensure proper ordering
    enhancedNotes.sort((a, b) => a.time - b.time);
    
    return {
      ...track,
      notes: enhancedNotes
    };
  });
  
  return {
    ...midiResult,
    tracks: enhancedTracks
  };
};

// Professional MIDI quality assessment
export const assessMidiQuality = (midiResult: MidiGenerationResult): {
  overall: number;
  melodic: number;
  harmonic: number;
  rhythmic: number;
  dynamic: number;
  issues: string[];
} => {
  const issues: string[] = [];
  let melodicScore = 0;
  let harmonicScore = 0;
  let rhythmicScore = 0;
  let dynamicScore = 0;
  
  // Analyze each track
  midiResult.tracks.forEach((track, trackIndex) => {
    const trackName = track.trackName?.toLowerCase() || `track-${trackIndex}`;
    const notes = track.notes;
    
    if (notes.length === 0) {
      issues.push(`Track ${trackIndex} (${trackName}) has no notes`);
      return;
    }
    
    // Melodic analysis
    if (trackName.includes('melody') || trackName.includes('lead')) {
      melodicScore += analyzeMelodicQuality(notes);
    }
    
    // Harmonic analysis
    if (trackName.includes('chord') || trackName.includes('harmony')) {
      harmonicScore += analyzeHarmonicQuality(notes);
    }
    
    // Rhythmic analysis
    rhythmicScore += analyzeRhythmicQuality(notes);
    
    // Dynamic analysis
    dynamicScore += analyzeDynamicQuality(notes);
  });
  
  // Calculate overall scores
  const trackCount = midiResult.tracks.length;
  melodicScore = trackCount > 0 ? melodicScore / trackCount : 0;
  harmonicScore = trackCount > 0 ? harmonicScore / trackCount : 0;
  rhythmicScore = trackCount > 0 ? rhythmicScore / trackCount : 0;
  dynamicScore = trackCount > 0 ? dynamicScore / trackCount : 0;
  
  const overall = (melodicScore + harmonicScore + rhythmicScore + dynamicScore) / 4;
  
  return {
    overall: Math.round(overall * 100) / 100,
    melodic: Math.round(melodicScore * 100) / 100,
    harmonic: Math.round(harmonicScore * 100) / 100,
    rhythmic: Math.round(rhythmicScore * 100) / 100,
    dynamic: Math.round(dynamicScore * 100) / 100,
    issues
  };
};

// Analyze melodic quality
function analyzeMelodicQuality(notes: any[]): number {
  if (notes.length < 2) return 0.3;
  
  let score = 0.5; // Base score
  
  // Check for melodic contour
  const pitches = notes.map(n => n.note);
  const contour = calculateMelodicContour(pitches);
  if (contour.variety > 0.5) score += 0.2;
  
  // Check for proper phrasing
  const phraseLength = calculatePhraseLength(notes);
  if (phraseLength > 0.6) score += 0.2;
  
  // Check for appropriate note density
  const noteDensity = calculateNoteDensity(notes);
  if (noteDensity > 0.3 && noteDensity < 0.8) score += 0.1;
  
  return Math.min(1, score);
}

// Analyze harmonic quality
function analyzeHarmonicQuality(notes: any[]): number {
  if (notes.length < 3) return 0.3;
  
  let score = 0.5; // Base score
  
  // Check for chord voicing
  const chordVoicing = calculateChordVoicing(notes);
  if (chordVoicing > 0.6) score += 0.2;
  
  // Check for voice leading
  const voiceLeading = calculateVoiceLeading(notes);
  if (voiceLeading > 0.5) score += 0.2;
  
  // Check for harmonic rhythm
  const harmonicRhythm = calculateHarmonicRhythm(notes);
  if (harmonicRhythm > 0.4) score += 0.1;
  
  return Math.min(1, score);
}

// Analyze rhythmic quality
function analyzeRhythmicQuality(notes: any[]): number {
  if (notes.length < 2) return 0.3;
  
  let score = 0.5; // Base score
  
  // Check for rhythmic variety
  const rhythmicVariety = calculateRhythmicVariety(notes);
  if (rhythmicVariety > 0.4) score += 0.2;
  
  // Check for syncopation
  const syncopation = calculateSyncopation(notes);
  if (syncopation > 0.3) score += 0.2;
  
  // Check for proper timing
  const timing = calculateTimingQuality(notes);
  if (timing > 0.6) score += 0.1;
  
  return Math.min(1, score);
}

// Analyze dynamic quality
function analyzeDynamicQuality(notes: any[]): number {
  if (notes.length < 2) return 0.3;
  
  let score = 0.5; // Base score
  
  // Check for velocity variety
  const velocityVariety = calculateVelocityVariety(notes);
  if (velocityVariety > 0.4) score += 0.2;
  
  // Check for dynamic shaping
  const dynamicShaping = calculateDynamicShaping(notes);
  if (dynamicShaping > 0.5) score += 0.2;
  
  // Check for appropriate velocity range
  const velocityRange = calculateVelocityRange(notes);
  if (velocityRange > 0.6) score += 0.1;
  
  return Math.min(1, score);
}

// Helper functions for analysis
function calculateMelodicContour(pitches: number[]): { variety: number; direction: number } {
  if (pitches.length < 2) return { variety: 0, direction: 0 };
  
  let directionChanges = 0;
  let totalVariety = 0;
  
  for (let i = 1; i < pitches.length; i++) {
    const current = pitches[i];
    const previous = pitches[i - 1];
    const interval = Math.abs(current - previous);
    
    totalVariety += interval;
    
    if (i > 1) {
      const prevDirection = pitches[i - 1] - pitches[i - 2];
      const currentDirection = current - previous;
      
      if ((prevDirection > 0 && currentDirection < 0) || (prevDirection < 0 && currentDirection > 0)) {
        directionChanges++;
      }
    }
  }
  
  const variety = totalVariety / (pitches.length - 1);
  const direction = directionChanges / (pitches.length - 2);
  
  return { variety: Math.min(1, variety / 12), direction: Math.min(1, direction) };
}

function calculatePhraseLength(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  const totalDuration = Math.max(...notes.map(n => n.time + n.duration)) - Math.min(...notes.map(n => n.time));
  const noteCount = notes.length;
  
  return Math.min(1, noteCount / (totalDuration * 4)); // 4 notes per beat is good phrasing
}

function calculateNoteDensity(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  const totalDuration = Math.max(...notes.map(n => n.time + n.duration)) - Math.min(...notes.map(n => n.time));
  return notes.length / (totalDuration * 8); // 8 notes per second is good density
}

function calculateChordVoicing(notes: any[]): number {
  if (notes.length < 3) return 0;
  
  // Group notes by time to find chords
  const timeGroups: { [time: number]: number[] } = {};
  notes.forEach(note => {
    const time = Math.round(note.time * 4) / 4; // Quantize to quarter notes
    if (!timeGroups[time]) timeGroups[time] = [];
    timeGroups[time].push(note.note);
  });
  
  let voicingScore = 0;
  let chordCount = 0;
  
  Object.values(timeGroups).forEach(chord => {
    if (chord.length >= 3) {
      chordCount++;
      // Check for proper chord spacing
      const sortedChord = chord.sort((a, b) => a - b);
      let spacingScore = 0;
      
      for (let i = 1; i < sortedChord.length; i++) {
        const interval = sortedChord[i] - sortedChord[i - 1];
        if (interval >= 3 && interval <= 12) { // Good spacing
          spacingScore += 1;
        }
      }
      
      voicingScore += spacingScore / (sortedChord.length - 1);
    }
  });
  
  return chordCount > 0 ? voicingScore / chordCount : 0;
}

function calculateVoiceLeading(notes: any[]): number {
  if (notes.length < 4) return 0;
  
  // Group notes by time to find chord progressions
  const timeGroups: { [time: number]: number[] } = {};
  notes.forEach(note => {
    const time = Math.round(note.time * 4) / 4;
    if (!timeGroups[time]) timeGroups[time] = [];
    timeGroups[time].push(note.note);
  });
  
  const times = Object.keys(timeGroups).map(Number).sort((a, b) => a - b);
  let voiceLeadingScore = 0;
  let progressionCount = 0;
  
  for (let i = 1; i < times.length; i++) {
    const currentChord = timeGroups[times[i]].sort((a, b) => a - b);
    const previousChord = timeGroups[times[i - 1]].sort((a, b) => a - b);
    
    if (currentChord.length >= 3 && previousChord.length >= 3) {
      progressionCount++;
      
      // Calculate voice leading smoothness
      let smoothness = 0;
      const minDistance = Math.min(currentChord.length, previousChord.length);
      
      for (let j = 0; j < minDistance; j++) {
        const distance = Math.abs(currentChord[j] - previousChord[j]);
        if (distance <= 2) { // Smooth voice leading
          smoothness += 1;
        }
      }
      
      voiceLeadingScore += smoothness / minDistance;
    }
  }
  
  return progressionCount > 0 ? voiceLeadingScore / progressionCount : 0;
}

function calculateHarmonicRhythm(notes: any[]): number {
  if (notes.length < 4) return 0;
  
  // Group notes by time to find harmonic rhythm
  const timeGroups: { [time: number]: number[] } = {};
  notes.forEach(note => {
    const time = Math.round(note.time * 4) / 4;
    if (!timeGroups[time]) timeGroups[time] = [];
    timeGroups[time].push(note.note);
  });
  
  const times = Object.keys(timeGroups).map(Number).sort((a, b) => a - b);
  if (times.length < 2) return 0;
  
  // Calculate harmonic rhythm variety
  const intervals = [];
  for (let i = 1; i < times.length; i++) {
    intervals.push(times[i] - times[i - 1]);
  }
  
  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
  
  return Math.min(1, variance / 4); // Higher variance = better harmonic rhythm
}

function calculateRhythmicVariety(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  const durations = notes.map(n => n.duration);
  const uniqueDurations = new Set(durations.map(d => Math.round(d * 4) / 4)).size;
  
  return Math.min(1, uniqueDurations / 8); // More unique durations = better variety
}

function calculateSyncopation(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  let syncopatedNotes = 0;
  const totalNotes = notes.length;
  
  notes.forEach(note => {
    const beatPosition = (note.time * 4) % 1;
    if (beatPosition > 0.5 && beatPosition < 1) { // Off-beat
      syncopatedNotes++;
    }
  });
  
  return syncopatedNotes / totalNotes;
}

function calculateTimingQuality(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  // Check for proper note spacing
  const sortedNotes = notes.sort((a, b) => a.time - b.time);
  let timingScore = 0;
  
  for (let i = 1; i < sortedNotes.length; i++) {
    const current = sortedNotes[i];
    const previous = sortedNotes[i - 1];
    const gap = current.time - (previous.time + previous.duration);
    
    if (gap >= 0) { // No overlapping notes
      timingScore += 1;
    }
  }
  
  return timingScore / (sortedNotes.length - 1);
}

function calculateVelocityVariety(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  const velocities = notes.map(n => n.velocity);
  const minVel = Math.min(...velocities);
  const maxVel = Math.max(...velocities);
  
  return (maxVel - minVel) / 127;
}

function calculateDynamicShaping(notes: any[]): number {
  if (notes.length < 4) return 0;
  
  // Check for crescendo/diminuendo patterns
  const sortedNotes = notes.sort((a, b) => a.time - b.time);
  const velocities = sortedNotes.map(n => n.velocity);
  
  let shapingScore = 0;
  const segmentSize = Math.max(2, Math.floor(velocities.length / 4));
  
  for (let i = 0; i < velocities.length - segmentSize; i += segmentSize) {
    const segment = velocities.slice(i, i + segmentSize);
    const trend = calculateTrend(segment);
    
    if (Math.abs(trend) > 0.1) { // Significant trend
      shapingScore += 1;
    }
  }
  
  return shapingScore / Math.ceil(velocities.length / segmentSize);
}

function calculateVelocityRange(notes: any[]): number {
  if (notes.length < 2) return 0;
  
  const velocities = notes.map(n => n.velocity);
  const minVel = Math.min(...velocities);
  const maxVel = Math.max(...velocities);
  
  // Good velocity range is 40-120
  const range = maxVel - minVel;
  return Math.min(1, range / 80);
}

function calculateTrend(values: number[]): number {
  if (values.length < 2) return 0;
  
  const n = values.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = values.reduce((sum, y, x) => sum + x * y, 0);
  const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  return slope;
}

/**
 * Comprehensive MIDI quality validation - rejects poor/sparse output
 * Use this to validate BEFORE creating MIDI blobs
 */
export interface ComprehensiveMidiQuality {
  isAcceptable: boolean;
  score: number; // 0-100
  issues: string[];
  warnings: string[];
  metrics: {
    totalNotes: number;
    totalTracks: number;
    avgNotesPerTrack: number;
    velocityRange: [number, number];
    velocitySpread: number;
    timingVariance: number;
    estimatedSizeKB: number;
    hasEnoughNotes: boolean;
    hasDynamicRange: boolean;
    hasHumanTiming: boolean;
  };
}

export function validateMidiComprehensively(
  result: MidiGenerationResult,
  minTotalNotes: number = 150,
  minEstimatedSizeKB: number = 4
): ComprehensiveMidiQuality {
  const issues: string[] = [];
  const warnings: string[] = [];
  let score = 100;

  // Calculate metrics
  const tracks = result.tracks || [];
  const totalTracks = tracks.length;
  const allNotes = tracks.flatMap(t => t.notes || []);
  const totalNotes = allNotes.length;
  const avgNotesPerTrack = totalTracks > 0 ? totalNotes / totalTracks : 0;

  // Velocity analysis
  const velocities = allNotes.map(n => n.velocity);
  const minVel = Math.min(...velocities, 127);
  const maxVel = Math.max(...velocities, 0);
  const velocityRange: [number, number] = [minVel, maxVel];
  const velocitySpread = maxVel - minVel;

  // Timing variance (humanization check)
  const times = allNotes.map(n => n.time);
  const sortedTimes = [...times].sort((a, b) => a - b);
  const timeDiffs: number[] = [];
  for (let i = 1; i < sortedTimes.length; i++) {
    const diff = sortedTimes[i] - sortedTimes[i - 1];
    if (diff > 0.001) timeDiffs.push(diff); // Only non-simultaneous notes
  }
  const avgDiff = timeDiffs.reduce((a, b) => a + b, 0) / (timeDiffs.length || 1);
  const timingVariance = timeDiffs.reduce((sum, t) => sum + Math.pow(t - avgDiff, 2), 0) / (timeDiffs.length || 1);

  // Estimate file size (header ~150 bytes + ~7 bytes per note)
  const estimatedSizeKB = (150 + totalNotes * 7) / 1024;

  // Quality flags
  const hasEnoughNotes = totalNotes >= minTotalNotes;
  const hasDynamicRange = velocitySpread >= 35;
  const hasHumanTiming = timingVariance > 0.001 || totalNotes < 50;

  // VALIDATION CHECKS

  // 1. Total note count
  if (totalNotes < 50) {
    issues.push(`❌ CRITICALLY LOW NOTE COUNT: ${totalNotes} total (need 150+ for quality)`);
    score -= 50;
  } else if (totalNotes < minTotalNotes) {
    issues.push(`❌ TOO FEW NOTES: ${totalNotes} total (minimum: ${minTotalNotes})`);
    score -= 30;
  } else if (totalNotes < minTotalNotes * 1.5) {
    warnings.push(`⚠️  Low note density: ${totalNotes} (recommended: ${minTotalNotes * 2}+)`);
    score -= 10;
  }

  // 2. Track count
  if (totalTracks < 2) {
    issues.push(`❌ TOO FEW TRACKS: ${totalTracks} (need at least 2)`);
    score -= 25;
  } else if (totalTracks < 4) {
    warnings.push(`⚠️  Consider more tracks for richer sound (current: ${totalTracks})`);
    score -= 5;
  }

  // 3. Empty tracks
  const emptyTracks = tracks.filter(t => !t.notes || t.notes.length === 0);
  if (emptyTracks.length > 0) {
    issues.push(`❌ EMPTY TRACKS: ${emptyTracks.length} track(s) have no notes`);
    score -= 20;
  }

  // 4. Sparse tracks
  tracks.forEach((track, idx) => {
    const noteCount = track.notes?.length || 0;
    if (noteCount > 0 && noteCount < 15) {
      warnings.push(`⚠️  Track "${track.trackName || `Track ${idx + 1}`}" is sparse: ${noteCount} notes`);
      score -= 5;
    }
  });

  // 5. Velocity range (dynamic expression)
  if (velocitySpread < 20) {
    issues.push(`❌ ROBOTIC VELOCITIES: Range only ${velocitySpread} (need 35+)`);
    score -= 25;
  } else if (velocitySpread < 35) {
    warnings.push(`⚠️  Limited velocity range: ${velocitySpread} (recommended: 50+)`);
    score -= 10;
  }

  // 6. Estimated file size (3KB problem indicator)
  if (estimatedSizeKB < 2.5) {
    issues.push(`❌ FILE TOO SMALL: ~${estimatedSizeKB.toFixed(1)}KB (will be <3KB, unusable!)`);
    score -= 40;
  } else if (estimatedSizeKB < minEstimatedSizeKB) {
    issues.push(`❌ FILE SIZE TOO SMALL: ~${estimatedSizeKB.toFixed(1)}KB (minimum: ${minEstimatedSizeKB}KB)`);
    score -= 20;
  } else if (estimatedSizeKB < 6) {
    warnings.push(`⚠️  Small file: ~${estimatedSizeKB.toFixed(1)}KB (aim for 8KB+)`);
    score -= 5;
  }

  // 7. Timing humanization
  if (timingVariance < 0.0001 && totalNotes > 50) {
    warnings.push(`⚠️  Perfectly quantized (robotic timing)`);
    score -= 10;
  }

  // 8. Note range check
  const noteNumbers = allNotes.map(n => n.note);
  const minNote = Math.min(...noteNumbers, 108);
  const maxNote = Math.max(...noteNumbers, 21);
  const noteRange = maxNote - minNote;
  if (noteRange < 12) {
    warnings.push(`⚠️  Limited pitch range: ${noteRange} semitones (use more keyboard)`);
    score -= 5;
  }

  // Clamp score
  score = Math.max(0, Math.min(100, score));

  const isAcceptable = issues.length === 0 && score >= 50 && totalNotes >= minTotalNotes && estimatedSizeKB >= minEstimatedSizeKB;

  return {
    isAcceptable,
    score,
    issues,
    warnings,
    metrics: {
      totalNotes,
      totalTracks,
      avgNotesPerTrack,
      velocityRange,
      velocitySpread,
      timingVariance,
      estimatedSizeKB,
      hasEnoughNotes,
      hasDynamicRange,
      hasHumanTiming
    }
  };
}

/**
 * Log comprehensive quality report
 */
export function logComprehensiveQuality(report: ComprehensiveMidiQuality): void {
  console.log('\n🔍 ========== COMPREHENSIVE MIDI QUALITY REPORT ==========');
  console.log(`${report.isAcceptable ? '✅ ACCEPTABLE' : '❌ REJECTED'} | Score: ${report.score}/100`);
  console.log('\n📊 Metrics:');
  console.log(`   Total Notes: ${report.metrics.totalNotes} ${report.metrics.hasEnoughNotes ? '✅' : '❌'}`);
  console.log(`   Tracks: ${report.metrics.totalTracks}`);
  console.log(`   Avg Notes/Track: ${report.metrics.avgNotesPerTrack.toFixed(1)}`);
  console.log(`   Velocity: ${report.metrics.velocityRange[0]}-${report.metrics.velocityRange[1]} (spread: ${report.metrics.velocitySpread}) ${report.metrics.hasDynamicRange ? '✅' : '❌'}`);
  console.log(`   Timing Variance: ${report.metrics.timingVariance.toFixed(5)} ${report.metrics.hasHumanTiming ? '✅' : '❌'}`);
  console.log(`   Estimated Size: ${report.metrics.estimatedSizeKB.toFixed(2)}KB ${report.metrics.estimatedSizeKB >= 4 ? '✅' : '❌'}`);

  if (report.issues.length > 0) {
    console.log('\n🚨 CRITICAL ISSUES:');
    report.issues.forEach(issue => console.log(`   ${issue}`));
  }

  if (report.warnings.length > 0) {
    console.log('\n⚠️  WARNINGS:');
    report.warnings.forEach(warning => console.log(`   ${warning}`));
  }

  console.log('\n' + (report.isAcceptable ? '✅ Quality check PASSED' : '❌ Quality check FAILED - will retry with fallback') + '\n');
  console.log('=========================================================\n');
}
