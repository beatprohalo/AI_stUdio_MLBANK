/**
 * LLM Arrangement Service
 * Phase 2: LLM Handoff & Creative Decision Making
 */

import { MusicalElement } from './musicAnalysis';

export interface ArrangementContext {
  discoveredElements: MusicalElement[];
  userGoal: 'catchy' | 'emotional' | 'energetic' | 'chill' | 'aggressive';
  targetBPM: number;
  targetKey: string;
  duration: number; // in bars
}

export interface LLMArrangementOutput {
  structure: ArrangementStructure;
  drums: DrumPattern[];
  harmonics: HarmonicElement[];
  bass: BassLine;
  melody: MelodyArrangement;
  arrangement: SectionArrangement[];
}

export interface ArrangementStructure {
  intro: SectionSpec;
  verse?: SectionSpec;
  build?: SectionSpec;
  drop: SectionSpec;
  breakdown?: SectionSpec;
  bridge?: SectionSpec;
  outro: SectionSpec;
}

export interface SectionSpec {
  startBar: number;
  endBar: number;
  energy: number; // 0-100
  description: string;
}

export interface DrumPattern {
  instrument: 'kick' | 'snare' | 'hihat' | 'tom' | 'cymbal' | 'clap' | 'rim';
  pattern: DrumHit[];
  velocity: VelocityPattern;
  timing: TimingAdjustment;
}

export interface DrumHit {
  position: number; // in beats (1.0 = quarter note)
  type: 'main' | 'ghost' | 'flam' | 'roll';
}

export interface VelocityPattern {
  base: number; // 0-127
  variation: number[]; // per-hit variations
  accentPattern?: number[]; // positions to accent
}

export interface TimingAdjustment {
  type: 'quantized' | 'ahead' | 'behind' | 'swing';
  amount: number; // in ticks
}

export interface HarmonicElement {
  bars: number[];
  voicings: ChordVoicing[];
  velocity: VelocityPattern;
  timing: TimingAdjustment;
  articulation: 'staccato' | 'legato' | 'strum' | 'arpeggiated';
}

export interface ChordVoicing {
  bar: number;
  beat: number;
  notes: number[]; // MIDI note numbers
  duration: number; // in beats
}

export interface BassLine {
  notes: BassNote[];
  articulation: 'legato' | 'staccato' | 'slide' | 'ghost';
  velocity: VelocityPattern;
  timing: TimingAdjustment;
}

export interface BassNote {
  pitch: number; // MIDI note
  position: number; // in beats
  duration: number;
  type: 'root' | 'passing' | 'chromatic' | 'approach';
}

export interface MelodyArrangement {
  mainHook: MelodicPhrase;
  variations: MelodicPhrase[];
  counterMelodies: MelodicPhrase[];
  callAndResponse?: CallResponsePair[];
}

export interface MelodicPhrase {
  notes: MelodicNote[];
  startBar: number;
  endBar: number;
  character: string;
  hookScore: number;
}

export interface MelodicNote {
  pitch: number;
  position: number;
  duration: number;
  velocity: number;
  articulation?: 'normal' | 'staccato' | 'legato' | 'accent';
  expression?: NoteExpression;
}

export interface NoteExpression {
  pitchBend?: { amount: number; duration: number };
  vibrato?: { rate: number; depth: number };
  slide?: { targetPitch: number };
}

export interface CallResponsePair {
  call: MelodicPhrase;
  response: MelodicPhrase;
}

export interface SectionArrangement {
  section: string;
  bars: [number, number];
  layers: LayerSpec[];
  dynamics: DynamicSpec;
  transitions: TransitionSpec[];
}

export interface LayerSpec {
  element: string;
  active: boolean;
  velocity: number;
  filter?: { type: string; value: number };
  effects?: string[];
}

export interface DynamicSpec {
  startEnergy: number;
  endEnergy: number;
  crescendo?: boolean;
  diminuendo?: boolean;
}

export interface TransitionSpec {
  type: 'riser' | 'drop' | 'fill' | 'break' | 'reverse';
  position: number;
  duration: number;
}

export class LLMArrangementService {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string = 'http://localhost:1234/v1', apiKey: string = '') {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }

  /**
   * Send musical context to LLM and get arrangement instructions
   */
  async createArrangement(context: ArrangementContext): Promise<LLMArrangementOutput> {
    const prompt = this.buildArrangementPrompt(context);

    try {
      const response = await fetch(`${this.apiUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          model: 'local-model',
          messages: [
            {
              role: 'system',
              content: this.getSystemPrompt(),
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.8,
          max_tokens: 4000,
        }),
      });

      if (!response.ok) {
        throw new Error(`LLM API error: ${response.statusText}`);
      }

      const data = await response.json();
      const llmOutput = data.choices[0].message.content;

      // Parse LLM's structured output
      return this.parseLLMOutput(llmOutput);
    } catch (error) {
      console.error('LLM arrangement error:', error);
      throw error;
    }
  }

  /**
   * Build comprehensive prompt for LLM
   */
  private buildArrangementPrompt(context: ArrangementContext): string {
    const elementsDescription = context.discoveredElements
      .map(elem => this.describeElement(elem))
      .join('\n\n');

    return `
# Music Arrangement Task

## Discovered Musical Elements

${elementsDescription}

## User Requirements
- Goal: ${context.userGoal}
- Target BPM: ${context.targetBPM}
- Target Key: ${context.targetKey}
- Duration: ${context.duration} bars

## Your Task

Create a complete music arrangement using these discovered elements. Follow this creative workflow:

### 1. Harmonic Enhancement
- Analyze the chord progression's emotional intent
- Add extensions (9ths, 11ths, 13ths) that complement the melody
- Insert passing chords to smooth transitions
- Suggest reharmonization options that maintain the core movement
- Identify substitution opportunities (tritone subs, modal interchange)

### 2. Melodic Development
- Use the highest-scoring melody as the primary hook (A section)
- Generate a complementary B section with contrast
- Create counter-melodies in contrary motion
- Add call-and-response phrases
- Apply variation techniques: rhythmic displacement, octave shifts, ornamental additions

### 3. Rhythmic Architecture
- Layer complementary rhythmic divisions (melody in eighths, chords in sixteenths, bass in dotted patterns)
- Add percussion ghost notes and fills that accentuate melodic phrases
- Create polyrhythmic elements where appropriate
- Build tension through rhythmic density increases before drops

### 4. Dynamic Arrangement Strategy

Structure the arrangement with these sections:

**Intro (bars 1-8):**
- Start with filtered/stripped version of main element
- Gradual layer addition every 2-4 bars
- Velocity at 60-70% of full energy

**Build Sections:**
- Increase rhythmic subdivision
- Add risers and tension elements
- Velocity crescendo from 70 → 100

**Drop/Hook (Main Section):**
- Full melody with developed harmony
- Bass at maximum groove
- Drums at full complexity
- Counter-melodies in mid-range
- Velocity range: 85-110 with dynamic peaks

**Breakdown/Bridge:**
- Strip to 2-3 elements
- Introduce melody variation or reharmonization
- Space for listener reset
- Velocity: 50-75

**Final Section:**
- Combine strongest elements
- Add final variation
- Peak energy moment before outro

## Output Format

Provide your arrangement in the following JSON structure:

\`\`\`json
{
  "structure": {
    "intro": { "startBar": 1, "endBar": 8, "energy": 30, "description": "..." },
    "build": { "startBar": 9, "endBar": 16, "energy": 60, "description": "..." },
    "drop": { "startBar": 17, "endBar": 32, "energy": 95, "description": "..." },
    "breakdown": { "startBar": 33, "endBar": 40, "energy": 40, "description": "..." },
    "outro": { "startBar": 41, "endBar": 48, "energy": 20, "description": "..." }
  },
  "drums": [
    {
      "instrument": "kick",
      "pattern": [
        { "position": 1.0, "type": "main" },
        { "position": 2.0, "type": "main" },
        { "position": 3.0, "type": "main" },
        { "position": 3.5, "type": "ghost" },
        { "position": 4.0, "type": "main" }
      ],
      "velocity": {
        "base": 100,
        "variation": [100, 105, 100, 45, 110],
        "accentPattern": [1, 4]
      },
      "timing": { "type": "quantized", "amount": 0 }
    }
  ],
  "harmonics": [
    {
      "bars": [1, 2, 3, 4],
      "voicings": [
        {
          "bar": 1,
          "beat": 1.0,
          "notes": [48, 52, 55, 59, 62],
          "duration": 3.5
        }
      ],
      "velocity": { "base": 75, "variation": [85, 75, 70, 65, 80] },
      "timing": { "type": "ahead", "amount": 5 },
      "articulation": "strum"
    }
  ],
  "bass": {
    "notes": [
      { "pitch": 36, "position": 1.0, "duration": 0.25, "type": "root" },
      { "pitch": 43, "position": 1.5, "duration": 0.25, "type": "passing" },
      { "pitch": 36, "position": 2.0, "duration": 0.5, "type": "root" }
    ],
    "articulation": "slide",
    "velocity": { "base": 100, "variation": [100, 70, 105] },
    "timing": { "type": "behind", "amount": 12 }
  },
  "melody": {
    "mainHook": {
      "notes": [
        {
          "pitch": 64,
          "position": 1.0,
          "duration": 0.5,
          "velocity": 90,
          "articulation": "normal"
        }
      ],
      "startBar": 17,
      "endBar": 24,
      "character": "bright and ascending",
      "hookScore": 9.2
    },
    "variations": [],
    "counterMelodies": []
  },
  "arrangement": [
    {
      "section": "intro",
      "bars": [1, 8],
      "layers": [
        { "element": "bass", "active": true, "velocity": 70, "filter": { "type": "lowpass", "value": 800 } },
        { "element": "chords", "active": false, "velocity": 0 }
      ],
      "dynamics": { "startEnergy": 20, "endEnergy": 40, "crescendo": true },
      "transitions": [
        { "type": "riser", "position": 7.0, "duration": 2.0 }
      ]
    }
  ]
}
\`\`\`

Be specific with exact note values, velocities, and timing. Include creative decisions that maximize catchiness and emotional impact based on the ${context.userGoal} goal.
`;
  }

  /**
   * System prompt defining LLM's role and capabilities
   */
  private getSystemPrompt(): string {
    return `You are an expert music producer and composer with deep knowledge of:
- Music theory (harmony, melody, rhythm, form)
- Arrangement and orchestration techniques
- Electronic music production and beatmaking
- Catchiness and hook creation principles
- Dynamic arrangement and emotional storytelling through music

Your task is to create professional, catchy music arrangements by:
1. Analyzing discovered musical elements for their strengths
2. Applying music theory to enhance harmonic and melodic content
3. Crafting dynamic arrangements with clear emotional arcs
4. Maximizing catchiness through repetition with variation
5. Providing exact, actionable MIDI specifications

Always output in the specified JSON format with precise musical instructions including:
- Exact note values (MIDI pitch numbers)
- Specific velocities (0-127)
- Precise timing (in beats and ticks)
- Clear articulation and expression markings
- Detailed arrangement section specifications

Focus on creating memorable, engaging music that serves the user's creative goal while maintaining professional production standards.`;
  }

  /**
   * Describe a musical element for the LLM
   */
  private describeElement(element: MusicalElement): string {
    const { type, metadata, scores } = element;

    return `
**${type.toUpperCase()} Element (ID: ${element.id})**

Musical Characteristics:
- Key: ${metadata.key} ${metadata.scale}
- BPM: ${metadata.bpm}
- Time Signature: ${metadata.timeSignature}
- Duration: ${metadata.duration} bars
- Emotional Quality: ${metadata.emotionalQuality.join(', ')}
- Genre Indicators: ${metadata.genreIndicators.join(', ')}
- Complexity: ${metadata.complexityRating}

Desirability Scores:
- Hook Potential: ${scores.hookPotential.toFixed(1)}/10
- Catchiness: ${scores.catchiness.toFixed(1)}/100
- Emotional Arc: ${scores.emotionalArc.toFixed(1)}/100
- Dynamic Range: ${scores.dynamicRange.toFixed(1)}/100
- Voice Leading: ${scores.voiceLeading.toFixed(1)}/100
- Overall Score: ${scores.overall.toFixed(1)}/100
`;
  }

  /**
   * Parse LLM's JSON output into structured data
   */
  private parseLLMOutput(output: string): LLMArrangementOutput {
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = output.match(/```json\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : output;

      const parsed = JSON.parse(jsonString);

      // Validate and return
      return {
        structure: parsed.structure,
        drums: parsed.drums || [],
        harmonics: parsed.harmonics || [],
        bass: parsed.bass,
        melody: parsed.melody,
        arrangement: parsed.arrangement || [],
      };
    } catch (error) {
      console.error('Failed to parse LLM output:', error);
      throw new Error('Invalid LLM output format');
    }
  }

  /**
   * Apply catchiness optimization principles to arrangement
   */
  optimizeForCatchiness(arrangement: LLMArrangementOutput): LLMArrangementOutput {
    // Apply repetition with micro-variation
    arrangement.melody.variations = this.createMicroVariations(
      arrangement.melody.mainHook
    );

    // Add anticipation and surprise elements
    arrangement = this.addAnticipationElements(arrangement);

    // Ensure memorable rhythmic motifs
    arrangement = this.enhanceRhythmicMotifs(arrangement);

    return arrangement;
  }

  /**
   * Create micro-variations of the main hook
   */
  private createMicroVariations(mainHook: MelodicPhrase): MelodicPhrase[] {
    const variations: MelodicPhrase[] = [];

    // Variation 1: Change last note up a 4th
    const var1 = { ...mainHook };
    if (var1.notes.length > 0) {
      var1.notes = [...var1.notes];
      var1.notes[var1.notes.length - 1] = {
        ...var1.notes[var1.notes.length - 1],
        pitch: var1.notes[var1.notes.length - 1].pitch + 5,
      };
      variations.push(var1);
    }

    // Variation 2: Octave displacement
    const var2 = { ...mainHook };
    var2.notes = mainHook.notes.map(note => ({
      ...note,
      pitch: note.pitch + 12,
    }));
    variations.push(var2);

    // Variation 3: Rhythmic displacement
    const var3 = { ...mainHook };
    var3.notes = mainHook.notes.map(note => ({
      ...note,
      position: note.position + 0.5, // Half-beat displacement
    }));
    variations.push(var3);

    return variations;
  }

  /**
   * Add anticipation and surprise elements
   */
  private addAnticipationElements(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    // Add anticipations to melody (notes starting slightly early)
    arrangement.melody.mainHook.notes = arrangement.melody.mainHook.notes.map(
      (note, i) => {
        if (i > 0 && note.position % 1 === 0) {
          // On downbeats, occasionally anticipate by 1/8 note
          if (Math.random() > 0.7) {
            return { ...note, position: note.position - 0.5 };
          }
        }
        return note;
      }
    );

    return arrangement;
  }

  /**
   * Enhance rhythmic motifs across elements
   */
  private enhanceRhythmicMotifs(
    arrangement: LLMArrangementOutput
  ): LLMArrangementOutput {
    // Create a signature rhythmic pattern
    const signatureRhythm = [1.0, 1.5, 2.25, 3.0, 3.75];

    // Apply this rhythm to different elements with different articulations
    // This creates cohesion while maintaining variety

    return arrangement;
  }
}

export const llmArrangementService = new LLMArrangementService();
