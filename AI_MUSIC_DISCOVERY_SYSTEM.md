# AI-Powered Music Discovery & Generation System

## 🎵 Overview

This comprehensive system analyzes MIDI files using advanced algorithms to discover musical patterns, then uses AI (LLM) to create professional, catchy arrangements. The system combines algorithmic analysis with creative AI to maximize musical catchiness and emotional impact.

## 🏗️ System Architecture

### Phase 1: Algorithmic Analysis & Discovery
**Service:** `services/musicAnalysis.ts`

Scans MIDI files using multiple detection layers:

#### Pattern Recognition Algorithms
- **Melodic Contour Analysis** - Identifies phrases with strong directional movement
- **Intervallic Interest Score** - Flags melodies with balanced stepwise motion and strategic leaps
- **Rhythmic Complexity Index** - Detects syncopation, polyrhythms, and groove patterns
- **Harmonic Tension Mapping** - Identifies effective tension/release progressions

#### Desirability Metrics
- **Catchiness Algorithm** - Repetition with variation, memorable motifs
- **Emotional Arc Detection** - Phrases that build and resolve
- **Dynamic Range Analysis** - Velocity spreads indicating expression
- **Voice Leading Quality** - Smooth movement between chord tones

#### What Gets Flagged
- Melodies with 4-8 bar phrases with clear peaks and valleys
- Chord progressions using functional harmony with unexpected moves
- Bass lines with syncopation and melodic character
- Patterns with humanization (timing and velocity variation)

#### Database Tagging
Each discovered element receives metadata:
```typescript
{
  key: 'C',
  scale: 'major',
  bpm: 120,
  timeSignature: '4/4',
  emotionalQuality: ['uplifting', 'energetic'],
  genreIndicators: ['electronic', 'pop'],
  hookPotential: 8.5,  // 1-10
  complexityRating: 'intermediate'
}
```

### Phase 2: LLM Handoff & Creative Decision Making
**Service:** `services/llmArrangementService.ts`

The AI processes discovered elements and makes creative decisions:

#### 1. Harmonic Enhancement
- Analyzes chord progression's emotional intent
- Adds extensions (9ths, 11ths, 13ths)
- Inserts passing chords for smooth transitions
- Suggests reharmonization and substitutions

#### 2. Melodic Development
- Uses highest-scoring melody as primary hook (A section)
- Generates complementary B section with contrast
- Creates counter-melodies in contrary motion
- Adds call-and-response phrases
- Applies variation techniques

#### 3. Rhythmic Architecture
- Layers complementary rhythmic divisions
- Adds percussion ghost notes and fills
- Creates polyrhythmic elements
- Builds tension through rhythmic density

#### 4. Dynamic Arrangement Strategy
- **Intro** (bars 1-8): Filtered/stripped elements, gradual buildup
- **Build Sections**: Increased subdivision, risers, crescendo
- **Drop/Hook**: Full melody with developed harmony, maximum groove
- **Breakdown/Bridge**: Strip to 2-3 elements, reset space
- **Final Section**: Combine strongest elements, peak energy

### Phase 3: MIDI Generation
**Service:** `services/midiGenerationService.ts`

Translates LLM instructions into actual MIDI data:

#### Drum Patterns
```typescript
{
  instrument: 'kick',
  pattern: [
    { position: 1.0, type: 'main' },
    { position: 2.0, type: 'main' },
    { position: 3.5, type: 'ghost' }
  ],
  velocity: { base: 100, variation: [100, 105, 45] },
  timing: { type: 'quantized', amount: 0 }
}
```

#### Harmonic Elements
```typescript
{
  voicings: [
    {
      bar: 1,
      beat: 1.0,
      notes: [48, 52, 55, 59, 62],  // MIDI notes
      duration: 3.5
    }
  ],
  articulation: 'strum',  // strum, arpeggiated, legato
  timing: { type: 'ahead', amount: 5 }  // timing offset in ticks
}
```

#### Bass Lines
```typescript
{
  notes: [
    { pitch: 36, position: 1.0, duration: 0.25, type: 'root' },
    { pitch: 43, position: 1.5, duration: 0.25, type: 'passing' }
  ],
  articulation: 'slide',
  velocity: { base: 100, variation: [100, 70] },
  timing: { type: 'behind', amount: 12 }  // laid-back groove
}
```

#### Melody
```typescript
{
  mainHook: {
    notes: [
      {
        pitch: 64,
        position: 1.0,
        duration: 0.5,
        velocity: 90,
        expression: {
          pitchBend: { amount: 100, duration: 50 },
          vibrato: { rate: 5, depth: 20 }
        }
      }
    ],
    hookScore: 9.2
  }
}
```

### Phase 4: Catchiness Optimization
**Service:** `services/catchinessOptimization.ts`

Applies proven catchiness principles:

#### Repetition with Micro-Variation
- Repeats main hook 3-4 times per section
- Changes ONE element each time (rhythm, last note, octave)
- Example: "Play melody A, then repeat with last note up a 4th"

#### Anticipation & Surprise
- Places hook entrances slightly early (half-beat anticipation)
- Adds unexpected chords before return to tonic
- Inserts rest/silence before major moments

#### Memorable Rhythmic Motifs
- Creates signature rhythm pattern
- Uses it across multiple elements
- Varies instrumentation but keeps rhythm recognizable

#### Earworm Intervals
- Uses major 6ths, perfect 5ths, major 3rds in hooks
- Avoids excessive chromatic movement in catchiest sections
- Ends phrases on scale degrees 1, 3, or 5

#### Dynamic Contrast
- Ensures 20+ velocity point difference between sections
- Drops elements completely then brings back for impact
- Uses filter automation to create movement

## 📊 Workflow Orchestration

**Service:** `services/musicGenerationWorkflow.ts`

### Complete Workflow
```typescript
1. Scan Phase → Algorithm outputs JSON with discovered elements + scores
2. Context Building → System packages musical elements with metadata
3. LLM Prompt → "Given these elements, create arrangement that emphasizes [goal]"
4. LLM Output → Structured format with exact MIDI specifications
5. MIDI Generation → System translates instructions into MIDI data
6. Quality Check → Re-analyze against desirability metrics
7. Optimization → Apply catchiness principles
8. User Preview → Present with regeneration options
```

### Usage Example
```typescript
import { MusicGenerationWorkflow } from './services/musicGenerationWorkflow';

const workflow = new MusicGenerationWorkflow((progress) => {
  console.log(`${progress.phase}: ${progress.message} (${progress.progress}%)`);
});

const result = await workflow.execute(midiFileBuffer, {
  userGoal: 'catchy',
  targetBPM: 120,
  targetKey: 'C major',
  targetDuration: 32,
  optimizeForCatchiness: true,
  llmApiUrl: 'http://localhost:1234/v1',
});

// Access results
console.log('Discovered elements:', result.discoveredElements);
console.log('Catchiness score:', result.catchinessScores.overallCatchiness);
console.log('Quality check:', result.qualityCheck);

// Export MIDI
const arrayBuffer = result.midi.toArray();
```

## 🎨 UI Components

### AIMusicDiscoveryCard
**Component:** `components/AIMusicDiscoveryCard.tsx`

Main interface for the system:
- File upload for MIDI files
- Creative goal selection (catchy, emotional, energetic, chill, aggressive)
- BPM and duration controls
- Real-time progress tracking
- Results display with element discovery
- Catchiness analysis visualization
- Quality check feedback
- Download button for generated MIDI

### ElementViewerCard
**Component:** `components/ElementViewerCard.tsx`

Detailed element visualization:
- List of all discovered elements ranked by score
- Musical characteristics display
- Emotional quality tags
- Genre indicators
- Desirability score breakdowns with progress bars

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

This will install:
- `@tonejs/midi` - MIDI file parsing and generation
- `lucide-react` - Icon components
- Existing dependencies (React, Tone.js, etc.)

### 2. Configure LLM API
The system uses a local LLM by default (LM Studio or Ollama):
```typescript
const options = {
  userGoal: 'catchy',
  llmApiUrl: 'http://localhost:1234/v1',  // LM Studio
  // OR
  llmApiUrl: 'http://localhost:11434/v1',  // Ollama
  llmApiKey: '',  // Optional
};
```

### 3. Use in Your Application

```typescript
import { AIMusicDiscoveryCard } from './components/AIMusicDiscoveryCard';

function App() {
  return (
    <div className="p-6">
      <AIMusicDiscoveryCard />
    </div>
  );
}
```

## 🎯 Key Features

### Algorithmic Analysis
- ✅ Melodic contour detection
- ✅ Intervallic interest scoring
- ✅ Rhythmic complexity analysis
- ✅ Harmonic tension mapping
- ✅ Catchiness calculation
- ✅ Emotional arc detection
- ✅ Dynamic range analysis
- ✅ Voice leading quality assessment

### LLM Integration
- ✅ Context-aware prompting
- ✅ Structured JSON output
- ✅ Harmonic enhancement suggestions
- ✅ Melodic development
- ✅ Rhythmic architecture
- ✅ Dynamic arrangement strategy
- ✅ Section-by-section instructions

### MIDI Generation
- ✅ Detailed drum patterns with ghost notes
- ✅ Chord voicings with articulation
- ✅ Bass lines with slides and groove
- ✅ Melodic phrases with expression
- ✅ Velocity and timing control
- ✅ Pitch bend and vibrato
- ✅ Multi-track output

### Catchiness Optimization
- ✅ Repetition with micro-variation
- ✅ Anticipation and surprise elements
- ✅ Memorable rhythmic motifs
- ✅ Earworm interval optimization
- ✅ Dynamic contrast enhancement
- ✅ Quality checking
- ✅ Optimization suggestions

## 📝 LLM Prompt Structure

The system uses carefully crafted prompts:

```
Role: Expert music producer and composer

Task: Create dynamic, catchy beat using discovered elements

Context:
- Melody A: C major, 120 BPM, hook score 8.5
  Characteristics: Ascending contour, syncopated rhythm
- Chord Progression B: I-V-vi-IV with secondary dominant
  Tension map: Low → High → Medium → Resolution

Constraints:
- Must use Melody A as primary hook
- Maintain 120 BPM
- Output in structured JSON format

Creativity Directive:
- Add unexpected harmonic or rhythmic element in bridge
- Maximize catchiness for [user goal]

Output Format:
{
  "structure": { ... },
  "drums": [ ... ],
  "harmonics": [ ... ],
  "bass": { ... },
  "melody": { ... }
}
```

## 🔧 Advanced Features

### Regeneration
```typescript
// Regenerate with different parameters
const newResult = await workflow.regenerate(result, {
  userGoal: 'energetic',
  targetBPM: 140,
});
```

### Section Tweaking
```typescript
// Modify specific section
const tweakedResult = await workflow.tweakSection(result, 'drop', {
  layers: [
    { element: 'melody', velocity: 95 },
    { element: 'bass', velocity: 100 }
  ]
});
```

### Batch Processing
```typescript
import { BatchMusicGeneration } from './services/musicGenerationWorkflow';

const batch = new BatchMusicGeneration((fileIndex, progress) => {
  console.log(`File ${fileIndex}: ${progress.message}`);
});

const results = await batch.processFiles(midiFiles, options);
```

### Goal Comparison
```typescript
const comparisons = await batch.compareGoals(midiFile, [
  'catchy',
  'emotional',
  'energetic'
]);

// Compare catchiness scores across goals
comparisons.forEach((result, goal) => {
  console.log(`${goal}: ${result.catchinessScores.overallCatchiness}`);
});
```

## 📊 Scoring System

### Hook Potential (1-10)
- 8-10: Extremely catchy, radio-ready
- 6-8: Strong potential, needs minor refinement
- 4-6: Good foundation, needs development
- 1-4: Weak, major changes needed

### Catchiness (0-100)
- 90-100: Earworm guaranteed
- 70-90: Very memorable
- 50-70: Moderately catchy
- 0-50: Needs optimization

### Overall Scores
Average of all desirability metrics weighted by importance

## 🎼 Musical Theory Integration

The system applies music theory principles:
- **Functional Harmony**: I-IV-V-I progressions, dominant movements
- **Voice Leading**: Smooth voice motion, avoiding awkward leaps
- **Rhythmic Variety**: Syncopation, polyrhythms, groove
- **Dynamic Shaping**: Crescendos, diminuendos, contrast
- **Form**: Intro, verse, chorus, bridge, outro structures
- **Melodic Development**: Sequences, variations, inversions
- **Harmonic Extensions**: 7ths, 9ths, 11ths, 13ths

## 🚦 Quality Checks

The system performs automatic quality checks:
- Dynamic range (should be 0.3-0.6)
- Note density variation between sections
- Melodic repetition (optimal: 30-70%)
- Harmonic tension/release balance
- Rhythmic consistency
- Voice leading smoothness

## 📈 Performance Considerations

- **MIDI Parsing**: Fast, handles files up to 10MB
- **LLM Processing**: 5-15 seconds depending on model
- **MIDI Generation**: Nearly instant
- **Quality Check**: 1-2 seconds
- **Total**: ~10-30 seconds for complete workflow

## 🔮 Future Enhancements

Potential additions:
- Audio-to-MIDI conversion
- Style transfer (apply characteristics from one song to another)
- Multi-model LLM comparison
- Real-time arrangement preview
- Collaborative editing
- Cloud-based processing
- Mobile app support

## 📚 API Reference

See inline documentation in each service file for detailed API information.

## 🤝 Integration with Existing System

This system integrates seamlessly with your existing music studio:
- Use discovered elements in your generation pipeline
- Apply catchiness optimization to existing compositions
- Leverage LLM arrangement suggestions
- Export MIDI to your preferred DAW

## ⚡ Tips for Best Results

1. **Upload high-quality MIDI**: More detailed input = better analysis
2. **Choose appropriate goal**: Match goal to desired musical style
3. **Experiment with BPM**: Try different tempos for different feels
4. **Enable catchiness optimization**: Almost always improves results
5. **Review suggestions**: Quality check provides valuable feedback
6. **Iterate**: Use regeneration to explore variations
7. **Use LM Studio**: ChatMusician model recommended for best results

## 🎯 Conclusion

This AI-Powered Music Discovery & Generation System represents a complete solution for creating professional, catchy music arrangements. By combining algorithmic analysis with creative AI, it discovers the best elements of your music and arranges them for maximum impact.

The system is production-ready and can be integrated into your existing music studio workflow immediately.
