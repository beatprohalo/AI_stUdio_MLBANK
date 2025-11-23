/**
 * Professional Drum Pattern Generation Service
 * Creates complex, realistic drum patterns for various musical styles
 */

export interface DrumNote {
  note: number;
  velocity: number;
  time: number;
  duration: number;
}

// GM Drum Map (MIDI standard)
export const DRUM_MAP = {
  KICK: 36,          // Bass Drum 1
  KICK_ACOUSTIC: 35, // Acoustic Bass Drum
  SNARE: 38,         // Acoustic Snare
  SNARE_ELECTRIC: 40, // Electric Snare
  SIDE_STICK: 37,    // Side Stick
  CLAP: 39,          // Hand Clap
  HI_HAT_CLOSED: 42, // Closed Hi-Hat
  HI_HAT_PEDAL: 44,  // Pedal Hi-Hat
  HI_HAT_OPEN: 46,   // Open Hi-Hat
  TOM_LOW: 45,       // Low Tom
  TOM_MID: 47,       // Mid Tom
  TOM_HIGH: 50,      // High Tom
  CRASH: 49,         // Crash Cymbal 1
  RIDE: 51,          // Ride Cymbal 1
  RIDE_BELL: 53,     // Ride Bell
  SHAKER: 70,        // Maracas
  TAMBOURINE: 54,    // Tambourine
  COWBELL: 56,       // Cowbell
  CLAVES: 75,        // Claves
  CONGA_HIGH: 62,    // High Conga
  CONGA_LOW: 64,     // Low Conga
  BONGO_HIGH: 60,    // High Bongo
  BONGO_LOW: 61      // Low Bongo
};

export interface DrumPatternOptions {
  bars: number;
  bpm: number;
  style?: 'trap' | 'rnb' | 'hiphop' | 'electronic' | 'rock' | 'pop' | 'jazz' | 'funk';
  complexity?: number; // 0-1, affects pattern variation
  density?: number; // 0-1, affects note density/busyness (NEW PRODUCER CONTROL)
  swing?: number; // 0-1, affects timing feel
  polyrhythm?: number; // 0-1, polyrhythmic complexity (NEW PRODUCER CONTROL)
  humanize?: boolean; // Add natural timing/velocity variations
  microTiming?: number; // 0-1, amount of timing humanization (NEW PRODUCER CONTROL)
}

/**
 * Generate a complete, professional drum pattern
 */
export function generateDrumPattern(options: DrumPatternOptions): DrumNote[] {
  const {
    bars = 8,
    bpm = 120,
    style = 'trap',
    complexity = 0.7,
    swing = 0,
    humanize = true
  } = options;
  
  const secondsPerBeat = 60 / bpm;
  const secondsPerBar = secondsPerBeat * 4; // 4/4 time
  const totalDuration = secondsPerBar * bars;
  
  console.log(`🥁 Generating ${style} drum pattern: ${bars} bars @ ${bpm} BPM`);
  
  let drums: DrumNote[] = [];
  
  // Generate style-specific patterns
  switch (style) {
    case 'trap':
      drums = generateTrapPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'rnb':
      drums = generateRnBPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'hiphop':
      drums = generateHipHopPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'electronic':
      drums = generateElectronicPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'rock':
      drums = generateRockPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'pop':
      drums = generatePopPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'jazz':
      drums = generateJazzPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    case 'funk':
      drums = generateFunkPattern(bars, secondsPerBar, secondsPerBeat, complexity);
      break;
    default:
      drums = generateTrapPattern(bars, secondsPerBar, secondsPerBeat, complexity);
  }
  
  // Apply swing feel if requested
  if (swing > 0) {
    drums = applySwing(drums, swing, secondsPerBeat);
  }
  
  // Apply humanization
  if (humanize) {
    drums = humanizeDrums(drums, complexity);
  }
  
  console.log(`   ✅ Generated ${drums.length} drum hits (${(drums.length / bars).toFixed(1)} per bar)`);
  
  return drums;
}

/**
 * Trap/Dark R&B pattern - sparse kicks, snappy snares, fast hi-hats
 */
function generateTrapPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK PATTERN - Hard-hitting on 1 and 3, occasional variations
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 110 + Math.floor(Math.random() * 10), // Hard kick
      time: barStart,
      duration: 0.1
    });
    
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 105 + Math.floor(Math.random() * 10),
      time: barStart + secondsPerBeat * 2,
      duration: 0.1
    });
    
    // Additional kick on 3.5 beat (trap signature)
    if (complexity > 0.5 && bar % 2 === 1) {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 95 + Math.floor(Math.random() * 10),
        time: barStart + secondsPerBeat * 2.5,
        duration: 0.08
      });
    }
    
    // SNARE PATTERN - Sharp on 2 and 4 (backbeat)
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 100 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 100 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat * 3,
      duration: 0.12
    });
    
    // HI-HATS - Fast, rolling pattern (trap signature)
    const hiHatPattern = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75];
    
    hiHatPattern.forEach((beatOffset, idx) => {
      const isOpen = (idx % 4 === 2 && complexity > 0.4); // Occasional open hi-hat
      const isAccent = (idx % 4 === 0); // Accent every quarter note
      
      drums.push({
        note: isOpen ? DRUM_MAP.HI_HAT_OPEN : DRUM_MAP.HI_HAT_CLOSED,
        velocity: isAccent ? 75 + Math.floor(Math.random() * 10) : 55 + Math.floor(Math.random() * 15),
        time: barStart + beatOffset * secondsPerBeat,
        duration: isOpen ? 0.15 : 0.08
      });
    });
    
    // Add rolls and variations every 4 bars
    if (complexity > 0.6 && (bar + 1) % 4 === 0) {
      // Snare roll at end of 4th bar
      const rollTime = barStart + secondsPerBeat * 3.5;
      for (let i = 0; i < 4; i++) {
        drums.push({
          note: DRUM_MAP.SNARE,
          velocity: 70 + i * 5,
          time: rollTime + (i * secondsPerBeat * 0.125), // 32nd notes
          duration: 0.08
        });
      }
    }
    
    // Add clap layer on snares for impact
    if (complexity > 0.5) {
      drums.push({
        note: DRUM_MAP.CLAP,
        velocity: 85 + Math.floor(Math.random() * 10),
        time: barStart + secondsPerBeat,
        duration: 0.1
      });
      
      drums.push({
        note: DRUM_MAP.CLAP,
        velocity: 85 + Math.floor(Math.random() * 10),
        time: barStart + secondsPerBeat * 3,
        duration: 0.1
      });
    }
  }
  
  return drums;
}

/**
 * R&B pattern - Smooth, groovy with laid-back feel
 */
function generateRnBPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Solid but not overpowering
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 90 + Math.floor(Math.random() * 10),
      time: barStart,
      duration: 0.15
    });
    
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 85 + Math.floor(Math.random() * 10),
      time: barStart + secondsPerBeat * 2,
      duration: 0.15
    });
    
    // Extra kick syncopation
    if (complexity > 0.4) {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 75 + Math.floor(Math.random() * 10),
        time: barStart + secondsPerBeat * 1.5,
        duration: 0.12
      });
    }
    
    // SNARE - Crisp on 2 and 4
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 85 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat,
      duration: 0.15
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 85 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat * 3,
      duration: 0.15
    });
    
    // HI-HATS - Steady eighth notes with ghost notes
    for (let beat = 0; beat < 8; beat++) {
      const isDownbeat = (beat % 2 === 0);
      
      drums.push({
        note: DRUM_MAP.HI_HAT_CLOSED,
        velocity: isDownbeat ? 70 + Math.floor(Math.random() * 10) : 45 + Math.floor(Math.random() * 15),
        time: barStart + (beat * 0.5) * secondsPerBeat,
        duration: 0.1
      });
    }
    
    // Add shaker for texture (R&B signature)
    if (complexity > 0.5) {
      for (let i = 0; i < 16; i++) {
        drums.push({
          note: DRUM_MAP.SHAKER,
          velocity: 40 + Math.floor(Math.random() * 15),
          time: barStart + (i * 0.25) * secondsPerBeat,
          duration: 0.08
        });
      }
    }
  }
  
  return drums;
}

/**
 * Hip-Hop pattern - Classic boom-bap
 */
function generateHipHopPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Heavy on 1 and 3
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 110 + Math.floor(Math.random() * 10),
      time: barStart,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 105 + Math.floor(Math.random() * 10),
      time: barStart + secondsPerBeat * 2,
      duration: 0.12
    });
    
    // Additional kicks for groove
    if (complexity > 0.5) {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 85,
        time: barStart + secondsPerBeat * 1.75,
        duration: 0.1
      });
      
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 90,
        time: barStart + secondsPerBeat * 3.5,
        duration: 0.1
      });
    }
    
    // SNARE - Fat boom-bap sound on 2 and 4
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 110 + Math.floor(Math.random() * 10),
      time: barStart + secondsPerBeat,
      duration: 0.15
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 110 + Math.floor(Math.random() * 10),
      time: barStart + secondsPerBeat * 3,
      duration: 0.15
    });
    
    // HI-HATS - Straight eighths
    for (let i = 0; i < 8; i++) {
      drums.push({
        note: DRUM_MAP.HI_HAT_CLOSED,
        velocity: 65 + Math.floor(Math.random() * 15),
        time: barStart + (i * 0.5) * secondsPerBeat,
        duration: 0.1
      });
    }
    
    // Open hi-hat on off-beats
    if (complexity > 0.4) {
      drums.push({
        note: DRUM_MAP.HI_HAT_OPEN,
        velocity: 70,
        time: barStart + secondsPerBeat * 2.5,
        duration: 0.2
      });
    }
  }
  
  return drums;
}

/**
 * Electronic/EDM pattern - Four-on-the-floor with syncopation
 */
function generateElectronicPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Four-on-the-floor (every beat)
    for (let beat = 0; beat < 4; beat++) {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 115 + Math.floor(Math.random() * 5),
        time: barStart + beat * secondsPerBeat,
        duration: 0.1
      });
    }
    
    // SNARE/CLAP - On 2 and 4
    drums.push({
      note: DRUM_MAP.CLAP,
      velocity: 100,
      time: barStart + secondsPerBeat,
      duration: 0.1
    });
    
    drums.push({
      note: DRUM_MAP.CLAP,
      velocity: 100,
      time: barStart + secondsPerBeat * 3,
      duration: 0.1
    });
    
    // HI-HATS - Fast 16th notes
    for (let i = 0; i < 16; i++) {
      const isAccent = (i % 4 === 0);
      
      drums.push({
        note: DRUM_MAP.HI_HAT_CLOSED,
        velocity: isAccent ? 80 : 55 + Math.floor(Math.random() * 10),
        time: barStart + (i * 0.25) * secondsPerBeat,
        duration: 0.06
      });
    }
    
    // Build-up with open hi-hats every 4 bars
    if (complexity > 0.6 && (bar + 1) % 4 === 0) {
      for (let i = 0; i < 8; i++) {
        drums.push({
          note: DRUM_MAP.HI_HAT_OPEN,
          velocity: 70 + i * 5,
          time: barStart + secondsPerBeat * 2 + (i * 0.25) * secondsPerBeat,
          duration: 0.15
        });
      }
    }
  }
  
  return drums;
}

/**
 * Rock pattern - Live drums feel
 */
function generateRockPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - On 1 and 3, plus some variations
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 100 + Math.floor(Math.random() * 15),
      time: barStart,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 95 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat * 2,
      duration: 0.12
    });
    
    // SNARE - Backbeat on 2 and 4
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 105 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat,
      duration: 0.15
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 105 + Math.floor(Math.random() * 15),
      time: barStart + secondsPerBeat * 3,
      duration: 0.15
    });
    
    // HI-HATS/RIDE - Eighth notes
    for (let i = 0; i < 8; i++) {
      const useRide = (complexity > 0.5 && bar >= bars / 2); // Switch to ride mid-song
      
      drums.push({
        note: useRide ? DRUM_MAP.RIDE : DRUM_MAP.HI_HAT_CLOSED,
        velocity: 70 + Math.floor(Math.random() * 15),
        time: barStart + (i * 0.5) * secondsPerBeat,
        duration: 0.12
      });
    }
    
    // Crash on bar 1 and transitions
    if (bar === 0 || (complexity > 0.6 && bar % 8 === 0)) {
      drums.push({
        note: DRUM_MAP.CRASH,
        velocity: 110,
        time: barStart,
        duration: 1.0
      });
    }
    
    // Fill every 4 bars
    if (complexity > 0.5 && (bar + 1) % 4 === 0) {
      const fillStart = barStart + secondsPerBeat * 3;
      drums.push({ note: DRUM_MAP.TOM_HIGH, velocity: 90, time: fillStart, duration: 0.12 });
      drums.push({ note: DRUM_MAP.TOM_MID, velocity: 95, time: fillStart + secondsPerBeat * 0.25, duration: 0.12 });
      drums.push({ note: DRUM_MAP.TOM_LOW, velocity: 100, time: fillStart + secondsPerBeat * 0.5, duration: 0.12 });
      drums.push({ note: DRUM_MAP.KICK, velocity: 110, time: fillStart + secondsPerBeat * 0.75, duration: 0.12 });
    }
  }
  
  return drums;
}

/**
 * Pop pattern - Clean and punchy
 */
function generatePopPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Four-on-the-floor or verse pattern
    const fourOnFloor = (complexity > 0.6);
    
    if (fourOnFloor) {
      for (let beat = 0; beat < 4; beat++) {
        drums.push({
          note: DRUM_MAP.KICK,
          velocity: 100 + Math.floor(Math.random() * 10),
          time: barStart + beat * secondsPerBeat,
          duration: 0.1
        });
      }
    } else {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 100,
        time: barStart,
        duration: 0.1
      });
      
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 95,
        time: barStart + secondsPerBeat * 2,
        duration: 0.1
      });
    }
    
    // SNARE/CLAP - On 2 and 4
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 95,
      time: barStart + secondsPerBeat,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.CLAP,
      velocity: 85,
      time: barStart + secondsPerBeat,
      duration: 0.1
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 95,
      time: barStart + secondsPerBeat * 3,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.CLAP,
      velocity: 85,
      time: barStart + secondsPerBeat * 3,
      duration: 0.1
    });
    
    // HI-HATS - 16th notes
    for (let i = 0; i < 16; i++) {
      const isAccent = (i % 4 === 0);
      
      drums.push({
        note: DRUM_MAP.HI_HAT_CLOSED,
        velocity: isAccent ? 75 : 50 + Math.floor(Math.random() * 10),
        time: barStart + (i * 0.25) * secondsPerBeat,
        duration: 0.08
      });
    }
  }
  
  return drums;
}

/**
 * Jazz pattern - Swing feel with ride
 */
function generateJazzPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Sparse, on 1 and 3
    drums.push({
      note: DRUM_MAP.KICK,
      velocity: 75 + Math.floor(Math.random() * 15),
      time: barStart,
      duration: 0.15
    });
    
    if (bar % 2 === 0) {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 70 + Math.floor(Math.random() * 15),
        time: barStart + secondsPerBeat * 2,
        duration: 0.15
      });
    }
    
    // SNARE - Light comping
    if (complexity > 0.4) {
      drums.push({
        note: DRUM_MAP.SNARE,
        velocity: 60 + Math.floor(Math.random() * 20),
        time: barStart + secondsPerBeat * 1.5,
        duration: 0.12
      });
    }
    
    // RIDE - Swing pattern (triplet feel)
    const ridePattern = [0, 0.67, 1, 1.67, 2, 2.67, 3, 3.67]; // Swing eighths
    
    ridePattern.forEach((beat, idx) => {
      const isAccent = (idx % 2 === 0);
      
      drums.push({
        note: idx === ridePattern.length - 1 ? DRUM_MAP.RIDE_BELL : DRUM_MAP.RIDE,
        velocity: isAccent ? 70 : 50 + Math.floor(Math.random() * 15),
        time: barStart + beat * secondsPerBeat,
        duration: 0.15
      });
    });
    
    // HI-HAT with foot on 2 and 4
    drums.push({
      note: DRUM_MAP.HI_HAT_PEDAL,
      velocity: 65,
      time: barStart + secondsPerBeat,
      duration: 0.1
    });
    
    drums.push({
      note: DRUM_MAP.HI_HAT_PEDAL,
      velocity: 65,
      time: barStart + secondsPerBeat * 3,
      duration: 0.1
    });
  }
  
  return drums;
}

/**
 * Funk pattern - Syncopated grooves
 */
function generateFunkPattern(
  bars: number,
  secondsPerBar: number,
  secondsPerBeat: number,
  complexity: number
): DrumNote[] {
  const drums: DrumNote[] = [];
  
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * secondsPerBar;
    
    // KICK - Syncopated funk pattern
    const kickPattern = [0, 0.5, 1.75, 2, 3.5];
    
    kickPattern.forEach(beat => {
      drums.push({
        note: DRUM_MAP.KICK,
        velocity: 100 + Math.floor(Math.random() * 10),
        time: barStart + beat * secondsPerBeat,
        duration: 0.1
      });
    });
    
    // SNARE - On 2 and 4 with ghost notes
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 100,
      time: barStart + secondsPerBeat,
      duration: 0.12
    });
    
    drums.push({
      note: DRUM_MAP.SNARE,
      velocity: 100,
      time: barStart + secondsPerBeat * 3,
      duration: 0.12
    });
    
    // Ghost notes
    if (complexity > 0.5) {
      const ghostPattern = [0.25, 0.75, 1.25, 2.25, 2.75, 3.25];
      
      ghostPattern.forEach(beat => {
        drums.push({
          note: DRUM_MAP.SNARE,
          velocity: 35 + Math.floor(Math.random() * 15),
          time: barStart + beat * secondsPerBeat,
          duration: 0.08
        });
      });
    }
    
    // HI-HATS - 16th notes
    for (let i = 0; i < 16; i++) {
      const isAccent = (i % 4 === 0);
      const isOpen = (i % 8 === 6 && complexity > 0.4);
      
      drums.push({
        note: isOpen ? DRUM_MAP.HI_HAT_OPEN : DRUM_MAP.HI_HAT_CLOSED,
        velocity: isAccent ? 75 : 45 + Math.floor(Math.random() * 15),
        time: barStart + (i * 0.25) * secondsPerBeat,
        duration: isOpen ? 0.15 : 0.06
      });
    }
  }
  
  return drums;
}

/**
 * Apply swing feel to drum pattern
 */
function applySwing(drums: DrumNote[], swingAmount: number, secondsPerBeat: number): DrumNote[] {
  const swingRatio = 0.5 + (swingAmount * 0.17); // 0.5 = straight, 0.67 = full swing
  const sixteenthNote = secondsPerBeat * 0.25;
  
  return drums.map(drum => {
    // Find position within beat
    const beatPosition = drum.time % secondsPerBeat;
    const sixteenthPosition = Math.round(beatPosition / sixteenthNote);
    
    // Apply swing to off-beats (odd 16th notes)
    if (sixteenthPosition % 2 === 1) {
      const swingOffset = sixteenthNote * (swingRatio - 0.5) * 2;
      return {
        ...drum,
        time: drum.time + swingOffset
      };
    }
    
    return drum;
  });
}

/**
 * Add human feel - subtle timing and velocity variations
 */
function humanizeDrums(drums: DrumNote[], intensity: number = 0.5): DrumNote[] {
  return drums.map(drum => {
    // Timing variation (±3-15ms based on intensity)
    const timingVar = (Math.random() - 0.5) * 0.015 * intensity;
    
    // Velocity variation (±5-15 based on intensity)
    const velocityVar = Math.floor((Math.random() - 0.5) * 15 * intensity);
    
    return {
      ...drum,
      time: drum.time + timingVar,
      velocity: Math.max(20, Math.min(127, drum.velocity + velocityVar))
    };
  });
}

/**
 * Detect drum style from prompt
 */
export function detectDrumStyle(prompt: string): DrumPatternOptions['style'] {
  const normalized = prompt.toLowerCase();
  
  if (normalized.match(/trap|dark.*r&b|the weeknd|21 savage|future/)) return 'trap';
  if (normalized.match(/r&b|rnb|soul|smooth|sensual/)) return 'rnb';
  if (normalized.match(/hip.?hop|boom.?bap|rap/)) return 'hiphop';
  if (normalized.match(/electronic|edm|house|techno|dance/)) return 'electronic';
  if (normalized.match(/rock|metal|punk/)) return 'rock';
  if (normalized.match(/pop|commercial|radio/)) return 'pop';
  if (normalized.match(/jazz|swing|bebop/)) return 'jazz';
  if (normalized.match(/funk|groove|disco/)) return 'funk';
  
  return 'trap'; // Default to trap (most popular modern style)
}
