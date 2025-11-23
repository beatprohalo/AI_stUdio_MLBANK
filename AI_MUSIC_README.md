# 🎵 AI Music Discovery & Generation

> Transform MIDI files into professional, catchy arrangements using AI-powered analysis and generation

## What Is This?

An advanced music generation system that:
1. **Scans** your MIDI files to discover musical patterns
2. **Analyzes** elements using sophisticated algorithms (catchiness, emotional arc, etc.)
3. **Creates** professional arrangements using AI (LLM)
4. **Optimizes** for maximum catchiness and memorability
5. **Generates** polished MIDI files ready for your DAW

## ⚡ Quick Start (5 Minutes)

### 1. Install
```bash
./install-ai-music-system.sh
```

Or manually:
```bash
npm install
```

### 2. Set Up LLM
**Option A: LM Studio** (Recommended)
- Download: https://lmstudio.ai/
- Load ChatMusician model
- Start server (defaults to `localhost:1234`)

**Option B: Ollama**
- Install: https://ollama.ai/
- Run: `ollama pull llama2`
- Server runs at `localhost:11434`

### 3. Use It
```bash
npm run dev
```

Then in your app:
```typescript
import { AIMusicDiscoveryCard } from './components/AIMusicDiscoveryCard';

<AIMusicDiscoveryCard />
```

## 🎯 What It Does

### Input
- Upload any MIDI file (melody, chords, bass, drums)

### Output
- **Full arrangement** with intro, verse, drop, bridge, outro
- **4 tracks**: Drums, Harmony, Bass, Melody
- **Professional quality**: Humanization, expression, dynamics
- **Optimized for catchiness**: Repetition, surprise, memorable hooks

## 📊 Features

### Algorithmic Analysis
- ✅ Melodic contour detection
- ✅ Intervallic interest scoring
- ✅ Rhythmic complexity analysis
- ✅ Harmonic tension mapping
- ✅ Catchiness calculation
- ✅ Emotional arc detection
- ✅ Dynamic range analysis
- ✅ Voice leading quality

### AI-Powered Arrangement
- ✅ Harmonic enhancement
- ✅ Melodic development
- ✅ Rhythmic architecture
- ✅ Dynamic arrangement
- ✅ Section-by-section planning
- ✅ Creative variations

### MIDI Generation
- ✅ Detailed drum patterns
- ✅ Chord voicings with articulation
- ✅ Expressive bass lines
- ✅ Melody with expression (vibrato, bends)
- ✅ Velocity and timing control
- ✅ Multi-track output

### Catchiness Optimization
- ✅ Repetition with variation
- ✅ Anticipation & surprise
- ✅ Memorable rhythmic motifs
- ✅ Earworm intervals
- ✅ Dynamic contrast

## 🎨 UI Components

### Main Discovery Card
- File upload
- Goal selection (Catchy, Emotional, Energetic, Chill, Aggressive)
- BPM/duration controls
- Real-time progress
- Results visualization
- Quality feedback
- Download button

### Element Viewer
- Ranked element list
- Detailed metadata
- Emotional tags
- Genre indicators
- Score breakdowns

## 📖 Documentation

- **Quick Start**: `AI_MUSIC_QUICK_START.md` - Get started in 5 minutes
- **Full Documentation**: `AI_MUSIC_DISCOVERY_SYSTEM.md` - Complete system guide
- **Integration Examples**: `INTEGRATION_EXAMPLES.tsx` - 7 integration patterns
- **Implementation Summary**: `IMPLEMENTATION_COMPLETE_SUMMARY.md` - Technical details

## 💻 Code Examples

### Basic Usage
```typescript
import { MusicGenerationWorkflow } from './services/musicGenerationWorkflow';

const workflow = new MusicGenerationWorkflow((progress) => {
  console.log(`${progress.phase}: ${progress.progress}%`);
});

const result = await workflow.execute(midiFileBuffer, {
  userGoal: 'catchy',
  targetBPM: 120,
  targetDuration: 32,
  optimizeForCatchiness: true,
});

// Download result
const arrayBuffer = result.midi.toArray();
```

### With Progress Tracking
```typescript
const workflow = new MusicGenerationWorkflow((progress) => {
  console.log(`Phase: ${progress.phase}`);
  console.log(`Progress: ${progress.progress}%`);
  console.log(`Message: ${progress.message}`);
});
```

### Regenerate with Different Settings
```typescript
const newResult = await workflow.regenerate(result, {
  userGoal: 'energetic',
  targetBPM: 140,
});
```

## 🎓 Understanding Results

### Hook Potential (1-10)
- **9-10**: Radio-ready, instant earworm
- **7-8**: Very catchy, strong potential
- **5-6**: Good foundation, needs refinement
- **3-4**: Weak, major changes needed

### Catchiness Score (0-100)
- **90-100**: Earworm guaranteed
- **70-90**: Very memorable
- **50-70**: Moderately catchy
- **0-50**: Needs optimization

### Quality Check
- **Passed**: Ready to use
- **Suggestions**: Review and apply improvements

## 🔧 Troubleshooting

**"No musical elements discovered"**
→ MIDI file might be empty or have no note data

**"LLM API error"**
→ Check if LM Studio/Ollama is running
→ Verify API URL is correct

**Low catchiness scores**
→ Normal for some input
→ Try regenerating with different goal
→ Use catchiness optimization

**Slow generation**
→ Normal (10-30 seconds)
→ LLM processing takes longest
→ Consider faster hardware or cloud LLM

## 🎯 Tips for Best Results

1. **Upload quality MIDI**: Clear melodies, proper timing, velocity variation
2. **Choose right goal**: Match goal to desired style
3. **Enable optimization**: Almost always improves results
4. **Experiment with BPM**: Try different tempos
5. **Review suggestions**: Quality check provides valuable feedback
6. **Iterate**: Use regeneration to explore variations

## 📦 Project Structure

```
services/
  ├── musicAnalysis.ts          # Pattern recognition & scoring
  ├── llmArrangementService.ts  # AI creative processing
  ├── midiGenerationService.ts  # MIDI file generation
  ├── catchinessOptimization.ts # Catchiness optimization
  └── musicGenerationWorkflow.ts # Main orchestrator

components/
  ├── AIMusicDiscoveryCard.tsx  # Main UI component
  └── ElementViewerCard.tsx     # Element details viewer
```

## 🚀 Integration

### Simple Integration
```typescript
<AIMusicDiscoveryCard />
```

### Advanced Integration
See `INTEGRATION_EXAMPLES.tsx` for:
- Tabbed interface
- Side-by-side layout
- Modal overlay
- State management
- Pipeline integration
- Full app integration

## 🎼 Music Theory

The system applies professional music theory:
- Functional harmony (I-IV-V progressions)
- Voice leading principles
- Rhythmic variety (syncopation, polyrhythms)
- Dynamic shaping (crescendos, contrast)
- Form structure (intro, verse, chorus, bridge)
- Melodic development (sequences, variations)
- Harmonic extensions (7ths, 9ths, 11ths, 13ths)

## ⚙️ Technical Details

**Technologies:**
- TypeScript for type safety
- React for UI
- @tonejs/midi for MIDI handling
- Tone.js for audio
- Tailwind CSS for styling

**Architecture:**
- Service-oriented design
- Workflow orchestration
- Progress callbacks
- Quality checking pipeline
- Modular, testable code

## 📈 Performance

- MIDI parsing: < 1 second
- Analysis: 2-5 seconds
- LLM processing: 5-15 seconds
- Generation: < 1 second
- **Total: 10-30 seconds**

## 🔮 What's Next?

After mastering the basics:
1. Try different creative goals
2. Experiment with batch processing
3. Compare arrangements side-by-side
4. Use element viewer for deep analysis
5. Integrate with your existing pipeline
6. Export JSON for custom processing

## 🆘 Support

- Check documentation files for detailed help
- Review troubleshooting section in Quick Start guide
- Examine integration examples for implementation patterns
- Read inline code comments for API details

## 🎉 You're Ready!

The system is production-ready and can:
- Analyze any MIDI file
- Generate professional arrangements
- Optimize for catchiness
- Provide quality feedback
- Export polished MIDI

**Start creating amazing music with AI!** 🎵✨

---

## Dependencies

- `@tonejs/midi` (^2.0.28) - MIDI parsing and generation
- `lucide-react` (^0.263.1) - UI icons
- React, TypeScript, Tailwind CSS (existing)

## License

[Your License Here]

## Credits

Built for AI Studio MLBANK
Combines algorithmic analysis with AI creativity
Based on proven music theory principles
