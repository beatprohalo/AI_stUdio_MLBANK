# 🧪 Testing Guide - Pattern Learning System

## Quick Verification Steps

### 1. Test MIDI Upload & Analysis

1. **Upload a quality MIDI file** (preferably with melody and chords)

2. **Check Console Output:**
```
📊 MIDI Analysis Results:
  - Chord Progression: C → Am → F → G
  - Melody Notes: 48 notes
  - Melodic Intervals: 2, -1, 3, -2, 5, -3, 4, 1, -2, 4...
  - Rhythmic Pattern: 0.5, 0.25, 0.5, 1, 0.5, 0.5, 0.25, 0.75...
  - Note Range: 60-84
  - Avg Notes/Bar: 12.0
```

3. **Verify Data Storage:**
   - Open DevTools → Console
   - Type: `localStorage.getItem('aiMusicStudioMelodicIntervals')`
   - Should return an array of numbers (e.g., `"[2,-1,3,-2,5,...]"`)

4. **Check UI Display:**
   - Analysis card should show chord progression (e.g., "C → Am → F → G")
   - Should display key, BPM, genre, mood
   - Success message: "MIDI file analyzed! Learned X melodic patterns."

### 2. Test Pattern-Based Generation

1. **Generate a new track** (after uploading MIDI)

2. **Check Console for Learning:**
```
🎓 LOADED 87 learned intervals from localStorage!
✅ Using 87 LEARNED melodic intervals from uploaded MIDI files
📊 Sample intervals: 2, -1, 3, -2, 5, -3, 4, 1, ...
🎵 Generating melody with LEARNED patterns: 96 notes (12 per bar)
  🎓 Using 87 learned intervals from uploaded MIDI
  🥁 Using 32 learned rhythm values from uploaded MIDI
```

3. **Verify Melody Quality:**
   - Download generated MIDI
   - Open in DAW or MIDI editor
   - Melody should have coherent intervals matching uploaded file
   - Note density should match uploaded file pattern

### 3. Test Feedback Learning

1. **Like a Generated Track:**

**Console Output:**
```
✅ User LIKED this pattern - learning from it!
🎓 Learning from MIDI pattern (like)...
  📊 Extracted 45 melodic intervals: [2, -1, 3, ...]
  🥁 Extracted 45 rhythm values: [0.5, 0.25, ...]
  ✅ Stored 45 liked intervals, note density: 11.2/bar
  💾 Persisted patterns to localStorage for future generations
```

**Verify:**
- Check localStorage - interval count should increase
- Generate another track - should use newly learned patterns

2. **Dislike a Generated Track:**

**Console Output:**
```
❌ User DISLIKED this pattern - avoiding it!
🎓 Learning from MIDI pattern (dislike)...
  🗑️ Removed disliked patterns from memory
```

**Verify:**
- Bad intervals removed from database
- Future generations avoid those patterns

### 4. Test Cross-Session Persistence

1. **Upload MIDI and generate tracks**
2. **Refresh the page** (F5)
3. **Generate a new track WITHOUT uploading again**

**Expected:**
```
🎓 LOADED X learned intervals from localStorage!
✅ Using learned patterns from previous session
```

**Verify:**
- Patterns persist across page loads
- No need to re-upload MIDI files
- localStorage maintains pattern database

### 5. Test Multiple MIDI Uploads

1. **Upload 3 different MIDI files sequentially**

**Expected Console:**
```
🎓 Learned 87 melodic intervals from Song1.mid
🎓 Learned 64 melodic intervals from Song2.mid
🎓 Learned 103 melodic intervals from Song3.mid
```

2. **Generate track:**
```
✅ Using 254 LEARNED melodic intervals from uploaded MIDI files
```

**Verify:**
- Patterns accumulate from multiple files
- Generation uses combined knowledge
- Maximum 200 intervals stored (auto-trimmed)

## Common Issues & Solutions

### Issue: Console shows "No learned patterns available"

**Solutions:**
1. Check if MIDI file was analyzed:
   - Look for "📊 MIDI Analysis Results" in console
   - Verify file has `.mid` or `.midi` extension

2. Check localStorage:
   ```javascript
   localStorage.getItem('aiMusicStudioMelodicIntervals')
   ```
   - Should return array of numbers
   - If null, patterns weren't stored

3. Upload a different MIDI file:
   - Some MIDI files may not have detectable melodies
   - Try a file with clear melodic lines

### Issue: Generated melody still sounds random

**Possible Causes:**
1. **Uploaded MIDI had few notes** → Learn more patterns
2. **Complexity set too high** → Try lower complexity (0.3-0.5)
3. **Different generation mode** → Check which service is being used

**Solutions:**
1. Upload multiple high-quality MIDI files
2. Like good generations to reinforce patterns
3. Check console for "Using LEARNED patterns" message

### Issue: Chord progression not displaying

**Check:**
1. Console shows "Chord Progression:" line
2. If "None detected":
   - MIDI file might not have chords (melody-only)
   - Try uploading a MIDI with chord tracks

## Expected Performance

### Good MIDI Upload:
- ✅ 50-200 melodic intervals extracted
- ✅ 30-100 rhythm values extracted
- ✅ Chord progression detected (3-8 chords)
- ✅ Note range captured (e.g., 48-84)

### Good Generation:
- ✅ Console shows "Using LEARNED patterns"
- ✅ Melody has similar intervals to uploaded files
- ✅ Note density matches uploaded files
- ✅ Rhythms are coherent, not random

### Learning Over Time:
- ✅ First generation: Basic patterns
- ✅ After 3 uploads: Noticeable improvement
- ✅ After 5+ likes: High-quality, consistent output

## Debug Commands

**Check stored patterns:**
```javascript
// Melodic intervals
JSON.parse(localStorage.getItem('aiMusicStudioMelodicIntervals'))

// Rhythmic patterns
JSON.parse(localStorage.getItem('aiMusicStudioRhythmicPatterns'))

// Note range
JSON.parse(localStorage.getItem('aiMusicStudioNoteRange'))

// Note density
JSON.parse(localStorage.getItem('aiMusicStudioNoteDensity'))
```

**Clear all learned patterns:**
```javascript
localStorage.removeItem('aiMusicStudioMelodicIntervals');
localStorage.removeItem('aiMusicStudioRhythmicPatterns');
localStorage.removeItem('aiMusicStudioNoteRange');
localStorage.removeItem('aiMusicStudioNoteDensity');
```

**Check pattern count:**
```javascript
const intervals = JSON.parse(localStorage.getItem('aiMusicStudioMelodicIntervals'));
console.log(`Learned ${intervals.length} intervals`);
```

## Success Criteria

✅ **System Working Correctly If:**

1. Uploading MIDI extracts patterns (check console logs)
2. localStorage contains pattern data
3. Generation console shows "Using LEARNED patterns"
4. Generated MIDI has similar melodic feel to uploaded files
5. Liking/disliking tracks updates pattern database
6. Patterns persist after page refresh

🎯 **Quality Metrics:**
- Melodic coherence: 8/10 or higher
- Rhythmic consistency: 9/10
- Pattern recognition: Uses uploaded intervals
- Learning effectiveness: Improves with feedback

## Quick Test Script

Run this in browser console after uploading MIDI:

```javascript
// Verify pattern learning
const intervals = JSON.parse(localStorage.getItem('aiMusicStudioMelodicIntervals'));
const rhythms = JSON.parse(localStorage.getItem('aiMusicStudioRhythmicPatterns'));
const range = JSON.parse(localStorage.getItem('aiMusicStudioNoteRange'));
const density = JSON.parse(localStorage.getItem('aiMusicStudioNoteDensity'));

console.log('🎓 Pattern Learning Status:');
console.log(`✅ Melodic Intervals: ${intervals?.length || 0}`);
console.log(`✅ Rhythmic Patterns: ${rhythms?.length || 0}`);
console.log(`✅ Note Range: ${range?.min}-${range?.max || 'N/A'}`);
console.log(`✅ Note Density: ${density?.toFixed(1) || 'N/A'} notes/bar`);

if (intervals?.length > 20) {
  console.log('✅ System has learned enough patterns!');
} else {
  console.log('⚠️ Upload more MIDI files to improve quality');
}
```
