/**
 * MIDI Generation Service
 * Phase 3: Beat Crafting Output
 * Translates LLM arrangement instructions into actual MIDI data
 */

import { Midi, Track, Header } from '@tonejs/midi';
import { LLMArrangementOutput, DrumPattern, HarmonicElement, BassLine, MelodicPhrase } from './llmArrangementService';

export interface MIDIGenerationOptions {
  bpm: number;
  timeSignature: [number, number];
  ticksPerBeat: number;
}

export class MIDIGenerationService {
  private readonly TICKS_PER_BEAT = 480;

  /**
   * Convert LLM arrangement output to MIDI file
   */
  generateMIDI(
    arrangement: LLMArrangementOutput,
    options: MIDIGenerationOptions
  ): Midi {
    const midi = new Midi();
    midi.header.setTempo(options.bpm);
    midi.header.timeSignatures.push({
      ticks: 0,
      timeSignature: options.timeSignature,
      measures: 0,
    });

    // Create tracks for each element
    const drumTrack = this.createDrumTrack(arrangement.drums, options);
    const harmonyTrack = this.createHarmonyTrack(arrangement.harmonics, options);
    const bassTrack = this.createBassTrack(arrangement.bass, options);
    const melodyTrack = this.createMelodyTrack(arrangement.melody, options);

    midi.tracks.push(drumTrack);
    midi.tracks.push(harmonyTrack);
    midi.tracks.push(bassTrack);
    midi.tracks.push(melodyTrack);

    return midi;
  }

  /**
   * Create drum track from pattern specifications
   */
  private createDrumTrack(
    patterns: DrumPattern[],
    options: MIDIGenerationOptions
  ): Track {
    const track = new Track();
    track.name = 'Drums';
    track.channel = 9; // MIDI channel 10 (0-indexed)

    // Map drum instruments to MIDI notes (General MIDI Percussion)
    const drumMap: Record<string, number> = {
      kick: 36,
      snare: 38,
      hihat: 42,
      'hihat-open': 46,
      clap: 39,
      rim: 37,
      tom: 45,
      cymbal: 49,
    };

    patterns.forEach(pattern => {
      const midiNote = drumMap[pattern.instrument] || 36;

      pattern.pattern.forEach((hit, index) => {
        const time = this.beatsToSeconds(hit.position, options.bpm);
        const duration = 0.1; // Short duration for drums

        // Calculate velocity
        let velocity = pattern.velocity.base;
        if (pattern.velocity.variation && pattern.velocity.variation[index]) {
          velocity = pattern.velocity.variation[index];
        }

        // Apply accents
        if (pattern.velocity.accentPattern?.includes(hit.position)) {
          velocity = Math.min(127, velocity + 15);
        }

        // Adjust for hit type
        if (hit.type === 'ghost') {
          velocity = Math.floor(velocity * 0.5);
        } else if (hit.type === 'flam') {
          // Add flam as two quick notes
          track.addNote({
            midi: midiNote,
            time: time - 0.02,
            duration: 0.05,
            velocity: Math.floor(velocity * 0.6),
          });
        }

        // Apply timing adjustment
        const adjustedTime = this.applyTiming(time, pattern.timing);

        track.addNote({
          midi: midiNote,
          time: adjustedTime,
          duration,
          velocity: velocity / 127, // Normalize to 0-1
        });
      });
    });

    return track;
  }

  /**
   * Create harmony track from chord voicings
   */
  private createHarmonyTrack(
    harmonics: HarmonicElement[],
    options: MIDIGenerationOptions
  ): Track {
    const track = new Track();
    track.name = 'Harmony';
    track.channel = 0;

    harmonics.forEach(harmonic => {
      harmonic.voicings.forEach((voicing, index) => {
        const baseTime = this.beatsToSeconds(
          (voicing.bar - 1) * options.timeSignature[0] + voicing.beat,
          options.bpm
        );

        // Calculate velocity for each note
        const baseVelocity = harmonic.velocity.base;
        const velocities = voicing.notes.map((_, i) => {
          let vel = baseVelocity;
          if (harmonic.velocity.variation && harmonic.velocity.variation[i]) {
            vel = harmonic.velocity.variation[i];
          }
          return vel / 127;
        });

        // Apply articulation
        if (harmonic.articulation === 'strum') {
          // Strum effect: offset each note slightly
          voicing.notes.forEach((note, i) => {
            const strumOffset = i * 0.015; // 15ms between notes
            const time = baseTime + strumOffset;
            const adjustedTime = this.applyTiming(time, harmonic.timing);

            track.addNote({
              midi: note,
              time: adjustedTime,
              duration: this.beatsToSeconds(voicing.duration, options.bpm),
              velocity: velocities[i],
            });
          });
        } else if (harmonic.articulation === 'arpeggiated') {
          // Arpeggio: play notes in sequence
          voicing.notes.forEach((note, i) => {
            const arpOffset = i * 0.125; // 1/8 beat between notes
            const time = baseTime + this.beatsToSeconds(arpOffset, options.bpm);
            const adjustedTime = this.applyTiming(time, harmonic.timing);

            track.addNote({
              midi: note,
              time: adjustedTime,
              duration: this.beatsToSeconds(voicing.duration, options.bpm),
              velocity: velocities[i],
            });
          });
        } else {
          // Regular chord: all notes together
          const adjustedTime = this.applyTiming(baseTime, harmonic.timing);

          voicing.notes.forEach((note, i) => {
            track.addNote({
              midi: note,
              time: adjustedTime,
              duration: this.beatsToSeconds(voicing.duration, options.bpm),
              velocity: velocities[i],
            });
          });
        }
      });
    });

    return track;
  }

  /**
   * Create bass track from bass line specification
   */
  private createBassTrack(
    bassLine: BassLine,
    options: MIDIGenerationOptions
  ): Track {
    const track = new Track();
    track.name = 'Bass';
    track.channel = 1;

    bassLine.notes.forEach((note, index) => {
      const time = this.beatsToSeconds(note.position, options.bpm);
      const duration = this.beatsToSeconds(note.duration, options.bpm);

      // Calculate velocity
      let velocity = bassLine.velocity.base;
      if (bassLine.velocity.variation && bassLine.velocity.variation[index]) {
        velocity = bassLine.velocity.variation[index];
      }

      // Adjust for note type
      if (note.type === 'passing' || note.type === 'chromatic') {
        velocity = Math.floor(velocity * 0.7);
      }

      // Apply timing adjustment
      const adjustedTime = this.applyTiming(time, bassLine.timing);

      // Handle slides
      if (bassLine.articulation === 'slide' && index < bassLine.notes.length - 1) {
        const nextNote = bassLine.notes[index + 1];
        
        // Overlap notes for slide effect
        track.addNote({
          midi: note.pitch,
          time: adjustedTime,
          duration: duration + 0.01, // Slight overlap
          velocity: velocity / 127,
        });

        // Add pitch bend for smooth transition (would need CC implementation)
      } else {
        // Regular note
        let actualDuration = duration;
        if (bassLine.articulation === 'staccato') {
          actualDuration = duration * 0.5;
        }

        track.addNote({
          midi: note.pitch,
          time: adjustedTime,
          duration: actualDuration,
          velocity: velocity / 127,
        });
      }
    });

    return track;
  }

  /**
   * Create melody track from melodic phrases
   */
  private createMelodyTrack(
    melodyArrangement: any,
    options: MIDIGenerationOptions
  ): Track {
    const track = new Track();
    track.name = 'Melody';
    track.channel = 2;

    // Add main hook
    this.addMelodicPhrase(track, melodyArrangement.mainHook, options);

    // Add variations
    if (melodyArrangement.variations) {
      melodyArrangement.variations.forEach((variation: MelodicPhrase) => {
        this.addMelodicPhrase(track, variation, options);
      });
    }

    // Add counter-melodies
    if (melodyArrangement.counterMelodies) {
      melodyArrangement.counterMelodies.forEach((counter: MelodicPhrase) => {
        this.addMelodicPhrase(track, counter, options);
      });
    }

    return track;
  }

  /**
   * Add a melodic phrase to a track
   */
  private addMelodicPhrase(
    track: Track,
    phrase: MelodicPhrase,
    options: MIDIGenerationOptions
  ): void {
    const barOffset = (phrase.startBar - 1) * options.timeSignature[0];

    phrase.notes.forEach(note => {
      const time = this.beatsToSeconds(
        barOffset + note.position,
        options.bpm
      );
      const duration = this.beatsToSeconds(note.duration, options.bpm);

      // Adjust duration for articulation
      let actualDuration = duration;
      if (note.articulation === 'staccato') {
        actualDuration = duration * 0.5;
      } else if (note.articulation === 'legato') {
        actualDuration = duration * 1.05; // Slight overlap
      }

      track.addNote({
        midi: note.pitch,
        time,
        duration: actualDuration,
        velocity: note.velocity / 127,
      });

      // Add expression (pitch bend, vibrato, etc.)
      if (note.expression) {
        this.addNoteExpression(track, note, time, duration);
      }
    });
  }

  /**
   * Add expression data (pitch bend, vibrato) to a note
   */
  private addNoteExpression(
    track: Track,
    note: any,
    time: number,
    duration: number
  ): void {
    if (note.expression.pitchBend) {
      // Add pitch bend control change
      const bendAmount = note.expression.pitchBend.amount;
      const bendDuration = note.expression.pitchBend.duration;

      // Pitch bend up
      track.addCC({
        number: 128, // Pitch bend (would need proper MIDI pitch bend message)
        value: (bendAmount / 200) + 0.5, // Normalize to 0-1
        time,
      });

      // Pitch bend back to center
      track.addCC({
        number: 128,
        value: 0.5,
        time: time + bendDuration / 1000,
      });
    }

    if (note.expression.vibrato) {
      // Add modulation wheel (CC1) for vibrato
      const vibratoRate = note.expression.vibrato.rate;
      const vibratoDepth = note.expression.vibrato.depth;

      // Apply vibrato throughout note duration
      const steps = Math.floor(duration * vibratoRate);
      for (let i = 0; i < steps; i++) {
        const t = time + (duration * i) / steps;
        const value = 0.5 + 0.5 * Math.sin((i / vibratoRate) * Math.PI * 2) * (vibratoDepth / 127);
        
        track.addCC({
          number: 1, // Modulation wheel
          value,
          time: t,
        });
      }
    }
  }

  /**
   * Apply timing adjustment (quantization, ahead, behind, swing)
   */
  private applyTiming(time: number, timing: any): number {
    if (!timing) return time;

    const tickOffset = timing.amount || 0;
    const secondsOffset = (tickOffset / this.TICKS_PER_BEAT) * (60 / 120); // Assuming 120 BPM for tick conversion

    switch (timing.type) {
      case 'ahead':
        return Math.max(0, time - secondsOffset);
      case 'behind':
        return time + secondsOffset;
      case 'swing':
        // Apply swing to off-beats
        // This would need beat position context
        return time;
      case 'quantized':
      default:
        return time;
    }
  }

  /**
   * Convert beat position to seconds
   */
  private beatsToSeconds(beats: number, bpm: number): number {
    return (beats * 60) / bpm;
  }

  /**
   * Export MIDI to ArrayBuffer
   */
  exportToArrayBuffer(midi: Midi): ArrayBuffer {
    return midi.toArray();
  }

  /**
   * Quality check: Re-analyze generated MIDI against desirability metrics
   */
  async qualityCheck(midi: Midi): Promise<{
    passed: boolean;
    scores: any;
    suggestions: string[];
  }> {
    const suggestions: string[] = [];
    const scores: any = {};

    // Check for dynamic range
    const allVelocities: number[] = [];
    midi.tracks.forEach(track => {
      track.notes.forEach(note => {
        allVelocities.push(note.velocity);
      });
    });

    const minVel = Math.min(...allVelocities);
    const maxVel = Math.max(...allVelocities);
    const dynamicRange = maxVel - minVel;

    scores.dynamicRange = dynamicRange;

    if (dynamicRange < 0.3) {
      suggestions.push('Dynamic range is too narrow. Consider adding more velocity variation.');
    }

    // Check for note density variation across sections
    const noteDensities = this.analyzeNoteDensity(midi);
    scores.densityVariation = noteDensities.variation;

    if (noteDensities.variation < 0.2) {
      suggestions.push('Note density is too uniform. Add more contrast between sections.');
    }

    // Check for melodic repetition
    const repetitionScore = this.analyzeRepetition(midi);
    scores.repetition = repetitionScore;

    if (repetitionScore < 0.3) {
      suggestions.push('Not enough melodic repetition. Increase hook repetition for catchiness.');
    } else if (repetitionScore > 0.7) {
      suggestions.push('Too much repetition. Add more variation to maintain interest.');
    }

    const passed = suggestions.length === 0;

    return { passed, scores, suggestions };
  }

  /**
   * Analyze note density variation
   */
  private analyzeNoteDensity(midi: Midi): { variation: number; densities: number[] } {
    const barDuration = (60 / 120) * 4; // 4 beats at 120 BPM
    const totalDuration = midi.duration;
    const numBars = Math.ceil(totalDuration / barDuration);

    const densities: number[] = [];

    for (let bar = 0; bar < numBars; bar++) {
      const startTime = bar * barDuration;
      const endTime = (bar + 1) * barDuration;
      
      let noteCount = 0;
      midi.tracks.forEach(track => {
        track.notes.forEach(note => {
          if (note.time >= startTime && note.time < endTime) {
            noteCount++;
          }
        });
      });

      densities.push(noteCount);
    }

    const avgDensity = densities.reduce((a, b) => a + b, 0) / densities.length;
    const variance = densities.reduce((sum, d) => sum + Math.pow(d - avgDensity, 2), 0) / densities.length;
    const stdDev = Math.sqrt(variance);
    const variation = stdDev / avgDensity;

    return { variation, densities };
  }

  /**
   * Analyze melodic repetition
   */
  private analyzeRepetition(midi: Midi): number {
    // Simplified repetition analysis
    // Would need more sophisticated pattern matching
    
    const melodyTrack = midi.tracks.find(t => t.name === 'Melody');
    if (!melodyTrack) return 0.5;

    const pitchSequences: number[][] = [];
    let currentSequence: number[] = [];

    melodyTrack.notes.forEach(note => {
      currentSequence.push(note.midi);
      if (currentSequence.length >= 8) {
        pitchSequences.push([...currentSequence]);
        currentSequence = [];
      }
    });

    // Count similar sequences
    let matches = 0;
    for (let i = 0; i < pitchSequences.length; i++) {
      for (let j = i + 1; j < pitchSequences.length; j++) {
        if (this.sequencesSimilar(pitchSequences[i], pitchSequences[j])) {
          matches++;
        }
      }
    }

    const maxMatches = (pitchSequences.length * (pitchSequences.length - 1)) / 2;
    return maxMatches > 0 ? matches / maxMatches : 0;
  }

  /**
   * Check if two pitch sequences are similar
   */
  private sequencesSimilar(seq1: number[], seq2: number[]): boolean {
    if (seq1.length !== seq2.length) return false;

    let matches = 0;
    for (let i = 0; i < seq1.length; i++) {
      if (Math.abs(seq1[i] - seq2[i]) <= 1) {
        matches++;
      }
    }

    return matches / seq1.length >= 0.75;
  }
}

export const midiGenerationService = new MIDIGenerationService();
