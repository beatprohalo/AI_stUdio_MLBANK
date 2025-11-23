/**
 * Music Theory Service
 * Provides music theory utilities for generating musically coherent melodies
 */

export interface ScaleDefinition {
  name: string;
  intervals: number[]; // Semitones from root
  chordProgression?: number[][]; // Common chord progressions (scale degrees)
}

export interface ChordDefinition {
  root: number;
  notes: number[];
  name: string;
}

// Scale definitions
export const SCALES: { [key: string]: ScaleDefinition } = {
  major: {
    name: 'Major',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    chordProgression: [
      [0, 4, 5, 3], // I-V-vi-IV (very common pop progression)
      [0, 5, 3, 4], // I-vi-IV-V (50s progression)
      [0, 3, 4, 4], // I-vi-IV-IV (melancholic)
      [0, 4, 0, 5], // I-V-I-vi (strong resolution)
    ]
  },
  minor: {
    name: 'Natural Minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    chordProgression: [
      [0, 6, 3, 6], // i-VII-VI-VII (dramatic)
      [0, 5, 3, 4], // i-v-VI-VII (minor common)
      [0, 3, 4, 5], // i-VI-VII-v (ascending)
      [0, 4, 0, 5], // i-VII-i-v (resolution)
    ]
  },
  harmonicMinor: {
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    chordProgression: [
      [0, 5, 3, 4], // i-V-VI-VII (classic minor)
      [0, 4, 5, 0], // i-VII-V-i (strong)
    ]
  },
  dorian: {
    name: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    chordProgression: [
      [0, 6, 0, 6], // i-VII-i-VII (modal rock)
      [0, 3, 0, 3], // i-IV-i-IV (jazzy)
    ]
  },
  mixolydian: {
    name: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    chordProgression: [
      [0, 6, 0, 6], // I-bVII-I-bVII (rock)
      [0, 3, 6, 3], // I-IV-bVII-IV (bluesy)
    ]
  },
  pentatonic: {
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    chordProgression: [
      [0, 4, 0, 4], // I-V-I-V (simple)
    ]
  },
  blues: {
    name: 'Blues',
    intervals: [0, 3, 5, 6, 7, 10],
    chordProgression: [
      [0, 3, 0, 4], // I-IV-I-V (12-bar blues)
    ]
  }
};

// Note names for reference
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * Parse a key string like "C Major", "Am", "D# minor" into root note and scale
 */
export function parseKey(keyString: string): { root: number; scale: ScaleDefinition } {
  const normalized = keyString.trim().toLowerCase();
  
  // Extract note name
  let noteName = '';
  let scaleType = 'major';
  
  // Parse note (C, C#, Db, etc.)
  if (normalized.match(/^[a-g][#b]?/)) {
    const match = normalized.match(/^([a-g][#b]?)/);
    noteName = match![1].toUpperCase();
    
    // Convert flats to sharps for consistency
    if (noteName.includes('B')) {
      const noteMap: { [key: string]: string } = {
        'DB': 'C#', 'EB': 'D#', 'GB': 'F#', 'AB': 'G#', 'BB': 'A#'
      };
      noteName = noteMap[noteName] || noteName;
    }
  }
  
  // Parse scale type
  if (normalized.includes('harmonic')) {
    scaleType = 'harmonicMinor';
  } else if (normalized.includes('dorian')) {
    scaleType = 'dorian';
  } else if (normalized.includes('mixolydian')) {
    scaleType = 'mixolydian';
  } else if (normalized.includes('pentatonic')) {
    scaleType = 'pentatonic';
  } else if (normalized.includes('blues')) {
    scaleType = 'blues';
  } else if (normalized.includes('minor') || (normalized.endsWith('m') && !normalized.includes('major'))) {
    scaleType = 'minor';
  }
  
  // Convert note name to MIDI number (C4 = 60)
  const noteIndex = NOTE_NAMES.indexOf(noteName.replace('B', '#'));
  const root = noteIndex !== -1 ? 60 + noteIndex : 60; // Default to C4
  
  return {
    root,
    scale: SCALES[scaleType] || SCALES.major
  };
}

/**
 * Get all notes in a scale starting from a root note
 */
export function getScaleNotes(root: number, scale: ScaleDefinition, octaves: number = 2): number[] {
  const notes: number[] = [];
  
  for (let octave = 0; octave < octaves; octave++) {
    scale.intervals.forEach(interval => {
      notes.push(root + interval + (octave * 12));
    });
  }
  
  return notes;
}

/**
 * Build a chord from scale degree
 */
export function buildChord(root: number, scale: ScaleDefinition, degree: number, type: 'triad' | 'seventh' = 'triad'): ChordDefinition {
  const scaleNotes = getScaleNotes(root, scale, 3);
  const startIndex = degree % scale.intervals.length;
  
  const chordNotes: number[] = [];
  
  // Build triad (1-3-5)
  chordNotes.push(scaleNotes[startIndex]);
  chordNotes.push(scaleNotes[startIndex + 2] || scaleNotes[startIndex + 2 - scale.intervals.length]);
  chordNotes.push(scaleNotes[startIndex + 4] || scaleNotes[startIndex + 4 - scale.intervals.length]);
  
  // Add seventh if requested
  if (type === 'seventh') {
    chordNotes.push(scaleNotes[startIndex + 6] || scaleNotes[startIndex + 6 - scale.intervals.length]);
  }
  
  return {
    root: chordNotes[0],
    notes: chordNotes,
    name: `Chord ${degree + 1}`
  };
}

/**
 * Generate a chord progression
 */
export function generateChordProgression(
  root: number, 
  scale: ScaleDefinition, 
  totalChords: number = 8, // Total number of chords needed
  complexity: number = 0.5,
  harmonicControls?: {
    modalInterchange?: number;
    chromaticism?: number;
    voiceLeading?: number;
  }
): ChordDefinition[] {
  // Apply optional harmonic controls (currently uses complexity parameter, can be expanded later)
  const useModalInterchange = harmonicControls?.modalInterchange || 0;
  const useChromaticism = harmonicControls?.chromaticism || 0;
  // Note: These can be used to modify progression selection and chord extensions
  // EXPANDED progressions for more variety
  const expandedProgressions = {
    major: [
      [0, 4, 5, 3],       // I-V-vi-IV (pop standard)
      [0, 5, 3, 4],       // I-vi-IV-V (50s progression)
      [0, 3, 4, 5],       // I-vi-IV-V (variation)
      [0, 4, 0, 5],       // I-V-I-vi (strong resolution)
      [3, 4, 0, 5],       // vi-IV-I-V (emotional)
      [0, 2, 3, 4],       // I-iii-vi-IV (unique)
      [0, 4, 3, 5],       // I-V-vi-vi (melancholic)
      [5, 3, 4, 0]        // vi-vi-IV-I (resolution at end)
    ],
    minor: [
      [0, 6, 3, 6],       // i-VII-VI-VII (dark, dramatic)
      [0, 5, 3, 4],       // i-v-VI-VII (classic minor)
      [0, 3, 6, 4],       // i-VI-VII-VII (menacing)
      [0, 4, 3, 5],       // i-VII-VI-v (varied)
      [3, 4, 0, 5],       // VI-VII-i-v (builds to minor)
      [0, 0, 3, 4],       // i-i-VI-VII (repetitive dark - TRAP)
      [0, 2, 0, 3],       // i-III-i-VI (simple trap progression)
      [0, 3, 0, 4]        // i-VI-i-VII (Memphis trap style)
    ]
  };
  
  const progressions = scale.name.toLowerCase().includes('minor') ? 
    expandedProgressions.minor : 
    expandedProgressions.major;
  
  // Select progression based on style hints or random
  const selectedProgression = progressions[Math.floor(Math.random() * progressions.length)];
  
  const chords: ChordDefinition[] = [];
  
  // Determine chord type based on complexity - PREFER 7ths for richer sound
  // Changed threshold from 0.4 to 0.3 so more generations use 7th chords
  let chordType: 'triad' | 'seventh' = complexity > 0.3 ? 'seventh' : 'triad';
  
  // Generate chords with VARIATION - don't just repeat pattern blindly
  // Mix the base progression with variations
  for (let i = 0; i < totalChords; i++) {
    const baseIndex = i % selectedProgression.length;
    let degree = selectedProgression[baseIndex];
    
    // Add variation every 8 chords (every 2 loops of 4-chord progression)
    if (i > 0 && i % 8 === 0 && Math.random() < 0.5) {
      // Substitute with a related chord
      const substitutions: { [key: number]: number } = {
        0: 2,  // I → iii
        3: 5,  // vi → I (deceptive resolution)
        4: 1,  // V → ii (subdominant)
        5: 4   // vi → V
      };
      degree = substitutions[degree] !== undefined ? substitutions[degree] : degree;
    }
    
    const chord = buildChord(root, scale, degree, chordType);
    
    // Enhance voicing with octave doubling for fuller sound
    if (complexity > 0.5 && chord.notes.length >= 3) {
      // Add root note one octave higher
      const enhancedNotes = [...chord.notes, chord.notes[0] + 12];
      chords.push({
        ...chord,
        notes: enhancedNotes
      });
    } else {
      chords.push(chord);
    }
  }
  
  // Log the actual progression pattern
  const progressionPattern = chords.slice(0, Math.min(8, chords.length))
    .map((_, idx) => selectedProgression[idx % selectedProgression.length] + 1)
    .join('-');
  
  const avgNotesPerChord = (chords.reduce((sum, c) => sum + c.notes.length, 0) / chords.length).toFixed(1);
  console.log(`  Generated ${chords.length} ${chordType} chords (avg ${avgNotesPerChord} notes/chord)`);
  console.log(`  Progression: ${progressionPattern} | Pattern: ${selectedProgression.map(d => d + 1).join('-')}`);
  
  return chords;
}

/**
 * Generate a melody that fits a chord progression
 * NOW USES LEARNED PATTERNS from uploaded MIDI files!
 */
export function generateMelody(
  chords: ChordDefinition[],
  root: number,
  scale: ScaleDefinition,
  bars: number = 8,
  complexity: number = 0.5,
  bpm: number = 120,
  learnedPatterns?: {
    melodicIntervals?: number[];
    rhythmicPattern?: number[];
    noteRange?: { min: number; max: number };
    avgNotesPerBar?: number;
  }
): Array<{ note: number; velocity: number; time: number; duration: number }> {
  const melody: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  const scaleNotes = getScaleNotes(root, scale, 4); // Expanded range for melodies
  
  // Calculate timing
  const secondsPerBar = (60 / bpm) * 4; // 4 beats per bar
  const secondsPerBeat = 60 / bpm;
  const totalSeconds = secondsPerBar * bars;
  
  // 🎓 LOAD ADDITIONAL LEARNED PATTERNS from localStorage if not provided
  let finalLearnedPatterns = learnedPatterns;
  
  if (!finalLearnedPatterns || !finalLearnedPatterns.melodicIntervals) {
    try {
      if (typeof localStorage !== 'undefined') {
        const storedIntervals = localStorage.getItem('aiMusicStudioMelodicIntervals');
        const storedRhythms = localStorage.getItem('aiMusicStudioRhythmicPatterns');
        const storedRange = localStorage.getItem('aiMusicStudioNoteRange');
        const storedDensity = localStorage.getItem('aiMusicStudioNoteDensity');
        
        finalLearnedPatterns = {
          melodicIntervals: storedIntervals ? JSON.parse(storedIntervals) : undefined,
          rhythmicPattern: storedRhythms ? JSON.parse(storedRhythms) : undefined,
          noteRange: storedRange ? JSON.parse(storedRange) : undefined,
          avgNotesPerBar: storedDensity ? JSON.parse(storedDensity) : undefined
        };
        
        if (finalLearnedPatterns.melodicIntervals?.length) {
          console.log(`  🎓 LOADED ${finalLearnedPatterns.melodicIntervals.length} learned intervals from localStorage`);
        }
      }
    } catch (e) {
      console.warn('Could not load learned patterns from localStorage:', e);
    }
  }
  
  // 🎯 USE LEARNED NOTE DENSITY if available!
  const notesPerBar = finalLearnedPatterns?.avgNotesPerBar 
    ? Math.floor(finalLearnedPatterns.avgNotesPerBar)
    : Math.floor(12 + complexity * 20); // Fallback: 12-32 notes per bar
  const totalNotes = notesPerBar * bars;
  
  console.log(`  🎵 Generating melody with ${finalLearnedPatterns ? 'LEARNED' : 'DEFAULT'} patterns: ${totalNotes} notes (${notesPerBar} per bar)`);
  if (finalLearnedPatterns?.melodicIntervals) {
    console.log(`  🎓 Using ${finalLearnedPatterns.melodicIntervals.length} learned intervals from uploaded MIDI`);
  }
  if (finalLearnedPatterns?.rhythmicPattern) {
    console.log(`  🥁 Using ${finalLearnedPatterns.rhythmicPattern.length} learned rhythm values from uploaded MIDI`);
  }
  
  // Generate melodic contour (shape) for musicality
  const contour = generateMelodicContour(totalNotes, complexity);
  
  // Create phrases (4-bar segments with similar musical ideas)
  const notesPerPhrase = notesPerBar * 4;
  const numPhrases = Math.ceil(totalNotes / notesPerPhrase);
  
  // 🎯 Determine melodic range from learned patterns
  const minNoteRange = finalLearnedPatterns?.noteRange?.min || 60;
  const maxNoteRange = finalLearnedPatterns?.noteRange?.max || 84;
  
  for (let phrase = 0; phrase < numPhrases; phrase++) {
    const phraseStart = phrase * notesPerPhrase;
    const phraseEnd = Math.min(phraseStart + notesPerPhrase, totalNotes);
    
    // Each phrase has a characteristic interval pattern
    const phrasePattern = generatePhrasePattern(complexity);
    
    for (let i = phraseStart; i < phraseEnd; i++) {
      const localIndex = i - phraseStart;
      const currentTime = (i / totalNotes) * totalSeconds;
      
      // Find current chord
      const chordIndex = Math.floor((currentTime / totalSeconds) * chords.length);
      const currentChord = chords[Math.min(chordIndex, chords.length - 1)];
      
      // 🎯 Choose note using LEARNED INTERVALS if available!
      let note: number;
      
      if (i === phraseStart) {
        // Start phrase with a chord tone
        note = currentChord.notes[0];
      } else if (finalLearnedPatterns?.melodicIntervals && finalLearnedPatterns.melodicIntervals.length > 0) {
        // 🎓 USE LEARNED MELODIC INTERVALS from uploaded MIDI!
        const lastNote = melody[melody.length - 1].note;
        const intervalIndex = (i - phraseStart - 1) % finalLearnedPatterns.melodicIntervals.length;
        const learnedInterval = finalLearnedPatterns.melodicIntervals[intervalIndex];
        
        // Apply learned interval
        note = lastNote + learnedInterval;
        
        // Occasionally snap to chord tone for harmonic stability (30% of time)
        if (Math.random() < 0.3) {
          const nearestChordTone = currentChord.notes.reduce((nearest, chordNote) => {
            return Math.abs(chordNote - note) < Math.abs(nearest - note) ? chordNote : nearest;
          });
          note = nearestChordTone;
        }
      } else {
        // Fallback to original logic if no learned patterns
        const useChordTone = (localIndex % 4 === 0) || (Math.random() < 0.6);
        
        if (useChordTone) {
          const chordToneIdx = phrasePattern[localIndex % phrasePattern.length] % currentChord.notes.length;
          note = currentChord.notes[chordToneIdx];
        } else {
          const contourValue = contour[i];
          const noteIndex = Math.floor(contourValue * scaleNotes.length);
          note = scaleNotes[Math.min(noteIndex, scaleNotes.length - 1)];
        }
        
        // Add melodic motion
        if (i > phraseStart) {
          const lastNote = melody[melody.length - 1].note;
          const interval = note - lastNote;
          
          if (Math.abs(interval) > 12) {
            note = lastNote + Math.sign(interval) * (Math.abs(interval) % 12);
          }
        }
      }
      
      // 🎯 Constrain to LEARNED note range
      while (note < minNoteRange) note += 12;
      while (note > maxNoteRange) note -= 12;
      
      // 🎯 Rhythmic variety - USE LEARNED RHYTHM if available!
      let duration: number;
      
      if (finalLearnedPatterns?.rhythmicPattern && finalLearnedPatterns.rhythmicPattern.length > 0) {
        // 🥁 USE LEARNED RHYTHMIC PATTERN from uploaded MIDI!
        const rhythmIndex = (i - phraseStart) % finalLearnedPatterns.rhythmicPattern.length;
        const learnedDuration = finalLearnedPatterns.rhythmicPattern[rhythmIndex];
        duration = secondsPerBeat * learnedDuration;
        
        // Add slight variation (±10%) for humanization
        duration *= 0.9 + Math.random() * 0.2;
      } else {
        // Fallback to random rhythm selection
        const rhythmChoice = Math.random();
        
        if (rhythmChoice < 0.15) {
          duration = secondsPerBeat * 1.5; // Dotted quarter
        } else if (rhythmChoice < 0.4) {
          duration = secondsPerBeat; // Quarter note
        } else if (rhythmChoice < 0.7) {
          duration = secondsPerBeat * 0.5; // Eighth note
        } else if (rhythmChoice < 0.9) {
          duration = secondsPerBeat * 0.25; // Sixteenth note
        } else {
          duration = secondsPerBeat * 2; // Half note
        }
      }
      
      // Dynamic phrasing - crescendo and diminuendo
      const phrasePosition = localIndex / (notesPerPhrase || 1);
      const dynamicCurve = Math.sin(phrasePosition * Math.PI); // Arc shape
      const baseVelocity = 70 + dynamicCurve * 20;
      const velocity = Math.floor(baseVelocity + (Math.random() - 0.5) * 15);
      
      melody.push({
        note,
        velocity: Math.max(50, Math.min(110, velocity)),
        time: currentTime + (Math.random() - 0.5) * 0.02, // Humanize timing ±20ms
        duration: Math.min(duration, secondsPerBeat * 2)
      });
    }
  }
  
  console.log(`  ✅ Melody complete: ${melody.length} notes with varied rhythms and phrasing`);
  
  return melody;
}

/**
 * Generate a phrase pattern - a sequence of melodic intervals
 */
function generatePhrasePattern(complexity: number): number[] {
  const patterns = [
    [0, 1, 2, 1, 0, 1, 2, 0],     // Ascending then descending
    [0, 2, 1, 2, 0, 1, 0, 2],     // Arpeggiated
    [0, 0, 1, 1, 2, 2, 1, 0],     // Stepwise climb
    [0, 2, 0, 1, 2, 0, 1, 2],     // Repeated motif
    [2, 1, 0, 1, 2, 1, 0, 2],     // Inverted contour
    [0, 1, 0, 2, 1, 0, 2, 1]      // Syncopated feel
  ];
  
  // More complex = more patterns mixed
  if (complexity > 0.7) {
    // Combine two patterns
    const p1 = patterns[Math.floor(Math.random() * patterns.length)];
    const p2 = patterns[Math.floor(Math.random() * patterns.length)];
    return [...p1.slice(0, 4), ...p2.slice(4)];
  }
  
  return patterns[Math.floor(Math.random() * patterns.length)];
}

/**
 * Generate melodic contour (shape of the melody)
 */
export function generateMelodicContour(length: number, complexity: number): number[] {
  const contour: number[] = [];
  const shapes = ['ascending', 'descending', 'arch', 'valley', 'wave'];
  const shape = shapes[Math.floor(Math.random() * shapes.length)];
  
  for (let i = 0; i < length; i++) {
    const progress = i / length;
    let value = 0.5;
    
    switch (shape) {
      case 'ascending':
        value = progress;
        break;
      case 'descending':
        value = 1 - progress;
        break;
      case 'arch':
        value = Math.sin(progress * Math.PI);
        break;
      case 'valley':
        value = 1 - Math.sin(progress * Math.PI);
        break;
      case 'wave':
        value = 0.5 + 0.5 * Math.sin(progress * Math.PI * 4);
        break;
    }
    
    // Add random variation based on complexity
    value += (Math.random() - 0.5) * complexity * 0.3;
    value = Math.max(0, Math.min(1, value));
    
    contour.push(value);
  }
  
  return contour;
}

/**
 * Generate bass line that follows chord roots
 */
export function generateBassLine(
  chords: ChordDefinition[],
  bars: number = 8,
  bpm: number = 120,
  complexity: number = 0.5
): Array<{ note: number; velocity: number; time: number; duration: number }> {
  const bassLine: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  
  const secondsPerBar = (60 / bpm) * 4;
  const secondsPerBeat = 60 / bpm;
  const secondsPerChord = (secondsPerBar * bars) / chords.length;
  
  console.log(`  🔊 Generating bass line: ${chords.length} chords`);
  
  chords.forEach((chord, index) => {
    const time = index * secondsPerChord;
    
    // Root note on downbeat - use proper bass register
    let rootNote = chord.root;
    while (rootNote > 48) rootNote -= 12; // Bass register (C1-C3)
    
    bassLine.push({
      note: rootNote,
      velocity: 95 + Math.floor(Math.random() * 15),
      time,
      duration: secondsPerChord * 0.8
    });
    
    // Walking bass pattern - add more notes for groove
    if (complexity > 0.3) {
      const beatsInChord = secondsPerChord / secondsPerBeat;
      
      if (beatsInChord >= 2) {
        // Add fifth on beat 2 or 3
        let fifthNote = chord.notes[2] || chord.notes[1];
        while (fifthNote > 48) fifthNote -= 12;
        
        bassLine.push({
          note: fifthNote,
          velocity: 80 + Math.floor(Math.random() * 10),
          time: time + secondsPerBeat * 1.5,
          duration: secondsPerBeat * 0.6
        });
      }
      
      if (beatsInChord >= 4 && complexity > 0.5) {
        // Add passing tone or octave
        const nextChord = chords[index + 1] || chords[0];
        let nextRoot = nextChord.root;
        while (nextRoot > 48) nextRoot -= 12;
        
        // Chromatic approach to next chord
        const approachNote = nextRoot - 1;
        
        bassLine.push({
          note: approachNote,
          velocity: 75 + Math.floor(Math.random() * 10),
          time: time + secondsPerBeat * 3.5,
          duration: secondsPerBeat * 0.4
        });
      }
    }
  });
  
  console.log(`  ✅ Bass line complete: ${bassLine.length} notes`);
  
  return bassLine;
}

/**
 * Generate chord voicings for accompaniment
 */
export function generateChordVoicings(
  chords: ChordDefinition[],
  bars: number = 8,
  bpm: number = 120,
  complexity: number = 0.5
): Array<{ note: number; velocity: number; time: number; duration: number }> {
  const voicings: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  
  const secondsPerBar = (60 / bpm) * 4;
  const secondsPerBeat = 60 / bpm;
  const secondsPerChord = (secondsPerBar * bars) / chords.length;
  
  console.log(`  🎹 Generating chord voicings: ${chords.length} chords`);
  
  let totalChordNotes = 0;
  
  chords.forEach((chord, index) => {
    const time = index * secondsPerChord;
    
    // Play all chord notes simultaneously with slight strum effect
    chord.notes.forEach((note, noteIdx) => {
      const strumDelay = complexity > 0.5 ? noteIdx * 0.008 : 0; // 8ms strum for realism
      
      voicings.push({
        note,
        velocity: 62 - noteIdx * 2 + Math.floor(Math.random() * 10), // Top notes slightly louder
        time: time + strumDelay,
        duration: secondsPerChord * 0.95
      });
      
      totalChordNotes++;
    });
    
    // Add rhythmic chops for modern productions (repeat chord hits)
    if (complexity > 0.6 && secondsPerChord > secondsPerBeat) {
      const numChops = Math.floor(secondsPerChord / secondsPerBeat) - 1;
      
      for (let chop = 0; chop < numChops; chop++) {
        const chopTime = time + secondsPerBeat * (chop + 1);
        
        // Play partial chord (top 2-3 notes)
        const topNotes = chord.notes.slice(-3);
        
        topNotes.forEach((note, noteIdx) => {
          voicings.push({
            note,
            velocity: 45 + Math.floor(Math.random() * 10),
            time: chopTime + noteIdx * 0.005,
            duration: secondsPerBeat * 0.3
          });
          
          totalChordNotes++;
        });
      }
    }
  });
  
  console.log(`  ✅ Chord voicings complete: ${voicings.length} notes (${(totalChordNotes / chords.length).toFixed(1)} per chord)`);
  
  return voicings;
}

/**
 * Validate a melody for musical coherence
 */
export function validateMelody(
  melody: Array<{ note: number; time: number; duration: number }>,
  expectedBars: number,
  bpm: number
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  
  // Check minimum note count
  if (melody.length < 8) {
    issues.push(`Too few notes: ${melody.length} (expected at least 8)`);
  }
  
  // Check duration
  const expectedDuration = (60 / bpm) * 4 * expectedBars;
  const maxTime = Math.max(...melody.map(n => n.time + n.duration));
  
  if (maxTime < expectedDuration * 0.5) {
    issues.push(`Duration too short: ${maxTime.toFixed(1)}s (expected ~${expectedDuration.toFixed(1)}s)`);
  }
  
  // Check for repeated notes (boring melody)
  const uniqueNotes = new Set(melody.map(n => n.note));
  if (uniqueNotes.size < 4) {
    issues.push(`Too few unique notes: ${uniqueNotes.size} (melody lacks variety)`);
  }
  
  // Check for extreme intervals (melodic leaps)
  for (let i = 1; i < melody.length; i++) {
    const interval = Math.abs(melody[i].note - melody[i - 1].note);
    if (interval > 12) {
      issues.push(`Large melodic leap detected: ${interval} semitones`);
      break; // Only report once
    }
  }
  
  return {
    valid: issues.length === 0,
    issues
  };
}

/**
 * Parse bar count from prompt
 */
export function parseBarCount(prompt: string): number {
  const normalized = prompt.toLowerCase();
  
  // Look for patterns like "8 bars", "sixteen bars", "4-bar", etc.
  const barPatterns = [
    /(\d+)\s*[-\s]?bars?/i,
    /(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|sixteen|twenty|thirty)\s*[-\s]?bars?/i,
  ];
  
  for (const pattern of barPatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const barStr = match[1];
      
      // Convert word numbers to digits
      const wordToNumber: { [key: string]: number } = {
        'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12, 'sixteen': 16, 'twenty': 20, 'thirty': 32
      };
      
      const bars = wordToNumber[barStr] || parseInt(barStr);
      if (!isNaN(bars) && bars > 0 && bars <= 64) {
        return bars;
      }
    }
  }
  
  // Default to 8 bars if not specified
  return 8;
}

/**
 * Detect if user wants a loop or full composition
 */
export function detectLoopRequest(prompt: string): boolean {
  const normalized = prompt.toLowerCase();
  
  const loopIndicators = [
    'loop', 'repeating', 'pattern', 'repetitive', 'cycle',
    'simple', 'basic', 'minimal', 'just', 'only'
  ];
  
  const fullBeatIndicators = [
    'full beat', 'complete song', 'full composition', 'full track',
    'entire song', 'whole beat', 'complete beat', 'finished track'
  ];
  
  // Check for full beat indicators first
  if (fullBeatIndicators.some(indicator => normalized.includes(indicator))) {
    return false;
  }
  
  // Check for loop indicators
  if (loopIndicators.some(indicator => normalized.includes(indicator))) {
    return true;
  }
  
  // If requesting 8 bars or less without "full" keywords, likely a loop
  const bars = parseBarCount(prompt);
  if (bars <= 8 && !fullBeatIndicators.some(ind => normalized.includes(ind))) {
    return true;
  }
  
  return false;
}

/**
 * Parse tempo/BPM from prompt
 */
export function parseTempo(prompt: string): number | undefined {
  const normalized = prompt.toLowerCase();
  
  // Look for explicit BPM
  const bpmMatch = normalized.match(/(\d+)\s*bpm/i);
  if (bpmMatch) {
    const bpm = parseInt(bpmMatch[1]);
    if (bpm >= 40 && bpm <= 240) {
      return bpm;
    }
  }
  
  // Look for tempo markings
  const tempoMap: { [key: string]: number } = {
    'largo': 50, 'lento': 55, 'adagio': 65, 'andante': 80,
    'moderato': 100, 'allegro': 130, 'vivace': 150, 'presto': 180,
    'slow': 70, 'medium': 100, 'fast': 140, 'very fast': 180
  };
  
  for (const [tempo, bpm] of Object.entries(tempoMap)) {
    if (normalized.includes(tempo)) {
      return bpm;
    }
  }
  
  return undefined;
}

/**
 * Parse mood/style from prompt
 */
export function parseMood(prompt: string): string | undefined {
  const normalized = prompt.toLowerCase();
  
  const moods = [
    'happy', 'sad', 'energetic', 'calm', 'dramatic', 'mysterious',
    'uplifting', 'dark', 'bright', 'melancholic', 'joyful', 'tense',
    'relaxed', 'aggressive', 'peaceful', 'epic', 'romantic'
  ];
  
  for (const mood of moods) {
    if (normalized.includes(mood)) {
      return mood;
    }
  }
  
  return undefined;
}
