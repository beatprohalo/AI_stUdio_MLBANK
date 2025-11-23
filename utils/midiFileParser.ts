import { Midi } from '@tonejs/midi';
import type { MidiNote } from '../types';

/**
 * Parse MIDI file bytes and convert to our MidiNote format
 * @param fileBuffer - ArrayBuffer containing MIDI file data
 * @returns Array of MidiNote objects with pitch, time, duration, velocity
 */
export async function parseMidiFile(fileBuffer: ArrayBuffer): Promise<MidiNote[]> {
  try {
    // Parse MIDI file using Tone.js
    const midi = new Midi(fileBuffer);
    
    const notes: MidiNote[] = [];
    let noteId = 0;

    // Extract notes from all tracks
    for (const track of midi.tracks) {
      for (const note of track.notes) {
        notes.push({
          pitch: note.midi, // MIDI note number (0-127)
          note: note.midi, // Legacy field for compatibility
          time: note.time, // Start time in seconds
          duration: note.duration, // Duration in seconds
          velocity: note.velocity * 127, // Convert 0-1 to 0-127
          channel: 0 // Default channel
        });
      }
    }

    // Sort by time for sequential processing
    notes.sort((a, b) => a.time - b.time);

    console.log(`✅ Parsed MIDI file: ${notes.length} notes from ${midi.tracks.length} tracks`);
    return notes;

  } catch (error) {
    console.error('❌ MIDI parsing failed:', error);
    throw new Error(`Failed to parse MIDI file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get BPM from MIDI file
 * @param fileBuffer - ArrayBuffer containing MIDI file data
 * @returns BPM value, defaults to 120 if not found
 */
export async function extractBpmFromMidi(fileBuffer: ArrayBuffer): Promise<number> {
  try {
    const midi = new Midi(fileBuffer);
    
    // Get tempo from header (BPM)
    const bpm = midi.header.tempos.length > 0 
      ? midi.header.tempos[0].bpm 
      : 120;

    console.log(`🎵 Extracted BPM: ${bpm}`);
    return bpm;

  } catch (error) {
    console.warn('⚠️ Could not extract BPM, using default 120');
    return 120;
  }
}

/**
 * Parse MIDI file and extract both notes and BPM
 * @param fileBuffer - ArrayBuffer containing MIDI file data
 * @returns Object with notes array and BPM value
 */
export async function parseMidiFileComplete(fileBuffer: ArrayBuffer): Promise<{
  notes: MidiNote[];
  bpm: number;
}> {
  const midi = new Midi(fileBuffer);
  
  const notes: MidiNote[] = [];
  let noteId = 0;

  for (const track of midi.tracks) {
    for (const note of track.notes) {
      notes.push({
        pitch: note.midi,
        note: note.midi,
        time: note.time,
        duration: note.duration,
        velocity: note.velocity * 127,
        channel: 0
      });
    }
  }

  notes.sort((a, b) => a.time - b.time);

  const bpm = midi.header.tempos.length > 0 
    ? midi.header.tempos[0].bpm 
    : 120;

  console.log(`✅ Parsed MIDI: ${notes.length} notes, BPM: ${bpm}, Tracks: ${midi.tracks.length}`);

  return { notes, bpm };
}
