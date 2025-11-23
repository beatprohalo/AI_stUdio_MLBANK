import type { MidiTrack, ApiConfig } from '../types';

export interface MidiAnalysisResult {
  bpm: number;
  key: string;
  mood: string;
  genre: string;
  instruments: string[];
  humanization: string;
  pattern: string;
  description: string;
  // NEW: Extracted musical data for learning
  chordProgression?: string[];
  melodyNotes?: number[];
  melodicIntervals?: number[];
  rhythmicPattern?: number[];
  noteRange?: { min: number; max: number };
  avgNotesPerBar?: number;
}

// Simple MIDI parser to extract basic musical features
export const analyzeMidiFile = async (file: File, config: ApiConfig): Promise<MidiAnalysisResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        console.log('MIDI file loaded, starting analysis...');
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const midiData = new Uint8Array(arrayBuffer);
        
        console.log('MIDI data size:', midiData.length);
        
        // Parse MIDI file to extract basic features
        const features = parseMidiFeatures(midiData);
        console.log('Parsed features:', features);
        
        // Generate AI description based on extracted features
        const description = await generateMidiDescription(features, config);
        console.log('Generated description:', description);
        
        resolve({
          bpm: features.bpm,
          key: features.key,
          mood: features.mood,
          genre: features.genre,
          instruments: features.instruments,
          humanization: features.humanization,
          pattern: features.pattern,
          description: description,
          // Include extracted musical data
          chordProgression: features.chordProgression,
          melodyNotes: features.melodyNotes,
          melodicIntervals: features.melodicIntervals,
          rhythmicPattern: features.rhythmicPattern,
          noteRange: features.noteRange,
          avgNotesPerBar: features.avgNotesPerBar
        });
      } catch (error) {
        console.error('MIDI analysis error:', error);
        reject(error);
      }
    };
    
    reader.onerror = () => {
      console.error('Failed to read MIDI file');
      reject(new Error('Failed to read MIDI file'));
    };
    reader.readAsArrayBuffer(file);
  });
};

interface MidiFeatures {
  bpm: number;
  key: string;
  mood: string;
  genre: string;
  instruments: string[];
  humanization: string;
  pattern: string;
  // NEW: Actual learned melodic patterns from uploaded files
  chordProgression?: string[]; // Detected chord progression
  melodyNotes?: number[]; // Actual melody note sequence
  melodicIntervals?: number[]; // Sequence of intervals (e.g., [2, -1, 3, -2])
  rhythmicPattern?: number[]; // Note durations in beats
  noteRange?: { min: number; max: number }; // MIDI note range
  avgNotesPerBar?: number;
  commonPhraseLength?: number; // How many notes in typical phrases
}

const parseMidiFeatures = (midiData: Uint8Array): MidiFeatures => {
  // Basic MIDI parsing - this is a simplified version
  // In a real implementation, you'd use a proper MIDI parser library
  
  let bpm = 120; // Default
  let key = "C Major"; // Default
  let mood = "Neutral";
  let genre = "Unknown";
  let instruments: string[] = [];
  let humanization = "Quantized";
  let pattern = "Simple";
  
  // Try to extract tempo from MIDI data
  for (let i = 0; i < midiData.length - 6; i++) {
    // Look for tempo change events (0xFF 0x51)
    if (midiData[i] === 0xFF && midiData[i + 1] === 0x51) {
      const tempoBytes = midiData.slice(i + 3, i + 6);
      const tempo = (tempoBytes[0] << 16) | (tempoBytes[1] << 8) | tempoBytes[2];
      bpm = Math.round(60000000 / tempo);
      break;
    }
  }
  
  // EXTRACT ACTUAL MELODIC PATTERNS from uploaded MIDI
  const noteCounts = new Map<number, number>();
  const noteSequence: number[] = []; // Track actual note sequence
  const noteTimings: number[] = []; // Track note timings
  const noteDurations: number[] = []; // Track note durations
  const chordNotes: number[][] = []; // Track simultaneous notes (chords)
  let totalNotes = 0;
  let velocitySum = 0;
  let velocityCount = 0;
  let minNote = 127;
  let maxNote = 0;
  let currentTime = 0;
  let deltaTime = 0;
  
  // Parse MIDI more thoroughly to extract chords and timing
  for (let i = 0; i < midiData.length - 2; i++) {
    const byte = midiData[i];
    
    // Track delta time for rhythm extraction
    if (byte < 0x80) {
      deltaTime = (deltaTime << 7) | byte;
    } else {
      currentTime += deltaTime;
      deltaTime = 0;
    }
    
    // Look for note on events (0x90-0x9F)
    if ((byte & 0xF0) === 0x90) {
      const note = midiData[i + 1];
      const velocity = midiData[i + 2];
      
      if (velocity > 0) {
        noteCounts.set(note, (noteCounts.get(note) || 0) + 1);
        noteSequence.push(note); // Store actual note sequence
        noteTimings.push(currentTime);
        totalNotes++;
        velocitySum += velocity;
        velocityCount++;
        
        // Track range
        minNote = Math.min(minNote, note);
        maxNote = Math.max(maxNote, note);
        
        // Group simultaneous notes (within 50 ticks) as chords
        const recentNotes: number[] = [];
        for (let j = noteSequence.length - 1; j >= Math.max(0, noteSequence.length - 10); j--) {
          if (Math.abs(noteTimings[j] - currentTime) < 50) {
            recentNotes.push(noteSequence[j]);
          }
        }
        if (recentNotes.length >= 3) {
          chordNotes.push([...new Set(recentNotes)].sort((a, b) => a - b));
        }
      }
    }
    
    // Look for note off events to extract durations
    if ((byte & 0xF0) === 0x80 || ((byte & 0xF0) === 0x90 && midiData[i + 2] === 0)) {
      if (noteTimings.length > noteDurations.length) {
        const duration = currentTime - noteTimings[noteDurations.length];
        noteDurations.push(duration);
      }
    }
  }
  
  // Extract melodic intervals (the secret to human-like melodies!)
  const melodicIntervals: number[] = [];
  for (let i = 1; i < noteSequence.length && i < 100; i++) {
    const interval = noteSequence[i] - noteSequence[i - 1];
    // Only include if notes are not simultaneous (chord)
    if (Math.abs(noteTimings[i] - noteTimings[i - 1]) > 50) {
      melodicIntervals.push(interval);
    }
  }
  
  // Extract rhythmic pattern (normalize durations relative to tempo)
  const beatDuration = 480; // Standard MIDI ticks per beat
  const rhythmicPattern: number[] = noteDurations
    .slice(0, 32) // First 32 notes
    .map(dur => Math.round((dur / beatDuration) * 4) / 4); // Quantize to 16th notes
  
  // Extract chord progression from simultaneous notes
  const chordProgression: string[] = [];
  const uniqueChords = new Map<string, number[]>();
  
  for (const chord of chordNotes) {
    if (chord.length >= 3) {
      const chordKey = chord.join(',');
      if (!uniqueChords.has(chordKey)) {
        uniqueChords.set(chordKey, chord);
        const chordName = analyzeChord(chord);
        if (chordName && !chordProgression.includes(chordName)) {
          chordProgression.push(chordName);
        }
      }
    }
  }
  
  // Calculate average notes per bar (for density)
  const secondsPerBar = (60 / bpm) * 4;
  const totalBars = Math.max(1, (noteTimings[noteTimings.length - 1] || 0) / (beatDuration * 4));
  const avgNotesPerBar = totalNotes > 0 ? totalNotes / totalBars : 8;
  
  // Find common phrase lengths (4, 8, 16 notes are common)
  const commonPhraseLength = noteSequence.length > 0 ? 
    (noteSequence.length <= 8 ? 4 : 8) : 8;
  
  // Determine key based on note frequency
  if (noteCounts.size > 0) {
    const sortedNotes = Array.from(noteCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([note]) => note % 12);
    
    key = determineKey(sortedNotes);
  }
  
  // Determine mood based on velocity and note patterns
  const avgVelocity = velocityCount > 0 ? velocitySum / velocityCount : 64;
  if (avgVelocity > 80) {
    mood = "Energetic";
  } else if (avgVelocity < 50) {
    mood = "Calm";
  } else {
    mood = "Moderate";
  }
  
  // Determine genre based on BPM and patterns
  if (bpm > 140) {
    genre = "Electronic/Dance";
  } else if (bpm > 120) {
    genre = "Pop/Rock";
  } else if (bpm > 80) {
    genre = "Jazz/Blues";
  } else {
    genre = "Classical/Ballad";
  }
  
  // Basic instrument detection (simplified)
  instruments = ["Piano", "Synthesizer"];
  
  // Determine humanization based on timing patterns
  humanization = "Quantized with slight variation";
  
  // Determine pattern type
  if (totalNotes > 100) {
    pattern = "Complex melodic";
  } else if (totalNotes > 50) {
    pattern = "Moderate melodic";
  } else {
    pattern = "Simple melodic";
  }
  
  console.log('📊 MIDI Analysis Results:');
  console.log(`  - Chord Progression: ${chordProgression.join(' → ')}`);
  console.log(`  - Melody Notes: ${noteSequence.length} notes`);
  console.log(`  - Melodic Intervals: ${melodicIntervals.slice(0, 10).join(', ')}...`);
  console.log(`  - Rhythmic Pattern: ${rhythmicPattern.slice(0, 8).join(', ')}...`);
  console.log(`  - Note Range: ${minNote}-${maxNote}`);
  console.log(`  - Avg Notes/Bar: ${avgNotesPerBar.toFixed(1)}`);
  
  return {
    bpm,
    key,
    mood,
    genre,
    instruments,
    humanization,
    pattern,
    // Return actual learned patterns
    chordProgression: chordProgression.length > 0 ? chordProgression : undefined,
    melodyNotes: noteSequence.length > 0 ? noteSequence : undefined,
    melodicIntervals: melodicIntervals.length > 0 ? melodicIntervals : undefined,
    rhythmicPattern: rhythmicPattern.length > 0 ? rhythmicPattern : undefined,
    noteRange: minNote < 127 ? { min: minNote, max: maxNote } : undefined,
    avgNotesPerBar,
    commonPhraseLength
  };
};

/**
 * Analyze a chord (array of MIDI notes) and return its name
 */
const analyzeChord = (notes: number[]): string | undefined => {
  if (notes.length < 3) return undefined;
  
  // Normalize to root position (lowest note = 0)
  const root = notes[0];
  const intervals = notes.slice(1).map(n => (n - root) % 12);
  intervals.unshift(0);
  intervals.sort((a, b) => a - b);
  
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const rootName = noteNames[root % 12];
  
  // Common chord patterns (intervals from root)
  const chordPatterns: { [key: string]: number[] } = {
    'Major': [0, 4, 7],
    'Minor': [0, 3, 7],
    'Diminished': [0, 3, 6],
    'Augmented': [0, 4, 8],
    'Major7': [0, 4, 7, 11],
    'Minor7': [0, 3, 7, 10],
    'Dominant7': [0, 4, 7, 10],
    'Minor7b5': [0, 3, 6, 10],
    'Major9': [0, 4, 7, 11, 14],
    'Minor9': [0, 3, 7, 10, 14],
    'Sus2': [0, 2, 7],
    'Sus4': [0, 5, 7],
    '6': [0, 4, 7, 9],
    'Minor6': [0, 3, 7, 9]
  };
  
  // Match intervals to chord patterns
  for (const [chordType, pattern] of Object.entries(chordPatterns)) {
    if (pattern.length === intervals.length && 
        pattern.every((interval, i) => Math.abs(interval - intervals[i]) <= 1)) {
      return `${rootName}${chordType === 'Major' ? '' : chordType}`;
    }
  }
  
  // Default to Major or Minor based on third
  if (intervals.includes(4) || intervals.includes(5)) {
    return `${rootName}`;
  } else if (intervals.includes(3)) {
    return `${rootName}m`;
  }
  
  return `${rootName}`;
};

const determineKey = (noteClasses: number[]): string => {
  // Simplified key detection based on note frequency
  const majorKeys = [
    "C Major", "G Major", "D Major", "A Major", "E Major", "B Major", "F# Major",
    "F Major", "Bb Major", "Eb Major", "Ab Major", "Db Major"
  ];
  
  const minorKeys = [
    "A Minor", "E Minor", "B Minor", "F# Minor", "C# Minor", "G# Minor", "D# Minor",
    "D Minor", "G Minor", "C Minor", "F Minor", "Bb Minor"
  ];
  
  // This is a very simplified key detection
  // In reality, you'd analyze the actual note relationships
  return majorKeys[0]; // Default to C Major
};

const generateMidiDescription = async (features: MidiFeatures, config: ApiConfig): Promise<string> => {
  const prompt = `Analyze this MIDI file with the following characteristics:
- BPM: ${features.bpm}
- Key: ${features.key}
- Mood: ${features.mood}
- Genre: ${features.genre}
- Instruments: ${features.instruments.join(', ')}
- Humanization: ${features.humanization}
- Pattern: ${features.pattern}

Provide a detailed musical description that captures the essence of this MIDI file for learning purposes. Focus on:
1. The musical style and genre characteristics
2. The rhythmic and melodic patterns
3. The performance feel and humanization
4. The overall mood and energy

Keep the description concise but descriptive, suitable for a machine learning system.`;

  try {
    if (config.endpoint === 'google') {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: config.apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text.trim();
    } else {
      // For local LLMs, you'd implement similar logic
      return `${features.genre} style with ${features.mood.toLowerCase()} mood, ${features.pattern} pattern, ${features.humanization} feel`;
    }
  } catch (error) {
    console.error('Failed to generate MIDI description:', error);
    return `${features.genre} style with ${features.mood.toLowerCase()} mood, ${features.pattern} pattern`;
  }
};
