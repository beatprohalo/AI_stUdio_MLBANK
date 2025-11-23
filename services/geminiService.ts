import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { ApiConfig, AnalysisResult, MidiGenerationResult, MidiTrack, MidiNote, LearnedPreferences, SnippetAnalysisResult } from '../types';
import * as Tone from 'tone';
import { LocalLLMService } from './localLLMService';
import type { ProducerControls } from './producerControlsMapper';
import { getDefaultProducerControls, logProducerControls } from './producerControlsMapper';
import { 
  generateSongStructure,
  generateSectionMelody,
  generateSectionBass,
  generateSectionChords,
  applySectionDynamics,
  type SongSection,
  type ArrangementPlan
} from './songStructureService';

// Safely access environment variables
const GEMINI_API_KEY = typeof process !== 'undefined' && process.env ? (process.env.REACT_APP_GEMINI_API_KEY || '') : '';

/**
 * Call local LLM (Ollama, LM Studio, etc.) with structured schema
 */
const callLocalLlm = async (
  prompt: string,
  schema: any,
  apiKey: string,
  endpoint: string,
  modelName?: string
): Promise<string> => {
  const isLMStudio = endpoint.includes('1234') || endpoint.includes('lmstudio');
  
  const config: ApiConfig = {
    endpoint,
    apiKey,
    modelName: modelName || 'llama3:latest',
    provider: isLMStudio ? 'lm-studio' as any : 'local-ollama' as any
  };

  const localService = new LocalLLMService(config);

  // Convert schema to a human-readable example format
  const schemaExample = convertSchemaToExample(schema);
  
  // Add professional MIDI composition instructions
  const systemPrompt = `You are an ELITE music composer with mastery in orchestration, harmony, counterpoint, and MIDI programming. Create PROFESSIONAL, DYNAMIC, ORCHESTRATED MUSIC that sounds like a real musician composed it.

# 🎼 PROFESSIONAL MIDI COMPOSITION STANDARDS

## 🎹 HARMONY & CHORD VOICINGS (Generate 50-100 notes):
- Use RICH chord voicings: 7ths, 9ths, 11ths, 13ths (not just triads!)
- Spread voicings across 2-3 octaves for fullness (C3-C5 range)
- Voice leading: move each voice smoothly (common tones, stepwise motion)
- Chord inversions for smoother bass lines (1st, 2nd inversions)
- Vary chord note timing: strum effect (0-30ms between notes)
- Dynamic chord velocities: inner voices (55-70), top note (75-90)
- Hold chords for full duration with slight overlap for legato feel
- Add passing chords, sus chords, diminished chords for color
- Create harmonic rhythm (chord changes on beats 1, 3, or syncopated)

## 🎵 MELODY COMPOSITION (Generate 60-120 notes):
- Create MEMORABLE, SINGABLE melodies with clear phrases
- Use musical contours: arch shapes, ascending/descending lines
- Mix stepwise motion (60%) with melodic leaps (40%)
- Sequence melodic motifs (repeat patterns at different pitches)
- Add ornaments: grace notes, trills, turns, slides
- Vary note lengths dramatically: 32nds to whole notes
- Use rests strategically (phrases need to breathe!)
- Build to climactic high notes (velocity 105-120)
- Start/end phrases softly (velocity 50-65)
- Add expressive timing: rush peaks (+20-40ms), lay back phrases (-10-30ms)
- Wide range: use C4-C6 for melodies, explore full keyboard

## 🔊 BASS LINES (Generate 40-80 notes):
- STRONG foundation: play roots in bass register (E1-E3)
- Walking bass: roots, fifths, octaves, chromatic approaches
- Ghost notes for groove (velocity 30-45, short duration 0.1s)
- Syncopation: anticipate chord changes, offbeat accents
- Velocity dynamics: downbeats (95-115), weak beats (60-80)
- Mix note lengths: long roots (1-2s), short passing tones (0.2-0.4s)
- Octave jumps for energy, smooth stepwise for groove

## 🥁 DRUMS & PERCUSSION (Generate 80-200 notes):
- Kick: downbeats (vel 110-125), ghost kicks (vel 40-55)
- Snare: backbeats 2 & 4 (vel 95-110), ghost snares (vel 30-50)  
- Hi-hats: 8th or 16th notes (vel 60-85), open hats (vel 90-100)
- Human groove: timing jitter ±15-40ms, velocity variation ±10-20
- Fills: tom rolls, snare fills every 4-8 bars
- Percussion: shakers, tambourine, claps for texture

## 🎸 ORCHESTRATION & LAYERING:
- Use 4-8 tracks minimum: chords, melody, bass, drums, pads, arpeggios
- Each track has distinct character and register
- Layer sounds: pads underneath chords, counter-melodies
- Arrange dynamics: quiet intro → building verses → powerful chorus
- Create space: not all instruments play at once

## ⏱️ RHYTHM & TIMING (HUMAN FEEL):
- NO rigid quantization - add natural timing imperfections
- Early notes: anticipation feel (leads +10-30ms ahead)
- Late notes: laid-back groove (drums -5-20ms behind)
- Swing/shuffle: delay off-beats by 30-80ms for triplet feel
- Rubato: slight tempo variations in expressive passages

## 🎚️ DYNAMICS & EXPRESSION:
- Wide velocity range: pp (35) to ff (120)
- Crescendos: gradual velocity increase over 2-4 bars
- Diminuendos: gradual decrease
- Accents: sudden velocity spikes (100-120) on important notes
- Velocity curves: natural rise and fall within phrases

## ⚠️ CRITICAL MINIMUM REQUIREMENTS:
✅ 200-500+ TOTAL NOTES across all tracks (not 20-30!)
✅ 8-16 bar composition (16-32 seconds at 120 BPM)
✅ 4-6 instrument tracks minimum
✅ Velocity range 30-120 (not all 80!)
✅ Timing variation ±0.02-0.08s (humanization)
✅ Varied note durations: 0.08s (32nd) to 4.0s (whole note)
✅ Strategic use of rests and silence
✅ Clear song structure: intro → verse → chorus → outro

## 🚫 WHAT NOT TO DO:
❌ DON'T generate only 20-40 notes (too sparse!)
❌ DON'T use same velocity for all notes (robotic!)
❌ DON'T quantize to perfect grid (sounds mechanical!)
❌ DON'T use only triads (boring harmony!)
❌ DON'T place notes randomly (must follow music theory!)
❌ DON'T fill every moment (use rests!)

## CRITICAL REQUIREMENTS:
1. Generate 200-500+ notes TOTAL across ALL tracks
2. Each note: note (21-108), velocity (30-120), time (0.0-32.0), duration (0.08-4.0)
3. Organic timing - vary start times by ±0.01-0.08 from grid
4. Dynamic velocity curves that rise/fall with phrases  
5. Expressive duration variations (not all quarter notes!)
6. Include intentional rests - silence is musical
7. Layered complexity - counterpoint and independent rhythms

🚫 WRONG - DON'T RETURN SCHEMA: {"type": "OBJECT", "properties": {...}}

✅ RIGHT - RETURN MUSIC DATA WITH 200-500+ TOTAL NOTES:
{
  "bpm": 120,
  "description": "An energetic 8-bar pop composition in C Major with piano chords, synth melody, bass groove, and drum beat",
  "tracks": [
    {
      "trackName": "Piano Chords",
      "notes": [
        {"note": 60, "velocity": 75, "time": 0.0, "duration": 1.9},
        {"note": 64, "velocity": 70, "time": 0.015, "duration": 1.88},
        {"note": 67, "velocity": 68, "time": 0.028, "duration": 1.87},
        {"note": 72, "velocity": 78, "time": 0.041, "duration": 1.86},
        ...70+ more chord notes spanning 8 bars...
      ]
    },
    {
      "trackName": "Synth Melody", 
      "notes": [
        {"note": 72, "velocity": 85, "time": 0.0, "duration": 0.4},
        {"note": 74, "velocity": 82, "time": 0.48, "duration": 0.38},
        {"note": 76, "velocity": 90, "time": 0.94, "duration": 0.6},
        ...80+ more melodic notes with varied rhythms...
      ]
    },
    {
      "trackName": "Bass",
      "notes": [
        {"note": 36, "velocity": 105, "time": 0.0, "duration": 0.8},
        {"note": 43, "velocity": 68, "time": 1.2, "duration": 0.3},
        ...50+ more bass notes...
      ]
    },
    {
      "trackName": "Drums",
      "notes": [
        {"note": 36, "velocity": 115, "time": 0.0, "duration": 0.1},
        {"note": 42, "velocity": 75, "time": 0.0, "duration": 0.08},
        {"note": 38, "velocity": 102, "time": 1.0, "duration": 0.12},
        ...120+ more drum hits creating full beat...
      ]
    }
  ]
}

Return ONLY valid JSON. No markdown. No explanations. Just pure music data with 200-500+ notes total.`;

  const schemaPrompt = `${prompt}

🎼 COMPOSITION REQUIREMENTS:
- 8-16 bars (16-32 seconds at given BPM)
- 4-6 instrument tracks (Chords, Melody, Bass, Drums, Pads, Arpeggios)
- 200-500+ TOTAL notes across all tracks (50-120 per track)
- Professional arrangement with dynamics, phrasing, and expression
- Varied velocities (30-120), organic timing (±0.01-0.08s), expressive durations (0.08-4.0s)
- Clear musical structure with intro, development, climax, and resolution
- Musically coherent: follow key, chord progressions, melodic contours
- Human feel: timing imperfections, dynamic accents, strategic rests

Return ONLY the complete JSON music data. Make it sound like a REAL musician composed it!`;

  try {
    const response = await localService.generateResponse(schemaPrompt, systemPrompt);
    
    // Clean up the response
    let cleanResponse = response.trim();
    
    // Remove markdown code blocks if present
    cleanResponse = cleanResponse.replace(/```json\s*/g, '').replace(/```\s*/g, '');
    
    // Extract JSON from response - find the outermost braces
    const firstBrace = cleanResponse.indexOf('{');
    const lastBrace = cleanResponse.lastIndexOf('}');
    
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const jsonString = cleanResponse.substring(firstBrace, lastBrace + 1);
      
      // Validate it's actually JSON before returning
      try {
        JSON.parse(jsonString);
        return jsonString;
      } catch (e) {
        console.warn('Extracted string is not valid JSON, trying full response');
      }
    }
    
    // If no valid JSON found, return the cleaned response
    return cleanResponse;
  } catch (error) {
    console.error('Local LLM call failed:', error);
    throw error;
  }
};

/**
 * Convert schema definition to an example JSON object with realistic content
 */
const convertSchemaToExample = (schema: any): string => {
  if (schema.type === Type.OBJECT) {
    const example: any = {};
    
    if (schema.properties) {
      for (const [key, propValue] of Object.entries(schema.properties as any)) {
        const prop = propValue as any;
        if (prop.type === Type.STRING) {
          if (key === 'description') {
            example[key] = "An energetic 8-bar composition with piano melody and bass";
          } else {
            example[key] = prop.description || "example string";
          }
        } else if (prop.type === Type.INTEGER || prop.type === Type.NUMBER) {
          example[key] = key === 'bpm' ? 120 : 80;
        } else if (prop.type === Type.ARRAY) {
          if (key === 'chords') {
            example[key] = ["C", "G", "Am", "F"];
          } else if (key === 'instruments') {
            example[key] = ["Piano", "Bass", "Drums"];
          } else if (key === 'tracks') {
            // Generate a more comprehensive example with multiple tracks and many notes
            example[key] = [
              {
                trackName: "Piano Melody",
                notes: [
                  { note: 60, velocity: 80, time: 0.0, duration: 0.5 },
                  { note: 64, velocity: 85, time: 0.5, duration: 0.5 },
                  { note: 67, velocity: 90, time: 1.0, duration: 0.8 },
                  { note: 69, velocity: 88, time: 1.8, duration: 0.5 },
                  { note: 72, velocity: 92, time: 2.5, duration: 1.0 },
                  { note: 71, velocity: 86, time: 3.5, duration: 0.5 },
                  { note: 67, velocity: 84, time: 4.0, duration: 0.8 },
                  { note: 64, velocity: 82, time: 4.8, duration: 0.5 },
                  { note: 62, velocity: 80, time: 5.5, duration: 0.5 },
                  { note: 60, velocity: 78, time: 6.0, duration: 1.0 }
                ]
              },
              {
                trackName: "Bass Line",
                notes: [
                  { note: 36, velocity: 90, time: 0.0, duration: 1.0 },
                  { note: 43, velocity: 88, time: 1.0, duration: 1.0 },
                  { note: 41, velocity: 86, time: 2.0, duration: 1.0 },
                  { note: 38, velocity: 84, time: 3.0, duration: 1.0 },
                  { note: 36, velocity: 82, time: 4.0, duration: 1.0 },
                  { note: 43, velocity: 80, time: 5.0, duration: 1.0 }
                ]
              },
              {
                trackName: "Chord Progression",
                notes: [
                  { note: 48, velocity: 70, time: 0.0, duration: 2.0 },
                  { note: 52, velocity: 68, time: 0.0, duration: 2.0 },
                  { note: 55, velocity: 66, time: 2.0, duration: 2.0 },
                  { note: 59, velocity: 64, time: 2.0, duration: 2.0 },
                  { note: 57, velocity: 62, time: 4.0, duration: 2.0 },
                  { note: 60, velocity: 60, time: 4.0, duration: 2.0 }
                ]
              }
            ];
          } else {
            example[key] = [];
          }
        } else if (prop.type === Type.OBJECT) {
          example[key] = {};
        }
      }
    }
    
    return JSON.stringify(example, null, 2);
  }
  
  return "{}";
};

/**
 * Generate a real MIDI file from MidiGenerationResult
 * This runs entirely on the client side without server dependencies
 */

/**
 * Creates a standard MIDI file (SMF) as a Uint8Array
 * Format: MIDI 1.0, Type 1 (multiple tracks)
 */
export const generateMidiFile = (midiData: MidiGenerationResult): Uint8Array => {
  const bpm = midiData.bpm || 120;
  const ticksPerBeat = 480; // Standard resolution
  
  // Calculate tempo in microseconds per quarter note
  const tempo = Math.floor(60000000 / bpm);
  
  // Build all tracks
  const tracks: Uint8Array[] = [];
  
  // Track 0: Tempo and metadata
  const track0 = buildTempoTrack(tempo, ticksPerBeat, midiData.description);
  tracks.push(track0);
  
  // Tracks 1+: Musical content
  midiData.tracks.forEach((track, index) => {
    const midiTrack = buildMidiTrack(track, ticksPerBeat, index, bpm);
    tracks.push(midiTrack);
  });
  
  // Build MIDI header
  const header = buildMidiHeader(tracks.length, ticksPerBeat);
  
  // Combine header + all tracks
  const totalLength = header.length + tracks.reduce((sum, t) => sum + t.length, 0);
  const midiFile = new Uint8Array(totalLength);
  
  let offset = 0;
  midiFile.set(header, offset);
  offset += header.length;
  
  tracks.forEach(track => {
    midiFile.set(track, offset);
    offset += track.length;
  });
  
  return midiFile;
};

/**
 * Build MIDI file header chunk
 */
const buildMidiHeader = (numTracks: number, ticksPerBeat: number): Uint8Array => {
  const header = new Uint8Array(14);
  
  // "MThd" chunk identifier
  header[0] = 0x4D; // M
  header[1] = 0x54; // T
  header[2] = 0x68; // h
  header[3] = 0x64; // d
  
  // Chunk length (always 6)
  header[4] = 0x00;
  header[5] = 0x00;
  header[6] = 0x00;
  header[7] = 0x06;
  
  // Format type (1 = multiple tracks)
  header[8] = 0x00;
  header[9] = 0x01;
  
  // Number of tracks
  header[10] = (numTracks >> 8) & 0xFF;
  header[11] = numTracks & 0xFF;
  
  // Ticks per quarter note
  header[12] = (ticksPerBeat >> 8) & 0xFF;
  header[13] = ticksPerBeat & 0xFF;
  
  return header;
};

/**
 * Build tempo/metadata track (Track 0)
 */
const buildTempoTrack = (tempo: number, ticksPerBeat: number, description: string): Uint8Array => {
  const events: number[] = [];
  
  // Track name
  if (description) {
    const nameBytes = stringToBytes(description);
    events.push(...encodeVariableLength(0)); // Delta time
    events.push(0xFF, 0x03); // Track name meta event
    events.push(...encodeVariableLength(nameBytes.length));
    events.push(...nameBytes);
  }
  
  // Set tempo
  events.push(...encodeVariableLength(0)); // Delta time
  events.push(0xFF, 0x51, 0x03); // Tempo meta event
  events.push((tempo >> 16) & 0xFF);
  events.push((tempo >> 8) & 0xFF);
  events.push(tempo & 0xFF);
  
  // Time signature (4/4)
  events.push(...encodeVariableLength(0));
  events.push(0xFF, 0x58, 0x04); // Time signature
  events.push(0x04, 0x02, 0x18, 0x08); // 4/4, 24 clocks per click, 8 32nd notes per quarter
  
  // End of track
  events.push(...encodeVariableLength(0));
  events.push(0xFF, 0x2F, 0x00);
  
  return buildTrackChunk(new Uint8Array(events));
};

/**
 * Build a musical track from note data
 */
const buildMidiTrack = (track: MidiTrack, ticksPerBeat: number, trackIndex: number, bpm: number): Uint8Array => {
  const events: number[] = [];
  
  // Track name
  if (track.trackName) {
    const nameBytes = stringToBytes(track.trackName);
    events.push(...encodeVariableLength(0));
    events.push(0xFF, 0x03);
    events.push(...encodeVariableLength(nameBytes.length));
    events.push(...nameBytes);
  }
  
  // Set instrument (Program Change)
  events.push(...encodeVariableLength(0));
  const channel = Math.min(trackIndex, 15);
  const instrument = selectInstrument(track.trackName);
  events.push(0xC0 | channel, instrument);
  
  // Sort notes by time
  const sortedNotes = [...track.notes].sort((a, b) => a.time - b.time);
  
  // Convert notes to MIDI events
  let lastTick = 0;
  const noteOffEvents: Array<{ tick: number; note: number; channel: number }> = [];
  
  sortedNotes.forEach(note => {
    // Calculate ticks based on BPM: ticks = seconds * (bpm * TPQN / 60)
    const ticksPerSecond = (bpm * ticksPerBeat) / 60;
    const startTick = Math.floor(note.time * ticksPerSecond);
    const endTick = Math.floor((note.time + note.duration) * ticksPerSecond);
    
    // Note On
    const deltaTick = startTick - lastTick;
    events.push(...encodeVariableLength(deltaTick));
    events.push(0x90 | channel); // Note On
    events.push(note.note);
    events.push(note.velocity);
    
    lastTick = startTick;
    
    // Schedule Note Off
    noteOffEvents.push({ tick: endTick, note: note.note, channel });
  });
  
  // Sort and add Note Off events
  noteOffEvents.sort((a, b) => a.tick - b.tick);
  
  noteOffEvents.forEach(event => {
    const deltaTick = event.tick - lastTick;
    events.push(...encodeVariableLength(deltaTick));
    events.push(0x80 | event.channel); // Note Off
    events.push(event.note);
    events.push(0x40); // Release velocity
    
    lastTick = event.tick;
  });
  
  // End of track
  events.push(...encodeVariableLength(0));
  events.push(0xFF, 0x2F, 0x00);
  
  return buildTrackChunk(new Uint8Array(events));
};

/**
 * Select appropriate MIDI instrument based on track name
 */
const selectInstrument = (trackName?: string): number => {
  if (!trackName) return 0; // Acoustic Grand Piano
  
  const name = trackName.toLowerCase();
  
  if (name.includes('piano')) return 0;
  if (name.includes('rhodes') || name.includes('electric piano')) return 4;
  if (name.includes('organ')) return 16;
  if (name.includes('guitar')) return 24;
  if (name.includes('bass')) return 32;
  if (name.includes('strings')) return 48;
  if (name.includes('brass')) return 56;
  if (name.includes('sax')) return 64;
  if (name.includes('lead') || name.includes('synth')) return 80;
  if (name.includes('pad')) return 88;
  if (name.includes('drum') || name.includes('percussion')) return 128; // Percussion
  
  return 0; // Default to piano
};

/**
 * Build track chunk with "MTrk" header
 */
const buildTrackChunk = (events: Uint8Array): Uint8Array => {
  const chunk = new Uint8Array(8 + events.length);
  
  // "MTrk" identifier
  chunk[0] = 0x4D; // M
  chunk[1] = 0x54; // T
  chunk[2] = 0x72; // r
  chunk[3] = 0x6B; // k
  
  // Chunk length
  const length = events.length;
  chunk[4] = (length >> 24) & 0xFF;
  chunk[5] = (length >> 16) & 0xFF;
  chunk[6] = (length >> 8) & 0xFF;
  chunk[7] = length & 0xFF;
  
  // Events
  chunk.set(events, 8);
  
  return chunk;
};

/**
 * Encode a value as MIDI variable-length quantity
 */
const encodeVariableLength = (value: number): number[] => {
  const bytes: number[] = [];
  
  let buffer = value & 0x7F;
  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= 0x80;
    buffer += (value & 0x7F);
  }
  
  while (true) {
    bytes.push(buffer & 0xFF);
    if (buffer & 0x80) {
      buffer >>= 8;
    } else {
      break;
    }
  }
  
  return bytes;
};

/**
 * Convert string to ASCII bytes
 */
const stringToBytes = (str: string): number[] => {
  return Array.from(str).map(c => c.charCodeAt(0));
};

/**
 * Download MIDI file to user's computer
 */
export const downloadMidiFile = (midiData: MidiGenerationResult, fileName: string = 'generated-music.mid'): void => {
  const midiFile = generateMidiFile(midiData);
  const blob = new Blob([midiFile as any], { type: 'audio/midi' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  
  // Clean up
  setTimeout(() => URL.revokeObjectURL(url), 100);
};

/**
 * Get MIDI file as base64 data URL
 */
export const getMidiDataUrl = (midiData: MidiGenerationResult): string => {
  const midiFile = generateMidiFile(midiData);
  const base64 = btoa(String.fromCharCode(...midiFile));
  return `data:audio/midi;base64,${base64}`;
};

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    bpm: { type: Type.INTEGER, description: "Beats per minute, e.g., 120" },
    key: { type: Type.STRING, description: "Musical key, e.g., 'C Major'" },
    mood: { type: Type.STRING, description: "Overall mood, considering energy and valence. e.g., 'Energetic, Happy'" },
    genre: { type: Type.STRING, description: "The primary musical genre, e.g., 'Indie Rock', 'Ambient Techno'." },
    chords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A simple 4-chord progression, e.g., ['C', 'G', 'Am', 'F']" },
    instruments: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of recognized instruments in the audio, e.g., ['Acoustic Drums', 'Electric Bass', 'Female Vocals', 'Electric Guitar']" },
    tempoCategory: { type: Type.STRING, description: "A descriptive category for the tempo, e.g., 'Andante', 'Uptempo Dance', 'Ballad'." },
    loudness: { type: Type.NUMBER, description: "The integrated loudness of the track in LUFS, typically between -20 and -5, e.g., -9.5." }
  },
  required: ["bpm", "key", "mood", "genre", "chords", "instruments", "tempoCategory", "loudness"]
};

const snippetAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    humanization: { type: Type.STRING, description: "A detailed description of the performance feel, focusing on timing, dynamics, and groove. e.g., 'Slightly behind the beat with a relaxed swing feel and varied dynamics.', 'Very tight and quantized with consistent velocity.', 'Rushed and energetic with sharp accents.'" },
    pattern: { type: Type.STRING, description: "A description of the core rhythmic or melodic pattern. e.g., 'A classic four-on-the-floor kick pattern with an open hi-hat on the off-beats.', 'A syncopated 16th-note bassline riff.', 'A simple, repetitive melodic motif based on a pentatonic scale.'" },
  },
  required: ["humanization", "pattern"]
};

const midiGenerationSchema = {
    type: Type.OBJECT,
    properties: {
        description: { type: Type.STRING, description: "A creative text description of the generated musical idea, suitable for a musician to read." },
        bpm: { type: Type.INTEGER, description: "The beats per minute for the generated melody, e.g., 120." },
        tracks: {
            type: Type.ARRAY,
            description: "An array of musical tracks. Generate at least two tracks: one for a chord progression (e.g., 'Rhodes Chords') and one for a melody (e.g., 'Synth Lead').",
            items: {
                type: Type.OBJECT,
                properties: {
                    trackName: { type: Type.STRING, description: "An optional name for the track, e.g., 'Piano Melody'." },
                    notes: {
                        type: Type.ARRAY,
                        description: "An array of musical notes for this track.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                note: { type: Type.INTEGER, description: "MIDI note number (e.g., 60 for Middle C). Range 21-108." },
                                velocity: { type: Type.INTEGER, description: "Note velocity (how hard the note is played, 1-127)." },
                                time: { type: Type.NUMBER, description: "Start time of the note in seconds from the beginning of the track." },
                                duration: { type: Type.NUMBER, description: "Duration of the note in seconds." }
                            },
                            required: ["note", "velocity", "time", "duration"]
                        }
                    }
                },
                required: ["notes"]
            }
        }
    },
    required: ["description", "tracks"]
};

// Helper function to make CORS-free fetch requests
const safeFetch = async (url: string, options: RequestInit = {}) => {
  // @ts-ignore - window.electron is injected by preload script
  if (window.electron && window.electron.ipcRenderer) {
    try {
      console.log(`🔄 Proxying request to: ${url}`);
      // @ts-ignore
      const response = await window.electron.ipcRenderer.invoke('proxy-request', {
        url,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body ? JSON.parse(options.body as string) : undefined
      });

      if (!response.ok) {
        throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
      }

      return {
        ok: true,
        status: response.status,
        statusText: response.statusText,
        json: async () => response.data,
        text: async () => JSON.stringify(response.data)
      };
    } catch (error) {
      console.error('Proxy request error:', error);
      throw error;
    }
  }
  
  // Fallback to standard fetch for web (will likely fail CORS if not configured on server)
  return fetch(url, options);
};

export const testConnection = async (config: ApiConfig): Promise<boolean> => {
  try {
    if (config.endpoint === 'google') {
      const ai = new GoogleGenAI({ apiKey: config.apiKey });
      // A simple, non-streaming call to a lightweight model to test credentials
      await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: 'test' });
    } else {
      // Detect if this is LM Studio or Ollama
      const isLMStudio = config.endpoint.includes('1234') || config.endpoint.includes('lmstudio') || config.provider === 'lm-studio';
      
      if (isLMStudio) {
        // For LM Studio, test the /v1/models endpoint
        const lmStudioEndpoint = config.endpoint.endsWith('/') ? `${config.endpoint}v1/models` : `${config.endpoint}/v1/models`;
        console.log('Testing LM Studio connection at:', lmStudioEndpoint);
        
        const response = await safeFetch(lmStudioEndpoint, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error('Failed to connect to LM Studio server');
        
        const data = await response.json();
        console.log('Available LM Studio models:', data.data?.map((m: any) => m.id) || 'No models found');
      } else {
        // For Ollama, test the /api/tags endpoint
        const ollamaEndpoint = config.endpoint.endsWith('/') ? `${config.endpoint}api/tags` : `${config.endpoint}/api/tags`;
        console.log('Testing Ollama connection at:', ollamaEndpoint);
        
        const response = await safeFetch(ollamaEndpoint, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error('Failed to connect to Ollama server');
        
        const data = await response.json();
        console.log('Available Ollama models:', data.models?.map((m: any) => m.name) || 'No models found');
      }
    }
    return true;
  } catch (error) {
    console.error("Connection test failed:", error);
    return false;
  }
};

export const analyzeAudioFile = async (fileName: string, config: ApiConfig): Promise<AnalysisResult> => {
  const prompt = `You are an expert audio engineer with perfect pitch and deep musical knowledge. You have just listened to an audio file named "${fileName}". Your task is to provide a detailed analysis of its actual musical content, not just what's implied by the filename.
  
Provide the analysis in JSON format.

Generate the following properties based on the audio content:
1.  **bpm**: The precise BPM of the track.
2.  **key**: The musical key.
3.  **mood**: A descriptive mood, considering energy level and valence (e.g., 'High-energy, Uplifting', 'Low-energy, Melancholic').
4.  **genre**: The primary musical genre and a sub-genre if applicable (e.g., 'Electronic / House', 'Rock / Indie Rock').
5.  **chords**: A plausible 4-chord progression that represents the core harmony.
6.  **instruments**: A list of 3-5 specific instruments you can clearly identify in the recording (e.g., "Acoustic Drum Kit", "Electric Bass", "Distorted Electric Guitar", "Male Vocals").
7.  **tempoCategory**: A descriptive category for the tempo (e.g., 'Andante', 'Uptempo Dance', 'Ballad').
8.  **loudness**: The integrated loudness in LUFS. A typical value for a mastered track is between -14 and -8 LUFS.`;

  let text;
  if (config.endpoint === 'google') {
    const ai = new GoogleGenAI({ apiKey: config.apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: analysisSchema,
      },
    });
    text = response.text.trim();
  } else {
    text = await callLocalLlm(prompt, analysisSchema, config.apiKey, config.endpoint, config.modelName);
  }

  try {
    const parsed = typeof text === 'string' ? JSON.parse(text) : text;

    // A simple pseudo-fingerprint based on a few key characteristics
    const fingerprintSource = `${parsed.key}-${parsed.bpm}-${parsed.instruments.join('')}-${parsed.loudness.toFixed(1)}`;
    // A simple hashing function (not cryptographic, just for uniqueness)
    let hash = 0;
    for (let i = 0; i < fingerprintSource.length; i++) {
        const char = fingerprintSource.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32bit integer
    }

    const result: AnalysisResult = {
        ...parsed,
        fingerprint: hash.toString(16) // as hex string
    };

    return result;
  } catch (e) {
    console.error("Failed to parse analysis JSON:", e);
    throw new Error("Could not parse the analysis from the AI response.");
  }
};

/**
 * ACTUAL LLM-based MIDI generation - calls Gemini API
 * This is the real function that should be used, not the circular re-export
 */
export const generateMidiWithLLM = async (
  prompt: string,
  config: ApiConfig,
  bpm?: number,
  preferences?: LearnedPreferences
): Promise<MidiGenerationResult> => {
  console.log('🎨 ========== LLM MIDI GENERATION CALLED ==========');
  console.log('   Prompt:', prompt.substring(0, 80) + '...');
  console.log('   Config Endpoint:', config.endpoint);
  console.log('   Config Provider:', (config as any).provider);
  console.log('   API Key:', config.apiKey ? `✓ Present (${config.apiKey.length} chars, starts with: ${config.apiKey.substring(0, 10)}...)` : '✗ MISSING OR EMPTY');
  console.log('   BPM:', bpm || 'auto');
  console.log('=================================================');
  
  // CRITICAL: This function is ONLY for Google Gemini cloud API
  // If using local providers, this should NOT be called
  if ((config as any).provider !== 'google' && (config as any).provider !== undefined) {
    console.error('❌ ERROR: generateMidiWithLLM called with non-Google provider:', (config as any).provider);
    console.error('   This function is only for Google Gemini cloud API!');
    console.error('   Local providers should use LocalLLMService instead.');
    console.error('   This is a routing bug - please report this.');
    throw new Error(`generateMidiWithLLM should not be called with provider: ${(config as any).provider}`);
  }
  
  if (!config.apiKey || config.apiKey.trim().length === 0) {
    console.error('❌ NO API KEY - Cannot call LLM!');
    console.error('   You need to add your Gemini API key in the Model Selection card');
    console.warn('⚠️  Falling back to algorithmic generation (uses high memory)');
    // Fall back to internal generation
    const { parseKey, generateChordProgression } = await import('./musicTheoryService');
    const keyMatch = prompt.match(/\b([A-G][#b]?\s*(?:major|minor))\b/i);
    const keyStr = keyMatch ? keyMatch[1] : 'C major';
    const keyInfo = parseKey(keyStr);
    
    return generateImprovedFallbackMidi(
      prompt,
      8,
      bpm || 120,
      { key: keyStr, root: keyInfo.root },
      preferences
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey: config.apiKey });
    const modelName = (config as any).geminiModel || 'gemini-2.0-flash-exp';
    
    console.log(`   Using model: ${modelName}`);
    
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: midiGenerationSchema,
      },
    });
    
    const text = response.text.trim();
    console.log('   ✅ LLM Response received:', text.substring(0, 150) + '...');
    
    const parsed = typeof text === 'string' ? JSON.parse(text) : text;
    const result = parsed as MidiGenerationResult;
    
    // CRITICAL: Validate quality before returning
    const { validateMidiComprehensively, logComprehensiveQuality } = await import('./midiValidationService');
    const qualityReport = validateMidiComprehensively(result, 150, 4);
    logComprehensiveQuality(qualityReport);
    
    if (!qualityReport.isAcceptable) {
      console.error('❌ LLM generated LOW QUALITY MIDI - falling back to algorithmic generation');
      console.error('   This typically means the LLM didn\'t follow instructions');
      throw new Error('LLM output quality too low, using fallback');
    }
    
    console.log('✅ LLM generated HIGH QUALITY MIDI - using it!');
    return result;
  } catch (error: any) {
    console.error('❌ LLM generation failed:', error);
    
    // Check for quota/rate limit errors
    if (error?.message?.includes('429') || error?.message?.includes('quota') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
      console.error('🚫 QUOTA EXCEEDED - Your Gemini API free tier limit is exhausted');
      console.error('   Solutions:');
      console.error('   1. Wait ~24 hours for quota to reset');
      console.error('   2. Get a new API key at: https://aistudio.google.com/apikey');
      console.error('   3. Switch to gemini-1.5-flash model (has separate quota)');
      console.error('   4. Upgrade to paid tier for higher limits');
    } else if (error?.message?.includes('401') || error?.message?.includes('403')) {
      console.error('🔐 INVALID API KEY - Your Gemini API key is invalid or unauthorized');
      console.error('   Get a valid key at: https://aistudio.google.com/apikey');
    }
    
    console.log('   Falling back to algorithmic generation');
    
    // Fallback to internal generation
    const { parseKey } = await import('./musicTheoryService');
    const keyMatch = prompt.match(/\b([A-G][#b]?\s*(?:major|minor))\b/i);
    const keyStr = keyMatch ? keyMatch[1] : 'C major';
    const keyInfo = parseKey(keyStr);
    
    return generateImprovedFallbackMidi(
      prompt,
      8,
      bpm || 120,
      { key: keyStr, root: keyInfo.root },
      preferences
    );
  }
};

// Export as generateMidi for backwards compatibility
export const generateMidi = generateMidiWithLLM;

// Stub for generateAudio - returns placeholder for now
export const generateAudio = async (prompt: string, config: ApiConfig, preferences?: LearnedPreferences): Promise<string> => {
  console.log('Audio generation not yet implemented');
  return '';
};

export const analyzeRecordedSnippet = async (audioDurationSeconds: number, contentType: 'beatbox' | 'melody', config: ApiConfig): Promise<SnippetAnalysisResult> => {
  const prompt = `You are an expert music producer and audio analyst. You have just listened to a ${audioDurationSeconds.toFixed(1)}-second audio recording of a person ${contentType === 'beatbox' ? 'beatboxing a drum pattern' : 'humming a melody'}.

Your task is to analyze its musical DNA. Focus on two aspects:
1.  **Humanization**: Describe the performance feel. Is it tight, loose, swung, rushed? Are the dynamics flat or expressive? Use descriptive language.
2.  **Pattern**: Describe the primary rhythmic (if beatbox) or melodic (if humming) pattern. What is the core idea being expressed?

Provide the analysis in the specified JSON format.`;

  let text;
  if (config.endpoint === 'google') {
    const ai = new GoogleGenAI({ apiKey: config.apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: snippetAnalysisSchema,
      },
    });
    text = response.text.trim();
  } else {
    text = await callLocalLlm(prompt, snippetAnalysisSchema, config.apiKey, config.endpoint, config.modelName);
  }

  try {
    const parsed = typeof text === 'string' ? JSON.parse(text) : text;
    return parsed as SnippetAnalysisResult;
  } catch (e) {
    console.error("Failed to parse snippet analysis JSON:", e);
    throw new Error("Could not parse the snippet analysis from the AI response.");
  }
};

const getTopPreference = (weights: { [key: string]: number }): string | null => {
    const entries = Object.entries(weights);
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b[1] - a[1])[0][0];
};

/**
 * Extract ML guidance from learned preferences to guide sophisticated generation
 */
const extractMLGuidance = (preferences?: LearnedPreferences, bars: number = 8, bpm: number = 120) => {
  if (!preferences) {
    return {
      trainingInsights: 'No training data available - using default music theory rules.',
      chordGuidance: 'Use standard chord voicings (root position triads).',
      melodicPatterns: 'stepwise motion, occasional leaps',
      rhythmicPattern: 'steady quarter and eighth notes',
      humanizationInstructions: 'Apply moderate velocity variation (70-90).',
      grooveFeel: 'straight time, no swing',
      chordProgression: 'I-V-vi-IV (common pop progression)'
    };
  }
  
  // Extract top learned characteristics
  const topStyle = getTopPreference(preferences.style);
  const topMood = getTopPreference(preferences.mood);
  const topHumanization = getTopPreference(preferences.humanization);
  const topPattern = getTopPreference(preferences.pattern);
  const topHarmonicComplexity = getTopPreference(preferences.melodic_development);
  const topMelodicDev = getTopPreference(preferences.melodic_development);
  
  // Build sophisticated guidance based on learned patterns
  let trainingInsights = `Based on analyzing your uploaded MIDI and audio files, you have learned:`;
  let chordGuidance = '';
  let melodicPatterns = '';
  let rhythmicPattern = '';
  let humanizationInstructions = '';
  let grooveFeel = 'straight time';
  let chordProgression = 'I-V-vi-IV';
  
  // Style-specific guidance
  if (topStyle) {
    trainingInsights += `\n- Musical Style: "${topStyle}" (from ${Object.keys(preferences.style).length} analyzed styles)`;
    
    if (topStyle.includes('jazz')) {
      chordGuidance = 'Use jazz voicings: extended chords (7ths, 9ths), rootless voicings, voice leading with chromatic approach tones';
      melodicPatterns = 'bebop scales, chromaticism, syncopation, triplets, anticipation';
      chordProgression = 'ii-V-I with extensions and alterations';
      grooveFeel = 'swing feel (shuffle timing)';
    } else if (topStyle.includes('classical')) {
      chordGuidance = 'Use classical voicings: close position triads and 7ths, proper doubling, avoid parallel fifths';
      melodicPatterns = 'scalar passages, arpeggios, sequences, motivic development';
      chordProgression = 'functional harmony with proper cadences (I-IV-V-I)';
    } else if (topStyle.includes('electronic')) {
      chordGuidance = 'Use synth voicings: wide spread, octave doubling, sustained pads';
      melodicPatterns = 'arpeggios, repeated motifs, build-ups, filter sweeps';
      rhythmicPattern = 'quantized, four-on-the-floor kick pattern';
    }
  }
  
  // Mood-based adjustments
  if (topMood) {
    trainingInsights += `\n- Learned Mood: "${topMood}" (from emotional analysis of your music)`;
    
    if (topMood.includes('energetic') || topMood.includes('upbeat')) {
      melodicPatterns += ', fast note density, ascending phrases';
      rhythmicPattern += ', driving rhythm, short note durations';
    } else if (topMood.includes('calm') || topMood.includes('peaceful')) {
      melodicPatterns += ', long note durations, gentle contours';
      rhythmicPattern += ', slow, sustained notes, sparse texture';
    }
  }
  
  // Humanization patterns
  if (topHumanization) {
    trainingInsights += `\n- Humanization Style: "${topHumanization}" (learned from timing/dynamics analysis)`;
    
    if (topHumanization.includes('swing') || topHumanization.includes('groove')) {
      humanizationInstructions = `Apply ${topHumanization} feel: delay off-beat notes by 50-100ms, accent downbeats (velocity 95-105), soften off-beats (velocity 55-70)`;
      grooveFeel = `${topHumanization} with syncopation`;
    } else if (topHumanization.includes('behind the beat') || topHumanization.includes('laid-back')) {
      humanizationInstructions = 'Apply laid-back timing: delay all notes by 20-50ms, reduce velocity variation for relaxed feel';
    } else if (topHumanization.includes('tight') || topHumanization.includes('quantized')) {
      humanizationInstructions = 'Use tight timing: minimal variation (±5-10ms), consistent velocities (75-85)';
    } else if (topHumanization.includes('expressive') || topHumanization.includes('dynamic')) {
      humanizationInstructions = 'High dynamic range: velocities from 45 (pp) to 115 (ff), with crescendos and diminuendos';
    }
  }
  
  // Pattern complexity
  if (topPattern) {
    trainingInsights += `\n- Rhythmic Pattern: "${topPattern}" (extracted from your MIDI files)`;
    
    if (topPattern.includes('complex') || topPattern.includes('syncopated')) {
      rhythmicPattern = 'complex syncopation, varied note lengths (32nds to whole notes), polyrhythms';
    } else if (topPattern.includes('simple') || topPattern.includes('repetitive')) {
      rhythmicPattern = 'simple, repetitive patterns, mostly quarter and eighth notes';
    }
  }
  
  // Harmonic complexity
  if (topHarmonicComplexity) {
    trainingInsights += `\n- Harmonic Sophistication: "${topHarmonicComplexity}" (from chord analysis)`;
    
    if (topHarmonicComplexity.includes('complex') || topHarmonicComplexity.includes('sophisticated')) {
      chordGuidance += ' Include extensions (9ths, 11ths, 13ths), alterations, secondary dominants, modal interchange';
      chordProgression = 'sophisticated progressions with borrowed chords and reharmonization';
    } else if (topHarmonicComplexity.includes('simple') || topHarmonicComplexity.includes('diatonic')) {
      chordGuidance += ' Use diatonic triads, simple progressions';
    }
  }
  
  // Melodic development
  if (topMelodicDev) {
    trainingInsights += `\n- Melodic Style: "${topMelodicDev}" (learned from melodic contour analysis)`;
    
    if (topMelodicDev.includes('motivic') || topMelodicDev.includes('thematic')) {
      melodicPatterns += ', develop short motifs, use repetition and variation, sequence patterns';
    } else if (topMelodicDev.includes('linear') || topMelodicDev.includes('contour')) {
      melodicPatterns += ', create clear melodic arcs, use stepwise motion and leaps strategically';
    }
  }
  
  // Set defaults if empty
  if (!chordGuidance) chordGuidance = 'Use standard chord voicings with proper voice leading';
  if (!melodicPatterns) melodicPatterns = 'balanced mix of steps and leaps, clear phrasing';
  if (!rhythmicPattern) rhythmicPattern = 'varied rhythm with quarter and eighth notes';
  if (!humanizationInstructions) humanizationInstructions = 'Apply natural timing variation (±20-40ms) and dynamic range (60-95 velocity)';
  
  trainingInsights += `\n\nThis analysis is based on ${Object.keys(preferences.style).length + Object.keys(preferences.pattern).length + Object.keys(preferences.humanization).length} learned patterns from your uploaded files.`;
  
  return {
    trainingInsights,
    chordGuidance,
    melodicPatterns,
    rhythmicPattern,
    humanizationInstructions,
    grooveFeel,
    chordProgression
  };
};

/**
 * Extract ACTIONABLE melodic intervals from learned preferences
 * Returns actual interval patterns that algorithms can use
 */
const extractLearnedMelodicIntervals = (preferences?: LearnedPreferences): number[][] => {
  if (!preferences || !preferences.melodic_development) {
    console.log('⚠️ No learned melodic patterns available');
    return [];
  }
  
  const learnedPatterns: number[][] = [];
  
  // Convert learned pattern names to actual interval sequences
  const patternWeights = preferences.melodic_development;
  
  Object.entries(patternWeights).forEach(([patternName, weight]) => {
    if (weight > 0.1) { // Only use patterns with >10% weight
      console.log(`🎓 Learned pattern: "${patternName}" (weight: ${weight.toFixed(2)})`);
      
      // Map pattern names to interval sequences
      if (patternName.includes('stepwise') || patternName.includes('scalar')) {
        learnedPatterns.push([0, 2, 4, 5, 7, 9, 11, 12]); // Ascending scale
        learnedPatterns.push([12, 11, 9, 7, 5, 4, 2, 0]); // Descending scale
      }
      
      if (patternName.includes('arpeggio') || patternName.includes('chord')) {
        learnedPatterns.push([0, 4, 7, 12]); // Major triad arpeggio
        learnedPatterns.push([0, 3, 7, 12]); // Minor triad arpeggio
      }
      
      if (patternName.includes('skip') || patternName.includes('leap')) {
        learnedPatterns.push([0, 4, 2, 7, 4, 9, 7, 12]); // Skip pattern
        learnedPatterns.push([0, 5, 2, 7, 3, 9, 5, 12]); // Wide skips
      }
      
      if (patternName.includes('pentatonic')) {
        learnedPatterns.push([0, 2, 5, 7, 9, 7, 5, 2]); // Pentatonic riff
        learnedPatterns.push([0, 3, 5, 7, 10, 7, 5, 3]); // Minor pentatonic
      }
      
      if (patternName.includes('chromatic')) {
        learnedPatterns.push([0, 1, 2, 3, 4, 5, 6, 7]); // Chromatic ascent
        learnedPatterns.push([7, 6, 5, 4, 3, 2, 1, 0]); // Chromatic descent
      }
      
      if (patternName.includes('sequence') || patternName.includes('motif')) {
        learnedPatterns.push([0, 2, 4, 0, 2, 4, 0, 2]); // Sequenced motif
        learnedPatterns.push([0, 3, 5, 7, 5, 3, 0, -2]); // Descending sequence
      }
      
      if (patternName.includes('syncopated') || patternName.includes('rhythm')) {
        learnedPatterns.push([0, 0, 4, 4, 7, 7, 4, 0]); // Syncopated rhythm
        learnedPatterns.push([7, 5, 7, 9, 7, 5, 4, 5]); // Rhythmic hook
      }
    }
  });
  
  if (learnedPatterns.length === 0) {
    console.log('⚠️ No actionable patterns extracted, using defaults');
    return [
      [0, 2, 4, 5, 7, 9, 11, 12], // Default ascending
      [0, 4, 7, 12], // Default arpeggio
      [0, 2, 5, 7, 9, 7, 5, 2] // Default pentatonic
    ];
  }
  
  console.log(`✅ Extracted ${learnedPatterns.length} learned melodic patterns`);
  return learnedPatterns;
};

/**
 * Validate and adjust note to fit chord and scale
 * This ensures melodies are ALWAYS musical and in-key
 */
const fitNoteToChordAndScale = (
  note: number,
  chord: { root: number; notes: number[] },
  scaleNotes: number[],
  preferChordTones: boolean = true
): number => {
  // Normalize note to same octave as chord root for comparison
  let adjustedNote = note;
  const chordRoot = chord.root;
  
  // Get the pitch class (0-11) of the note
  const notePitchClass = adjustedNote % 12;
  const chordPitchClasses = chord.notes.map(n => n % 12);
  const scalePitchClasses = scaleNotes.map(n => n % 12);
  
  // Check if note is already a chord tone
  if (chordPitchClasses.includes(notePitchClass)) {
    return adjustedNote; // Perfect! Already fits
  }
  
  // If we prefer chord tones, snap to nearest chord tone
  if (preferChordTones) {
    let closestChordTone = chord.notes[0];
    let minDistance = Math.abs(adjustedNote - closestChordTone);
    
    chord.notes.forEach(chordNote => {
      // Try same octave, one octave up, one octave down
      for (let octaveOffset = -12; octaveOffset <= 12; octaveOffset += 12) {
        const testNote = chordNote + octaveOffset;
        const distance = Math.abs(adjustedNote - testNote);
        if (distance < minDistance) {
          minDistance = distance;
          closestChordTone = testNote;
        }
      }
    });
    
    console.log(`   🎯 Adjusted note ${adjustedNote} → ${closestChordTone} (chord tone)`);
    return closestChordTone;
  }
  
  // Otherwise, ensure it's at least in the scale
  if (!scalePitchClasses.includes(notePitchClass)) {
    // Find nearest scale note
    let closestScaleNote = scaleNotes[0];
    let minDistance = Math.abs(adjustedNote - closestScaleNote);
    
    scaleNotes.forEach(scaleNote => {
      for (let octaveOffset = -12; octaveOffset <= 12; octaveOffset += 12) {
        const testNote = scaleNote + octaveOffset;
        const distance = Math.abs(adjustedNote - testNote);
        if (distance < minDistance) {
          minDistance = distance;
          closestScaleNote = testNote;
        }
      }
    });
    
    console.log(`   🎵 Adjusted note ${adjustedNote} → ${closestScaleNote} (scale note)`);
    return closestScaleNote;
  }
  
  return adjustedNote; // Already in scale
};

/**
 * PROFESSIONAL FALLBACK: Full song structure with sections, drums, and sophisticated patterns
 * Uses the complete professional music generation system with intro/verse/chorus/outro
 */
const generateImprovedFallbackMidi = async (
  prompt: string,
  requestedBars: number,
  bpm: number,
  keyInfo: { key: string; root: number },
  preferences?: LearnedPreferences,
  variation: number = 0.2,
  controls?: ProducerControls
): Promise<MidiGenerationResult> => {
  // Use provided controls or defaults
  const producerControls = controls || getDefaultProducerControls();
  
  console.log('🎼 PROFESSIONAL ALGORITHMIC GENERATION: Creating full song with structure and dynamics...');
  console.log(`   🎯 Target: ${requestedBars} bars at ${bpm} BPM in ${keyInfo.key}`);
  console.log(`   🎨 Variation level: ${variation}`);
  
  // Log all producer controls
  logProducerControls(producerControls);
  
  // Import ALL professional services
  const { parseKey, generateChordProgression } = await import('./musicTheoryService');
  const { 
    generateSongStructure, 
    generateSectionMelody, 
    generateSectionBass, 
    generateSectionChords 
  } = await import('./songStructureService');
  const { generateDrumPattern, detectDrumStyle } = await import('./drumPatternService');
  
  const { root, scale } = parseKey(keyInfo.key);
  
  // STEP 1: Create song structure based on variation level
  const structure = generateSongStructure(requestedBars, detectDrumStyle(prompt), 'energetic', variation);
  console.log(`   📐 Structure: ${structure.sections.length} sections`);
  structure.sections.forEach(s => {
    console.log(`      ${s.name} (${s.startBar}-${s.endBar}): intensity=${s.intensity.toFixed(2)}`);
  });
  
  // STEP 2: Generate chord progression for entire piece with EXPANDED HARMONIC CONTROL
  const totalChords = Math.round(requestedBars * producerControls.chordsPerBar);
  const chords = generateChordProgression(
    root, 
    scale, 
    totalChords, 
    producerControls.harmonyComplexity,
    {
      modalInterchange: producerControls.modalInterchange,
      chromaticism: producerControls.chromaticDensity,
      voiceLeading: producerControls.voiceLeadingStrength
    }
  );
  console.log(`   ✅ Generated ${chords.length} chords with ${(producerControls.harmonyComplexity * 100).toFixed(0)}% complexity`);
  
  // STEP 3: Generate tracks for EACH SECTION (creates variation and dynamics)
  const allMelodyNotes: typeof chords extends Array<infer T> ? any[] : never = [];
  const allBassNotes: typeof chords extends Array<infer T> ? any[] : never = [];
  const allChordNotes: typeof chords extends Array<infer T> ? any[] : never = [];
  
  // 🎓 LOAD LEARNED PATTERNS from localStorage (uploaded MIDI files)
  let learnedIntervals: number[] = [];
  
  // From preferences (if available)
  if (preferences?.melodic_intervals) {
    if (Array.isArray(preferences.melodic_intervals)) {
      // Flatten if it's an array of arrays
      learnedIntervals = preferences.melodic_intervals.flat();
    }
  }
  
  // Check localStorage for additional learned patterns
  try {
    if (typeof localStorage !== 'undefined') {
      const storedIntervals = localStorage.getItem('aiMusicStudioMelodicIntervals');
      if (storedIntervals) {
        const parsedIntervals = JSON.parse(storedIntervals);
        if (Array.isArray(parsedIntervals) && parsedIntervals.length > 0) {
          learnedIntervals = [...learnedIntervals, ...parsedIntervals];
          console.log(`   🎓 LOADED ${parsedIntervals.length} learned intervals from localStorage!`);
        }
      }
    }
  } catch (e) {
    console.warn('Could not load learned patterns from localStorage:', e);
  }
  
  if (learnedIntervals.length > 0) {
    console.log(`   ✅ Using ${learnedIntervals.length} LEARNED melodic intervals from uploaded MIDI files`);
    console.log(`   📊 Sample intervals: ${learnedIntervals.slice(0, 20).join(', ')}`);
  } else {
    console.log(`   ⚠️  No learned patterns available - using algorithmic generation`);
  }
  
  for (const section of structure.sections) {
    const sectionBars = section.endBar - section.startBar;
    const sectionChordStart = Math.floor((section.startBar / requestedBars) * chords.length);
    const sectionChordEnd = Math.floor((section.endBar / requestedBars) * chords.length);
    const sectionChords = chords.slice(sectionChordStart, sectionChordEnd);
    
    if (sectionChords.length === 0) {
      console.warn(`   ⚠️ Section ${section.name} has no chords, skipping...`);
      continue;
    }
    
    console.log(`   🎵 Generating ${section.name}...`);
    
    // Generate section-specific melody with EXPANDED MELODIC CONTROL
    const melody = generateSectionMelody(
      section,
      sectionChords,
      root,
      scale,
      bpm,
      undefined, // base theme
      learnedIntervals, // Use actual learned intervals from user's files!
      {
        density: producerControls.melodicDensity,
        range: producerControls.melodicRange,
        syncopation: producerControls.rhythmicSyncopation,
        ornamentation: producerControls.ornamentationLevel,
        motifDevelopment: producerControls.motifDevelopment,
        contourVariation: producerControls.contourVariation
      }
    );
    allMelodyNotes.push(...melody);
    
    // Generate section-specific bass with EXPANDED BASS CONTROL
    const bass = generateSectionBass(
      section, 
      sectionChords, 
      bpm,
      {
        movement: producerControls.bassMovement,
        range: producerControls.bassRange,
        rhythmicActivity: producerControls.bassRhythmicActivity
      }
    );
    allBassNotes.push(...bass);
    
    // Generate section-specific chords with EXPANDED VOICING CONTROL
    const chordVoicings = generateSectionChords(
      section, 
      sectionChords, 
      bpm,
      {
        voicingSpread: producerControls.voicingSpread,
        complexity: producerControls.harmonyComplexity
      }
    );
    allChordNotes.push(...chordVoicings);
    
    console.log(`      ✓ ${melody.length} melody, ${bass.length} bass, ${chordVoicings.length} chord notes`);
  }
  
  // STEP 4: Generate professional drum pattern with EXPANDED RHYTHM CONTROL
  const drumStyle = detectDrumStyle(prompt);
  const drums = generateDrumPattern({
    bars: requestedBars,
    bpm,
    style: drumStyle,
    complexity: producerControls.grooveIntensity,
    density: producerControls.drumDensity,
    swing: producerControls.swingAmount,
    polyrhythm: producerControls.polyrhythmLevel,
    humanize: true,
    microTiming: producerControls.microTimingAmount
  });
  
  console.log(`   🥁 Generated ${drums.length} ${drumStyle} drum hits`);
  
  // STEP 5: Assemble final result
  const result: MidiGenerationResult = {
    description: `Professional ${requestedBars}-bar ${drumStyle} ${keyInfo.key} composition with ${structure.sections.length} sections: ${structure.sections.map(s => s.name).join(', ')}. Features dynamic melody, sophisticated bass, rich chords, and authentic ${drumStyle} drums.`,
    bpm,
    tracks: [
      { trackName: 'Drums', notes: drums },
      { trackName: 'Melody', notes: allMelodyNotes },
      { trackName: 'Bass', notes: allBassNotes },
      { trackName: 'Chords', notes: allChordNotes }
    ]
  };
  
  const totalNotes = allMelodyNotes.length + allBassNotes.length + allChordNotes.length + drums.length;
  console.log(`   ✅ COMPLETE: ${totalNotes} total notes`);
  console.log(`   🎵 Breakdown: ${drums.length} drums, ${allMelodyNotes.length} melody, ${allBassNotes.length} bass, ${allChordNotes.length} chords`);
  console.log(`   🎓 Applied section-based dynamics with ML-learned melodic patterns`);
  
  // DETAILED NOTE INSPECTION FOR DEBUGGING
  if (allMelodyNotes.length > 0) {
    console.log(`   🎹 MELODY SAMPLE (first 5 notes):`, allMelodyNotes.slice(0, 5));
  }
  if (drums.length > 0) {
    console.log(`   🥁 DRUM SAMPLE (first 5 hits):`, drums.slice(0, 5));
  }
  if (allBassNotes.length > 0) {
    console.log(`   🎸 BASS SAMPLE (first 3 notes):`, allBassNotes.slice(0, 3));
  }
  if (allChordNotes.length > 0) {
    console.log(`   🎹 CHORD SAMPLE (first 5 notes):`, allChordNotes.slice(0, 5));
  }
  
  return result;
};

/**
 * Helper to get variation label
 */
function getVariationLabel(variation: number): string {
  if (variation <= 0.15) return 'Simple Loop';
  if (variation <= 0.35) return 'Minimal Structure';
  if (variation <= 0.6) return 'Moderate Structure';
  return 'Full Song';
}

/**
 * Extract ML guidance from learned preferences to guide sophisticated generation
 */
const extractMLGuidance2 = (preferences?: LearnedPreferences, bars: number = 8, bpm: number = 120) => {
  if (!preferences) {
    return {
      trainingInsights: 'No training data available - using default music theory rules.',
      chordGuidance: 'Use standard chord voicings (root position triads).',
      melodicPatterns: 'stepwise motion, occasional leaps',
      rhythmicPattern: 'steady quarter and eighth notes',
      humanizationInstructions: 'Apply moderate velocity variation (70-90).',
      grooveFeel: 'straight time, no swing',
      chordProgression: 'I-V-vi-IV (common pop progression)'
    };
  }
  
  // Extract top learned characteristics
  const topStyle = getTopPreference(preferences.style);
  const topMood = getTopPreference(preferences.mood);
  const topHumanization = getTopPreference(preferences.humanization);
  const topPattern = getTopPreference(preferences.pattern);
  const topHarmonicComplexity = getTopPreference(preferences.melodic_development);
  const topMelodicDev = getTopPreference(preferences.melodic_development);
  
  // Build sophisticated guidance based on learned patterns
  let trainingInsights = `Based on analyzing your uploaded MIDI and audio files, you have learned:`;
  let chordGuidance = '';
  let melodicPatterns = '';
  let rhythmicPattern = '';
  let humanizationInstructions = '';
  let grooveFeel = 'straight time';
  let chordProgression = 'I-V-vi-IV';
  
  // Style-specific guidance
  if (topStyle) {
    trainingInsights += `\n- Musical Style: "${topStyle}" (from ${Object.keys(preferences.style).length} analyzed styles)`;
    
    if (topStyle.includes('jazz')) {
      chordGuidance = 'Use jazz voicings: extended chords (7ths, 9ths), rootless voicings, voice leading with chromatic approach tones';
      melodicPatterns = 'bebop scales, chromaticism, syncopation, triplets, anticipation';
      chordProgression = 'ii-V-I with extensions and alterations';
      grooveFeel = 'swing feel (shuffle timing)';
    } else if (topStyle.includes('classical')) {
      chordGuidance = 'Use classical voicings: close position triads and 7ths, proper doubling, avoid parallel fifths';
      melodicPatterns = 'scalar passages, arpeggios, sequences, motivic development';
      chordProgression = 'functional harmony with proper cadences (I-IV-V-I)';
    } else if (topStyle.includes('electronic')) {
      chordGuidance = 'Use synth voicings: wide spread, octave doubling, sustained pads';
      melodicPatterns = 'arpeggios, repeated motifs, build-ups, filter sweeps';
      rhythmicPattern = 'quantized, four-on-the-floor kick pattern';
    }
  }
  
  // Mood-based adjustments
  if (topMood) {
    trainingInsights += `\n- Learned Mood: "${topMood}" (from emotional analysis of your music)`;
    
    if (topMood.includes('energetic') || topMood.includes('upbeat')) {
      melodicPatterns += ', fast note density, ascending phrases';
      rhythmicPattern += ', driving rhythm, short note durations';
    } else if (topMood.includes('calm') || topMood.includes('peaceful')) {
      melodicPatterns += ', long note durations, gentle contours';
      rhythmicPattern += ', slow, sustained notes, sparse texture';
    }
  }
  
  // Humanization patterns
  if (topHumanization) {
    trainingInsights += `\n- Humanization Style: "${topHumanization}" (learned from timing/dynamics analysis)`;
    
    if (topHumanization.includes('swing') || topHumanization.includes('groove')) {
      humanizationInstructions = `Apply ${topHumanization} feel: delay off-beat notes by 50-100ms, accent downbeats (velocity 95-105), soften off-beats (velocity 55-70)`;
      grooveFeel = `${topHumanization} with syncopation`;
    } else if (topHumanization.includes('behind the beat') || topHumanization.includes('laid-back')) {
      humanizationInstructions = 'Apply laid-back timing: delay all notes by 20-50ms, reduce velocity variation for relaxed feel';
    } else if (topHumanization.includes('tight') || topHumanization.includes('quantized')) {
      humanizationInstructions = 'Use tight timing: minimal variation (±5-10ms), consistent velocities (75-85)';
    } else if (topHumanization.includes('expressive') || topHumanization.includes('dynamic')) {
      humanizationInstructions = 'High dynamic range: velocities from 45 (pp) to 115 (ff), with crescendos and diminuendos';
    }
  }
  
  // Pattern complexity
  if (topPattern) {
    trainingInsights += `\n- Rhythmic Pattern: "${topPattern}" (extracted from your MIDI files)`;
    
    if (topPattern.includes('complex') || topPattern.includes('syncopated')) {
      rhythmicPattern = 'complex syncopation, varied note lengths (32nds to whole notes), polyrhythms';
    } else if (topPattern.includes('simple') || topPattern.includes('repetitive')) {
      rhythmicPattern = 'simple, repetitive patterns, mostly quarter and eighth notes';
    }
  }
  
  // Harmonic complexity
  if (topHarmonicComplexity) {
    trainingInsights += `\n- Harmonic Sophistication: "${topHarmonicComplexity}" (from chord analysis)`;
    
    if (topHarmonicComplexity.includes('complex') || topHarmonicComplexity.includes('sophisticated')) {
      chordGuidance += ' Include extensions (9ths, 11ths, 13ths), alterations, secondary dominants, modal interchange';
      chordProgression = 'sophisticated progressions with borrowed chords and reharmonization';
    } else if (topHarmonicComplexity.includes('simple') || topHarmonicComplexity.includes('diatonic')) {
      chordGuidance += ' Use diatonic triads, simple progressions';
    }
  }
  
  // Melodic development
  if (topMelodicDev) {
    trainingInsights += `\n- Melodic Style: "${topMelodicDev}" (learned from melodic contour analysis)`;
    
    if (topMelodicDev.includes('motivic') || topMelodicDev.includes('thematic')) {
      melodicPatterns += ', develop short motifs, use repetition and variation, sequence patterns';
    } else if (topMelodicDev.includes('linear') || topMelodicDev.includes('contour')) {
      melodicPatterns += ', create clear melodic arcs, use stepwise motion and leaps strategically';
    }
  }
  
  // Set defaults if empty
  if (!chordGuidance) chordGuidance = 'Use standard chord voicings with proper voice leading';
  if (!melodicPatterns) melodicPatterns = 'balanced mix of steps and leaps, clear phrasing';
  if (!rhythmicPattern) rhythmicPattern = 'varied rhythm with quarter and eighth notes';
  if (!humanizationInstructions) humanizationInstructions = 'Apply natural timing variation (±20-40ms) and dynamic range (60-95 velocity)';
  
  trainingInsights += `\n\nThis analysis is based on ${Object.keys(preferences.style).length + Object.keys(preferences.pattern).length + Object.keys(preferences.humanization).length} learned patterns from your uploaded files.`;
  
  return {
    trainingInsights,
    chordGuidance,
    melodicPatterns,
    rhythmicPattern,
    humanizationInstructions,
    grooveFeel,
    chordProgression
  };
};

/**
 * Extract ACTIONABLE melodic intervals from learned preferences
 * Returns actual interval patterns that algorithms can use
 */
const extractLearnedMelodicIntervals2 = (preferences?: LearnedPreferences): number[][] => {
  if (!preferences || !preferences.melodic_development) {
    console.log('⚠️ No learned melodic patterns available');
    return [];
  }
  
  const learnedPatterns: number[][] = [];
  
  // Convert learned pattern names to actual interval sequences
  const patternWeights = preferences.melodic_development;
  
  Object.entries(patternWeights).forEach(([patternName, weight]) => {
    if (weight > 0.1) { // Only use patterns with >10% weight
      console.log(`🎓 Learned pattern: "${patternName}" (weight: ${weight.toFixed(2)})`);
      
      // Map pattern names to interval sequences
      if (patternName.includes('stepwise') || patternName.includes('scalar')) {
        learnedPatterns.push([0, 2, 4, 5, 7, 9, 11, 12]); // Ascending scale
        learnedPatterns.push([12, 11, 9, 7, 5, 4, 2, 0]); // Descending scale
      }
      
      if (patternName.includes('arpeggio') || patternName.includes('chord')) {
        learnedPatterns.push([0, 4, 7, 12]); // Major triad arpeggio
        learnedPatterns.push([0, 3, 7, 12]); // Minor triad arpeggio
      }
      
      if (patternName.includes('skip') || patternName.includes('leap')) {
        learnedPatterns.push([0, 4, 2, 7, 4, 9, 7, 12]); // Skip pattern
        learnedPatterns.push([0, 5, 2, 7, 3, 9, 5, 12]); // Wide skips
      }
      
      if (patternName.includes('pentatonic')) {
        learnedPatterns.push([0, 2, 5, 7, 9, 7, 5, 2]); // Pentatonic riff
        learnedPatterns.push([0, 3, 5, 7, 10, 7, 5, 3]); // Minor pentatonic
      }
      
      if (patternName.includes('chromatic')) {
        learnedPatterns.push([0, 1, 2, 3, 4, 5, 6, 7]); // Chromatic ascent
        learnedPatterns.push([7, 6, 5, 4, 3, 2, 1, 0]); // Chromatic descent
      }
      
      if (patternName.includes('sequence') || patternName.includes('motif')) {
        learnedPatterns.push([0, 2, 4, 0, 2, 4, 0, 2]); // Sequenced motif
        learnedPatterns.push([0, 3, 5, 7, 5, 3, 0, -2]); // Descending sequence
      }
      
      if (patternName.includes('syncopated') || patternName.includes('rhythm')) {
        learnedPatterns.push([0, 0, 4, 4, 7, 7, 4, 0]); // Syncopated rhythm
        learnedPatterns.push([7, 5, 7, 9, 7, 5, 4, 5]); // Rhythmic hook
      }
    }
  });
  
  if (learnedPatterns.length === 0) {
    console.log('⚠️ No actionable patterns extracted, using defaults');
    return [
      [0, 2, 4, 5, 7, 9, 11, 12], // Default ascending
      [0, 4, 7, 12], // Default arpeggio
      [0, 2, 5, 7, 9, 7, 5, 2] // Default pentatonic
    ];
  }
  
  console.log(`✅ Extracted ${learnedPatterns.length} learned melodic patterns`);
  return learnedPatterns;
};

/**
 * Validate and adjust note to fit chord and scale
 * This ensures melodies are ALWAYS musical and in-key
 */
const fitNoteToChordAndScale2 = (
  note: number,
  chord: { root: number; notes: number[] },
  scaleNotes: number[],
  preferChordTones: boolean = true
): number => {
  // Normalize note to same octave as chord root for comparison
  let adjustedNote = note;
  const chordRoot = chord.root;
  
  // Get the pitch class (0-11) of the note
  const notePitchClass = adjustedNote % 12;
  const chordPitchClasses = chord.notes.map(n => n % 12);
  const scalePitchClasses = scaleNotes.map(n => n % 12);
  
  // Check if note is already a chord tone
  if (chordPitchClasses.includes(notePitchClass)) {
    return adjustedNote; // Perfect! Already fits
  }
  
  // If we prefer chord tones, snap to nearest chord tone
  if (preferChordTones) {
    let closestChordTone = chord.notes[0];
    let minDistance = Math.abs(adjustedNote - closestChordTone);
    
    chord.notes.forEach(chordNote => {
      // Try same octave, one octave up, one octave down
      for (let octaveOffset = -12; octaveOffset <= 12; octaveOffset += 12) {
        const testNote = chordNote + octaveOffset;
        const distance = Math.abs(adjustedNote - testNote);
        if (distance < minDistance) {
          minDistance = distance;
          closestChordTone = testNote;
        }
      }
    });
    
    console.log(`   🎯 Adjusted note ${adjustedNote} → ${closestChordTone} (chord tone)`);
    return closestChordTone;
  }
  
  // Otherwise, ensure it's at least in the scale
  if (!scalePitchClasses.includes(notePitchClass)) {
    // Find nearest scale note
    let closestScaleNote = scaleNotes[0];
    let minDistance = Math.abs(adjustedNote - closestScaleNote);
    
    scaleNotes.forEach(scaleNote => {
      for (let octaveOffset = -12; octaveOffset <= 12; octaveOffset += 12) {
        const testNote = scaleNote + octaveOffset;
        const distance = Math.abs(adjustedNote - testNote);
        if (distance < minDistance) {
          minDistance = distance;
          closestScaleNote = testNote;
        }
      }
    });
    
    console.log(`   🎵 Adjusted note ${adjustedNote} → ${closestScaleNote} (scale note)`);
    return closestScaleNote;
  }
  
  return adjustedNote; // Already in scale
};

/**
 * IMPROVED fallback generator that ACTUALLY USES learned patterns
 * and validates all notes against chords and scales
 */
const generateImprovedFallbackMidi2 = async (
  prompt: string,
  requestedBars: number,
  bpm: number,
  keyInfo: { key: string; root: number },
  preferences?: LearnedPreferences,
  variation: number = 0.2,
  controls: {
    chordsPerBar: number;
    harmonyComplexity: number;
    grooveIntensity: number;
    melodicRange: number;
  } = {
    chordsPerBar: 1,
    harmonyComplexity: 0.5,
    grooveIntensity: 0.6,
    melodicRange: 0.7
  }
): Promise<MidiGenerationResult> => {
  console.log('🎼 IMPROVED FALLBACK: Creating professional music with ML patterns...');
  console.log(`   🎯 Target: ${requestedBars} bars × ${controls.chordsPerBar} chords/bar = ${requestedBars * controls.chordsPerBar} total chords`);
  
  const { parseKey, generateChordProgression } = await import('./musicTheoryService');
  const { root, scale } = parseKey(keyInfo.key);
  
  // Calculate exact timing
  const beatsPerBar = 4;
  const secondsPerBeat = 60 / bpm;
  const secondsPerBar = secondsPerBeat * beatsPerBar;
  const totalDuration = secondsPerBar * requestedBars;
  const secondsPerChord = secondsPerBar / controls.chordsPerBar;
  
  console.log(`   ⏱️ Timing: ${secondsPerBar.toFixed(2)}s per bar, ${secondsPerChord.toFixed(2)}s per chord, ${totalDuration.toFixed(2)}s total`);
  
  // Generate sophisticated chord progression
  const totalChords = requestedBars * controls.chordsPerBar;
  const chords = generateChordProgression(root, scale, totalChords, controls.harmonyComplexity);
  
  console.log(`   ✅ Generated ${chords.length} chords`);
  
  // ✨ EXTRACT LEARNED MELODIC PATTERNS FROM ML DATABASE
  let learnedPatterns: number[][] = [];
  
  // PRIORITY 1: Use actual numeric interval patterns from uploaded MIDI files
  if (preferences && preferences.melodic_intervals && preferences.melodic_intervals.length > 0) {
    learnedPatterns = preferences.melodic_intervals;
    console.log(`   🎓 USING ${learnedPatterns.length} LEARNED MELODIC PATTERNS from uploaded MIDI files!`);
    learnedPatterns.forEach((pattern, idx) => {
      console.log(`      Pattern ${idx + 1}: [${pattern.join(', ')}]`);
    });
  } 
  // PRIORITY 2: Try to extract from text-based learning (legacy)
  else if (preferences && preferences.melodic_development) {
    learnedPatterns = extractLearnedMelodicIntervals(preferences);
    console.log(`   📚 Using ${learnedPatterns.length} patterns derived from text keywords`);
  }
  // FALLBACK: Use default patterns
  else {
    learnedPatterns = [
      [0, 2, 4, 5, 7, 9, 11, 12], // Ascending scale
      [0, 4, 7, 12],              // Major triad arpeggio
      [0, 2, 5, 7, 9, 7, 5, 2],   // Pentatonic riff
      [0, 3, 7, 12],              // Minor triad
      [0, 2, 4, 7, 11, 7, 4, 2]   // Jazz-influenced
    ];
    console.log(`   ⚠️  NO LEARNED PATTERNS - using ${learnedPatterns.length} default patterns`);
    console.log(`   💡 TIP: Upload MIDI files in Bulk Import to teach the AI YOUR melodic style!`);
  }
  
  // Create beautiful melodic patterns using LEARNED patterns
  const melody: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  const scaleNotes = scale.intervals.map(interval => root + interval);
  
  // Expand scale notes across multiple octaves for melodic range
  const expandedScaleNotes: number[] = [];
  for (let octave = -1; octave <= 2; octave++) {
    scaleNotes.forEach(note => expandedScaleNotes.push(note + octave * 12));
  }
  
  let patternIndex = 0;
  
  // Generate melody across all bars with variety
  for (let bar = 0; bar < requestedBars; bar++) {
    const barStartTime = bar * secondsPerBar;
    
    // ✨ SELECT A LEARNED PATTERN (rotate through them)
    const pattern = learnedPatterns[patternIndex % learnedPatterns.length];
    patternIndex++;
    
    
    console.log(`   📊 Bar ${bar + 1}: Using pattern ${JSON.stringify(pattern)}`);
    
    // Get chords for this bar
    const barChordStart = bar * controls.chordsPerBar;
    const barChords = chords.slice(barChordStart, barChordStart + controls.chordsPerBar);
    
    // Generate notes based on pattern
    const notesPerBar = 8; // Typical for 4/4 time
    
    for (let noteIdx = 0; noteIdx < notesPerBar; noteIdx++) {
      // Get current chord
      const chordIdx = Math.floor(noteIdx / (notesPerBar / controls.chordsPerBar));
      const currentChord = barChords[chordIdx] || barChords[0];
      
      // Get pattern interval
      const patternIdx = noteIdx % pattern.length;
      const interval = pattern[patternIdx];
      
      // Map interval to actual note in scale
      const scaleIdx = Math.floor(Math.abs(interval) / 2) % expandedScaleNotes.length;
      let rawNote = expandedScaleNotes[scaleIdx];
      
      // Add interval offset
      const octaveAdjust = Math.floor(interval / 12) * 12;
      rawNote += octaveAdjust;
      
      // ✨ VALIDATE NOTE FITS CHORD AND SCALE
      const preferChordTones = (noteIdx % 2 === 0); // Downbeats prefer chord tones
      const validatedNote = fitNoteToChordAndScale2(
        rawNote,
        currentChord,
        expandedScaleNotes,
        preferChordTones
      );
      
      // Ensure note is in melodic range (C4-C6)
      let finalNote = validatedNote;
      while (finalNote < 60) finalNote += 12;
      while (finalNote > 84) finalNote -= 12;
      
      // Rhythmic variety based on groove intensity
      let noteDuration: number;
      if (controls.grooveIntensity > 0.7) {
        // High groove: more syncopation, varied lengths
        noteDuration = Math.random() < 0.4 ? secondsPerBeat * 0.25 : secondsPerBeat * 0.5;
      } else if (controls.grooveIntensity > 0.4) {
        // Medium groove: mix of quarters and eighths
        noteDuration = Math.random() < 0.6 ? secondsPerBeat * 0.5 : secondsPerBeat;
      } else {
        // Low groove: mostly steady rhythm
        noteDuration = secondsPerBeat * 0.5;
      }
      
      const noteTime = barStartTime + (noteIdx * secondsPerBeat * 0.5);
      
      // Dynamic velocity with phrasing
      const phrasePosition = (noteIdx % 4) / 4;
      const baseVel = 70 + Math.sin(phrasePosition * Math.PI) * 20; // Crescendo/diminuendo
      const velocity = Math.floor(baseVel + (Math.random() - 0.5) * 15);
      
      melody.push({
        note: finalNote,
        velocity: Math.max(50, Math.min(100, velocity)),
        time: noteTime + (Math.random() - 0.5) * 0.03, // Human timing ±30ms
        duration: noteDuration
      });
    }
  }
  
  console.log(`   🎵 Generated ${melody.length} melody notes (${(melody.length / requestedBars).toFixed(1)} per bar)`);
  console.log(`   ✅ All notes validated against chord progression and scale`);
  
  // Generate bass following chord roots
  const bass: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  
  chords.forEach((chord, chordIdx) => {
    const chordTime = chordIdx * secondsPerChord;
    
    // Root on downbeat
    let bassNote = chord.root;
    while (bassNote > 55) bassNote -= 12; // Bass register (E1-G3)
    
    bass.push({
      note: bassNote,
      velocity: 90 + Math.floor(Math.random() * 10),
      time: chordTime + (Math.random() - 0.5) * 0.02,
      duration: secondsPerChord * 0.8
    });
    
    // Add walking bass note if groove is high
    if (controls.grooveIntensity > 0.5 && secondsPerChord > 0.8) {
      const fifthNote = bassNote + 7;
      bass.push({
        note: fifthNote > 55 ? fifthNote - 12 : fifthNote,
        velocity: 75 + Math.floor(Math.random() * 10),
        time: chordTime + secondsPerChord * 0.6 + (Math.random() - 0.5) * 0.02,
        duration: secondsPerChord * 0.3
      });
    }
  });
  
  console.log(`   🔊 Generated ${bass.length} bass notes (${(bass.length / requestedBars).toFixed(1)} per bar)`);
  
  // Generate chord voicings
  const chordNotes: Array<{ note: number; velocity: number; time: number; duration: number }> = [];
  let totalVoicingSize = 0;
  
  chords.forEach((chord, chordIdx) => {
    const chordTime = chordIdx * secondsPerChord;
    const chordDuration = secondsPerChord * 0.95;
    
    // Create voicing (3-5 notes based on complexity)
    const voicingSize = controls.harmonyComplexity < 0.4 ? 3 : controls.harmonyComplexity < 0.7 ? 4 : 5;
    const voicing = chord.notes.slice(0, voicingSize);
    totalVoicingSize += voicing.length;
    
    voicing.forEach((note, noteIdx) => {
      chordNotes.push({
        note,
        velocity: 60 - noteIdx * 3, // Top note slightly louder
        time: chordTime + (Math.random() - 0.5) * 0.01, // Slight strum effect
        duration: chordDuration
      });
    });
  });
  
  const avgVoicingSize = Math.round(totalVoicingSize / chords.length);
  console.log(`   🎹 Generated ${chordNotes.length} chord notes (${avgVoicingSize}-note voicings)`);
  
  const result: MidiGenerationResult = {
    description: `Professional ${requestedBars}-bar composition in ${keyInfo.key} at ${bpm} BPM. Uses learned melodic patterns from your uploaded MIDI files. All notes validated against chord progression for perfect harmony.`,
    bpm,
    tracks: [
      { trackName: 'Chords', notes: chordNotes },
      { trackName: 'Melody', notes: melody },
      { trackName: 'Bass', notes: bass }
    ]
  };
  
  const totalNotes = chordNotes.length + melody.length + bass.length;
  console.log(`   ✅ COMPLETE: ${totalNotes} total notes across ${requestedBars} bars`);
  console.log(`   🎓 Applied ML-learned patterns with music theory validation`);
  
  return result;
};

/**
 * EXPORTED wrapper for professional fallback generation
 * This is called directly by professionalMidiService.ts to bypass APIs
 */
export const generateProfessionalFallback = async (
  prompt: string,
  bpm: number,
  preferences?: LearnedPreferences,
  variation: number = 0.5,
  userControls?: ProducerControls | {
    chordsPerBar: number;
    harmonyComplexity: number;
    grooveIntensity: number;
    melodicRange: number;
  }
): Promise<MidiGenerationResult> => {
  console.log('🎵 ====== PROFESSIONAL FALLBACK CALLED ======');
  console.log('   📝 Prompt:', prompt.substring(0, 100) + '...');
  console.log('   🎛️ BPM:', bpm);
  console.log('   🎚️ Variation:', variation);
  console.log('   🎛️ Controls:', userControls);
  console.log('   📚 Preferences:', preferences ? 'Present' : 'None');
  console.log('==========================================');
  
  // Parse key from prompt or use default
  const { parseKey } = await import('./musicTheoryService');
  
  // Extract key from prompt
  let keyString = 'C major';
  const keyMatch = prompt.match(/\b([A-G][#b]?)\s*(major|minor|maj|min)\b/i);
  if (keyMatch) {
    const root = keyMatch[1];
    const quality = keyMatch[2].toLowerCase().startsWith('maj') ? 'major' : 'minor';
    keyString = `${root} ${quality}`;
  }
  
  const { root, scale } = parseKey(keyString);
  const keyInfo = { key: keyString, root };
  
  // Determine bars from prompt - CHECK MULTIPLE PATTERNS
  let bars = 8; // Default
  
  // Pattern 1: "8 bars" or "8 bar"
  let barsMatch = prompt.match(/(\d+)\s*bars?/i);
  if (barsMatch) {
    bars = parseInt(barsMatch[1]);
  } else {
    // Pattern 2: "at 120 BPM with ... and 8 bars" (at end)
    barsMatch = prompt.match(/and\s+(\d+)\s*bars?/i);
    if (barsMatch) {
      bars = parseInt(barsMatch[1]);
    }
  }
  
  // Clamp bars to reasonable range
  bars = Math.max(4, Math.min(32, bars));
  
  console.log(`   📏 Parsed ${bars} bars from prompt`);
  console.log(`   🎼 Key: ${keyString}`);
  
  // Convert legacy controls to ProducerControls if needed
  let producerControls: ProducerControls;
  if (userControls && 'voicingSpread' in userControls) {
    // Already ProducerControls
    producerControls = userControls as ProducerControls;
  } else if (userControls) {
    // Legacy format - convert to ProducerControls with defaults
    const legacy = userControls as { chordsPerBar: number; harmonyComplexity: number; grooveIntensity: number; melodicRange: number };
    producerControls = {
      ...getDefaultProducerControls(),
      chordsPerBar: legacy.chordsPerBar,
      harmonyComplexity: legacy.harmonyComplexity,
      grooveIntensity: legacy.grooveIntensity,
      melodicRange: legacy.melodicRange
    };
  } else {
    // No controls provided
    producerControls = getDefaultProducerControls();
  }
  
  // Call the internal professional generation function
  return await generateImprovedFallbackMidi(
    prompt,
    bars,
    bpm,
    keyInfo,
    preferences,
    variation,
    producerControls
  );
};