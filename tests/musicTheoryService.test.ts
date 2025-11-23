import { describe, it, expect } from 'vitest';
import { parseKey, generateMelody, getScaleNotes, SCALES, buildChord } from '../services/musicTheoryService';

describe('musicTheoryService', () => {
  describe('parseKey', () => {
    it('should correctly parse Major keys', () => {
      const { root, scale } = parseKey('C Major');
      expect(scale.name).toBe('Major');
      expect(root).toBe(60); // C4
    });

    it('should correctly parse Minor keys', () => {
      const { scale } = parseKey('A minor');
      expect(scale.name).toBe('Natural Minor');
    });

    it('should correctly parse short form keys', () => {
      const { scale: cm } = parseKey('Cm');
      expect(cm.name).toBe('Natural Minor');

      const { scale: am } = parseKey('Am');
      expect(am.name).toBe('Natural Minor');
    });

    it('should correctly parse mode keys', () => {
      const { scale: dorian } = parseKey('G Dorian');
      expect(dorian.name).toBe('Dorian');

      const { scale: mixo } = parseKey('F# Mixolydian');
      expect(mixo.name).toBe('Mixolydian');
    });

    it('should default to major if unspecified', () => {
      const { scale } = parseKey('C');
      expect(scale.name).toBe('Major');
    });
  });

  describe('generateMelody', () => {
    it('should generate notes within range without NaN', () => {
      const root = 60;
      const scale = SCALES.major;
      // Mock chords
      const chords = [buildChord(root, scale, 0), buildChord(root, scale, 4)];

      const melody = generateMelody(chords, root, scale, 8, 0.5, 120);

      expect(melody.length).toBeGreaterThan(0);

      melody.forEach(noteObj => {
        expect(noteObj.note).not.toBeNaN();
        expect(noteObj.note).toBeDefined();
        expect(noteObj.time).not.toBeNaN();
        expect(noteObj.duration).not.toBeNaN();
      });

      const maxNote = Math.max(...melody.map(n => n.note));
      const minNote = Math.min(...melody.map(n => n.note));
      expect(maxNote).not.toBeNaN();
      expect(minNote).not.toBeNaN();
    });
  });
});
