/**
 * Song Structure Service
 * Creates professional song arrangements with intro, verse, chorus, bridge, outro, etc.
 * Provides variety and dynamic changes throughout the composition
 */

import type { MidiNote, MidiTrack, MidiGenerationResult } from '../types';
import { 
  getScaleNotes, 
  buildChord,
  type ChordDefinition,
  type ScaleDefinition
} from './musicTheoryService';

export interface SongSection {
  name: string;
  type: 'intro' | 'verse' | 'chorus' | 'bridge' | 'breakdown' | 'buildup' | 'drop' | 'outro';
  startBar: number;
  endBar: number;
  intensity: number; // 0-1
  density: number; // 0-1, note density
  harmonicComplexity: number; // 0-1
  characteristics: string[];
}

export interface ArrangementPlan {
  sections: SongSection[];
  totalBars: number;
  bpm: number;
  key: string;
}

/**
 * Generate a professional song structure based on total bars
 */
export function generateSongStructure(
  totalBars: number,
  style?: string,
  mood?: string,
  variation: number = 0.5 // 0 = loop/minimal change, 1 = full song structure
): ArrangementPlan {
  console.log(`📐 Creating song structure for ${totalBars} bars (variation: ${variation})`);
  const sections: SongSection[] = [];
  
  // VARIATION LEVELS:
  // 0-0.15: Simple loop - one repeating section
  // 0.15-0.35: Minimal structure - intro, main, outro with subtle changes
  // 0.35-0.6: Moderate structure - verse, chorus variations with smooth transitions
  // 0.6-1.0: Full song structure - dramatic sections, buildups, climaxes
  
  if (variation <= 0.15) {
    // SIMPLE LOOP MODE - requested by user for 8-bar loops
    console.log('  🔁 Generating simple loop with minimal variation');
    sections.push({
      name: 'Loop',
      type: 'verse',
      startBar: 0,
      endBar: totalBars,
      intensity: 0.6,
      density: 0.6,
      harmonicComplexity: 0.5,
      characteristics: ['steady', 'consistent', 'regular rhythm', 'repeatable loop']
    });
    return {
      sections,
      totalBars,
      bpm: 120,
      key: 'C Major',
    };
  }
  
  if (variation <= 0.35) {
    // MINIMAL STRUCTURE - subtle intro/outro, mostly consistent
    // USER REQUIREMENT: Changes only every 4 bars, smooth buildups
    console.log('  🎵 Generating minimal structure with gentle changes every 4 bars');
    
    if (totalBars === 8) {
      // For 8-bar loops: Build (0-4) → Climax/Drop (4-8)
      sections.push({
        name: 'Build',
        type: 'buildup',
        startBar: 0,
        endBar: 4,
        intensity: 0.5, // Building tension
        density: 0.6,
        harmonicComplexity: 0.5,
        characteristics: ['building', 'rising tension', 'subtle increase']
      });
      
      sections.push({
        name: 'Climax',
        type: 'chorus',
        startBar: 4,
        endBar: 8,
        intensity: 0.75, // Peak energy
        density: 0.7,
        harmonicComplexity: 0.55,
        characteristics: ['peak energy', 'climax', 'full power']
      });
    } else {
      // For other lengths, create 4-bar sections
      let bar = 0;
      const numSections = Math.ceil(totalBars / 4);
      
      for (let i = 0; i < numSections; i++) {
        const sectionBars = Math.min(4, totalBars - bar);
        const progress = i / (numSections - 1);
        
        // Build → Climax → Drop pattern
        let sectionType: 'intro' | 'buildup' | 'chorus' | 'outro';
        let sectionName: string;
        let intensity: number;
        
        if (i === 0 && totalBars > 8) {
          sectionType = 'intro';
          sectionName = 'Build';
          intensity = 0.45;
        } else if (i === numSections - 1 && totalBars > 8) {
          sectionType = 'outro';
          sectionName = 'Drop/Break';
          intensity = 0.5;
        } else if (progress < 0.5) {
          sectionType = 'buildup';
          sectionName = 'Build';
          intensity = 0.5 + (progress * 0.3);
        } else {
          sectionType = 'chorus';
          sectionName = 'Climax';
          intensity = 0.75 - ((progress - 0.5) * 0.3);
        }
        
        sections.push({
          name: sectionName,
          type: sectionType,
          startBar: bar,
          endBar: bar + sectionBars,
          intensity,
          density: 0.6 + (Math.sin(progress * Math.PI) * 0.2),
          harmonicComplexity: 0.5,
          characteristics: ['smooth transition', 'every 4 bars', '4-bar phrase']
        });
        
        bar += sectionBars;
      }
    }
    return {
      sections,
      totalBars,
      bpm: 120,
      key: 'C Major',
    };
  }
  
  if (variation <= 0.6) {
    // MODERATE STRUCTURE - clear sections but smooth transitions
    console.log('  🎶 Generating moderate structure with smooth transitions');
    const barsPerSection = Math.max(4, Math.floor(totalBars / 4));
    let bar = 0;
    
    // Intro (gentle)
    const introBars = Math.min(barsPerSection, 4);
    sections.push({
      name: 'Intro',
      type: 'intro',
      startBar: bar,
      endBar: bar + introBars,
      intensity: 0.4,
      density: 0.45,
      harmonicComplexity: 0.45,
      characteristics: ['building', 'establishing']
    });
    bar += introBars;
    
    // Verse 1 (moderate)
    const verse1Bars = Math.min(totalBars - bar - barsPerSection, barsPerSection);
    if (verse1Bars > 0) {
      sections.push({
        name: 'Verse',
        type: 'verse',
        startBar: bar,
        endBar: bar + verse1Bars,
        intensity: 0.6,
        density: 0.6,
        harmonicComplexity: 0.55,
        characteristics: ['moderate energy', 'storytelling']
      });
      bar += verse1Bars;
    }
    
    // Chorus/Main Hook (higher energy but not extreme)
    const chorusBars = Math.min(totalBars - bar - Math.floor(barsPerSection * 0.5), barsPerSection);
    if (chorusBars > 0) {
      sections.push({
        name: 'Chorus',
        type: 'chorus',
        startBar: bar,
        endBar: bar + chorusBars,
        intensity: 0.75, // Not maximum, just higher
        density: 0.7,
        harmonicComplexity: 0.6,
        characteristics: ['memorable', 'slightly elevated', 'hook']
      });
      bar += chorusBars;
    }
    
    // Outro (return to calm)
    if (bar < totalBars) {
      sections.push({
        name: 'Outro',
        type: 'outro',
        startBar: bar,
        endBar: totalBars,
        intensity: 0.5,
        density: 0.5,
        harmonicComplexity: 0.5,
        characteristics: ['winding down', 'resolution']
      });
    }
    
    return {
      sections,
      totalBars,
      bpm: 120,
      key: 'C Major',
    };
  }
  
  // HIGH VARIATION (0.6-1.0): Full dramatic song structure
  console.log('  🎭 Generating full dramatic song structure');
  // Default: original behavior (varied sections)
  if (totalBars <= 32) {
    // Standard song structure (16-32 bars)
    sections.push({
      name: 'Intro',
      type: 'intro',
      startBar: 0,
      endBar: 4,
      intensity: 0.2,
      density: 0.3,
      harmonicComplexity: 0.4,
      characteristics: ['atmospheric', 'gradual entry', 'setting mood']
    });
    
    sections.push({
      name: 'Verse 1',
      type: 'verse',
      startBar: 4,
      endBar: 8,
      intensity: 0.5,
      density: 0.6,
      harmonicComplexity: 0.5,
      characteristics: ['establishing', 'storytelling', 'moderate energy']
    });
    
    sections.push({
      name: 'Pre-Chorus',
      type: 'buildup',
      startBar: 8,
      endBar: 12,
      intensity: 0.7,
      density: 0.7,
      harmonicComplexity: 0.6,
      characteristics: ['rising tension', 'increasing energy', 'anticipation']
    });
    
    sections.push({
      name: 'Chorus',
      type: 'chorus',
      startBar: 12,
      endBar: 16,
      intensity: 1.0,
      density: 0.9,
      harmonicComplexity: 0.7,
      characteristics: ['peak energy', 'memorable hook', 'full arrangement', 'powerful']
    });
    
    sections.push({
      name: 'Verse 2',
      type: 'verse',
      startBar: 16,
      endBar: 20,
      intensity: 0.6,
      density: 0.6,
      harmonicComplexity: 0.6,
      characteristics: ['variation', 'new perspective', 'development']
    });
    
    sections.push({
      name: 'Bridge',
      type: 'bridge',
      startBar: 20,
      endBar: 24,
      intensity: 0.7,
      density: 0.5,
      harmonicComplexity: 0.8,
      characteristics: ['contrast', 'new harmony', 'departure', 'tension']
    });
    
    sections.push({
      name: 'Final Chorus',
      type: 'chorus',
      startBar: 24,
      endBar: 28,
      intensity: 1.0,
      density: 0.9,
      harmonicComplexity: 0.7,
      characteristics: ['climax', 'full power', 'triumphant', 'memorable']
    });
    
    sections.push({
      name: 'Outro',
      type: 'outro',
      startBar: 28,
      endBar: 32,
      intensity: 0.3,
      density: 0.4,
      harmonicComplexity: 0.5,
      characteristics: ['resolution', 'winding down', 'final statement', 'closure']
    });
    
  } else {
    // Extended composition (32+ bars)
    const hasBreakdown = style?.includes('electronic') || style?.includes('edm');
    
    sections.push({
      name: 'Intro',
      type: 'intro',
      startBar: 0,
      endBar: 4,
      intensity: 0.2,
      density: 0.3,
      harmonicComplexity: 0.4,
      characteristics: ['minimal', 'atmospheric', 'gradual entry']
    });
    
    sections.push({
      name: 'Verse 1',
      type: 'verse',
      startBar: 4,
      endBar: 12,
      intensity: 0.5,
      density: 0.6,
      harmonicComplexity: 0.5,
      characteristics: ['establishing', 'storytelling', 'moderate']
    });
    
    sections.push({
      name: 'Pre-Chorus',
      type: 'buildup',
      startBar: 12,
      endBar: 16,
      intensity: 0.7,
      density: 0.7,
      harmonicComplexity: 0.6,
      characteristics: ['building tension', 'anticipation', 'rising']
    });
    
    sections.push({
      name: 'Chorus 1',
      type: 'chorus',
      startBar: 16,
      endBar: 24,
      intensity: 1.0,
      density: 0.9,
      harmonicComplexity: 0.7,
      characteristics: ['peak', 'hook', 'full energy', 'memorable']
    });
    
    if (hasBreakdown && totalBars >= 48) {
      sections.push({
        name: 'Breakdown',
        type: 'breakdown',
        startBar: 24,
        endBar: 32,
        intensity: 0.4,
        density: 0.3,
        harmonicComplexity: 0.6,
        characteristics: ['stripped down', 'tension release', 'contrast']
      });
      
      sections.push({
        name: 'Build Up',
        type: 'buildup',
        startBar: 32,
        endBar: 40,
        intensity: 0.8,
        density: 0.8,
        harmonicComplexity: 0.7,
        characteristics: ['rising', 'anticipation', 'building to drop']
      });
      
      sections.push({
        name: 'Drop',
        type: 'drop',
        startBar: 40,
        endBar: Math.min(totalBars - 8, 56),
        intensity: 1.0,
        density: 1.0,
        harmonicComplexity: 0.8,
        characteristics: ['massive', 'peak energy', 'climax', 'explosive']
      });
      
    } else {
      sections.push({
        name: 'Verse 2',
        type: 'verse',
        startBar: 24,
        endBar: 32,
        intensity: 0.6,
        density: 0.7,
        harmonicComplexity: 0.6,
        characteristics: ['variation', 'development', 'new elements']
      });
      
      sections.push({
        name: 'Bridge',
        type: 'bridge',
        startBar: 32,
        endBar: Math.min(totalBars - 16, 40),
        intensity: 0.7,
        density: 0.6,
        harmonicComplexity: 0.8,
        characteristics: ['departure', 'new harmony', 'contrast', 'surprise']
      });
      
      sections.push({
        name: 'Final Chorus',
        type: 'chorus',
        startBar: Math.min(totalBars - 16, 40),
        endBar: Math.min(totalBars - 8, 48),
        intensity: 1.0,
        density: 0.9,
        harmonicComplexity: 0.7,
        characteristics: ['triumphant', 'full power', 'climax']
      });
    }
    
    sections.push({
      name: 'Outro',
      type: 'outro',
      startBar: Math.max(totalBars - 8, sections[sections.length - 1].endBar),
      endBar: totalBars,
      intensity: 0.3,
      density: 0.4,
      harmonicComplexity: 0.5,
      characteristics: ['resolution', 'closure', 'fade', 'peaceful']
    });
  }
  
  console.log(`✅ Created ${sections.length} sections:`);
  sections.forEach(s => {
    console.log(`   ${s.name} (bars ${s.startBar}-${s.endBar}): ${s.characteristics.join(', ')}`);
  });
  
  return {
    sections,
    totalBars,
    bpm: 120,
    key: 'C Major'
  };
}

/**
 * Generate melody variation for a specific section with ML-trained sophistication
 * Uses learned patterns to create complex, varied, and musically intriguing melodies
 */
export function generateSectionMelody(
  section: SongSection,
  chords: ChordDefinition[],
  root: number,
  scale: ScaleDefinition,
  bpm: number,
  baseTheme?: MidiNote[],
  learnedMelodicIntervals?: number[], // NEW: Use actual intervals from uploaded MIDI
  melodicControls?: {
    density?: number;
    range?: number;
    syncopation?: number;
    ornamentation?: number;
    motifDevelopment?: number;
    contourVariation?: number;
  }
): MidiNote[] {
  
  const melody: MidiNote[] = [];
  const scaleNotes = getScaleNotes(root, scale, 4); // Extended range
  
  const secondsPerBar = (60 / bpm) * 4;
  const sectionDuration = (section.endBar - section.startBar) * secondsPerBar;
  const startTime = section.startBar * secondsPerBar;
  const numBars = section.endBar - section.startBar;
  
  // SOPHISTICATED NOTE DENSITY - based on ML training patterns
  // Use varied note densities for more interesting rhythms
  const baseDensityMultipliers = {
    'intro': 0.5,     // Sparse, atmospheric
    'verse': 0.8,     // Conversational
    'chorus': 1.4,    // Dense, memorable
    'bridge': 0.9,    // Moderate with variation
    'buildup': 1.2,   // Increasing
    'breakdown': 0.4, // Minimal
    'drop': 1.5,      // Maximum
    'outro': 0.6      // Winding down
  };
  
  // Apply producer control density modifier (0-1 range → 0.5-1.5x multiplier)
  const densityModifier = melodicControls?.density ? (0.5 + melodicControls.density) : 1.0;
  const densityMultipliers = Object.fromEntries(
    Object.entries(baseDensityMultipliers).map(([k, v]) => [k, v * densityModifier])
  ) as typeof baseDensityMultipliers;
  
  const densityMult = densityMultipliers[section.type] || 1.0;
  const notesPerBar = Math.floor(4 + (section.density * 8 * densityMult)); // 4-20 notes per bar
  const totalNotes = notesPerBar * numBars;
  
  // GENERATE MULTIPLE MELODIC MOTIFS (like real composers do)
  const motifs = generateMelodicMotifs(scaleNotes, chords, section.type);
  
  // SOPHISTICATED RHYTHM PATTERNS - not just even divisions
  const rhythmPattern = generateRhythmPattern(totalNotes, section.type, section.intensity);
  
  // MELODIC CONTOUR with multiple shapes combined
  const primaryContour = generateSectionContour(totalNotes, section.type, section.intensity);
  const secondaryContour = generateMicroContour(totalNotes); // Adds local variation
  
  // Define valid register range for this section FIRST
  const registerMap = {
    'intro': [48, 72],
    'verse': [55, 79],
    'chorus': [60, 84],
    'bridge': [52, 76],
    'buildup': [55, 84],
    'breakdown': [48, 67],
    'drop': [60, 84],
    'outro': [48, 72]
  };
  const [minNote, maxNote] = registerMap[section.type] || [55, 79];
  
  let currentTime = startTime;
  let motifIndex = 0;
  let intervalIndex = 0; // Track position in learned intervals
  let previousNote = root + 12; // Start from C5
  
  // USE LEARNED MELODIC INTERVALS if available (this makes it sound human!)
  const useLearnedPatterns = learnedMelodicIntervals && learnedMelodicIntervals.length > 0;
  if (useLearnedPatterns) {
    console.log(`  🎓 Using ${learnedMelodicIntervals!.length} learned melodic intervals from uploaded files`);
  }
  
  for (let i = 0; i < totalNotes; i++) {
    const progress = i / totalNotes;
    const barProgress = (i % notesPerBar) / notesPerBar;
    
    // Find current chord
    const relativeTime = currentTime - startTime;
    const chordIndex = Math.floor((relativeTime / sectionDuration) * chords.length);
    const currentChord = chords[Math.min(chordIndex, chords.length - 1)];
    
    // Safety check: ensure currentChord has valid structure
    if (!currentChord || !currentChord.notes || currentChord.notes.length === 0) {
      console.error('❌ Invalid chord structure in generateSectionMelody');
      currentTime += rhythmPattern[i];
      continue;
    }
    
    let note: number;
    let noteSelectionStrategy: string;
    
    // ENSURE HARMONY: Always use notes from the current chord's scale
    const chordTones = currentChord.notes; // These are guaranteed to be in harmony
    const chordRoot = currentChord.root;
    const chordScale = scaleNotes.filter(n => {
      const interval = (n - chordRoot) % 12;
      return true; // All scale notes work, but prioritize chord tones
    });
    
    const strategicValue = Math.random();
    const isStrongBeat = (i % 4 === 0);
    const isWeakBeat = (i % 4 === 2);
    const preferChordTones = isStrongBeat || strategicValue < 0.7;
    
    // CREATE REAL MELODIC PATTERNS - not just stepwise motion!
    const phraseLength = 8;
    const phrasePosition = i % phraseLength;
    const phraseNumber = Math.floor(i / phraseLength);
    
    // MELODIC PATTERNS that actually sound good
    const melodicPatterns = {
      // Trap/Hip-hop patterns - PROFESSIONAL PRODUCER QUALITY
      trapHook: [0, 0, -3, -3, 2, 0, -5, 0], // Dark, menacing hook with tension
      trapMelody: [0, 3, 5, 3, 0, -2, 0, 5], // Rising/falling with flavor
      darkTrap: [0, -2, -5, 3, 0, -3, 2, -2], // Complex dark intervals
      trapRun: [0, 2, 3, 5, 7, 5, 3, 0], // Fast melodic run
      memphisTrap: [-3, 0, 3, 0, -5, 0, 2, -7], // Memphis style slides
      // R&B/Soul patterns - REAL VOCALIST STYLE
      rnbRun: [0, 2, 4, 5, 7, 9, 7, 5], // Extended run upward
      soulfulPhrase: [0, 3, 5, 7, 8, 7, 5, 3], // Soulful contour
      gospelRun: [0, 2, 5, 7, 9, 12, 9, 7], // Gospel melisma
      rnbRiff: [0, -2, 0, 3, 5, 3, 2, 0], // R&B melodic riff
      // Pop patterns - CATCHY & MEMORABLE
      popHook: [0, 4, 7, 4, 0, -3, 0, 4], // Strong hook with jumps
      popChorus: [0, 2, 5, 7, 5, 2, 0, -2], // Anthemic chorus
      popVerse: [0, 2, 0, -2, 0, 3, 5, 3], // Conversational verse
      // Jazz patterns - SOPHISTICATED
      jazzPhrase: [0, 2, 4, 6, 7, 6, 4, 2], // Complex jazz line
      jazzWalk: [0, 1, 3, 5, 6, 5, 3, 1], // Chromatic walking
      // Additional professional patterns
      ascendingRun: [0, 2, 4, 5, 7, 9, 11, 12], // Dramatic ascent\n      descendingRun: [0, -1, -3, -5, -7, -8, -10, -12], // Dramatic descent
      skipPattern: [0, 4, 2, 5, 3, 7, 5, 0], // Intervallic skips
      pentatonicRiff: [0, 2, 4, 7, 9, 7, 4, 2] // Pentatonic melody
    };
    
    // Detect style from section characteristics
    const isTrap = section.characteristics.some(c => 
      c.includes('aggressive') || c.includes('menacing') || c.includes('dark') || c.includes('trap'));
    const isRnB = section.characteristics.some(c => 
      c.includes('smooth') || c.includes('soulful') || c.includes('rnb') || c.includes('r&b'));
    const isJazz = section.characteristics.some(c => 
      c.includes('sophisticated') || c.includes('complex') || c.includes('jazz'));
    const isPop = section.characteristics.some(c =>
      c.includes('catchy') || c.includes('pop') || c.includes('hook'));
    
    // Choose appropriate pattern based on style AND section type
    let intervalPattern: number[];
    if (isTrap) {
      // Vary trap patterns for different phrases
      const trapPatterns = [
        melodicPatterns.darkTrap,
        melodicPatterns.trapMelody,
        melodicPatterns.trapHook,
        melodicPatterns.trapRun,
        melodicPatterns.memphisTrap
      ];
      intervalPattern = trapPatterns[phraseNumber % trapPatterns.length];
    } else if (isRnB) {
      const rnbPatterns = [
        melodicPatterns.rnbRun,
        melodicPatterns.soulfulPhrase,
        melodicPatterns.gospelRun,
        melodicPatterns.rnbRiff
      ];
      intervalPattern = rnbPatterns[phraseNumber % rnbPatterns.length];
    } else if (isJazz) {
      intervalPattern = phraseNumber % 2 === 0 ? 
        melodicPatterns.jazzPhrase : melodicPatterns.jazzWalk;
    } else if (isPop) {
      const popPatterns = [
        melodicPatterns.popHook,
        melodicPatterns.popChorus,
        melodicPatterns.popVerse
      ];
      intervalPattern = popPatterns[phraseNumber % popPatterns.length];
    } else {
      // Default: use interesting patterns
      const defaultPatterns = [
        melodicPatterns.popHook,
        melodicPatterns.skipPattern,
        melodicPatterns.pentatonicRiff
      ];
      intervalPattern = defaultPatterns[phraseNumber % defaultPatterns.length];
    }
    
    // Apply pattern with variation every 2 phrases
    const patternInterval = intervalPattern[phrasePosition];
    const shouldVary = phraseNumber > 0 && phraseNumber % 2 === 1;
    const variation = shouldVary ? (Math.random() < 0.5 ? 2 : -2) : 0;
    const targetInterval = patternInterval + variation;
    
    // **PRIORITY 1: USE LEARNED MELODIC INTERVALS FROM UPLOADED FILES**
    if (useLearnedPatterns && learnedMelodicIntervals && learnedMelodicIntervals.length > 0 && Math.random() < 0.7) {
      // Use the actual intervals from user's uploaded MIDI files!
      const interval = learnedMelodicIntervals[intervalIndex % learnedMelodicIntervals.length];
      let candidateNote = previousNote + interval;
      
      // Keep candidateNote in valid range first
      while (candidateNote < minNote) candidateNote += 12;
      while (candidateNote > maxNote) candidateNote -= 12;
      
      // Snap to nearest scale note (not just chord tones) for more melodic freedom
      const scaleOptions = chordScale.filter(n => n >= minNote && n <= maxNote);
      if (scaleOptions.length > 0) {
        note = scaleOptions.reduce((prev, curr) => 
          Math.abs(curr - candidateNote) < Math.abs(prev - candidateNote) ? curr : prev
        );
      } else {
        note = candidateNote; // Use as-is if no scale options
      }
      
      intervalIndex++;
      noteSelectionStrategy = 'learned-from-uploads';
      console.log(`  🎓 Note ${i}: Using LEARNED interval ${interval} → ${note} (from user MIDI data)`);
      
    } else if (phrasePosition < intervalPattern.length) {
      // USE MELODIC PATTERN - creates real, interesting melodies!
      // Find a chord tone that matches our target interval from previous note
      const targetNote = previousNote + targetInterval;
      
      // Find closest scale note to target
      const scaleOptions = chordScale.filter(n => n >= minNote && n <= maxNote);
      if (scaleOptions.length === 0) {
        // Fallback to chord tones if scale filtering fails
        note = chordTones[phrasePosition % chordTones.length];
      } else {
        note = scaleOptions.reduce((prev, curr) => 
          Math.abs(curr - targetNote) < Math.abs(prev - targetNote) ? curr : prev
        );
      }
      
      // On strong beats, prefer actual chord tones for stability
      if (isStrongBeat || phrasePosition === 0) {
        const closestChordTone = chordTones.reduce((prev, curr) => 
          Math.abs(curr - note) < Math.abs(prev - note) ? curr : prev
        );
        if (Math.abs(closestChordTone - note) <= 2) {
          note = closestChordTone; // Snap to chord tone if close
        }
      }
      
      noteSelectionStrategy = 'melodic-pattern';
      
    } else if (section.type === 'intro' || section.type === 'outro') {
      // Intro/Outro: Sparse, atmospheric with interesting intervals
      const introPatterns = [0, 7, 5, 3]; // Perfect 5th, 4th, minor 3rd
      const targetInterval = introPatterns[phrasePosition % introPatterns.length];
      const targetNote = chordRoot + targetInterval;
      
      // Find closest chord tone
      note = chordTones.reduce((prev, curr) => 
        Math.abs(curr - targetNote) < Math.abs(prev - targetNote) ? curr : prev
      );
      
      noteSelectionStrategy = 'atmospheric-intervals';
      
    } else if (section.type === 'chorus') {
      // MEMORABLE HOOKS - catchy, repetitive patterns with variation
      const hookPattern = isTrap ? 
        [0, 0, 3, 3, 5, 3, 0, -2] : // Trap hook with repetition
        [0, 2, 4, 2, 0, 4, 7, 5];  // Pop hook
      
      const hookInterval = hookPattern[phrasePosition % hookPattern.length];
      const octaveBoost = (phraseNumber % 2 === 1) ? 12 : 0; // Higher octave every other phrase
      const targetNote = chordRoot + hookInterval + octaveBoost;
      
      // Snap to chord tone for stability
      note = chordTones.reduce((prev, curr) => {
        const prevOpt = prev + octaveBoost;
        const currOpt = curr + octaveBoost;
        return Math.abs(currOpt - targetNote) < Math.abs(prevOpt - targetNote) ? curr : prev;
      }) + octaveBoost;
      
      noteSelectionStrategy = 'catchy-hook';
      
    } else if (section.type === 'bridge') {
      // BRIDGE - Use chord tones with wider intervals for interest
      if (preferChordTones || strategicValue < 0.7) {
        // Chord tones with octave variation
        const chordIndex = i % chordTones.length;
        const octaveVariation = Math.floor(i / 8) % 2 === 0 ? 0 : 12;
        note = chordTones[chordIndex] + octaveVariation;
      } else {
        // Scale tones near chord tones
        const targetChordTone = chordTones[i % chordTones.length];
        note = chordScale.reduce((prev, curr) => 
          Math.abs(curr - targetChordTone) < Math.abs(prev - targetChordTone) ? curr : prev
        );
      }
      noteSelectionStrategy = 'adventurous';
      
    } else if (section.type === 'buildup') {
      // RISING TENSION - ascending chord arpeggios
      const buildProgress = (i / totalNotes);
      const chordIndex = Math.floor(buildProgress * chordTones.length) % chordTones.length;
      note = chordTones[chordIndex];
      // Add slight upward tendency
      if (buildProgress > 0.5) {
        note += 12; // Octave up in second half
      }
      noteSelectionStrategy = 'rising';
      
    } else if (section.type === 'breakdown') {
      // SPARSE - just root and fifth for minimal harmony
      note = (i % 2 === 0) ? chordRoot : chordTones[Math.min(2, chordTones.length - 1)];
      noteSelectionStrategy = 'minimal';
      
    } else {
      // VERSE/DEFAULT - USE REAL MELODIC PATTERNS ALWAYS (not boring arpeggios!)
      const versePattern = isTrap ? 
        melodicPatterns.darkTrap : 
        melodicPatterns.rnbRun;
      
      const patternPos = i % versePattern.length;
      const patternInterval = versePattern[patternPos];
      const targetNote = previousNote + patternInterval;
      
      // Find closest scale note to target for melodic contour
      const scaleOptions = chordScale.filter(n => n >= minNote && n <= maxNote);
      if (scaleOptions.length > 0) {
        note = scaleOptions.reduce((prev, curr) => 
          Math.abs(curr - targetNote) < Math.abs(prev - targetNote) ? curr : prev
        );
        
        // On downbeats, prefer chord tones for harmonic stability
        if (isStrongBeat) {
          const closestChordTone = chordTones.reduce((prev, curr) => 
            Math.abs(curr - note) < Math.abs(prev - note) ? curr : prev
          );
          if (Math.abs(closestChordTone - note) <= 2) {
            note = closestChordTone;
          }
        }
      } else {
        note = chordTones[patternPos % chordTones.length];
      }
      
      noteSelectionStrategy = 'real-melody-pattern';
    }
    
    // VOICE LEADING - prefer stepwise motion, avoid awkward leaps
    const interval = Math.abs(note - previousNote);
    if (interval > 12 && Math.random() < 0.7) {
      // Too large a leap, adjust to closer note
      const direction = note > previousNote ? 1 : -1;
      note = previousNote + (direction * 7); // Perfect fifth instead
    } else if (interval > 7 && Math.random() < 0.4) {
      // Moderate leap, sometimes smooth it out
      note = previousNote + Math.sign(note - previousNote) * 5; // Fourth
    }
    
    // REGISTER VARIATION - avoid staying in one octave
    if (i > 0 && i % 8 === 0) {
      const registerShift = section.intensity * 0.3;
      if (Math.random() < registerShift) {
        note += (Math.random() < 0.5 ? -12 : 12);
      }
    }
    
    // Ensure valid range (minNote/maxNote defined at function start)
    note = Math.max(minNote, Math.min(maxNote, note));
    
    // SOPHISTICATED RHYTHM - from learned patterns
    const rhythmValue = rhythmPattern[i];
    const baseTimeStep = sectionDuration / totalNotes;
    let duration = baseTimeStep * rhythmValue;
    
    // Add expressive timing (humanization)
    if (Math.random() < 0.3) {
      duration *= (0.9 + Math.random() * 0.3); // ±15% variation
    }
    
    // Section-specific duration modifications
    if (section.type === 'chorus' && Math.random() < 0.3) {
      duration *= 1.5; // Some sustained notes for hooks
    } else if (section.type === 'buildup') {
      duration *= (0.7 + progress * 0.6); // Shorter notes that get longer
    } else if (section.type === 'breakdown' || section.type === 'intro') {
      duration *= 1.8; // Longer, more sustained
    }
    
    // DYNAMIC VELOCITY - phrase-aware dynamics
    const phaseInPhrase = (i % 8) / 8;
    const phraseShape = Math.sin(phaseInPhrase * Math.PI); // Crescendo-diminuendo
    const baseVelocity = 45 + Math.floor(section.intensity * 45);
    const phraseDynamics = phraseShape * 20;
    const microDynamics = (Math.random() - 0.5) * 12; // Humanization
    const accentuation = (i % 4 === 0) ? 8 : 0; // Accent downbeats
    
    const velocity = Math.max(35, Math.min(115, 
      baseVelocity + phraseDynamics + microDynamics + accentuation
    ));
    
    melody.push({
      note,
      velocity: Math.round(velocity),
      time: currentTime,
      duration: Math.min(duration, baseTimeStep * 3)
    });
    
    previousNote = note;
    currentTime += baseTimeStep;
  }
  
  return melody;
}

/**
 * Generate melodic motifs (short memorable patterns)
 */
function generateMelodicMotifs(
  scaleNotes: number[],
  chords: ChordDefinition[],
  sectionType: string
): number[][] {
  const motifs: number[][] = [];
  const motifLength = 4;
  const numMotifs = 3;
  
  // Safety check: ensure we have chords and scale notes
  if (!chords || chords.length === 0 || !scaleNotes || scaleNotes.length === 0) {
    console.warn('⚠️ generateMelodicMotifs: Invalid input, returning empty motifs');
    return motifs;
  }
  
  for (let m = 0; m < numMotifs; m++) {
    const motif: number[] = [];
    const baseChord = chords[Math.floor(Math.random() * chords.length)];
    
    // Safety check: ensure chord has valid structure
    if (!baseChord || !baseChord.notes || baseChord.notes.length === 0) {
      console.warn('⚠️ generateMelodicMotifs: Invalid chord structure, skipping motif');
      continue;
    }
    
    // Different motif strategies
    const strategy = m;
    
    if (strategy === 0) {
      // Arpeggio-based motif
      for (let i = 0; i < motifLength; i++) {
        motif.push(baseChord.notes[i % baseChord.notes.length]);
      }
    } else if (strategy === 1) {
      // Scale-wise motif
      const maxStartIndex = Math.max(0, scaleNotes.length - motifLength);
      const startIndex = Math.floor(Math.random() * (maxStartIndex + 1));
      for (let i = 0; i < motifLength; i++) {
        const noteIndex = Math.min(startIndex + i, scaleNotes.length - 1);
        motif.push(scaleNotes[noteIndex]);
      }
    } else {
      // Mixed motif
      motif.push(baseChord.root);
      motif.push(baseChord.notes[Math.min(2, baseChord.notes.length - 1)]); // Fifth or last note
      motif.push(baseChord.notes[Math.min(1, baseChord.notes.length - 1)]); // Third or available note
      motif.push(baseChord.root + 12); // Octave
    }
    
    if (motif.length > 0) {
      motifs.push(motif);
    }
  }
  
  return motifs;
}

/**
 * Generate sophisticated rhythm patterns
 */
function generateRhythmPattern(length: number, sectionType: string, intensity: number): number[] {
  const pattern: number[] = [];
  
  // Define rhythm vocabularies for each section type
  const rhythmVocab: { [key: string]: number[] } = {
    'intro': [2.0, 1.5, 1.0, 1.5], // Slow, sustained
    'verse': [1.0, 1.0, 0.5, 0.5, 1.0, 0.75, 0.5], // Conversational
    'chorus': [1.5, 1.0, 1.0, 0.5, 2.0, 1.0], // Memorable with sustained notes
    'bridge': [0.75, 0.5, 1.0, 0.5, 0.75, 1.5], // Syncopated
    'buildup': [0.5, 0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.25], // Increasing density
    'breakdown': [3.0, 2.0, 2.5], // Very sparse
    'drop': [0.5, 0.25, 0.5, 0.75, 0.5, 0.25, 0.5], // Energetic
    'outro': [1.5, 2.0, 1.5, 2.5] // Winding down
  };
  
  const vocab = rhythmVocab[sectionType] || [1.0, 1.0, 0.5, 0.5];
  
  for (let i = 0; i < length; i++) {
    const baseRhythm = vocab[i % vocab.length];
    // Add slight variation
    const variation = 0.9 + (Math.random() * 0.2);
    pattern.push(baseRhythm * variation);
  }
  
  return pattern;
}

/**
 * Generate micro-contour for local melodic variation
 */
function generateMicroContour(length: number): number[] {
  const contour: number[] = [];
  let current = 0.5;
  
  for (let i = 0; i < length; i++) {
    // Random walk with bounds
    const change = (Math.random() - 0.5) * 0.15;
    current = Math.max(0.2, Math.min(0.8, current + change));
    contour.push(current);
  }
  
  return contour;
}

/**
 * Generate section-specific melodic contour
 */
function generateSectionContour(
  length: number,
  sectionType: SongSection['type'],
  intensity: number
): number[] {
  const contour: number[] = [];
  
  let shape: string;
  
  switch (sectionType) {
    case 'intro':
      shape = 'ascending'; // Build up
      break;
    case 'verse':
      shape = 'wave'; // Conversational
      break;
    case 'chorus':
      shape = 'arch'; // Peak in middle
      break;
    case 'bridge':
      shape = 'valley'; // Dip and rise
      break;
    case 'buildup':
      shape = 'ascending'; // Rising tension
      break;
    case 'breakdown':
      shape = 'descending'; // Releasing tension
      break;
    case 'drop':
      shape = 'plateau'; // Sustained high
      break;
    case 'outro':
      shape = 'descending'; // Wind down
      break;
    default:
      shape = 'wave';
  }
  
  for (let i = 0; i < length; i++) {
    const progress = i / length;
    let value = 0.5;
    
    switch (shape) {
      case 'ascending':
        value = progress * 0.7 + 0.3;
        break;
      case 'descending':
        value = (1 - progress) * 0.7 + 0.3;
        break;
      case 'arch':
        value = Math.sin(progress * Math.PI) * 0.8 + 0.2;
        break;
      case 'valley':
        value = (1 - Math.sin(progress * Math.PI)) * 0.6 + 0.2;
        break;
      case 'wave':
        value = 0.5 + 0.4 * Math.sin(progress * Math.PI * 4);
        break;
      case 'plateau':
        value = 0.8;
        break;
    }
    
    // Add variation based on intensity
    value += (Math.random() - 0.5) * intensity * 0.2;
    value = Math.max(0, Math.min(1, value));
    
    contour.push(value);
  }
  
  return contour;
}

/**
 * Generate sophisticated bass line with walking bass, syncopation, and proper groove
 * Uses varied patterns, fills, and rhythmic complexity to create a real bass part
 */
export function generateSectionBass(
  section: SongSection,
  chords: ChordDefinition[],
  bpm: number,
  bassControls?: {
    movement?: number;
    range?: number;
    rhythmicActivity?: number;
  }
): MidiNote[] {
  // Apply bass controls with defaults
  const movementLevel = bassControls?.movement || 0.6;
  const bassRangeOctaves = bassControls?.range || 1.5;
  const rhythmicActivityLevel = bassControls?.rhythmicActivity || 0.5;
  
  const bassLine: MidiNote[] = [];
  const secondsPerBar = (60 / bpm) * 4;
  const startTime = section.startBar * secondsPerBar;
  const sectionDuration = (section.endBar - section.startBar) * secondsPerBar;
  const numBars = section.endBar - section.startBar;
  const secondsPerChord = sectionDuration / chords.length;
  
  let previousNote = 36; // Track for smooth voice leading
  
  chords.forEach((chordIndex, idx) => {
    const chord = chords[idx];
    const nextChord = chords[(idx + 1) % chords.length];
    const chordStartTime = startTime + (idx * secondsPerChord);
    const isLastBeat = (idx === chords.length - 1);
    
    // Safety check: ensure chord has valid structure
    if (!chord || !chord.notes || chord.notes.length === 0) {
      console.error('❌ Invalid chord structure in generateSectionBass');
      return;
    }
    
    // Define bass patterns for each section type
    let bassNotes: Array<{ interval: number; duration: number; articulation: 'staccato' | 'legato' | 'normal' }> = [];
    
    if (section.type === 'intro' || section.type === 'outro') {
      // Sustained, atmospheric bass - root with occasional fifth
      bassNotes = [
        { interval: 0, duration: secondsPerChord * 0.9, articulation: 'legato' }
      ];
      if (Math.random() < 0.3) {
        bassNotes.push(
          { interval: 7, duration: secondsPerChord * 0.1, articulation: 'normal' }
        );
      }
      
    } else if (section.type === 'verse') {
      // TRAP VERSE: 808 pattern with slides and rhythm
      // Typical trap 808: Root on 1, octave hit on 2.5, slide on 3.5, hit on 4
      const trapPattern = [
        { interval: 0, duration: secondsPerChord * 0.35, articulation: 'normal' as const }, // Root hit
        { interval: 12, duration: secondsPerChord * 0.15, articulation: 'staccato' as const }, // Octave up
        { interval: 5, duration: secondsPerChord * 0.25, articulation: 'legato' as const }, // Slide to fifth
        { interval: 0, duration: secondsPerChord * 0.25, articulation: 'staccato' as const }  // Back to root
      ];
      bassNotes = trapPattern;
      
    } else if (section.type === 'chorus' || section.type === 'drop') {
      // TRAP CHORUS: Heavy 808 with more slides and distortion feel
      // Pattern: Root (long), Slide up, Hit, Slide down, Hit
      const heavyPattern = [
        { interval: 0, duration: secondsPerChord * 0.3, articulation: 'legato' as const },   // Long root
        { interval: 7, duration: secondsPerChord * 0.15, articulation: 'legato' as const },  // Slide to 5th
        { interval: 12, duration: secondsPerChord * 0.1, articulation: 'staccato' as const }, // Octave hit
        { interval: 5, duration: secondsPerChord * 0.15, articulation: 'legato' as const },  // Slide to 4th
        { interval: 0, duration: secondsPerChord * 0.15, articulation: 'staccato' as const }, // Root hit
        { interval: -2, duration: secondsPerChord * 0.15, articulation: 'staccato' as const } // Chromatic down
      ];
      bassNotes = heavyPattern;
      
    } else if (section.type === 'bridge') {
      // More adventurous - chromatic approaches, wider intervals
      bassNotes = [
        { interval: 0, duration: secondsPerChord * 0.4, articulation: 'normal' },
        { interval: 7, duration: secondsPerChord * 0.25, articulation: 'normal' },
        { interval: 4, duration: secondsPerChord * 0.2, articulation: 'normal' },
        { interval: -1, duration: secondsPerChord * 0.15, articulation: 'staccato' } // Chromatic approach to next
      ];
      
    } else if (section.type === 'buildup') {
      // Increasing activity and pitch over time
      const progress = idx / chords.length;
      const density = 4 + Math.floor(progress * 8); // 4 to 12 notes
      const hitDuration = secondsPerChord / density;
      
      for (let i = 0; i < density; i++) {
        const intervalChoices = [0, 0, 7, 4, 12]; // More higher notes as it builds
        const interval = intervalChoices[Math.min(Math.floor(progress * 3 + i / density), intervalChoices.length - 1)];
        bassNotes.push({
          interval,
          duration: hitDuration * 0.75,
          articulation: 'staccato'
        });
      }
      
    } else if (section.type === 'breakdown') {
      // Minimal - just root, very sustained
      bassNotes = [
        { interval: 0, duration: secondsPerChord, articulation: 'legato' }
      ];
      
    } else { // Default pattern
      bassNotes = [
        { interval: 0, duration: secondsPerChord * 0.6, articulation: 'normal' },
        { interval: 7, duration: secondsPerChord * 0.4, articulation: 'normal' }
      ];
    }
    
    // Generate actual MIDI notes from the pattern
    let currentTime = 0;
    bassNotes.forEach((bassNote, noteIdx) => {
      if (currentTime >= secondsPerChord) return;
      
      // Calculate the actual MIDI note
      const baseNote = chord.root - 24; // Two octaves below middle C
      let midiNote: number;
      
      if (bassNote.interval === -1) {
        // Chromatic approach to next chord
        midiNote = nextChord.root - 24 - 1;
      } else {
        // Use chord tones
        const intervalMap: { [key: number]: number } = {
          0: 0,  // Root
          4: chord.notes.length > 1 ? chord.notes[1] - chord.root : 4, // Third
          7: chord.notes.length > 2 ? chord.notes[2] - chord.root : 7, // Fifth
          12: 12, // Octave
          9: chord.notes.length > 3 ? chord.notes[3] - chord.root : 10 // Seventh
        };
        midiNote = baseNote + (intervalMap[bassNote.interval] || 0);
      }
      
      // Add fills on last beat sometimes
      if (isLastBeat && noteIdx === bassNotes.length - 1 && Math.random() < 0.3) {
        // Add a quick chromatic run into next section
        const fillNotes = [midiNote, midiNote + 1, midiNote + 2];
        const fillDuration = bassNote.duration / 3;
        fillNotes.forEach((fillNote, fillIdx) => {
          if (currentTime < secondsPerChord) {
            addBassNote(bassLine, chordStartTime + currentTime, fillNote, fillDuration, 75 + section.intensity * 20, 'staccato');
            currentTime += fillDuration;
          }
        });
        return;
      }
      
      // Apply smooth voice leading
      const interval = Math.abs(midiNote - previousNote);
      if (interval > 12 && noteIdx > 0) {
        // Large leap - maybe adjust octave
        if (midiNote > previousNote) {
          midiNote -= 12;
        } else {
          midiNote += 12;
        }
      }
      
      // Ensure valid bass range
      midiNote = Math.max(28, Math.min(
        section.intensity > 0.8 ? 52 : 48,
        midiNote
      ));
      
      // Calculate velocity with groove
      const beatInBar = ((idx * secondsPerChord + currentTime) % secondsPerBar) / secondsPerBar;
      const isDownbeat = beatInBar < 0.05;
      const isBackbeat = Math.abs(beatInBar - 0.5) < 0.05 || Math.abs(beatInBar - 0.25) < 0.05;
      
      let velocity = 65 + Math.floor(section.intensity * 30);
      
      if (isDownbeat) {
        velocity += 18; // Strong downbeat
      } else if (isBackbeat) {
        velocity += 10; // Emphasis on 2 and 4
      }
      
      // Ghost notes for groove
      if (section.type === 'verse' && Math.random() < 0.25) {
        velocity = Math.floor(velocity * 0.5); // Very soft ghost note
      }
      
      // Syncopation accents
      if ((section.type === 'chorus' || section.type === 'buildup') && !isDownbeat && Math.random() < 0.3) {
        velocity += 12; // Syncopated accent
      }
      
      velocity += Math.floor((Math.random() - 0.5) * 10); // Humanization
      velocity = Math.max(40, Math.min(120, velocity));
      
      addBassNote(
        bassLine,
        chordStartTime + currentTime,
        midiNote,
        Math.min(bassNote.duration, secondsPerChord - currentTime),
        velocity,
        bassNote.articulation
      );
      
      previousNote = midiNote;
      currentTime += bassNote.duration;
    });
  });
  
  return bassLine;
}

/**
 * Generate walking bass line that connects two chords smoothly
 */
function generateWalkingBass(
  currentChord: ChordDefinition,
  nextChord: ChordDefinition,
  duration: number,
  bpm: number
): Array<{ interval: number; duration: number; articulation: 'staccato' | 'legato' | 'normal' }> {
  const pattern: Array<{ interval: number; duration: number; articulation: 'staccato' | 'legato' | 'normal' }> = [];
  
  // Safety check: ensure chords have valid structure
  if (!currentChord || typeof currentChord.root !== 'number' || !nextChord || typeof nextChord.root !== 'number') {
    console.error('❌ Invalid chord structure in generateWalkingBass');
    // Return a simple pattern as fallback
    const noteDuration = duration / 4;
    for (let i = 0; i < 4; i++) {
      pattern.push({ interval: 0, duration: noteDuration, articulation: 'normal' });
    }
    return pattern;
  }
  
  // 4 notes per chord for walking bass
  const noteDuration = duration / 4;
  
  // Note 1: Root
  pattern.push({ interval: 0, duration: noteDuration, articulation: 'normal' });
  
  // Note 2: Third or fifth
  pattern.push({ 
    interval: Math.random() < 0.5 ? 4 : 7, 
    duration: noteDuration, 
    articulation: 'normal' 
  });
  
  // Note 3: Fifth or octave
  pattern.push({ 
    interval: Math.random() < 0.6 ? 7 : 12, 
    duration: noteDuration, 
    articulation: 'normal' 
  });
  
  // Note 4: Chromatic approach to next chord root
  const nextRoot = nextChord.root - 24;
  const currentRoot = currentChord.root - 24;
  const approach = nextRoot > currentRoot ? -1 : 1; // Half-step below or above
  pattern.push({ 
    interval: -1, // Special marker for chromatic approach
    duration: noteDuration, 
    articulation: 'staccato' 
  });
  
  return pattern;
}

/**
 * Add a bass note with articulation
 */
function addBassNote(
  bassLine: MidiNote[],
  time: number,
  note: number,
  duration: number,
  velocity: number,
  articulation: 'staccato' | 'legato' | 'normal'
): void {
  let actualDuration = duration;
  
  // Apply articulation
  if (articulation === 'staccato') {
    actualDuration *= 0.6; // Short and punchy
  } else if (articulation === 'legato') {
    actualDuration *= 0.98; // Almost no gap
  } else {
    actualDuration *= 0.85; // Normal with slight separation
  }
  
  bassLine.push({
    note,
    velocity,
    time,
    duration: actualDuration
  });
}

/**
 * Generate sophisticated chord voicings with proper voice leading and inversions
 */
export function generateSectionChords(
  section: SongSection,
  chords: ChordDefinition[],
  bpm: number,
  voicingControls?: {
    voicingSpread?: number;
    complexity?: number;
  }
): MidiNote[] {
  // Apply voicing controls with defaults
  const spreadAmount = voicingControls?.voicingSpread || 0.5;
  const voicingComplexity = voicingControls?.complexity || 0.5;
  
  const voicings: MidiNote[] = [];
  const secondsPerBar = (60 / bpm) * 4;
  const startTime = section.startBar * secondsPerBar;
  const sectionDuration = (section.endBar - section.startBar) * secondsPerBar;
  const secondsPerChord = sectionDuration / chords.length;
  
  let previousVoicing: number[] = []; // For voice leading
  
  chords.forEach((chord, chordIndex) => {
    const chordStartTime = startTime + (chordIndex * secondsPerChord);
    
    // Safety check: ensure chord has valid structure
    if (!chord || !chord.notes || chord.notes.length === 0) {
      console.error('❌ Invalid chord structure in generateSectionChords');
      return;
    }
    
    // Determine voicing characteristics based on section
    let voicingStyle: 'sparse' | 'full' | 'shell' | 'extended' = 'full';
    let rhythmPattern: number[] = [1.0]; // Sustain by default
    let voiceCount = 4;
    let registerRange: [number, number] = [48, 72]; // Middle range
    
    if (section.type === 'intro' || section.type === 'outro') {
      voicingStyle = 'sparse';
      rhythmPattern = [2.0]; // Long sustained
      voiceCount = 3;
      registerRange = [48, 67]; // Lower, warmer
    } else if (section.type === 'chorus' || section.type === 'drop') {
      voicingStyle = 'full';
      rhythmPattern = [0.5, 0.5, 0.5, 0.5]; // Rhythmic chords
      voiceCount = 5; // Thick voicing
      registerRange = [52, 76]; // Brighter
    } else if (section.type === 'bridge') {
      voicingStyle = 'extended';
      rhythmPattern = [1.5, 0.5]; // Syncopated
      voiceCount = 4;
      registerRange = [48, 72];
    } else if (section.type === 'buildup') {
      voicingStyle = 'shell';
      rhythmPattern = [0.25, 0.25, 0.25, 0.25, 0.5, 0.5]; // Building intensity
      voiceCount = 3 + Math.floor((chordIndex / chords.length) * 2); // Grow over time
      registerRange = [50, 74];
    } else if (section.type === 'breakdown') {
      voicingStyle = 'sparse';
      rhythmPattern = [4.0]; // Very sustained
      voiceCount = 2;
      registerRange = [45, 65]; // Lower, minimal
    } else { // verse
      voicingStyle = 'shell';
      rhythmPattern = [1.0, 1.0]; // Steady
      voiceCount = 3;
      registerRange = [48, 70];
    }
    
    // Create the actual chord voicing
    const voicing = createChordVoicing(
      chord,
      voiceCount,
      voicingStyle,
      registerRange,
      previousVoicing
    );
    
    // Apply rhythm pattern
    let patternTime = 0;
    rhythmPattern.forEach((duration, hitIndex) => {
      if (patternTime >= secondsPerChord) return; // Don't overflow
      
      const hitTime = chordStartTime + patternTime;
      const actualDuration = Math.min(duration, secondsPerChord - patternTime);
      
      // Add all notes in the voicing simultaneously (THIS IS CRITICAL)
      voicing.forEach((note, voiceIndex) => {
        // Calculate velocity based on section and voice
        const baseVelocity = 45 + Math.floor(section.intensity * 35);
        let velocity = baseVelocity;
        
        // Inner voices slightly softer for balance
        if (voiceIndex > 0 && voiceIndex < voicing.length - 1) {
          velocity -= 5;
        }
        
        // Add rhythmic accents
        if (hitIndex === 0 || (section.type === 'chorus' && hitIndex % 2 === 0)) {
          velocity += 8;
        }
        
        // Humanization
        velocity += Math.floor((Math.random() - 0.5) * 8);
        velocity = Math.max(35, Math.min(95, velocity));
        
        voicings.push({
          note,
          velocity,
          time: hitTime,
          duration: actualDuration * 0.95 // Slight gap for articulation
        });
      });
      
      patternTime += duration;
    });
    
    previousVoicing = voicing; // Save for next chord's voice leading
  });
  
  return voicings;
}

/**
 * Create a sophisticated chord voicing with proper voice leading
 */
function createChordVoicing(
  chord: ChordDefinition,
  voiceCount: number,
  style: 'sparse' | 'full' | 'shell' | 'extended',
  registerRange: [number, number],
  previousVoicing: number[]
): number[] {
  const voicing: number[] = [];
  const [minNote, maxNote] = registerRange;
  
  // Safety check: ensure chord has valid structure
  if (!chord || !chord.notes || chord.notes.length === 0) {
    console.error('❌ Invalid chord structure in createChordVoicing');
    return [60]; // Return middle C as fallback
  }
  
  // Start with the chord tones
  let availableNotes = [...chord.notes];
  
  // Add extensions based on style
  if (style === 'extended' || style === 'full') {
    // Add 9th, 11th, or 13th
    if (chord.notes.length >= 3) {
      const root = chord.notes[0];
      availableNotes.push(root + 14); // 9th
      if (style === 'extended') {
        availableNotes.push(root + 17); // 11th
        availableNotes.push(root + 21); // 13th
      }
    }
  }
  
  // Apply voicing strategy
  if (style === 'shell') {
    // Shell voicing: Root, 3rd, 7th (jazz style)
    voicing.push(availableNotes[0]); // Root
    if (availableNotes.length > 1) voicing.push(availableNotes[1]); // 3rd
    if (availableNotes.length > 3) voicing.push(availableNotes[3]); // 7th
  } else if (style === 'sparse') {
    // Wide open voicing: Root and 5th, maybe 3rd
    voicing.push(availableNotes[0]);
    if (availableNotes.length > 2) voicing.push(availableNotes[2]); // 5th
    if (voiceCount > 2 && availableNotes.length > 1) voicing.push(availableNotes[1]); // 3rd
  } else {
    // Full or extended: Use all available
    for (let i = 0; i < Math.min(voiceCount, availableNotes.length); i++) {
      voicing.push(availableNotes[i]);
    }
  }
  
  // Adjust octaves to fit in register range and create spacing
  const adjustedVoicing = voicing.map((note, index) => {
    // Start from bottom of range and spread upward
    let adjustedNote = note;
    const targetPitch = minNote + ((maxNote - minNote) * index / Math.max(voicing.length - 1, 1));
    
    // Find closest octave
    while (adjustedNote < targetPitch - 6) adjustedNote += 12;
    while (adjustedNote > targetPitch + 6) adjustedNote -= 12;
    
    // Ensure within range
    adjustedNote = Math.max(minNote, Math.min(maxNote, adjustedNote));
    
    return adjustedNote;
  });
  
  // Apply voice leading if we have a previous voicing
  if (previousVoicing.length > 0 && previousVoicing.length === adjustedVoicing.length) {
    // Use smooth voice leading - minimize movement
    const optimizedVoicing = adjustedVoicing.map((note, index) => {
      const prevNote = previousVoicing[index];
      const interval = note - prevNote;
      
      // If interval is large, try octave equivalents
      if (Math.abs(interval) > 7) {
        const options = [note, note - 12, note + 12];
        const closestOption = options.reduce((best, current) => 
          Math.abs(current - prevNote) < Math.abs(best - prevNote) ? current : best
        );
        return Math.max(minNote, Math.min(maxNote, closestOption));
      }
      
      return note;
    });
    
    return optimizedVoicing;
  }
  
  // Apply inversion for variety
  if (Math.random() < 0.3 && adjustedVoicing.length >= 3) {
    // First inversion: move root to top
    const root = adjustedVoicing[0];
    adjustedVoicing.shift();
    adjustedVoicing.push(root + 12);
  }
  
  return adjustedVoicing.filter(note => note >= minNote && note <= maxNote);
}

/**
 * Apply dynamics and expression across sections
 */
export function applySectionDynamics(
  tracks: MidiTrack[],
  sections: SongSection[]
): MidiTrack[] {
  
  const enhanced = JSON.parse(JSON.stringify(tracks)); // Deep clone
  
  for (const track of enhanced) {
    if (!track.notes) continue;
    
    for (const note of track.notes) {
      // Find which section this note belongs to
      const section = sections.find(s => {
        const secondsPerBar = 2; // Approximation
        return note.time >= s.startBar * secondsPerBar && 
               note.time < s.endBar * secondsPerBar;
      });
      
      if (!section) continue;
      
      // Adjust velocity based on section intensity
      const intensityModifier = section.intensity;
      note.velocity = Math.max(30, Math.min(120,
        Math.round(note.velocity * (0.6 + intensityModifier * 0.6))
      ));
    }
  }
  
  return enhanced;
}
