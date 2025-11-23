import type { MidiGenerationResult, ApiConfig, LearnedPreferences, AnalysisResult, UserPreferences } from '../types';
import type { ProducerControls } from './producerControlsMapper';
import { mapUserPreferencesToProducerControls, logProducerControls } from './producerControlsMapper';

// Professional MIDI pattern templates based on real music analysis
export const PROFESSIONAL_PATTERNS = {
  // Melodic patterns with proper phrasing
  melodic: {
    jazz: [
      "Create a sophisticated jazz melody with bebop scales, chromatic approach tones, and syncopated rhythms",
      "Use call-and-response phrasing with 2-bar question and 2-bar answer patterns",
      "Include blue notes, grace notes, and jazz articulation (scoops, falls, vibrato)",
      "Apply swing feel with off-beat accents and anticipatory notes"
    ],
    classical: [
      "Develop a classical melody with clear phrase structure (antecedent-consequent)",
      "Use sequence patterns, imitation, and motivic development",
      "Include ornamentation: trills, mordents, appoggiaturas, and turns",
      "Apply proper classical articulation: legato, staccato, tenuto, and dynamic shaping"
    ],
    rock: [
      "Create a rock melody with pentatonic and blues scales",
      "Use power chord progressions with distortion-friendly intervals",
      "Include guitar-style bends, slides, and hammer-ons",
      "Apply aggressive articulation with strong downbeats and syncopation"
    ],
    electronic: [
      "Design an electronic melody with arpeggiated patterns and filter sweeps",
      "Use step-sequencer style quantization with occasional humanization",
      "Include sidechain compression effects and velocity automation",
      "Apply electronic articulation: staccato, portamento, and filter modulation"
    ]
  },

  // Bass patterns with professional groove
  bass: {
    walking: [
      "Create a walking bass line with stepwise motion and occasional leaps",
      "Use chord tones on strong beats and passing tones on weak beats",
      "Include chromatic approach notes and neighbor tones",
      "Apply swing feel with slight anticipation of beat 1"
    ],
    funk: [
      "Design a funk bass line with syncopated rhythms and ghost notes",
      "Use octave jumps, slides, and percussive techniques",
      "Include 16th-note patterns with emphasis on the 'and' of beats",
      "Apply slap bass techniques and muted notes"
    ],
    rock: [
      "Create a rock bass line with power chord roots and fifths",
      "Use palm-muted notes and aggressive attack",
      "Include driving eighth-note patterns with occasional fills",
      "Apply distortion-friendly intervals and strong downbeats"
    ],
    electronic: [
      "Design an electronic bass with sub-bass frequencies and sidechain",
      "Use step-sequencer quantization with occasional humanization",
      "Include filter sweeps and automation curves",
      "Apply electronic articulation with precise timing"
    ]
  },

  // Chord progressions with voice leading
  harmony: {
    jazz: [
      "Use ii-V-I progressions with extensions (9ths, 11ths, 13ths)",
      "Include secondary dominants and tritone substitutions",
      "Apply voice leading with contrary motion and smooth transitions",
      "Use altered dominants and modal interchange"
    ],
    classical: [
      "Create functional harmony with proper cadences (authentic, plagal, deceptive)",
      "Use secondary dominants and borrowed chords",
      "Apply voice leading with stepwise motion and contrary motion",
      "Include suspensions, retardations, and anticipations"
    ],
    pop: [
      "Use common pop progressions: I-V-vi-IV, vi-IV-I-V",
      "Include inversions to create smooth bass lines",
      "Apply voice leading with minimal movement between chords",
      "Use extended chords sparingly for color"
    ],
    electronic: [
      "Create electronic harmony with stacked fifths and fourths",
      "Use parallel chord movement and filter sweeps",
      "Include sidechain compression and automation",
      "Apply electronic voicings with wide spacing"
    ]
  },

  // Drum patterns with professional feel
  drums: {
    jazz: [
      "Use jazz drum patterns with ride cymbal, hi-hat, and brushes",
      "Include ghost notes on snare and bass drum",
      "Apply swing feel with triplet subdivisions",
      "Use dynamic variation and subtle fills"
    ],
    rock: [
      "Create rock drum patterns with strong backbeat on snare",
      "Use crash cymbals on downbeats and hi-hat on off-beats",
      "Include tom fills and drum rolls",
      "Apply consistent velocity with occasional accents"
    ],
    electronic: [
      "Design electronic drum patterns with 4/4 kick and snare",
      "Use programmed hi-hat patterns with velocity variation",
      "Include electronic percussion and synthetic sounds",
      "Apply sidechain compression and automation"
    ],
    funk: [
      "Create funk drum patterns with syncopated snare hits",
      "Use ghost notes and rim shots for texture",
      "Include open hi-hat on off-beats and closed on downbeats",
      "Apply dynamic variation and subtle fills"
    ]
  }
};

// Optimized professional MIDI generation - simplified for speed
export const generateProfessionalMidi = async (
  prompt: string, 
  config: ApiConfig, 
  bpm?: number, 
  preferences?: LearnedPreferences,
  analysisResult?: AnalysisResult,
  userControls?: ProducerControls,
  userPreferences?: UserPreferences // NEW: Full producer mode preferences
): Promise<MidiGenerationResult> => {
  
  // PRODUCER MODE: Convert UserPreferences to ProducerControls if provided
  let controls: ProducerControls;
  if (userPreferences) {
    controls = mapUserPreferencesToProducerControls(userPreferences);
    console.log('🎛️ PRODUCER MODE ACTIVE - Mapped UserPreferences to ProducerControls');
    logProducerControls(controls);
  } else if (userControls) {
    controls = userControls;
    console.log('🎛️ Using provided ProducerControls');
    logProducerControls(controls);
  } else {
    // Legacy fallback
    controls = {
      chordsPerBar: 1,
      harmonyComplexity: 0.5,
      grooveIntensity: 0.6,
      melodicRange: 0.7
    } as ProducerControls;
    console.log('🎛️ Using legacy default controls');
  }
  
  console.log('🎼 Professional MIDI Service Called');
  console.log('   Config:', { endpoint: config.endpoint, hasApiKey: !!config.apiKey });
  
  // Quick style analysis
  const styleAnalysis = analyzePromptStyle(prompt);
  
  // BUILD PROMPT WITH PRODUCER CONTROLS EMBEDDED
  let fullPrompt = `You are a professional composer. Create high-quality music.

CRITICAL REQUIREMENTS - MINIMUM FILE SIZE 9KB:
- Generate AT LEAST 8 bars (16-32 seconds) with realistic patterns
- Include melody, bass, chords, and drums
- MINIMUM 50-100 NOTES PER TRACK (200+ total notes required)
- Melody: 60-100+ notes with varied rhythms and phrases
- Bass: 50-80+ notes with groove patterns and fills
- Chords: 40-80+ notes with voicings and inversions
- Drums: 100-200+ notes (kick, snare, hi-hat, cymbals, fills)
- Use proper voice leading and phrasing
- Apply velocity 40-120 for expression
- Small compositions will be rejected - generate FULL tracks!

PRODUCER CONTROLS (MUST FOLLOW EXACTLY):
🎹 HARMONIC PARAMETERS:
- Chords per bar: ${controls.chordsPerBar.toFixed(1)} (change frequency)
- Harmony complexity: ${(controls.harmonyComplexity * 100).toFixed(0)}% (triads→jazz chords)
- Voicing spread: ${(controls.voicingSpread * 100).toFixed(0)}% (compact→wide spread)
- Modal interchange: ${(controls.modalInterchange * 100).toFixed(0)}% (borrowed chords)
- Chromaticism: ${(controls.chromaticDensity * 100).toFixed(0)}% (chromatic passing tones)

🎵 MELODIC PARAMETERS:
- Range: ${controls.melodicRange.toFixed(1)} octaves
- Density: ${(controls.melodicDensity * 100).toFixed(0)}% (note placement)
- Syncopation: ${(controls.rhythmicSyncopation * 100).toFixed(0)}% (off-beat emphasis)
- Ornamentation: ${(controls.ornamentationLevel * 100).toFixed(0)}% (trills, grace notes)
- Motif development: ${(controls.motifDevelopment * 100).toFixed(0)}% (thematic vs free)

🎸 BASS PARAMETERS:
- Movement: ${(controls.bassMovement * 100).toFixed(0)}% (static→walking)
- Range: ${controls.bassRange.toFixed(1)} octaves
- Rhythmic activity: ${(controls.bassRhythmicActivity * 100).toFixed(0)}% (whole notes→16ths)

🥁 RHYTHM PARAMETERS:
- Groove intensity: ${(controls.grooveIntensity * 100).toFixed(0)}% (straight→complex)
- Drum density: ${(controls.drumDensity * 100).toFixed(0)}% (minimal→busy)
- Swing amount: ${(controls.swingAmount * 100).toFixed(0)}% (straight→swing)

🎚️ DYNAMICS PARAMETERS:
- Velocity range: ${(controls.velocityRange * 100).toFixed(0)}% (flat→extreme dynamics)
- Accent strength: ${(controls.accentStrength * 100).toFixed(0)}% (subtle→strong)
- Micro-timing: ${(controls.microTimingAmount * 100).toFixed(0)}% (quantized→human)

STYLE:`;

  // Add simplified style-specific requirements
  if (styleAnalysis.isJazz) fullPrompt += ` Jazz: swing feel, extended chords, improvisation.`;
  if (styleAnalysis.isClassical) fullPrompt += ` Classical: proper form, voice leading, ornamentation.`;
  if (styleAnalysis.isRock) fullPrompt += ` Rock: power chords, driving rhythm, guitar techniques.`;
  if (styleAnalysis.isElectronic) fullPrompt += ` Electronic: arpeggios, quantization, synth textures.`;

  fullPrompt += `\n\nPrompt: "${prompt}"`;

  if (bpm) fullPrompt += ` | BPM: ${bpm}`;

  if (preferences) {
    const topStyle = getTopPreference(preferences.style);
    const topMood = getTopPreference(preferences.mood);
    const topKey = getTopPreference(preferences.key);
    
    const prefs = [];
    if (topStyle) prefs.push(`Style: ${topStyle}`);
    if (topMood) prefs.push(`Mood: ${topMood}`);
    if (topKey) prefs.push(`Key: ${topKey}`);

    if (prefs.length > 0) fullPrompt += `\nPreferences: ${prefs.join(', ')}`;
  }

  fullPrompt += `\n\nProvide JSON with description, BPM, and tracks array (melody, bass, chords, drums).`;

  let result: MidiGenerationResult;
  
  // 🔍 COMPREHENSIVE LLM DETECTION - Check all possible configuration methods
  console.log('   🔍 FULL API CONFIG RECEIVED:');
  console.log('      ', JSON.stringify(config, null, 2));
  
  // Check for local LLM via endpoint URL patterns
  const hasLocalLLMEndpoint = config.endpoint && config.endpoint !== 'google' && 
                             (config.endpoint.includes('localhost') || 
                              config.endpoint.includes('127.0.0.1') || 
                              config.endpoint.includes('192.168') ||
                              config.endpoint.includes('http://') ||
                              config.endpoint.includes('https://'));
  
  // Check for local LLM via provider field
  const hasLocalLLMProvider = config.provider && 
                             (config.provider === 'lm-studio' || 
                              config.provider === 'local-ollama' ||
                              config.provider === 'local-gemma' ||
                              config.provider === 'local-llama' ||
                              config.provider.toString().includes('local'));
  
  const hasLocalLLM = hasLocalLLMEndpoint || hasLocalLLMProvider;
  const hasGoogleAPI = config.apiKey && config.apiKey.length > 10 && config.endpoint === 'google';
  const shouldUseLLM = hasLocalLLM || hasGoogleAPI;
  
  console.log('   🔍 LLM Configuration Analysis:');
  console.log('      Endpoint:', config.endpoint);
  console.log('      Provider:', config.provider);
  console.log('      Model Name:', config.modelName);
  console.log('      Has API Key:', !!config.apiKey);
  console.log('      Has Local LLM (endpoint check):', hasLocalLLMEndpoint);
  console.log('      Has Local LLM (provider check):', hasLocalLLMProvider);
  console.log('      Has Local LLM (combined):', hasLocalLLM);
  console.log('      Has Google API:', hasGoogleAPI);
  console.log('      Should Use LLM:', shouldUseLLM);
  console.log('      -----------');
  
  if (shouldUseLLM) {
    console.log('   🤖 CALLING LLM FOR MUSIC GENERATION...');
    console.log('   📝 Sending prompt to LLM...');
    
    try {
      // Import the LocalLLMService for local models
      if (hasLocalLLM) {
        const { LocalLLMService } = await import('./localLLMService');
        
        // Detect provider
        const isLMStudio = config.endpoint.includes('1234') || config.endpoint.includes('lmstudio');
        const llmConfig = {
          ...config,
          provider: isLMStudio ? 'lm-studio' : 'local-ollama'
        } as any;
        
        console.log('   🔧 Local LLM Config:', { 
          endpoint: llmConfig.endpoint, 
          provider: llmConfig.provider,
          model: llmConfig.modelName 
        });
        
        const localService = new LocalLLMService(llmConfig);
        
        // Create system prompt for music generation with professional MIDI principles
        const systemPrompt = `You are a professional music composer and MIDI programmer. Generate ONLY valid JSON representing actual MIDI music data with PROFESSIONAL quality.

# PROFESSIONAL MIDI COMPOSITION PRINCIPLES

## Chord Progressions (track: "Chords" or "Piano Chords"):
- Notes within chords have SUBTLE timing variations (5-15ms apart) - not perfectly aligned
- Velocities VARY within each chord: melody note strongest (80-100), inner voices lower (60-75)
- Use chord inversions and voicings spread across octaves - NOT just stacked root position triads
- Note durations vary within chords - some hold longer than others
- Include seventh chords, extensions (9ths, 11ths, 13ths), suspensions for color
- Voice leading is SMOOTH - notes move by smallest intervals between chords

## Bass Lines (track: "Bass" or "Bass Line"):
- Strong velocity on downbeats (90-110), lighter on passing notes (50-70)
- Groove-oriented timing - slightly off-grid for feel
- Mix of note lengths: quarter notes, eighth notes, RESTS for breathing
- Octave jumps and passing tones connect chord tones
- Ghost notes (velocity 20-40) add groove and texture
- Syncopation - notes hit off the strict grid
- Root notes on chord changes, melodic movement between

## Melody (track: "Melody" or "Lead"):
- WIDE velocity range (40-127) for dynamic contour
- Expressive timing - rushing into climactic notes, laying back on resolutions
- Note lengths vary dramatically - short staccato mixed with long sustained
- RESTS and space are intentional - silence is musical
- Peak velocity (100-127) on climactic notes and phrase high points
- Softer (40-60) on approach and release (crescendo/diminuendo)
- Grace notes, trills appear as quick, light velocity notes (30-50)

## Drums (track: "Drums"):
- Kick: strong downbeats (100-120), lighter ghost kicks (40-60)
- Snare: backbeat emphasis (90-110), ghost snares (30-50) between
- Hi-hat: varying velocities (closed: 60-80, open: 70-90), subtle timing shifts
- Human-like groove with slight timing variations (±10-30ms)

## CRITICAL REQUIREMENTS - MINIMUM FILE SIZE 9KB:
1. **MINIMUM 50-100+ NOTES PER TRACK** - This is NOT optional! Small files will be rejected!
2. Generate music for AT LEAST 8 BARS (16-32 seconds at typical BPM)
3. Each note MUST have: note (21-108), velocity (20-127), time (0.0-32.0), duration (0.1-4.0)
4. Timing is ORGANIC - vary note start times by ±0.01-0.05 seconds from grid
5. Velocities create CURVES - rise and fall with musical phrases
6. Note durations are EXPRESSIVE - vary for articulation
7. Include RESTS - don't fill every moment with sound
8. Create LAYERED COMPLEXITY - different rhythmic divisions happening simultaneously
9. **TOTAL COMPOSITION MUST HAVE 200+ NOTES MINIMUM** across all tracks

## Visual Test (what your MIDI should look like):
- Piano roll looks "messy" not grid-locked
- Velocity lanes show a landscape, not flat line
- Multiple articulation types visible (short, long, overlapping)
- Space exists - the composition breathes

Return ONLY valid JSON with this structure:
{
  "description": "string",
  "bpm": number,
  "tracks": [
    {
      "trackName": "Melody" | "Bass" | "Chords" | "Drums",
      "notes": [
        {"note": 60, "velocity": 85, "time": 0.0, "duration": 0.5},
        {"note": 64, "velocity": 78, "time": 0.52, "duration": 0.45},
        ...
      ]
    }
  ]
}

NO explanations. NO markdown. NO schema definitions. ONLY the JSON music data.`;

        const responseText = await localService.generateResponse(fullPrompt, systemPrompt);
        
        // Clean and parse response
        let cleanResponse = responseText.trim();
        cleanResponse = cleanResponse.replace(/```json\s*/g, '').replace(/```\s*/g, '');
        
        const firstBrace = cleanResponse.indexOf('{');
        const lastBrace = cleanResponse.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1) {
          const jsonString = cleanResponse.substring(firstBrace, lastBrace + 1);
          result = JSON.parse(jsonString);
          
          const totalNotes = result.tracks.reduce((sum, t) => sum + t.notes.length, 0);
          
          console.log('   ✅ LLM Generation successful!');
          console.log('   📊 Result:', {
            tracks: result.tracks.length,
            totalNotes: totalNotes,
            breakdown: result.tracks.map(t => `${t.trackName}: ${t.notes.length} notes`)
          });
          
          // VALIDATE MINIMUM NOTE COUNT - reject tiny compositions
          if (totalNotes < 100) {
            console.warn(`   ⚠️ LLM generated too few notes (${totalNotes} < 100 minimum)`);
            console.warn('   🔄 Falling back to algorithmic generation for proper length...');
            throw new Error(`Insufficient notes: ${totalNotes} (need 100+)`);
          }
          
          return result;
        } else {
          throw new Error('No valid JSON found in LLM response');
        }
      } else if (hasGoogleAPI) {
        // Use Google Gemini API
        const { generateMidiWithLLM } = await import('./geminiService');
        console.log('   🌐 Using Google Gemini API...');
        
        result = await generateMidiWithLLM(fullPrompt, config, bpm, preferences);
        
        console.log('   ✅ Google Gemini generation successful!');
        console.log('   📊 Result:', {
          tracks: result.tracks.length,
          totalNotes: result.tracks.reduce((sum, t) => sum + t.notes.length, 0)
        });
        
        return result;
      }
    } catch (error) {
      console.error('   ❌ LLM generation failed:', error);
      console.log('   ⚠️  Falling back to algorithmic generation...');
      // Continue to fallback below
    }
  } else {
    console.log('   ⚠️  No LLM configured - using algorithmic generation');
    console.log('   💡 To use AI: Configure LM Studio (port 1234) or add Google API key');
  }
  
  // Fallback to algorithmic generation
  console.log('   🎵 Using PROFESSIONAL ALGORITHMIC GENERATION...');
  console.log('   🎛️ User Controls:', controls);
  
  const { generateProfessionalFallback } = await import('./geminiService');
  
  // Extract musical parameters from prompt
  const variation = styleAnalysis.isJazz || styleAnalysis.isClassical ? 0.7 : 0.5;
  
  result = await generateProfessionalFallback(
    prompt,
    bpm || 120,
    preferences,
    variation,
    controls
  );
  
  console.log('   ✅ Algorithmic generation complete:', {
    tracks: result.tracks.length,
    totalNotes: result.tracks.reduce((sum, t) => sum + t.notes.length, 0),
    breakdown: result.tracks.map(t => `${t.trackName}: ${t.notes.length} notes`)
  });
  
  return result;
};

// Analyze prompt to determine musical style
function analyzePromptStyle(prompt: string): {
  isJazz: boolean;
  isClassical: boolean;
  isRock: boolean;
  isElectronic: boolean;
} {
  const lowerPrompt = prompt.toLowerCase();
  
  const jazzKeywords = ['jazz', 'swing', 'bebop', 'blues', 'improvisation', 'saxophone', 'trumpet', 'walking bass'];
  const classicalKeywords = ['classical', 'orchestral', 'symphony', 'chamber', 'baroque', 'romantic', 'violin', 'piano'];
  const rockKeywords = ['rock', 'metal', 'punk', 'guitar', 'distortion', 'power chord', 'riff', 'solo'];
  const electronicKeywords = ['electronic', 'synth', 'techno', 'house', 'ambient', 'digital', 'sequencer', 'arpeggio'];
  
  return {
    isJazz: jazzKeywords.some(keyword => lowerPrompt.includes(keyword)),
    isClassical: classicalKeywords.some(keyword => lowerPrompt.includes(keyword)),
    isRock: rockKeywords.some(keyword => lowerPrompt.includes(keyword)),
    isElectronic: electronicKeywords.some(keyword => lowerPrompt.includes(keyword))
  };
}

// Determine complexity level based on preferences and analysis
function determineComplexityLevel(preferences?: LearnedPreferences, analysisResult?: AnalysisResult): 'simple' | 'moderate' | 'complex' | 'very-complex' {
  if (!preferences && !analysisResult) return 'moderate';
  
  // Analyze harmonic complexity from preferences
  let complexityScore = 0.5; // Default moderate
  
  if (preferences) {
    const harmonicComplexity = Object.values(preferences.harmonic_complexity || {});
    if (harmonicComplexity.length > 0) {
      complexityScore = Math.max(...harmonicComplexity);
    }
  }
  
  if (analysisResult) {
    // Analyze chord complexity
    const chordComplexity = analysisResult.chords.reduce((score, chord) => {
      if (chord.includes('maj7') || chord.includes('min7') || chord.includes('7')) score += 0.2;
      if (chord.includes('9') || chord.includes('11') || chord.includes('13')) score += 0.3;
      if (chord.includes('sus') || chord.includes('add')) score += 0.2;
      if (chord.includes('b') || chord.includes('#')) score += 0.1;
      return score;
    }, 0) / analysisResult.chords.length;
    
    complexityScore = Math.max(complexityScore, chordComplexity);
  }
  
  if (complexityScore < 0.3) return 'simple';
  if (complexityScore < 0.6) return 'moderate';
  if (complexityScore < 0.8) return 'complex';
  return 'very-complex';
}

// Get top preference from learned preferences
function getTopPreference(weights: { [key: string]: number }): string | null {
  const entries = Object.entries(weights);
  if (entries.length === 0) return null;
  return entries.sort((a, b) => b[1] - a[1])[0][0];
}

// Professional MIDI validation and enhancement
export const enhanceMidiWithProfessionalPatterns = (midiResult: MidiGenerationResult): MidiGenerationResult => {
  const enhancedTracks = midiResult.tracks.map(track => {
    const enhancedNotes = track.notes.map(note => {
      // Apply professional timing variations
      const timingVariation = (Math.random() - 0.5) * 0.02; // ±20ms
      
      // Apply professional velocity curves
      let enhancedVelocity = note.velocity;
      if (note.velocity < 60) {
        enhancedVelocity = Math.max(30, note.velocity + (Math.random() - 0.5) * 10);
      } else if (note.velocity > 100) {
        enhancedVelocity = Math.min(127, note.velocity + (Math.random() - 0.5) * 15);
      }
      
      // Apply professional duration variations
      const durationVariation = (Math.random() - 0.5) * 0.1;
      const enhancedDuration = Math.max(0.1, note.duration + durationVariation);
      
      return {
        ...note,
        time: Math.max(0, note.time + timingVariation),
        velocity: Math.round(enhancedVelocity),
        duration: enhancedDuration
      };
    });
    
    return {
      ...track,
      notes: enhancedNotes
    };
  });
  
  return {
    ...midiResult,
    tracks: enhancedTracks
  };
};
