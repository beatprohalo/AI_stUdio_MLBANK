import React, { useState, useCallback, useEffect } from 'react';
import { generateAudio } from '../services/geminiService';
import { generationRouter } from '../services/generationRouter';
import { generateFilename } from '../services/autoNamingService';
import { createMidiBlob, createJsonBlob, createCombinedBlob } from '../services/midiService';
import { workerManager } from '../services/workerManager';
import { devToolsManager } from '../services/devToolsManager';
import { memoryOptimizer } from '../services/memoryOptimizer';
import { GenerationModel, FeedbackAction } from '../types';
import type { MidiGenerationResult, AnalysisResult, LearnedPreferences, ApiConfig, AdvancedFeedbackSchema, MusicalStyleProfile, UserPreferences } from '../types';
import { LoadingSpinner, PlayIcon, DownloadIcon } from './icons';
import { mapUserPreferencesToProducerControls } from '../services/producerControlsMapper';
import FeedbackButtons from './FeedbackButtons';
import AdvancedFeedbackCard from './AdvancedFeedbackCard';
import StyleProfileCard from './StyleProfileCard';
import ControlParametersCard from './ControlParametersCard';
import ABTestingCard from './ABTestingCard';

// Audio decoding helper functions
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


interface GenerationCardProps {
  analysisResult: AnalysisResult | null;
  learningIsEnabled: boolean;
  preferences: LearnedPreferences | null;
  onFeedback: (result: MidiGenerationResult, action: FeedbackAction) => void;
  onGenerationComplete: (result: MidiGenerationResult, prompt: string) => void;
  apiConfig: ApiConfig;
}

// Helper functions for variation slider
const getVariationLabel = (variation: number): string => {
  if (variation <= 0.15) return 'Loop';
  if (variation <= 0.35) return 'Minimal';
  if (variation <= 0.6) return 'Moderate';
  if (variation <= 0.85) return 'Dynamic';
  return 'Full Song';
};

const getVariationDescription = (variation: number): string => {
  if (variation <= 0.15) return '🔁 Simple repeating loop - perfect for 8-bar patterns that stay consistent';
  if (variation <= 0.35) return '🎵 Minimal structure - subtle intro/outro with mostly consistent sections';
  if (variation <= 0.6) return '🎶 Moderate changes - clear sections with smooth, gradual transitions';
  if (variation <= 0.85) return '🎸 Dynamic arrangement - build-ups, breakdowns, and section changes';
  return '🎭 Full song structure - dramatic buildups, climaxes, bridges, and varied sections';
};

const getVariationIcon = (variation: number): string => {
  if (variation <= 0.15) return '🔁';
  if (variation <= 0.35) return '🎵';
  if (variation <= 0.6) return '🎶';
  if (variation <= 0.85) return '🎸';
  return '🎭';
};

const getVariationGuidanceText = (variation: number): string => {
  if (variation <= 0.15) {
    return 'VARIATION SETTING: Create a SIMPLE REPEATING LOOP with minimal changes. Keep patterns consistent throughout. NO dramatic section changes, NO sudden intensity shifts. This should be a cohesive, repeatable pattern suitable for looping. Perfect for beats, backing tracks, or meditation music.';
  } else if (variation <= 0.35) {
    return 'VARIATION SETTING: Use MINIMAL structure with gentle transitions. Subtle intro and outro, with a mostly consistent main section. Avoid abrupt changes. Smooth, gradual variations only. Ideal for ambient, chill, or background music.';
  } else if (variation <= 0.6) {
    return 'VARIATION SETTING: Create MODERATE structure with clear but smooth transitions between sections. Gradual buildups and changes. Some dynamic variation but NO extreme jumps. Keep the listener engaged without shocking them. Good for pop, R&B, or smooth jazz.';
  } else if (variation <= 0.85) {
    return 'VARIATION SETTING: Create DYNAMIC arrangement with distinct sections (intro, verse, chorus, bridge). Include build-ups, breakdowns, and energy shifts. Add variation in instrumentation and dynamics. Suitable for rock, EDM, or hip-hop.';
  } else {
    return 'VARIATION SETTING: Full dramatic song structure allowed. Use buildups, climaxes, breakdowns, bridges, pre-choruses, and varied sections to create a complete musical journey with dynamic changes. Maximum creativity with intro, verses, multiple choruses, bridge, breakdown, climax, and outro. Perfect for progressive rock, symphonic, or cinematic music.';
  }
};

const getInstrumentGuidanceText = (instrument: string): string => {
  if (instrument === 'auto') {
    return 'INSTRUMENT: Automatically select the most appropriate instrument based on the prompt and musical style.';
  }
  
  // Instrument-specific playing techniques and characteristics
  const instrumentGuidance: Record<string, string> = {
    'piano': 'INSTRUMENT: Acoustic Grand Piano - Use authentic piano articulation with pedaling, dynamic touch sensitivity, and proper hand technique. Include natural velocity variations and sustain pedal usage.',
    'electric-piano': 'INSTRUMENT: Electric Piano (Rhodes/Wurlitzer) - Apply vintage electric piano characteristics with bell-like tones, tremolo, and characteristic decay. Use jazz/funk articulations.',
    'organ': 'INSTRUMENT: Hammond/Church Organ - Utilize drawbar settings, Leslie speaker effect, percussive attacks, and sustained legato playing typical of gospel/jazz organ.',
    'harpsichord': 'INSTRUMENT: Harpsichord - Baroque style with crisp attacks, no dynamic variation, ornamental trills and mordents. Perfect for Renaissance/Baroque compositions.',
    'celesta': 'INSTRUMENT: Celesta - Bell-like metallic tones with gentle attack, typically used for magical or ethereal passages.',
    'accordion': 'INSTRUMENT: Accordion - Folk/traditional style with bellows dynamics, button/key combinations, and characteristic bass accompaniment patterns.',
    'acoustic-guitar': 'INSTRUMENT: Acoustic Guitar - Fingerpicking or strumming patterns with proper fret positions, open strings, harmonics, and natural resonance.',
    'electric-guitar': 'INSTRUMENT: Electric Guitar - Use bends, vibrato, slides, hammer-ons, pull-offs, and characteristic amp/pedal articulations for clean or distorted tones.',
    'bass': 'INSTRUMENT: Bass Guitar - Foundational groove with fingerstyle, slap/pop, or pick techniques. Focus on rhythm and harmonic support.',
    'violin': 'INSTRUMENT: Violin - Classical bowing techniques with vibrato, legato, staccato, pizzicato, and proper bow direction changes.',
    'viola': 'INSTRUMENT: Viola - Rich middle register with warm tone, similar bowing techniques to violin but with deeper, mellower character.',
    'cello': 'INSTRUMENT: Cello - Deep, expressive playing with rich vibrato, wide dynamic range, and proper bowing articulation.',
    'double-bass': 'INSTRUMENT: Double Bass - Pizzicato or arco (bowed) technique with strong rhythmic foundation, typical of jazz/orchestral bass.',
    'harp': 'INSTRUMENT: Harp - Glissando runs, arpeggiated patterns, and gentle plucking technique with natural harmonic resonance.',
    'banjo': 'INSTRUMENT: Banjo - Bluegrass clawhammer or three-finger picking style with bright, percussive attack and rhythmic drive.',
    'sitar': 'INSTRUMENT: Sitar - Indian Classical style with slides (meend), ornamental grace notes (gamak), and sympathetic string resonance.',
    'trumpet': 'INSTRUMENT: Trumpet - Bright, brilliant tone with proper breath articulation, tonguing, vibrato, and occasional muted effects.',
    'trombone': 'INSTRUMENT: Trombone - Slide technique with glissandos, proper breath support, and rich brass ensemble blending.',
    'french-horn': 'INSTRUMENT: French Horn - Warm, mellow brass tone with smooth legato and characteristic stopped/muted techniques.',
    'tuba': 'INSTRUMENT: Tuba - Deep brass foundation with powerful low register and smooth, singing melodic passages.',
    'saxophone': 'INSTRUMENT: Saxophone - Jazz articulation with bends, growls, vibrato, and expressive phrasing typical of blues/jazz style.',
    'clarinet': 'INSTRUMENT: Clarinet - Smooth, liquid tone with wide range, proper breath control, and classical or klezmer articulations.',
    'flute': 'INSTRUMENT: Flute - Airy, ethereal tone with flutter tongue, breath attacks, and expressive melodic phrasing.',
    'oboe': 'INSTRUMENT: Oboe - Nasal, penetrating tone with clear articulation and expressive vibrato.',
    'bassoon': 'INSTRUMENT: Bassoon - Deep, reedy character with wide range and both lyrical and comedic expression.',
    'recorder': 'INSTRUMENT: Recorder - Renaissance/Baroque style with pure tone and simple articulation.',
    'drums': 'INSTRUMENT: Drum Kit - Full kit with kick, snare, hi-hats, toms, and cymbals. Use authentic grooves, fills, and dynamic variations.',
    'latin-percussion': 'INSTRUMENT: Latin Percussion - Congas, bongos, timbales with traditional Afro-Cuban rhythmic patterns and hand techniques.',
    'orchestral-percussion': 'INSTRUMENT: Orchestral Percussion - Timpani rolls, cymbal crashes, triangle, and other concert percussion with proper stick/mallet technique.',
    'tabla': 'INSTRUMENT: Tabla - North Indian percussion with traditional bols (drum syllables), complex rhythmic cycles (tala), and finger techniques.',
    'djembe': 'INSTRUMENT: Djembe - West African hand drum with bass, tone, and slap techniques in traditional polyrhythmic patterns.',
    'marimba': 'INSTRUMENT: Marimba - Wooden bar mallet technique with rolls, arpeggios, and resonant sustain.',
    'xylophone': 'INSTRUMENT: Xylophone - Bright, percussive mallet playing with rapid articulation and clear pitch definition.',
    'vibraphone': 'INSTRUMENT: Vibraphone - Jazz/classical style with motor vibrato, pedaling, and four-mallet technique.',
    'choir': 'INSTRUMENT: Choir/Voice - Choral vowel sounds (oohs, aahs) with proper breath phrasing, dynamics, and harmonic blend.',
    'synthesizer': 'INSTRUMENT: Synthesizer - Electronic lead/pad sounds with filter sweeps, modulation, and sustained tones.',
    'strings-ensemble': 'INSTRUMENT: String Ensemble - Full orchestral string section (violins, violas, cellos, basses) with unified bowing and expression.',
    'brass-ensemble': 'INSTRUMENT: Brass Ensemble - Full brass section (trumpets, trombones, horns, tuba) with powerful, blended sonority.',
    'kora': 'INSTRUMENT: Kora - West African harp-lute with intricate thumb/finger patterns and cascading arpeggios.',
    'balafon': 'INSTRUMENT: Balafon - African xylophone with gourd resonators, played with rubber-tipped mallets in traditional rhythms.',
    'mbira': 'INSTRUMENT: Mbira/Kalimba - Thumb piano with interlocking melodic patterns and metallic, bell-like tone.',
    'oud': 'INSTRUMENT: Oud - Middle Eastern lute with microtonal ornaments, rapid picking, and characteristic Arabic maqam scales.',
    'erhu': 'INSTRUMENT: Erhu - Chinese two-string fiddle with expressive sliding technique and characteristic Asian pentatonic melodies.',
    'shakuhachi': 'INSTRUMENT: Shakuhachi - Japanese bamboo flute with breathy attack, pitch bends, and meditative tone quality.',
    'didgeridoo': 'INSTRUMENT: Didgeridoo - Australian wind instrument with circular breathing, drone tones, and rhythmic vocalizations.'
  };
  
  return instrumentGuidance[instrument] || `INSTRUMENT: ${instrument.replace(/-/g, ' ')} - Play in authentic, traditional style with proper technique and articulation.`;
};

const GenerationCard: React.FC<GenerationCardProps> = ({ analysisResult, learningIsEnabled, preferences, onFeedback, onGenerationComplete, apiConfig }) => {
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [model, setModel] = useState<GenerationModel>(GenerationModel.MIDI);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [midiResult, setMidiResult] = useState<MidiGenerationResult | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  
  // Variation slider state
  const [variation, setVariation] = useState(0.2); // Default to low variation for smooth music
  
  // Instrument selection state
  const [selectedInstrument, setSelectedInstrument] = useState('auto'); // Default to auto-detect
  
  // Professional music controls - like a real producer!
  const [chordsPerBar, setChordsPerBar] = useState(1); // 1 chord per bar default (USER REQUIREMENT)
  const [harmonyComplexity, setHarmonyComplexity] = useState(0.5); // Simple to jazz chords
  const [grooveIntensity, setGrooveIntensity] = useState(0.6); // Straight to heavy syncopation
  const [melodicRange, setMelodicRange] = useState(0.7); // Narrow to wide pitch range
  const [musicalScale, setMusicalScale] = useState('Major'); // Musical scale selection
  
  // Advanced features state
  const [showAdvancedFeedback, setShowAdvancedFeedback] = useState(false);
  const [showStyleProfiles, setShowStyleProfiles] = useState(false);
  const [showControlParameters, setShowControlParameters] = useState(false);
  const [showABTesting, setShowABTesting] = useState(false);
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({
    harmonic: { complexity: 0.5, jazzInfluence: 0.3, modalFlavor: 0.4, chromaticism: 0.3 },
    melodic: { motivicDevelopment: 0.6, contourVariety: 0.5, rhythmicComplexity: 0.4, range: 2.0 },
    dynamics: { expressiveness: 0.6, microTiming: 0.4, accentuation: 0.5 }
  });
  
  // Memory monitoring
  const [memoryInfo, setMemoryInfo] = useState<{
    used: number;
    total: number;
    workers: number;
  } | null>(null);

  useEffect(() => {
    // Hide feedback buttons when the model is switched away from MIDI
    if (model !== GenerationModel.MIDI) {
      setShowFeedback(false);
    } else if (midiResult) {
      setShowFeedback(true);
    }
  }, [model, midiResult]);

  // Memory monitoring effect
  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const workerInfo = workerManager.getMemoryInfo();
        setMemoryInfo({
          used: Math.round(memory.usedJSHeapSize / 1024 / 1024), // MB
          total: Math.round(memory.totalJSHeapSize / 1024 / 1024), // MB
          workers: workerInfo.activeWorkers
        });
      }
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 2000);
    
    return () => clearInterval(interval);
  }, []);

  // Initialize dev tools monitoring
  useEffect(() => {
    devToolsManager.startMonitoring();
    
    return () => {
      // Clean up any pending workers
      workerManager.cleanup();
      devToolsManager.cleanup();
    };
  }, []);

  const playAudio = () => {
    if (!audioBuffer) return;
    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    const source = outputAudioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputAudioContext.destination);
    source.start();
  };
  
  const downloadAudio = () => {
     if (!audioBuffer) return;
     const getWavBytes = (buffer: AudioBuffer) => {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const bitDepth = 16;
        const numFrames = buffer.length;
        const blockAlign = numChannels * bitDepth / 8;
        const byteRate = sampleRate * blockAlign;
        const dataSize = numFrames * blockAlign;
        const bufferSize = 44 + dataSize;
        const wavBuffer = new ArrayBuffer(bufferSize);
        const view = new DataView(wavBuffer);
        
        let pos = 0;
        const writeString = (s: string) => {
            for (let i = 0; i < s.length; i++) view.setUint8(pos + i, s.charCodeAt(i));
            pos += s.length;
        };

        writeString('RIFF'); view.setUint32(pos, 36 + dataSize, true); pos += 4;
        writeString('WAVE'); writeString('fmt '); view.setUint32(pos, 16, true); pos += 4;
        view.setUint16(pos, 1, true); pos += 2; view.setUint16(pos, numChannels, true); pos += 2;
        // Variation slider state
        const [variation, setVariation] = useState(0.2); // Default to low variation
        view.setUint32(pos, sampleRate, true); pos += 4; view.setUint32(pos, byteRate, true); pos += 4;
        view.setUint16(pos, blockAlign, true); pos += 2; view.setUint16(pos, bitDepth, true); pos += 2;
        writeString('data'); view.setUint32(pos, dataSize, true); pos += 4;
        
        const channelData = buffer.getChannelData(0);
        for (let i = 0; i < numFrames; i++) {
            const val = Math.max(-1, Math.min(1, channelData[i]));
            view.setInt16(pos, val * 32767, true);
            pos += 2;
        }

        return new Blob([view], { type: 'audio/wav' });
     }
     
     const blob = getWavBytes(audioBuffer);
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = generateFilename(prompt, analysisResult, 'audio');
     document.body.appendChild(a);
     a.click();
     document.body.removeChild(a);
     URL.revokeObjectURL(url);
  };

  const downloadMidi = () => {
    console.log('📥 downloadMidi function called');
    console.log('   midiResult:', midiResult);
    console.log('   tracks:', midiResult?.tracks);
    
    if (!midiResult?.tracks || midiResult.tracks.length === 0) {
      console.error('❌ No MIDI tracks available');
      alert("No MIDI data was generated to download. Please try generating a new idea.");
      return;
    }

    console.log('✅ MIDI data validated, proceeding with download...');
    
    // Call feedback but DON'T let it block the download
    try {
      if (learningIsEnabled) {
        onFeedback(midiResult, FeedbackAction.DOWNLOAD);
      }
    } catch (feedbackError) {
      console.warn('⚠️ Feedback failed but continuing with download:', feedbackError);
    }
    
    try {
      const bpm = midiResult?.bpm || analysisResult?.bpm || 120;
      console.log('   Creating MIDI blob with BPM:', bpm);
      const blob = createMidiBlob(midiResult.tracks, { bpm, preferences: learningIsEnabled ? preferences ?? undefined : undefined });
      
      // Verify blob was created successfully
      if (!blob || blob.size === 0) {
        console.error('❌ Failed to create MIDI blob');
        alert('Failed to create MIDI file. Please try again.');
        return;
      }
      
      console.log(`✅ Creating MIDI download: ${blob.size} bytes`);
      
      const filename = generateFilename(prompt, analysisResult, 'midi');
      const finalFilename = filename.endsWith('.mid') ? filename : filename + '.mid';
      
      // Create direct blob URL for more reliable downloads in both browser and Electron
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalFilename;
      a.style.display = 'none';
      document.body.appendChild(a);
      
      // Trigger download
      a.click();
      console.log('✅ Downloaded MIDI file:', finalFilename);
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        console.log('✅ Cleaned up download resources');
      }, 1000);
      
    } catch (error) {
      console.error('❌ Error in downloadMidi:', error);
      console.error('   Error details:', error);
      alert(`Failed to download MIDI file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const downloadJson = () => {
    if (!midiResult) {
      alert("No MIDI data was generated to download. Please try generating a new idea.");
      return;
    }

    try {
      const jsonData = {
        description: midiResult.description,
        bpm: midiResult.bpm || analysisResult?.bpm || 120,
        tracks: midiResult.tracks,
        analysisResult: analysisResult,
        preferences: learningIsEnabled ? preferences : null,
        metadata: {
          timestamp: new Date().toISOString(),
          prompt: prompt,
          learningEnabled: learningIsEnabled,
          version: "1.0"
        }
      };

      const blob = createJsonBlob(jsonData);
      
      if (!blob || blob.size === 0) {
        console.error('❌ Failed to create JSON blob');
        alert('Failed to create JSON file. Please try again.');
        return;
      }
      
      console.log(`Creating JSON download: ${blob.size} bytes`);
      
      const filename = generateFilename(prompt, analysisResult, 'json');
      const finalFilename = filename.endsWith('.json') ? filename : filename + '.json';
      
      // Create direct blob URL for reliable downloads
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalFilename;
      a.style.display = 'none';
      document.body.appendChild(a);
      
      a.click();
      console.log('✅ Downloaded JSON file:', finalFilename);
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
      
    } catch (error) {
      console.error('❌ Error in downloadJson:', error);
      alert('Failed to download JSON file. Please try again.');
    }
  };

  const downloadCombined = async () => {
    console.log('📦 downloadCombined function called');
    
    if (!midiResult?.tracks || midiResult.tracks.length === 0) {
      alert("No MIDI data was generated to download. Please try generating a new idea.");
      return;
    }

    // Call feedback but DON'T let it block the download
    try {
      if (learningIsEnabled) {
        onFeedback(midiResult, FeedbackAction.DOWNLOAD);
      }
    } catch (feedbackError) {
      console.warn('⚠️ Feedback failed but continuing with download:', feedbackError);
    }

    try {
      const bpm = midiResult?.bpm || analysisResult?.bpm || 120;
      const baseFilename = generateFilename(prompt, analysisResult, 'midi').replace('.mid', '');
      
      // Download MIDI file with humanized data
      const midiBlob = createMidiBlob(midiResult.tracks, { 
        bpm, 
        preferences: learningIsEnabled ? preferences ?? undefined : undefined 
      });
      
      if (!midiBlob || midiBlob.size === 0) {
        console.error('❌ Failed to create MIDI blob');
        alert('Failed to create MIDI file. Please try again.');
        return;
      }
      
      console.log(`Creating MIDI download: ${midiBlob.size} bytes`);
      
      // Download MIDI file using direct blob URL
      const midiUrl = URL.createObjectURL(midiBlob);
      const midiLink = document.createElement('a');
      midiLink.href = midiUrl;
      midiLink.download = baseFilename + '.mid';
      midiLink.style.display = 'none';
      document.body.appendChild(midiLink);
      midiLink.click();
      console.log('✅ Downloaded MIDI file:', midiLink.download);
      
      // Clean up MIDI
      setTimeout(() => {
        document.body.removeChild(midiLink);
        URL.revokeObjectURL(midiUrl);
      }, 1000);
      
      // Wait between downloads
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Download JSON file with metadata
      const jsonData = {
        description: midiResult.description,
        bpm: bpm,
        tracks: midiResult.tracks,
        analysisResult: analysisResult,
        preferences: learningIsEnabled ? preferences : null,
        metadata: {
          timestamp: new Date().toISOString(),
          prompt: prompt,
          learningEnabled: learningIsEnabled,
          version: "1.0",
          humanizationApplied: learningIsEnabled && preferences ? true : false
        }
      };
      
      const jsonBlob = createJsonBlob(jsonData);
      
      if (!jsonBlob || jsonBlob.size === 0) {
        console.error('❌ Failed to create JSON blob');
        return;
      }
      
      console.log(`Creating JSON download: ${jsonBlob.size} bytes`);
      
      // Download JSON file using direct blob URL
      const jsonUrl = URL.createObjectURL(jsonBlob);
      const jsonLink = document.createElement('a');
      jsonLink.href = jsonUrl;
      jsonLink.download = baseFilename + '.json';
      jsonLink.style.display = 'none';
      document.body.appendChild(jsonLink);
      jsonLink.click();
      console.log('✅ Downloaded JSON file:', jsonLink.download);
      
      // Clean up JSON
      setTimeout(() => {
        document.body.removeChild(jsonLink);
        URL.revokeObjectURL(jsonUrl);
      }, 1000);
      
    } catch (error) {
      console.error('❌ Error in downloadCombined:', error);
      alert('Failed to download files. Please try again.');
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!prompt) {
      setError('Please enter a prompt.');
      return;
    }
    
    if (learningIsEnabled && midiResult && model === GenerationModel.MIDI) {
      onFeedback(midiResult, FeedbackAction.REGENERATE);
    }

    setIsLoading(true);
    setError(null);
    setMidiResult(null);
    setAudioBuffer(null);
    setShowFeedback(false);
    setProgress(0);
    setProgressText('');

    try {
      // Check memory before starting generation
      if (memoryInfo && memoryInfo.used > 100) { // More than 100MB used
        setError('Memory usage is high. Please close other tabs and try again.');
        return;
      }

      // Check dev tools connection
      if (!devToolsManager.canPerformIntensiveOperation()) {
        setError('System is not ready for intensive operations. Please wait a moment and try again.');
        return;
      }

      // Update heartbeat before starting
      devToolsManager.updateHeartbeat();

      if (model === GenerationModel.MIDI) {
        setProgressText('Starting optimized generation...');
        setProgress(10);
        
        // Combine prompt with negative prompt guidance
        let enhancedPrompt = prompt;
        if (negativePrompt.trim()) {
          enhancedPrompt += `\n\nIMPORTANT - AVOID THESE ELEMENTS: ${negativePrompt.trim()}`;
        }
        
        // Add variation guidance to prompt
        const variationGuidance = getVariationGuidanceText(variation);
        enhancedPrompt += `\n\n${variationGuidance}`;
        
        // Add instrument guidance to prompt
        const instrumentGuidance = getInstrumentGuidanceText(selectedInstrument);
        enhancedPrompt += `\n\n${instrumentGuidance}`;
        
        // PRODUCER MODE: Convert UserPreferences to powerful ProducerControls
        console.log('🎛️ Converting UserPreferences to ProducerControls for maximum control...');
        const producerControls = mapUserPreferencesToProducerControls(userPreferences);
        
        // Faster progress updates with better feedback
        const progressInterval = setInterval(() => {
          setProgress(prev => {
            const next = Math.min(prev + 10, 85);
            if (next < 30) setProgressText('Preparing AI model...');
            else if (next < 60) setProgressText('Generating music...');
            else setProgressText('Finalizing MIDI data...');
            return next;
          });
          devToolsManager.updateHeartbeat();
        }, 1000);
        
        // Use worker for MIDI generation to prevent blocking
        let result;
        try {
          result = await workerManager.executeTask('generateMidi', {
            prompt: enhancedPrompt,
            config: apiConfig,
            bpm: analysisResult?.bpm,
            preferences: learningIsEnabled ? preferences ?? undefined : undefined,
            analysisResult,
            variation,
            userControls: producerControls, // PRODUCER MODE: Powerful expanded controls
            userPreferences // PRODUCER MODE: Pass full preferences for powerful control
          });
        } catch (workerError) {
          console.warn('Worker failed, falling back to main thread:', workerError);
          // Fallback to main thread with smart router
          result = await generationRouter.route({
            prompt: enhancedPrompt,
            config: apiConfig,
            bpm: analysisResult?.bpm,
            preferences: learningIsEnabled ? preferences ?? undefined : undefined,
            analysisResult,
            variation,
            userControls: producerControls, // PRODUCER MODE: Powerful expanded controls
            userPreferences // PRODUCER MODE: Pass full preferences for powerful control
          });
        }
        
        clearInterval(progressInterval);
        setProgress(100);
        setProgressText('MIDI generated successfully!');
        
        // Optimize MIDI data for memory efficiency
        const optimizedResult = memoryOptimizer.optimizeMidiData(result);
        
        // Debug logging
        console.log('✅ MIDI generation complete!');
        console.log('   📊 Result has', optimizedResult.tracks?.length || 0, 'tracks');
        console.log('   🎵 Total notes:', optimizedResult.tracks?.reduce((sum: number, t: any) => sum + (t.notes?.length || 0), 0) || 0);
        console.log('   🔍 Setting midiResult state:', optimizedResult);
        
        // Update UI state
        setMidiResult(optimizedResult);
        setShowFeedback(true);
        onGenerationComplete(optimizedResult, prompt);
        
        // Additional verification
        setTimeout(() => {
          console.log('   ✓ MidiResult state updated, should show download buttons now');
        }, 100);
        
        // Force cleanup after generation
        memoryOptimizer.cleanup();
      } else {
        setProgressText('Generating MIDI...');
        setProgress(20);
        
        // Simulate MIDI generation progress
        await new Promise(resolve => setTimeout(resolve, 500));
        setProgress(40);
        setProgressText('Converting to audio...');
        
        const base64Audio = await generateAudio(prompt, apiConfig, learningIsEnabled ? preferences ?? undefined : undefined);
        
        setProgress(70);
        setProgressText('Processing audio...');
        
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const decodedBytes = decode(base64Audio);
        const buffer = await outputAudioContext.decodeAudioData(decodedBytes.buffer);
        
        setProgress(100);
        setProgressText('Audio generated successfully!');
        setAudioBuffer(buffer);
      }
    } catch (err) {
      let errorMessage = 'Failed to generate content. Please try again.';
      
      // Check for specific error types
      if (err instanceof Error) {
        if (err.message.includes('HTTP error! status: 400')) {
          errorMessage = '❌ LM Studio Error (400): Make sure a model is loaded in LM Studio. Check the console for details. The model name in settings may be incorrect or in Ollama format (contains ":"). Try leaving the model name empty to use whatever is loaded.';
        } else if (err.message.includes('timeout')) {
          errorMessage = 'Request timed out. The AI service is taking too long to respond. Please try again with a simpler prompt or check your internet connection.';
        } else if (err.message.includes('All Ollama models failed')) {
          errorMessage = 'Local LLM connection failed. Please ensure Ollama is running and try: ollama pull llama3:latest';
        } else if (err.message.includes('not found')) {
          errorMessage = 'Model not found. Please install a model with: ollama pull llama3:latest';
        } else if (err.message.includes('Could not parse')) {
          errorMessage = 'The AI generated invalid MIDI data. Please try a different prompt.';
        } else if (err.message.includes('Request timeout')) {
          errorMessage = 'Request timed out after 30 seconds. Please try again.';
        } else if (err.message.includes('MIDI generation timeout')) {
          errorMessage = 'MIDI generation timed out after 60 seconds. The local LLM may be too slow. Consider using Google Gemini API for faster generation.';
        } else if (err.message.includes('Local LLM failed and no Google API key')) {
          errorMessage = 'Local LLM failed and no Google API key is configured. Please set up either Ollama with a loaded model or add a Google Gemini API key.';
        } else if (err.message.includes('markdown instead of JSON')) {
          errorMessage = 'The model is returning markdown text instead of JSON. Try using a different model or configure Google Gemini API as fallback.';
        } else if (err.message.includes('429') || (err as any).status === 429) {
          errorMessage = '⚠️ Google Gemini rate limit exceeded. Wait 1-2 minutes or use LM Studio/Ollama instead. Make sure your local LLM is properly configured.';
        }
      }
      
      setError(errorMessage);
      console.error('Generation error:', err);
    } finally {
      setIsLoading(false);
      // Clear progress after a longer delay to ensure user sees the completion
      setTimeout(() => {
        setProgress(0);
        setProgressText('');
      }, 3000);
    }
  }, [prompt, model, analysisResult, learningIsEnabled, preferences, onFeedback, midiResult, onGenerationComplete, apiConfig]);

  const handleFeedbackAction = (action: FeedbackAction) => {
    if (midiResult && learningIsEnabled) {
      onFeedback(midiResult, action);
      // DON'T hide buttons - keep them visible so user can download or give more feedback
      // The buttons should remain accessible after any action
    }
  };

  const handleAdvancedFeedback = (feedback: AdvancedFeedbackSchema) => {
    // Process advanced feedback and update learning system
    console.log('Advanced feedback received:', feedback);
    // TODO: Implement advanced feedback processing
    setShowAdvancedFeedback(false);
  };

  const handleStyleProfileSelect = (profile: MusicalStyleProfile) => {
    // Apply style profile to user preferences
    const newPreferences: UserPreferences = {
      harmonic: profile.characteristics.harmonic,
      melodic: profile.characteristics.melodic,
      dynamics: profile.characteristics.dynamics
    };
    setUserPreferences(newPreferences);
    setShowStyleProfiles(false);
  };

  const handleControlParametersChange = (newPreferences: UserPreferences) => {
    setUserPreferences(newPreferences);
    setShowControlParameters(false);
  };

  const handleABTestComplete = (result: MidiGenerationResult, prompt: string, variant: 'conservative' | 'experimental') => {
    onGenerationComplete(result, prompt);
    setShowABTesting(false);
  };
  
  return (
    <div className="bg-surface border border-surface-border rounded-lg p-6 shadow-lg">
      <h2 className="text-xl font-bold text-secondary mb-4">2. Generate New Music</h2>
      
      {/* Main Prompt */}
      <div className="mb-3">
        <label htmlFor="main-prompt" className="block text-sm font-medium text-on-surface-muted mb-1">
          What to generate:
        </label>
        <textarea
          id="main-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., '8 bar hip hop loop' or '16 bars uplifting piano melody in C major' or 'jazz bassline with swing feel'"
          className="w-full p-2 border-2 border-surface-border bg-input-bg text-on-surface rounded-md focus:ring-2 focus:border-primary transition"
          rows={2}
        />
      </div>
      
      {/* Negative Prompt */}
      <div className="mb-4">
        <label htmlFor="negative-prompt" className="block text-sm font-medium text-on-surface-muted mb-1">
          What to avoid (negative prompt):
        </label>
        <textarea
          id="negative-prompt"
          value={negativePrompt}
          onChange={(e) => setNegativePrompt(e.target.value)}
          placeholder="e.g., 'no drums, no abrupt changes, no dissonance' (optional)"
          className="w-full p-2 border-2 border-surface-border bg-input-bg text-on-surface rounded-md focus:ring-2 focus:border-primary transition opacity-90"
          rows={1}
        />
      </div>
      
      {/* Musical Variation Control - Song Structure Complexity */}
      <div className="mb-4 p-4 bg-bkg/30 border border-surface-border rounded-md">
        <div className="flex items-center justify-between mb-3">
          <label htmlFor="variation-slider" className="block text-sm font-medium text-on-surface">
            Song Structure Complexity
          </label>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getVariationIcon(variation)}</span>
            <span className="text-primary font-bold text-lg">{getVariationLabel(variation)}</span>
          </div>
        </div>
        
        {/* Visual Progress Bar with Zones */}
        <div className="mb-3 relative">
          <div className="flex h-3 bg-surface rounded-full overflow-hidden border border-surface-border">
            <div className="w-[15%] bg-blue-500/30 border-r border-surface-border" title="Loop Zone"></div>
            <div className="w-[20%] bg-green-500/30 border-r border-surface-border" title="Minimal Zone"></div>
            <div className="w-[25%] bg-yellow-500/30 border-r border-surface-border" title="Moderate Zone"></div>
            <div className="w-[25%] bg-orange-500/30 border-r border-surface-border" title="Dynamic Zone"></div>
            <div className="w-[15%] bg-red-500/30" title="Full Song Zone"></div>
          </div>
          {/* Position Indicator */}
          <div 
            className="absolute top-0 w-1 h-3 bg-primary shadow-lg transition-all duration-200"
            style={{ left: `${variation * 100}%`, transform: 'translateX(-50%)' }}
          ></div>
        </div>
        
        {/* Slider Control */}
        <div className="flex items-center space-x-3 mb-3">
          <span className="text-xs text-on-surface-muted whitespace-nowrap font-medium">🔁 Loop</span>
          <input
            id="variation-slider"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={variation}
            onChange={(e) => setVariation(parseFloat(e.target.value))}
            className="flex-1 h-2 bg-surface-border rounded-lg appearance-none cursor-pointer slider accent-primary"
          />
          <span className="text-xs text-on-surface-muted whitespace-nowrap font-medium">🎭 Full</span>
        </div>
        
        {/* Preset Buttons */}
        <div className="grid grid-cols-5 gap-2 mb-3">
          <button
            onClick={() => setVariation(0.1)}
            className={`px-2 py-1.5 text-xs rounded font-medium transition-all ${
              variation <= 0.15 
                ? 'bg-blue-500 text-white shadow-md scale-105' 
                : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
            }`}
            title="Simple repeating pattern"
          >
            🔁 Loop
          </button>
          <button
            onClick={() => setVariation(0.3)}
            className={`px-2 py-1.5 text-xs rounded font-medium transition-all ${
              variation > 0.15 && variation <= 0.35 
                ? 'bg-green-500 text-white shadow-md scale-105' 
                : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
            }`}
            title="Subtle intro/outro"
          >
            🎵 Minimal
          </button>
          <button
            onClick={() => setVariation(0.5)}
            className={`px-2 py-1.5 text-xs rounded font-medium transition-all ${
              variation > 0.35 && variation <= 0.6 
                ? 'bg-yellow-500 text-white shadow-md scale-105' 
                : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
            }`}
            title="Clear sections with smooth transitions"
          >
            🎶 Moderate
          </button>
          <button
            onClick={() => setVariation(0.75)}
            className={`px-2 py-1.5 text-xs rounded font-medium transition-all ${
              variation > 0.6 && variation <= 0.85 
                ? 'bg-orange-500 text-white shadow-md scale-105' 
                : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
            }`}
            title="Build-ups and breakdowns"
          >
            🎸 Dynamic
          </button>
          <button
            onClick={() => setVariation(0.95)}
            className={`px-2 py-1.5 text-xs rounded font-medium transition-all ${
              variation > 0.85 
                ? 'bg-red-500 text-white shadow-md scale-105' 
                : 'bg-surface text-on-surface hover:bg-surface-hover border border-surface-border'
            }`}
            title="Complete song structure"
          >
            🎭 Full
          </button>
        </div>
        
        {/* Description */}
        <div className="p-2 bg-surface/50 rounded border border-surface-border">
          <p className="text-xs text-on-surface-muted leading-relaxed">
            {getVariationDescription(variation)}
          </p>
        </div>
        
        {/* Numeric Display */}
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="text-on-surface-muted">Variation Level:</span>
          <span className="text-primary font-mono font-bold">{(variation * 100).toFixed(0)}%</span>
        </div>
      </div>
      
      {/* Instrument Selection */}
      <div className="mb-4 p-4 bg-secondary/5 border border-secondary/20 rounded-md">
        <div className="flex items-center justify-between mb-3">
          <label htmlFor="instrument-select" className="block text-sm font-medium text-on-surface">
            🎹 Instrument Voice
          </label>
          <span className="text-xs text-secondary font-semibold px-2 py-1 bg-secondary/10 rounded">
            Traditional Style
          </span>
        </div>
        
        <select
          id="instrument-select"
          value={selectedInstrument}
          onChange={(e) => setSelectedInstrument(e.target.value)}
          className="w-full p-2.5 border-2 border-surface-border bg-input-bg text-on-surface rounded-md focus:ring-2 focus:ring-secondary focus:border-secondary transition cursor-pointer"
        >
          <option value="auto">🎼 Auto-Detect (AI chooses best fit)</option>
          
          <optgroup label="🎹 Keyboard Instruments">
            <option value="piano">🎹 Piano (Acoustic Grand)</option>
            <option value="electric-piano">🎹 Electric Piano (Rhodes/Wurlitzer)</option>
            <option value="organ">🎹 Organ (Hammond/Church)</option>
            <option value="harpsichord">🎹 Harpsichord (Baroque)</option>
            <option value="celesta">🔔 Celesta</option>
            <option value="accordion">🪗 Accordion</option>
          </optgroup>
          
          <optgroup label="🎸 String Instruments">
            <option value="acoustic-guitar">🎸 Acoustic Guitar (Steel/Nylon)</option>
            <option value="electric-guitar">🎸 Electric Guitar (Clean/Distorted)</option>
            <option value="bass">🎸 Bass (Electric/Acoustic)</option>
            <option value="violin">🎻 Violin</option>
            <option value="viola">🎻 Viola</option>
            <option value="cello">🎻 Cello</option>
            <option value="double-bass">🎻 Double Bass</option>
            <option value="harp">🪕 Harp</option>
            <option value="banjo">🪕 Banjo</option>
            <option value="sitar">🪕 Sitar (Indian Classical)</option>
          </optgroup>
          
          <optgroup label="🎺 Brass Instruments">
            <option value="trumpet">🎺 Trumpet</option>
            <option value="trombone">🎺 Trombone</option>
            <option value="french-horn">🎺 French Horn</option>
            <option value="tuba">🎺 Tuba</option>
          </optgroup>
          
          <optgroup label="🎷 Woodwind Instruments">
            <option value="saxophone">🎷 Saxophone (Alto/Tenor/Baritone)</option>
            <option value="clarinet">🎷 Clarinet</option>
            <option value="flute">🎷 Flute</option>
            <option value="oboe">🎷 Oboe</option>
            <option value="bassoon">🎷 Bassoon</option>
            <option value="recorder">🎷 Recorder</option>
          </optgroup>
          
          <optgroup label="🥁 Percussion Instruments">
            <option value="drums">🥁 Drum Kit (Full Kit)</option>
            <option value="latin-percussion">🥁 Latin Percussion (Congas/Bongos)</option>
            <option value="orchestral-percussion">🥁 Orchestral Percussion (Timpani/Cymbals)</option>
            <option value="tabla">🥁 Tabla (Indian)</option>
            <option value="djembe">🥁 Djembe (African)</option>
            <option value="marimba">🎵 Marimba</option>
            <option value="xylophone">🎵 Xylophone</option>
            <option value="vibraphone">🎵 Vibraphone</option>
          </optgroup>
          
          <optgroup label="🎤 Voice & Synth">
            <option value="choir">🎤 Choir/Voice (Oohs/Aahs)</option>
            <option value="synthesizer">🎹 Synthesizer (Lead/Pad)</option>
            <option value="strings-ensemble">🎻 String Ensemble (Orchestral)</option>
            <option value="brass-ensemble">🎺 Brass Ensemble</option>
          </optgroup>
          
          <optgroup label="🌍 World Instruments">
            <option value="kora">🪕 Kora (West African)</option>
            <option value="balafon">🎵 Balafon (African Xylophone)</option>
            <option value="mbira">🎵 Mbira (Thumb Piano)</option>
            <option value="oud">🪕 Oud (Middle Eastern)</option>
            <option value="erhu">🎻 Erhu (Chinese)</option>
            <option value="shakuhachi">🎷 Shakuhachi (Japanese Flute)</option>
            <option value="didgeridoo">🎺 Didgeridoo (Australian)</option>
          </optgroup>
        </select>
        
        <div className="mt-3 p-2 bg-surface/50 rounded border border-surface-border">
          <p className="text-xs text-on-surface-muted leading-relaxed">
            {selectedInstrument === 'auto' 
              ? '🤖 AI will analyze your prompt and select the most appropriate instrument for traditional playing style'
              : `🎯 AI will generate music as if played on a traditional ${selectedInstrument.replace(/-/g, ' ')} with authentic articulation and expression`
            }
          </p>
        </div>
      </div>
      
      {/* Professional Producer Controls */}
      <div className="mb-4 p-4 bg-primary/5 border border-primary/20 rounded-md">
        <h3 className="text-sm font-bold text-primary mb-3">🎛️ Professional Controls (Producer Mode)</h3>
        
        {/* Musical Scale Selection */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-on-surface mb-1">
            Scale: <span className="text-primary font-semibold">{musicalScale}</span>
          </label>
          <select
            value={musicalScale}
            onChange={(e) => setMusicalScale(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <optgroup label="Western - Major">
              <option value="Major">Major (Ionian)</option>
              <option value="Lydian">Lydian (Bright Major)</option>
              <option value="Mixolydian">Mixolydian (Dominant)</option>
            </optgroup>
            <optgroup label="Western - Minor">
              <option value="Natural Minor">Natural Minor (Aeolian)</option>
              <option value="Harmonic Minor">Harmonic Minor</option>
              <option value="Melodic Minor">Melodic Minor</option>
              <option value="Dorian">Dorian (Jazz Minor)</option>
              <option value="Phrygian">Phrygian (Spanish)</option>
              <option value="Locrian">Locrian (Diminished)</option>
            </optgroup>
            <optgroup label="Pentatonic">
              <option value="Major Pentatonic">Major Pentatonic</option>
              <option value="Minor Pentatonic">Minor Pentatonic</option>
              <option value="Blues Scale">Blues Scale</option>
              <option value="Japanese Pentatonic">Japanese Pentatonic (Hirajōshi)</option>
            </optgroup>
            <optgroup label="Middle Eastern">
              <option value="Arabic">Arabic (Maqam Hijaz)</option>
              <option value="Persian">Persian (Dastgah)</option>
              <option value="Turkish">Turkish (Hicaz)</option>
              <option value="Byzantine">Byzantine</option>
              <option value="Double Harmonic">Double Harmonic (Gypsy)</option>
            </optgroup>
            <optgroup label="Asian">
              <option value="Japanese Yo">Japanese Yo</option>
              <option value="Japanese In">Japanese In</option>
              <option value="Chinese">Chinese Pentatonic</option>
              <option value="Balinese">Balinese (Pelog)</option>
              <option value="Javanese">Javanese (Slendro)</option>
            </optgroup>
            <optgroup label="Indian Classical">
              <option value="Raga Bhairav">Raga Bhairav</option>
              <option value="Raga Kafi">Raga Kafi</option>
              <option value="Raga Yaman">Raga Yaman</option>
              <option value="Carnatic">Carnatic (Mayamalavagowla)</option>
            </optgroup>
            <optgroup label="African">
              <option value="African Blues">African Blues</option>
              <option value="Pygmy">Pygmy</option>
              <option value="West African">West African Pentatonic</option>
            </optgroup>
            <optgroup label="Modern/Jazz">
              <option value="Whole Tone">Whole Tone</option>
              <option value="Diminished">Diminished (Octatonic)</option>
              <option value="Bebop Dominant">Bebop Dominant</option>
              <option value="Bebop Major">Bebop Major</option>
              <option value="Altered Scale">Altered Scale (Super Locrian)</option>
            </optgroup>
            <optgroup label="Exotic">
              <option value="Hungarian Minor">Hungarian Minor</option>
              <option value="Romanian">Romanian</option>
              <option value="Spanish Gypsy">Spanish Gypsy (Phrygian Dominant)</option>
              <option value="Enigmatic">Enigmatic</option>
              <option value="Prometheus">Prometheus</option>
            </optgroup>
          </select>
        </div>
        
        {/* Chord Progressions Per Bar - Visual Blocks */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-on-surface mb-2">
            Chord Progressions Per Bar: <span className="text-primary font-semibold">{chordsPerBar}</span>
            <span className="text-on-surface-muted ml-2">(Changes every {(4 / chordsPerBar).toFixed(1)} beats)</span>
          </label>
          
          {/* Visual Block Representation */}
          <div className="mb-2 p-2 bg-surface/50 rounded border border-surface-border">
            <div className="flex gap-1">
              {Array.from({ length: chordsPerBar }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 h-8 bg-primary/20 border-2 border-primary rounded flex items-center justify-center text-xs font-bold text-primary"
                >
                  {i + 1}
                </div>
              ))}
              {Array.from({ length: 8 - chordsPerBar }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="flex-1 h-8 bg-surface/30 border border-surface-border/30 rounded"
                />
              ))}
            </div>
            <div className="text-xs text-on-surface-muted mt-1 text-center">
              {chordsPerBar === 1 && '1 chord holds for entire bar (Classic pop/rock)'}
              {chordsPerBar === 2 && '2 chords per bar (Active progression)'}
              {chordsPerBar === 3 && '3 chords per bar (Waltz feel)'}
              {chordsPerBar === 4 && '4 chords per bar (Fast changes)'}
              {chordsPerBar > 4 && `${chordsPerBar} chords per bar (Very busy harmonic movement)`}
            </div>
          </div>
          
          {/* Preset Buttons */}
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={() => setChordsPerBar(1)}
              className={`px-3 py-1.5 text-xs rounded font-medium transition-colors ${
                chordsPerBar === 1 
                  ? 'bg-primary text-bkg shadow-sm' 
                  : 'bg-surface text-on-surface hover:bg-surface-hover'
              }`}
            >
              1/bar
            </button>
            <button
              onClick={() => setChordsPerBar(2)}
              className={`px-3 py-1.5 text-xs rounded font-medium transition-colors ${
                chordsPerBar === 2 
                  ? 'bg-primary text-bkg shadow-sm' 
                  : 'bg-surface text-on-surface hover:bg-surface-hover'
              }`}
            >
              2/bar
            </button>
            <button
              onClick={() => setChordsPerBar(4)}
              className={`px-3 py-1.5 text-xs rounded font-medium transition-colors ${
                chordsPerBar === 4 
                  ? 'bg-primary text-bkg shadow-sm' 
                  : 'bg-surface text-on-surface hover:bg-surface-hover'
              }`}
            >
              4/bar
            </button>
          </div>
          
          {/* Custom Number Input */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-on-surface-muted">Custom:</label>
            <input
              type="number"
              min="1"
              max="8"
              value={chordsPerBar}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                if (!isNaN(val) && val >= 1 && val <= 8) {
                  setChordsPerBar(val);
                }
              }}
              className="w-20 px-2 py-1 text-sm bg-surface border border-surface-border rounded text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="text-xs text-on-surface-muted">(1-8 chords per bar)</span>
          </div>
        </div>
        
        {/* Harmony Complexity */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-on-surface mb-1">
            Harmony: <span className="text-primary font-semibold">
              {harmonyComplexity < 0.35 ? 'Simple Triads' : harmonyComplexity < 0.65 ? '7th Chords' : 'Jazz Extended'}
            </span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={harmonyComplexity}
            onChange={(e) => setHarmonyComplexity(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface-border rounded-lg"
          />
          <div className="flex justify-between text-xs text-on-surface-muted mt-1">
            <span>Simple (3 notes)</span>
            <span>Rich (4 notes)</span>
            <span>Jazz (5+ notes)</span>
          </div>
        </div>
        
        {/* Groove Intensity */}
        <div className="mb-3">
          <label className="block text-xs font-medium text-on-surface mb-1">
            Groove: <span className="text-primary font-semibold">
              {grooveIntensity < 0.35 ? 'Straight' : grooveIntensity < 0.65 ? 'Moderate Swing' : 'Heavy Syncopation'}
            </span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={grooveIntensity}
            onChange={(e) => setGrooveIntensity(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface-border rounded-lg"
          />
          <div className="flex justify-between text-xs text-on-surface-muted mt-1">
            <span>On the grid</span>
            <span>Some swing</span>
            <span>Funky/Off-beat</span>
          </div>
        </div>
        
        {/* Melodic Range */}
        <div className="mb-0">
          <label className="block text-xs font-medium text-on-surface mb-1">
            Melodic Range: <span className="text-primary font-semibold">{(melodicRange * 2).toFixed(1)} octaves</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={melodicRange}
            onChange={(e) => setMelodicRange(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface-border rounded-lg"
          />
          <div className="flex justify-between text-xs text-on-surface-muted mt-1">
            <span>Narrow (1 octave)</span>
            <span>Normal (1.5 oct)</span>
            <span>Wide (2 oct)</span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <label htmlFor="model-select" className="text-on-surface-muted">Model:</label>
            <select
              id="model-select"
              value={model}
              onChange={(e) => setModel(e.target.value as GenerationModel)}
              className="p-2 border-2 border-surface-border bg-input-bg text-on-surface rounded-md focus:ring-2 focus:border-primary transition"
            >
              <option value={GenerationModel.MIDI}>MIDI Idea</option>
              <option value={GenerationModel.AUDIO}>Audio Music</option>
            </select>
          </div>
          
          {/* Advanced Controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowStyleProfiles(true)}
              className="px-3 py-1 text-sm bg-secondary/20 text-secondary hover:bg-secondary/30 rounded-md transition-colors"
            >
              Style Profiles
            </button>
            <button
              onClick={() => setShowControlParameters(true)}
              className="px-3 py-1 text-sm bg-primary/20 text-primary hover:bg-primary/30 rounded-md transition-colors"
            >
              Parameters
            </button>
            <button
              onClick={() => setShowABTesting(true)}
              className="px-3 py-1 text-sm bg-on-surface-muted/20 text-on-surface-muted hover:bg-on-surface-muted/30 rounded-md transition-colors"
            >
              A/B Test
            </button>
          </div>
        </div>
        
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt}
          className="flex items-center justify-center px-6 py-2 bg-primary text-bkg font-bold rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          {isLoading ? <LoadingSpinner /> : null}
          <span>{isLoading ? 'Generating...' : 'Generate'}</span>
        </button>
      </div>

      {error && <div className="mt-4 text-red-400">{error}</div>}
      
      {/* Memory monitoring display */}
      {memoryInfo && (
        <div className="mt-2 text-xs text-on-surface-muted">
          Memory: {memoryInfo.used}MB / {memoryInfo.total}MB
          {memoryInfo.workers > 0 && ` | Workers: ${memoryInfo.workers}`}
          {memoryInfo.used > 80 && (
            <span className="text-yellow-400 ml-2">⚠️ High memory usage</span>
          )}
        </div>
      )}
      
      {isLoading && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-on-surface-muted">{progressText}</span>
            <span className="text-sm text-on-surface-muted">{progress}%</span>
          </div>
          <div className="w-full bg-surface-border rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      )}
      
      {midiResult && (
        <div className="mt-6 p-4 bg-bkg/50 rounded-md border-2 border-primary/50" style={{ position: 'relative', zIndex: 1, pointerEvents: 'auto' }}>
            <div className="flex justify-between items-start mb-2">
               <div>
                <h3 className="font-semibold text-on-surface text-lg">✅ Generated MIDI Idea:</h3>
                <pre className="whitespace-pre-wrap text-on-surface-muted text-sm font-mono mt-2">{midiResult.description}</pre>
                <div className="text-xs text-primary mt-2">
                  📊 {midiResult.tracks?.length || 0} tracks | 🎵 {midiResult.tracks?.reduce((sum: number, t: any) => sum + (t.notes?.length || 0), 0) || 0} notes
                </div>
               </div>
            </div>
            
            <div className="flex flex-wrap gap-3 mt-4" style={{ position: 'relative', zIndex: 10 }}>
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('🎵 Download MIDI button clicked');
                  console.log('   Has midiResult:', !!midiResult);
                  console.log('   Has tracks:', midiResult?.tracks?.length || 0);
                  try {
                    downloadMidi();
                  } catch (error) {
                    console.error('❌ Download MIDI error:', error);
                    alert(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                  }
                }} 
                className="flex items-center space-x-2 text-bkg bg-primary hover:bg-primary/90 transition-colors px-4 py-2 rounded-full font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 cursor-pointer"
                title="Download humanized MIDI file with learned preferences"
                style={{ pointerEvents: 'auto' }}
              >
                <DownloadIcon /> <span>Download MIDI File</span>
              </button>
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('📄 Download JSON button clicked');
                  try {
                    downloadJson();
                  } catch (error) {
                    console.error('❌ Download JSON error:', error);
                    alert(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                  }
                }}
                className="flex items-center space-x-2 text-bkg bg-secondary hover:bg-secondary/90 transition-colors px-4 py-2 rounded-full font-semibold shadow-lg hover:shadow-xl cursor-pointer"
                title="Download JSON with track data and metadata"
                style={{ pointerEvents: 'auto' }}
              >
                <DownloadIcon /> <span>JSON Data</span>
              </button>
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('📦 Download Combined button clicked');
                  try {
                    downloadCombined();
                  } catch (error) {
                    console.error('❌ Download Combined error:', error);
                    alert(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                  }
                }}
                className="flex items-center space-x-2 text-bkg bg-on-surface-muted hover:bg-on-surface-muted/90 transition-colors px-4 py-2 rounded-full font-semibold shadow-lg hover:shadow-xl cursor-pointer"
                title="Download both MIDI file and JSON metadata"
                style={{ pointerEvents: 'auto' }}
              >
                <DownloadIcon /> <span>MIDI + JSON</span>
              </button>
            </div>
            
           {showFeedback && learningIsEnabled && (
             <div className="mt-4 space-y-3" style={{ position: 'relative', zIndex: 10 }}>
               <FeedbackButtons onFeedback={handleFeedbackAction} />
               <button
                 onClick={(e) => {
                   e.preventDefault();
                   e.stopPropagation();
                   console.log('🔧 Advanced Feedback button clicked');
                   setShowAdvancedFeedback(true);
                 }}
                 className="px-4 py-2 text-sm bg-primary/20 text-primary hover:bg-primary/30 rounded-md transition-colors cursor-pointer"
                 style={{ pointerEvents: 'auto' }}
               >
                 Advanced Feedback
               </button>
             </div>
           )}
        </div>
      )}

      {audioBuffer && (
        <div className="mt-6 p-4 bg-bkg/50 rounded-md">
            <h3 className="font-semibold text-on-surface mb-2">Generated Audio:</h3>
            <div className="flex items-center space-x-4">
                <button onClick={playAudio} className="flex items-center space-x-2 text-secondary hover:text-primary transition-colors p-2 rounded-full bg-surface/50">
                    <PlayIcon /> <span>Play</span>
                </button>
                <button onClick={downloadAudio} className="flex items-center space-x-2 text-secondary hover:text-primary transition-colors p-2 rounded-full bg-surface/50">
                    <DownloadIcon /> <span>Download .wav</span>
                </button>
            </div>
        </div>
      )}

      {/* Advanced Feedback Modal */}
      {showAdvancedFeedback && midiResult && (
        <AdvancedFeedbackCard
          generationResult={midiResult}
          onFeedback={handleAdvancedFeedback}
          onClose={() => setShowAdvancedFeedback(false)}
        />
      )}

      {/* Style Profile Modal */}
      {showStyleProfiles && (
        <StyleProfileCard
          onProfileSelect={handleStyleProfileSelect}
          onClose={() => setShowStyleProfiles(false)}
        />
      )}

      {/* Control Parameters Modal */}
      {showControlParameters && (
        <ControlParametersCard
          preferences={userPreferences}
          onPreferencesChange={handleControlParametersChange}
          onClose={() => setShowControlParameters(false)}
        />
      )}

      {/* A/B Testing Modal */}
      {showABTesting && (
        <ABTestingCard
          prompt={prompt}
          userPreferences={userPreferences}
          apiConfig={apiConfig}
          onGenerationComplete={handleABTestComplete}
          onClose={() => setShowABTesting(false)}
        />
      )}
    </div>
  );
};

export default GenerationCard;