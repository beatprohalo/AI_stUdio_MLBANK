import type { MidiTrack, LearnedPreferences } from '../types';

const TPQN = 480; // Ticks Per Quarter Note - a standard resolution

const createTrackChunk = (track: MidiTrack, bpm: number, preferences?: LearnedPreferences): Uint8Array => {
    if (!track || !track.notes) {
        console.error('Invalid track data provided to createTrackChunk');
        throw new Error('Invalid track: missing notes array');
    }
    
    const { notes, trackName } = track;
    
    if (!Array.isArray(notes)) {
        console.error('Track notes is not an array');
        throw new Error('Invalid track: notes must be an array');
    }
    
    const SECONDS_PER_TICK = 60 / (bpm * TPQN);

    type MidiEvent = { tick: number; type: 'on' | 'off'; note: number; velocity: number };
    const events: MidiEvent[] = [];

    notes.forEach((note, index) => {
        if (!note || typeof note.note !== 'number' || typeof note.time !== 'number' || typeof note.duration !== 'number') {
            console.warn(`Skipping invalid note at index ${index}:`, note);
            return;
        }
        const startTick = Math.round(note.time / SECONDS_PER_TICK);
        const endTick = Math.round((note.time + note.duration) / SECONDS_PER_TICK);
        const dynamicVelocity = Math.min(127, Math.max(0, note.velocity + Math.round((note.duration - 0.5) * 15)));

        events.push({ tick: startTick, type: 'on', note: note.note, velocity: dynamicVelocity });
        events.push({ tick: endTick, type: 'off', note: note.note, velocity: 0 });
    });

    events.sort((a, b) => a.tick - b.tick);

    const trackData: number[] = [];
    let lastTick = 0;

    const writeVLQ = (value: number) => {
        let buffer = [];
        buffer.push(value & 0x7F);
        while (value >>= 7) {
            buffer.unshift((value & 0x7F) | 0x80);
        }
        trackData.push(...buffer);
    };

    // Always write tempo to ensure it's present. 
    // In Format 1, it's usually in the first track, but writing it here ensures it's not missed.
    {
        writeVLQ(0);
        const tempo = Math.round(60000000 / bpm);
        trackData.push(0xFF, 0x51, 0x03, (tempo >> 16) & 0xFF, (tempo >> 8) & 0xFF, tempo & 0xFF);
    }
    
    if (trackName) {
        writeVLQ(0);
        trackData.push(0xFF, 0x03);
        writeVLQ(trackName.length);
        trackData.push(...trackName.split('').map(c => c.charCodeAt(0)));
    }

    // Add machine learning data as MIDI meta events
    if (preferences) {
        // Add learned preferences as text meta events
        const preferenceData = JSON.stringify({
            style: preferences.style,
            mood: preferences.mood,
            key: preferences.key,
            pattern: preferences.pattern,
            humanization: preferences.humanization
        });
        
        writeVLQ(0);
        trackData.push(0xFF, 0x01);
        writeVLQ(preferenceData.length);
        trackData.push(...preferenceData.split('').map(c => c.charCodeAt(0)));
    }

    events.forEach(event => {
        const delta = event.tick - lastTick;
        writeVLQ(delta);
        const status = event.type === 'on' ? 0x90 : 0x80;
        trackData.push(status, event.note, event.velocity);
        lastTick = event.tick;
    });

    writeVLQ(0);
    trackData.push(0xFF, 0x2F, 0x00); // End of Track

    const mTrkHeader = [
        0x4d, 0x54, 0x72, 0x6b, // "MTrk"
        (trackData.length >> 24) & 0xFF,
        (trackData.length >> 16) & 0xFF,
        (trackData.length >> 8) & 0xFF,
        trackData.length & 0xFF,
    ];
    
    return new Uint8Array([...mTrkHeader, ...trackData]);
};

export const createMidiBlob = (tracks: MidiTrack[], options?: { bpm?: number; preferences?: LearnedPreferences }): Blob => {
    if (!tracks || !Array.isArray(tracks) || tracks.length === 0) {
        console.error('Invalid tracks provided to createMidiBlob');
        throw new Error('createMidiBlob requires a non-empty array of tracks');
    }
    
    const { bpm = 120, preferences } = options || {};
    
    if (typeof bpm !== 'number' || bpm <= 0 || bpm > 300) {
        console.warn('Invalid BPM value, using default 120:', bpm);
        options = { ...options, bpm: 120 };
    }
    
    console.log(`Creating MIDI blob with ${tracks.length} tracks, BPM: ${bpm}`);
    if (preferences) {
        console.log('Including learned preferences in MIDI file');
    }
    
    const mThd = [
        0x4d, 0x54, 0x68, 0x64, // "MThd"
        0x00, 0x00, 0x00, 0x06, // Chunk length
        0x00, 0x01,             // Format 1 (multi-track)
        (tracks.length >> 8) & 0xFF, tracks.length & 0xFF, // Number of tracks
        (TPQN >> 8) & 0xFF, TPQN & 0xFF, // Division (TPQN)
    ];

    const trackChunks = tracks.map(track => createTrackChunk(track, bpm, preferences));
    
    const combined = new Uint8Array(mThd.length + trackChunks.reduce((sum, chunk) => sum + chunk.length, 0));
    combined.set(new Uint8Array(mThd), 0);
    let offset = mThd.length;
    trackChunks.forEach(chunk => {
        combined.set(chunk, offset);
        offset += chunk.length;
    });

    console.log(`✅ MIDI blob created: ${combined.length} bytes`);
    
    // Verify MIDI header is correct
    try {
        const header = new Uint8Array(combined.buffer, 0, 4);
        const headerString = String.fromCharCode(...header);
        if (headerString !== 'MThd') {
            console.error('❌ Invalid MIDI header:', headerString);
            console.error('Expected "MThd" but got:', headerString, 'Bytes:', Array.from(header));
        } else {
            console.log('✓ MIDI header validated successfully');
        }
    } catch (error) {
        console.error('Failed to validate MIDI header:', error);
    }
    
    // Use correct MIME types for better browser compatibility
    // Safari prefers audio/mid or audio/x-midi
    return new Blob([combined], { type: 'audio/midi' });
};

// Export JSON data for download
export const createJsonBlob = (data: any): Blob => {
    const jsonString = JSON.stringify(data, null, 2);
    return new Blob([jsonString], { type: 'application/json' });
};

// Legacy function - no longer used
// Download Both button now downloads separate MIDI and JSON files
export const createCombinedBlob = async (tracks: MidiTrack[], jsonData: any, options?: { bpm?: number; preferences?: LearnedPreferences }): Promise<Blob> => {
    // Deprecated: Use separate file downloads instead
    const midiBlob = createMidiBlob(tracks, options);
    const combinedData = {
        midi: Array.from(new Uint8Array(await midiBlob.arrayBuffer())),
        json: jsonData,
        metadata: {
            timestamp: new Date().toISOString(),
            version: "1.0",
            description: "Combined MIDI and JSON data with machine learning preferences"
        }
    };
    return createJsonBlob(combinedData);
};