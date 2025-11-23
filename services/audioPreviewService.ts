import * as Tone from 'tone';
import type { MidiGenerationResult, MidiTrack } from '../types';

class AudioPreviewService {
  private synths: Tone.PolySynth[] = [];
  private isPlaying: boolean = false;
  private currentParts: Tone.Part[] = [];

  async playMidi(result: MidiGenerationResult): Promise<void> {
    // Stop any currently playing audio
    this.stop();

    // Ensure audio context is started
    await Tone.start();

    // Create synths for each track
    this.synths = result.tracks.map(() => {
      const synth = new Tone.PolySynth(Tone.Synth, {
        envelope: {
          attack: 0.02,
          decay: 0.1,
          sustain: 0.3,
          release: 1,
        },
      }).toDestination();
      synth.volume.value = -10;
      return synth;
    });

    // Create Parts for each track
    this.currentParts = result.tracks.map((track, trackIndex) => {
      const events = track.notes.map((note) => ({
        time: note.time,
        note: Tone.Frequency(note.note, 'midi').toNote(),
        duration: note.duration,
        velocity: note.velocity / 127, // Normalize velocity to 0-1
      }));

      const part = new Tone.Part((time, event) => {
        this.synths[trackIndex]?.triggerAttackRelease(
          event.note,
          event.duration,
          time,
          event.velocity
        );
      }, events);

      return part;
    });

    // Set BPM if provided
    if (result.bpm) {
      Tone.getTransport().bpm.value = result.bpm;
    }

    // Start all parts
    this.currentParts.forEach((part) => part.start(0));
    Tone.getTransport().start();
    this.isPlaying = true;

    // Calculate total duration
    const maxTime = Math.max(
      ...result.tracks.flatMap((track) =>
        track.notes.map((note) => note.time + note.duration)
      )
    );

    // Schedule stop after the composition ends
    // We use Transport.schedule instead of setTimeout to handle pauses correctly
    Tone.getTransport().schedule(() => {
      // Use Tone.Draw to ensure UI updates (if any) happen on main thread
      // and to safely stop the playback
      Tone.Draw.schedule(() => {
        this.stop();
      }, Tone.now());
    }, maxTime + 1);
  }

  stop(): void {
    // Stop transport
    Tone.getTransport().stop();
    Tone.getTransport().cancel();

    // Dispose of all parts
    this.currentParts.forEach((part) => part.dispose());
    this.currentParts = [];

    // Dispose of all synths
    this.synths.forEach((synth) => synth.dispose());
    this.synths = [];

    this.isPlaying = false;
  }

  pause(): void {
    Tone.getTransport().pause();
    this.isPlaying = false;
  }

  resume(): void {
    Tone.getTransport().start();
    this.isPlaying = true;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  async exportToWav(result: MidiGenerationResult, duration?: number): Promise<Blob> {
    // Create an offline context for rendering
    const maxTime = duration || Math.max(
      ...result.tracks.flatMap((track) =>
        track.notes.map((note) => note.time + note.duration)
      )
    ) + 1;

    const renderedBuffer = await Tone.Offline((context) => {
      // Create synths
      const synths = result.tracks.map(() => {
        return new Tone.PolySynth(Tone.Synth, {
          envelope: {
            attack: 0.02,
            decay: 0.1,
            sustain: 0.3,
            release: 1,
          },
        }).toDestination();
      });

      // Schedule all notes
      result.tracks.forEach((track, trackIndex) => {
        track.notes.forEach((note) => {
          synths[trackIndex]?.triggerAttackRelease(
            Tone.Frequency(note.note, 'midi').toNote(),
            note.duration,
            note.time,
            note.velocity / 127
          );
        });
      });

      if (result.bpm) {
        Tone.getTransport().bpm.value = result.bpm;
      }
    }, maxTime);
    
    // Convert buffer to WAV
    const audioBuffer = renderedBuffer.get() as AudioBuffer;
    return this.audioBufferToWav(audioBuffer);
  }

  private audioBufferToWav(audioBuffer: AudioBuffer): Blob {
    const numberOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;

    const bytesPerSample = bitDepth / 8;
    const blockAlign = numberOfChannels * bytesPerSample;

    const data = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      data.push(audioBuffer.getChannelData(i));
    }

    const interleaved = this.interleave(data);
    const dataLength = interleaved.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    // WAV header
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    this.writeString(view, 8, 'WAVE');
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);

    // Write PCM data
    this.floatTo16BitPCM(view, 44, interleaved);

    return new Blob([buffer], { type: 'audio/wav' });
  }

  private interleave(channelData: Float32Array[]): Float32Array {
    const length = channelData[0].length;
    const numberOfChannels = channelData.length;
    const interleaved = new Float32Array(length * numberOfChannels);

    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        interleaved[i * numberOfChannels + channel] = channelData[channel][i];
      }
    }

    return interleaved;
  }

  private writeString(view: DataView, offset: number, string: string): void {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  private floatTo16BitPCM(view: DataView, offset: number, input: Float32Array): void {
    for (let i = 0; i < input.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
  }
}

export const audioPreviewService = new AudioPreviewService();
