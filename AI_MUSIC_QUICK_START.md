# Quick Start Guide: AI Music Discovery & Generation

## 🚀 Installation (2 minutes)

### Step 1: Install Dependencies
```bash
npm install
```

This installs:
- `@tonejs/midi` - MIDI parsing and generation
- `lucide-react` - Icon components
- All existing dependencies

### Step 2: Set Up LLM (Choose One)

#### Option A: LM Studio (Recommended)
1. Download LM Studio from https://lmstudio.ai/
2. Download ChatMusician model (best for music)
3. Start local server (defaults to `http://localhost:1234`)

#### Option B: Ollama
1. Install Ollama from https://ollama.ai/
2. Run: `ollama pull llama2`
3. Start server (defaults to `http://localhost:11434`)

### Step 3: Test the System
```bash
npm run dev
```

Then navigate to the AI Music Discovery card in your application.

## 📖 Basic Usage

### 1. Upload MIDI File
- Click "Upload MIDI File"
- Select a `.mid` or `.midi` file from your computer
- File should contain at least one melodic or harmonic track

### 2. Configure Options
- **Creative Goal**: Choose the vibe you want
  - Catchy: Maximum hook potential, memorable
  - Emotional: Moving, expressive, dynamic arcs
  - Energetic: High energy, driving rhythm
  - Chill: Relaxed, ambient, smooth
  - Aggressive: Intense, powerful, dark
  
- **BPM**: Set target tempo (60-200, default: 120)
- **Duration**: Set arrangement length in bars (8-128, default: 32)
- **Optimize for Catchiness**: Leave checked (recommended)

### 3. Generate
- Click "Generate" button
- Watch progress as system:
  1. Scans MIDI file (10%)
  2. Analyzes elements (25-35%)
  3. AI creates arrangement (45-60%)
  4. Optimizes for catchiness (75%)
  5. Generates MIDI (90%)
  6. Quality checks (100%)

### 4. Review Results

#### Discovered Elements
- See ranked musical elements found in your file
- View scores for hook potential, catchiness, etc.
- Each element shows key, BPM, emotional quality

#### Catchiness Analysis
- 4 key scores: Repetition, Surprise, Memorability, Rhythm
- Overall catchiness percentage
- Higher = more catchy!

#### Quality Check
- Green checkmark = passed all quality checks
- Yellow warning = has suggestions for improvement
- Review suggestions to understand what could be better

### 5. Download MIDI
- Click download button to save generated MIDI
- Import into your DAW (Ableton, FL Studio, Logic, etc.)
- Use as-is or customize further

## 🎨 Example Workflows

### Workflow 1: Create a Catchy Hook
```
1. Upload: Simple 8-bar melody MIDI
2. Goal: Catchy
3. BPM: 120
4. Duration: 32 bars
5. Generate
Result: Full arrangement with intro, verse, drop, outro
```

### Workflow 2: Make Emotional Ballad
```
1. Upload: Chord progression MIDI
2. Goal: Emotional
3. BPM: 75
4. Duration: 48 bars
5. Generate
Result: Expressive arrangement with dynamic arcs
```

### Workflow 3: High-Energy Dance Track
```
1. Upload: Bass line MIDI
2. Goal: Energetic
3. BPM: 140
4. Duration: 64 bars
5. Generate
Result: Driving beat with tension builds
```

## 🔧 Programmatic Usage

### Basic Generation
```typescript
import { MusicGenerationWorkflow } from './services/musicGenerationWorkflow';

// Read MIDI file
const fileBuffer = await fetch('/path/to/file.mid')
  .then(r => r.arrayBuffer());

// Create workflow
const workflow = new MusicGenerationWorkflow((progress) => {
  console.log(`${progress.message} (${progress.progress}%)`);
});

// Generate
const result = await workflow.execute(fileBuffer, {
  userGoal: 'catchy',
  targetBPM: 120,
  targetDuration: 32,
  optimizeForCatchiness: true,
});

// Use results
console.log('Elements:', result.discoveredElements.length);
console.log('Catchiness:', result.catchinessScores.overallCatchiness);
```

### Regenerate with Different Settings
```typescript
// Try different goal
const result2 = await workflow.regenerate(result, {
  userGoal: 'energetic',
});

// Compare results
console.log('Catchy score:', result.catchinessScores.overallCatchiness);
console.log('Energetic score:', result2.catchinessScores.overallCatchiness);
```

### Export Results
```typescript
import { musicExportService } from './services/musicGenerationWorkflow';

// Export MIDI
musicExportService.exportMIDI(result.midi, 'my-song.mid');

// Export arrangement as JSON
musicExportService.exportArrangementJSON(
  result.arrangement,
  'arrangement.json'
);

// Export discovered elements
musicExportService.exportElementsJSON(
  result.discoveredElements,
  'elements.json'
);
```

## 📊 Understanding Scores

### Hook Potential (1-10)
What it means:
- **9-10**: Radio-ready hook, instant earworm
- **7-8**: Strong potential, very catchy
- **5-6**: Good foundation, refinement needed
- **3-4**: Weak, major changes needed

### Catchiness (0-100)
Based on:
- Repetition patterns (optimal: 2-4 times)
- Memorable motifs
- Phrase length (4-8 bars)
- Variation technique

### Emotional Arc (0-100)
Measures:
- Build and release patterns
- Velocity trajectory
- Pitch contour
- Dynamic shaping

### Dynamic Range (0-100)
Evaluates:
- Velocity spread (0.3-0.6 is optimal)
- Expression level
- Contrast between sections

## 🎯 Tips for Best Results

### Input MIDI Quality
✅ **Good**: 
- Clear melodic lines
- Proper timing (quantized or intentionally humanized)
- Velocity variation
- Multiple tracks

❌ **Poor**:
- Random notes
- No velocity data
- Single-track drum machine patterns
- Overly quantized (no feel)

### Creative Goals Guide
- **Catchy**: Pop, EDM, commercial music
- **Emotional**: Ballads, soundtracks, ambient
- **Energetic**: Dance, workout, gaming
- **Chill**: Lo-fi, study music, background
- **Aggressive**: Rock, metal, trap

### BPM Selection
- 60-80: Ballads, slow jams
- 80-100: Hip-hop, R&B, chill
- 100-120: Pop, house, most genres
- 120-140: Dance, trance, energetic pop
- 140-180: Drum & bass, hardcore, speed

### Duration Planning
- 8-16 bars: Short loop, intro/outro
- 16-32 bars: Single section (verse/chorus)
- 32-64 bars: Full song structure
- 64-128 bars: Extended mix, full production

## 🐛 Troubleshooting

### "No musical elements discovered"
- MIDI file might be empty or corrupted
- Try a different MIDI file
- Ensure file has actual note data (not just CC)

### "LLM API error"
- Check if LM Studio/Ollama is running
- Verify API URL is correct
- Try restarting the LLM server

### "Generation failed"
- Check browser console for errors
- Ensure MIDI file is valid
- Try with simpler input file first

### Low catchiness scores
- Normal! Not all input has high hook potential
- Try regenerating with different goal
- Use "Optimize for catchiness" option
- Consider uploading different source material

### Slow generation
- Normal: 10-30 seconds for full workflow
- LLM processing takes longest (5-15s)
- Faster hardware = faster generation
- Consider using cloud-based LLM for speed

## 📱 Browser Compatibility

✅ Supported:
- Chrome 90+
- Edge 90+
- Safari 14+
- Firefox 88+

❌ Not supported:
- Internet Explorer (any version)
- Mobile browsers (limited)

## 🔐 Privacy & Data

- All processing happens locally (MIDI files never uploaded)
- LLM calls go to your local server only
- No data stored or transmitted
- 100% private and secure

## 📚 Next Steps

After mastering the basics:
1. Experiment with different creative goals
2. Try batch processing multiple files
3. Compare arrangements side-by-side
4. Use element viewer for detailed analysis
5. Integrate with your existing workflow
6. Explore programmatic API

## 💡 Pro Tips

1. **Layer results**: Generate multiple times, combine best parts
2. **Start simple**: Upload simple melodies first, complex later
3. **Use quality check**: Always review suggestions
4. **Iterate**: Regenerate until you find the perfect vibe
5. **Export JSON**: Save arrangements for future reference
6. **Learn patterns**: Study high-scoring elements to improve input

## 🎓 Learning Resources

- See `AI_MUSIC_DISCOVERY_SYSTEM.md` for full documentation
- Review service files for API details
- Check component code for UI integration examples
- Experiment with different input styles

## 🆘 Getting Help

If you encounter issues:
1. Check console for error messages
2. Review this guide's troubleshooting section
3. Verify all dependencies installed correctly
4. Ensure LLM server is running
5. Try with example MIDI files first

## 🎉 You're Ready!

You now have a powerful AI music generation system. Start creating!

Quick checklist:
- ✅ Dependencies installed
- ✅ LLM server running
- ✅ Dev server started
- ✅ MIDI file ready
- 🎵 Ready to generate!

Happy music making! 🎵✨
