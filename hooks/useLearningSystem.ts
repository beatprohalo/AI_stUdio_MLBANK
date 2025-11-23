import { useState, useEffect, useCallback } from 'react';
import { LearningSystemState, LearnedPreferences, MusicalDimension, FeedbackAction, PreferenceWeights, SnippetAnalysisResult } from '../types';

const STORAGE_KEY = 'aiMusicStudioLearningSystem';
const LEARNING_RATE = 0.1;
const MAX_CONFIDENCE_SAMPLES = 50; // Confidence reaches 100% after this many samples
const MAX_SAMPLE_COUNT = 1000; // Cap sample count to prevent infinite growth
const MAX_INTERVALS = 50; // Maximum melodic intervals to store (reduced from 100)
const MAX_RHYTHMS = 50; // Maximum rhythm patterns to store
const MAX_PREFERENCES_PER_DIMENSION = 20; // Max items per preference dimension
const AUTO_SAVE_INTERVAL = 30000; // Auto-save every 30 seconds
const DATA_DIR = '.ai-music-studio-data'; // Directory name in user's home or project folder
const DATA_FILE = 'learning-data.json';

// Keywords for parsing the AI's description text
const KEYWORD_MAP: Record<MusicalDimension, string[]> = {
    [MusicalDimension.STYLE]: ['jazz', 'classical', 'rock', 'blues', 'electronic', 'folk', 'pop', 'ambient', 'hip-hop', 'country', 'funk', 'soul', 'reggae'],
    [MusicalDimension.MOOD]: ['happy', 'sad', 'melancholic', 'energetic', 'calm', 'dramatic', 'mysterious', 'romantic', 'aggressive', 'peaceful', 'upbeat', 'funky', 'dark', 'light'],
    [MusicalDimension.KEY]: ['c major', 'g major', 'd major', 'a major', 'e major', 'f major', 'c minor', 'g minor', 'd minor', 'a minor', 'e minor', 'f minor'],
    [MusicalDimension.INSTRUMENT]: ['piano', 'guitar', 'drums', 'bass', 'violin', 'saxophone', 'trumpet', 'flute', 'synthesizer', 'organ', 'synth', 'cello', 'clarinet', 'trombone', 'marimba', 'harp', 'electric guitar', 'acoustic guitar', 'rhodes', 'pads', 'lead'],
    [MusicalDimension.HUMANIZATION]: ['swing', 'groove', 'humanized', 'natural feel', 'velocity variance', 'timing imperfection', 'dynamic range', 'rubato', 'expressive', 'phrasing', 'articulation', 'laid-back', 'behind the beat', 'unquantized', 'tight', 'quantized', 'rushed'],
    [MusicalDimension.PATTERN]: ['complex rhythm', 'simple rhythm', 'melodic', 'arpeggiated', 'dense texture', 'sparse texture', 'repetitive', 'syncopated', 'call and response', 'chord', 'progression', 'four-on-the-floor', 'off-beats', 'bassline riff'],
    [MusicalDimension.HARMONIC_COMPLEXITY]: ['simple', 'complex', 'sophisticated', 'extended chords', 'altered chords', 'secondary dominants', 'modal interchange', 'chromatic', 'diatonic', 'functional harmony', 'voice leading', 'counterpoint'],
    [MusicalDimension.MELODIC_DEVELOPMENT]: ['motivic', 'thematic', 'development', 'variation', 'transformation', 'sequence', 'imitation', 'fugue', 'canon', 'improvisational', 'linear', 'contour', 'shape'],
    [MusicalDimension.DYNAMIC_EXPRESSION]: ['expressive', 'dynamic', 'phrasing', 'crescendo', 'diminuendo', 'accent', 'emphasis', 'articulation', 'legato', 'staccato', 'tenuto', 'fermata'],
    [MusicalDimension.VOICE_LEADING]: ['smooth', 'contrary motion', 'oblique motion', 'parallel motion', 'voice leading', 'counterpoint', 'polyphony', 'homophony', 'chordal', 'linear']
};

const INITIAL_PREFERENCES: LearnedPreferences = {
    [MusicalDimension.STYLE]: {},
    [MusicalDimension.MOOD]: {},
    [MusicalDimension.KEY]: {},
    [MusicalDimension.INSTRUMENT]: {},
    [MusicalDimension.HUMANIZATION]: {},
    [MusicalDimension.PATTERN]: {},
    [MusicalDimension.HARMONIC_COMPLEXITY]: {},
    [MusicalDimension.MELODIC_DEVELOPMENT]: {},
    [MusicalDimension.DYNAMIC_EXPRESSION]: {},
    [MusicalDimension.VOICE_LEADING]: {},
};

/**
 * Prune preferences to prevent memory bloat
 */
const prunePreferences = (prefs: LearnedPreferences): LearnedPreferences => {
    const pruned = { ...prefs };
    
    // Limit each preference dimension to top N items
    Object.keys(pruned).forEach(key => {
        if (key === 'melodic_intervals' || key === 'rhythmic_patterns' || key === 'note_density') {
            // Skip these special keys
            return;
        }
        
        const dimension = pruned[key as MusicalDimension];
        if (dimension && typeof dimension === 'object') {
            const entries = Object.entries(dimension);
            if (entries.length > MAX_PREFERENCES_PER_DIMENSION) {
                // Keep only the top weighted items
                const sorted = entries.sort((a, b) => (b[1] as number) - (a[1] as number));
                pruned[key as MusicalDimension] = Object.fromEntries(
                    sorted.slice(0, MAX_PREFERENCES_PER_DIMENSION)
                ) as PreferenceWeights;
            }
        }
    });
    
    // Limit melodic intervals
    if (pruned.melodic_intervals && pruned.melodic_intervals.length > MAX_INTERVALS) {
        pruned.melodic_intervals = pruned.melodic_intervals.slice(-MAX_INTERVALS);
    }
    
    // Limit rhythmic patterns
    if (pruned.rhythmic_patterns && pruned.rhythmic_patterns.length > MAX_RHYTHMS) {
        pruned.rhythmic_patterns = pruned.rhythmic_patterns.slice(-MAX_RHYTHMS);
    }
    
    return pruned;
};

const getInitialState = (): LearningSystemState => {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            // Basic validation and migration for older states
            if (parsed.preferences && typeof parsed.sampleCount === 'number') {
                // Cap sample count to prevent infinite growth
                if (parsed.sampleCount > MAX_SAMPLE_COUNT) {
                    parsed.sampleCount = MAX_SAMPLE_COUNT;
                }
                
                // Ensure ALL dimensions exist with proper structure
                Object.values(MusicalDimension).forEach(dimension => {
                    if (!parsed.preferences[dimension]) {
                        parsed.preferences[dimension] = {};
                    }
                });
                
                // Prune preferences to prevent bloat
                parsed.preferences = prunePreferences(parsed.preferences);

                return {
                    isEnabled: parsed.isEnabled ?? false,
                    preferences: parsed.preferences,
                    sampleCount: parsed.sampleCount,
                    confidence: parsed.confidence ?? Math.min(100, (parsed.sampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
                };
            }
        }
    } catch (error) {
        console.error("Failed to load learning state from localStorage:", error);
    }
    return {
        isEnabled: false,
        preferences: INITIAL_PREFERENCES,
        sampleCount: 0,
        confidence: 0,
    };
};

const getDataFilePath = async (): Promise<string> => {
    // For Electron or Node.js environment
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
        return (window as any).electronAPI.getDataPath(DATA_DIR, DATA_FILE);
    }
    
    // For browser with File System Access API (Chrome/Edge)
    if ('showDirectoryPicker' in window) {
        try {
            const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
            const fileHandle = await dirHandle.getFileHandle(DATA_FILE, { create: true });
            return fileHandle;
        } catch (err) {
            console.warn('File System Access API not available or denied');
        }
    }
    
    // Fallback to localStorage
    return 'localStorage';
};

export const useLearningSystem = () => {
    const [state, setState] = useState<LearningSystemState>(getInitialState);
    const [isAutoSaving, setIsAutoSaving] = useState(false);

    // Auto-save to file every 30 seconds
    useEffect(() => {
        let isMounted = true;
        const autoSave = async () => {
            if (isAutoSaving || !isMounted) return;
            
            setIsAutoSaving(true);
            try {
                await saveToFile(state);
                if (isMounted) {
                    console.log('Auto-saved learning data at', new Date().toISOString());
                }
            } catch (error) {
                if (isMounted) {
                    console.error('Auto-save failed:', error);
                }
            } finally {
                if (isMounted) {
                    setIsAutoSaving(false);
                }
            }
        };

        const interval = setInterval(autoSave, AUTO_SAVE_INTERVAL);
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [state, isAutoSaving]);

    // Load from file on mount
    useEffect(() => {
        let isMounted = true;
        const loadFromFile = async () => {
            try {
                const data = await readFromFile();
                if (data && isMounted) {
                    setState(data);
                    console.log('Loaded learning data from file');
                }
            } catch (error) {
                if (isMounted) {
                    console.error('Failed to load from file, using localStorage:', error);
                }
            }
        };

        loadFromFile().catch(err => {
            if (isMounted) {
                console.error('Error loading data:', err);
            }
        });
        
        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        let isMounted = true;
        const saveToLocalStorage = () => {
            if (!isMounted) return;
            try {
                const stateToStore = {
                    isEnabled: state.isEnabled,
                    preferences: state.preferences,
                    sampleCount: state.sampleCount,
                    confidence: state.confidence,
                };
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToStore));
                console.log('Learning state saved:', { sampleCount: state.sampleCount, confidence: state.confidence });
            } catch (error) {
                console.error("Failed to save learning state to localStorage:", error);
                // Handle quota exceeded error
                if (error.name === 'QuotaExceededError') {
                    console.error('LocalStorage quota exceeded. Consider clearing old data.');
                }
            }
        };
        
        saveToLocalStorage();
        
        return () => {
            isMounted = false;
        };
    }, [state]);
    
    const toggleLearning = useCallback(() => {
        setState(s => ({ ...s, isEnabled: !s.isEnabled }));
    }, []);

    const resetLearning = useCallback(() => {
        if (window.confirm("Are you sure you want to reset all learned preferences? This action cannot be undone.")) {
            setState({
                isEnabled: state.isEnabled,
                preferences: INITIAL_PREFERENCES,
                sampleCount: 0,
                confidence: 0,
            });
        }
    }, [state.isEnabled]);

    const updatePreferences = useCallback((dimension: MusicalDimension, keyword: string, action: FeedbackAction) => {
        setState(s => {
            const newPrefs = { ...s.preferences };
            const weights: PreferenceWeights = { ...newPrefs[dimension] };
            const currentWeight = weights[keyword] || 0.1;

            let newWeight = currentWeight;
            if (action === FeedbackAction.LIKE || action === FeedbackAction.DOWNLOAD) {
                newWeight += LEARNING_RATE;
            } else if (action === FeedbackAction.DISLIKE) {
                newWeight -= LEARNING_RATE;
            }
            // REGENERATE is a milder dislike
            else if (action === FeedbackAction.REGENERATE) {
                newWeight -= LEARNING_RATE / 2;
            }
            
            weights[keyword] = Math.max(0.1, Math.min(1.0, newWeight)); // Clamp weight
            newPrefs[dimension] = weights;
            
            const newSampleCount = s.sampleCount + 1;

            return {
                ...s,
                preferences: newPrefs,
                sampleCount: newSampleCount,
                confidence: Math.min(100, (newSampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };
        });
    }, []);
    
    const handleFeedback = useCallback((description: string, action: FeedbackAction) => {
        if (!state.isEnabled) return;

        const lowercasedDescription = description.toLowerCase();
        
        Object.entries(KEYWORD_MAP).forEach(([dimension, keywords]) => {
            keywords.forEach(keyword => {
                const keywordRegex = new RegExp(`\\b${keyword.replace(/ /g, '\\s+')}\\b`);
                if (keywordRegex.test(lowercasedDescription)) {
                    updatePreferences(dimension as MusicalDimension, keyword, action);
                }
            });
        });

    }, [state.isEnabled, updatePreferences]);

    const handleBulkFeedback = useCallback((descriptions: string[], action: FeedbackAction) => {
        if (!state.isEnabled || descriptions.length === 0) return;

        const weightAdjustments: Partial<Record<MusicalDimension, PreferenceWeights>> = {};

        descriptions.forEach(description => {
            const lowercasedDescription = description.toLowerCase();

            Object.entries(KEYWORD_MAP).forEach(([dimensionStr, keywords]) => {
                const dimension = dimensionStr as MusicalDimension;
                keywords.forEach(keyword => {
                    const keywordRegex = new RegExp(`\\b${keyword.replace(/ /g, '\\s+')}\\b`);
                    if (keywordRegex.test(lowercasedDescription)) {
                        if (!weightAdjustments[dimension]) {
                            weightAdjustments[dimension] = {};
                        }
                        if (!weightAdjustments[dimension]![keyword]) {
                            weightAdjustments[dimension]![keyword] = 0;
                        }

                        let delta = 0;
                        if (action === FeedbackAction.LIKE || action === FeedbackAction.DOWNLOAD) {
                            delta = LEARNING_RATE;
                        } else if (action === FeedbackAction.DISLIKE) {
                            delta = -LEARNING_RATE;
                        } else if (action === FeedbackAction.REGENERATE) {
                            delta = -LEARNING_RATE / 2;
                        }
                        
                        weightAdjustments[dimension]![keyword]! += delta;
                    }
                });
            });
        });

        setState(s => {
            const newPrefs = JSON.parse(JSON.stringify(s.preferences));

            Object.entries(weightAdjustments).forEach(([dimensionStr, adjustments]) => {
                const dimension = dimensionStr as MusicalDimension;
                const currentWeights = newPrefs[dimension];
                Object.entries(adjustments).forEach(([keyword, delta]) => {
                    const currentWeight = currentWeights[keyword] || 0.1;
                    const newWeight = currentWeight + delta;
                    currentWeights[keyword] = Math.max(0.1, Math.min(1.0, newWeight));
                });
            });

            const newSampleCount = s.sampleCount + descriptions.length;

            return {
                ...s,
                preferences: newPrefs,
                sampleCount: newSampleCount,
                confidence: Math.min(100, (newSampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };
        });
    }, [state.isEnabled]);

    /**
     * 🎯 NEW: Learn from actual MIDI patterns when user rates them
     * This extracts melodic intervals, rhythms, and chord progressions
     */
    const learnFromMidiPattern = useCallback((result: any, feedback: 'like' | 'dislike') => {
        if (!state.isEnabled) return;
        
        console.log(`🎓 Learning from MIDI pattern (${feedback})...`);
        
        try {
            // Extract melodic intervals from melody track
            const melodyTrack = result.tracks?.find((t: any) => 
                t.trackName?.toLowerCase().includes('melody') || 
                t.trackName?.toLowerCase().includes('lead')
            );
            
            if (melodyTrack && melodyTrack.notes && Array.isArray(melodyTrack.notes) && melodyTrack.notes.length > 1) {
                const intervals: number[] = [];
                const rhythms: number[] = [];
                
                // Calculate intervals between consecutive notes
                for (let i = 1; i < melodyTrack.notes.length; i++) {
                    const prevNote = melodyTrack.notes[i - 1];
                    const currNote = melodyTrack.notes[i];
                    if (!prevNote || !currNote || typeof prevNote.note !== 'number' || typeof currNote.note !== 'number') {
                        continue;
                    }
                    const interval = currNote.note - prevNote.note;
                    intervals.push(interval);
                    
                    // Extract rhythm (duration)
                    if (melodyTrack.notes[i].duration) {
                        rhythms.push(melodyTrack.notes[i].duration);
                    }
                }
                
                console.log(`  📊 Extracted ${intervals.length} melodic intervals:`, intervals.slice(0, 10));
                console.log(`  🥁 Extracted ${rhythms.length} rhythm values:`, rhythms.slice(0, 10));
                
                // Update preferences with actual patterns
                setState(s => {
                    const newPrefs = JSON.parse(JSON.stringify(s.preferences));
                    
                    // Store melodic intervals (limited to prevent memory bloat)
                    if (feedback === 'like') {
                        // Add to learned patterns (or reinforce existing)
                        if (!newPrefs.melodic_intervals) {
                            newPrefs.melodic_intervals = [];
                        }
                        // Keep only the most recent MAX_INTERVALS - reduced for memory
                        newPrefs.melodic_intervals = [...newPrefs.melodic_intervals, ...intervals].slice(-MAX_INTERVALS);
                        
                        if (!newPrefs.rhythmic_patterns) {
                            newPrefs.rhythmic_patterns = [];
                        }
                        newPrefs.rhythmic_patterns = [...newPrefs.rhythmic_patterns, ...rhythms].slice(-MAX_RHYTHMS);
                        
                        // Calculate and store note density
                        const bpm = result.bpm || 120;
                        const bars = Math.ceil((melodyTrack.notes[melodyTrack.notes.length - 1].time || 8) / (60 / bpm * 4));
                        const noteDensity = melodyTrack.notes.length / bars;
                        newPrefs.note_density = (newPrefs.note_density || 8) * 0.7 + noteDensity * 0.3; // Weighted average
                        
                        console.log(`  ✅ Stored ${intervals.length} liked intervals, note density: ${noteDensity.toFixed(1)}/bar`);
                        
                        // 🎓 ALSO PERSIST TO LOCALSTORAGE for cross-generation learning
                        try {
                            // Update localStorage with liked patterns
                            const existingIntervals = localStorage.getItem('aiMusicStudioMelodicIntervals');
                            const intervalsArray = existingIntervals ? JSON.parse(existingIntervals) : [];
                            intervalsArray.push(...intervals);
                            const trimmedIntervals = intervalsArray.slice(-200);
                            localStorage.setItem('aiMusicStudioMelodicIntervals', JSON.stringify(trimmedIntervals));
                            
                            const existingRhythms = localStorage.getItem('aiMusicStudioRhythmicPatterns');
                            const rhythmsArray = existingRhythms ? JSON.parse(existingRhythms) : [];
                            rhythmsArray.push(...rhythms);
                            const trimmedRhythms = rhythmsArray.slice(-100);
                            localStorage.setItem('aiMusicStudioRhythmicPatterns', JSON.stringify(trimmedRhythms));
                            
                            localStorage.setItem('aiMusicStudioNoteDensity', JSON.stringify(noteDensity));
                            
                            console.log(`  💾 Persisted patterns to localStorage for future generations`);
                        } catch (e) {
                            console.warn('Could not persist to localStorage:', e);
                        }
                    } else if (feedback === 'dislike') {
                        // Remove similar patterns from learned data
                        if (newPrefs.melodic_intervals && newPrefs.melodic_intervals.length > 0) {
                            // Remove intervals that match disliked patterns
                            newPrefs.melodic_intervals = newPrefs.melodic_intervals.filter((int: number) => {
                                return !intervals.includes(int);
                            });
                            console.log(`  🗑️ Removed disliked patterns from memory`);
                        }
                    }
                    
                    // Cap sample count and prune data to prevent memory issues
                    const newSampleCount = Math.min(s.sampleCount + 1, MAX_SAMPLE_COUNT);
                    const prunedPrefs = prunePreferences(newPrefs);
                    
                    return {
                        ...s,
                        preferences: prunedPrefs,
                        sampleCount: newSampleCount,
                        confidence: Math.min(100, (newSampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
                    };
                });
            }
        } catch (error) {
            console.error('Failed to learn from MIDI pattern:', error);
        }
    }, [state.isEnabled]);
    
    const learnFromSnippetAnalysis = useCallback((analysis: SnippetAnalysisResult) => {
        if (!state.isEnabled) return;
        
        const descriptions = [
            { text: analysis.humanization, dimension: MusicalDimension.HUMANIZATION },
            { text: analysis.pattern, dimension: MusicalDimension.PATTERN },
        ];
        
        descriptions.forEach(({ text, dimension }) => {
            const lowercasedText = text.toLowerCase();
            const keywords = KEYWORD_MAP[dimension];
            
            keywords.forEach(keyword => {
                const keywordRegex = new RegExp(`\\b${keyword.replace(/ /g, '\\s+')}\\b`);
                if (keywordRegex.test(lowercasedText)) {
                    // We treat this as a strong "like"
                    updatePreferences(dimension, keyword, FeedbackAction.LIKE);
                }
            });
        });

    }, [state.isEnabled, updatePreferences]);


    // Data management functions
    const exportData = useCallback(async () => {
        try {
            // Collect all session data
            const sessionLibrary = localStorage.getItem('aiMusicStudioSessionLibrary');
            const lastActivity = localStorage.getItem('aiMusicStudioLastActivity');
            const processedFiles = localStorage.getItem('aiMusicStudioProcessedFiles');
            const apiKey = localStorage.getItem('aiMusicStudioApiKey');
            const apiEndpoint = localStorage.getItem('aiMusicStudioEndpoint');
            
            // Try to prefer the persisted state in localStorage so that exports
            // always include the most recently saved data even if another
            // hook instance updated it.
            let persisted: LearningSystemState | null = null;
            try {
                const stored = localStorage.getItem(STORAGE_KEY);
                if (stored) persisted = JSON.parse(stored);
            } catch (err) {
                // ignore and fallback to current hook state
            }

            const completeState: LearningSystemState = persisted ?? {
                isEnabled: state.isEnabled,
                preferences: state.preferences,
                sampleCount: state.sampleCount,
                confidence: state.confidence,
            };
            
            const dataToExport = {
                learningSystem: completeState,
                sessionLibrary: sessionLibrary ? JSON.parse(sessionLibrary) : [],
                lastActivity: lastActivity,
                processedFiles: processedFiles ? JSON.parse(processedFiles) : [],
                apiConfig: {
                    apiKey: apiKey || '',
                    endpoint: apiEndpoint || 'google'
                },
                timestamp: new Date().toISOString(),
                version: '2.1' // Updated version for better validation
            };
            
            const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-music-studio-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            // Save backup timestamp
            localStorage.setItem('aiMusicStudioLastBackup', new Date().toISOString());
            
            console.log('Export successful:', { 
                sampleCount: completeState.sampleCount, 
                confidence: completeState.confidence,
                sessionItems: dataToExport.sessionLibrary.length 
            });
        } catch (error) {
            console.error('Export failed:', error);
            throw error;
        }
    }, [state]);

    const importData = useCallback(async (file: File) => {
        try {
            const text = await file.text();
            const importedData = JSON.parse(text);
            
            if (!importedData.learningSystem) {
                throw new Error('Invalid backup file format: missing learningSystem');
            }

            const learningData = importedData.learningSystem;
            
            // Validate structure
            if (!learningData.preferences || typeof learningData.sampleCount !== 'number') {
                throw new Error('Invalid learning system data structure');
            }

            // Ensure all dimensions exist
            Object.values(MusicalDimension).forEach(dimension => {
                if (!learningData.preferences[dimension]) {
                    learningData.preferences[dimension] = {};
                }
            });

            // Update state with imported data
            const newState: LearningSystemState = {
                isEnabled: learningData.isEnabled ?? false,
                preferences: learningData.preferences,
                sampleCount: learningData.sampleCount,
                confidence: learningData.confidence ?? Math.min(100, (learningData.sampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };

            setState(newState);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
            // Notify other hook instances in the same window to update their state
            try {
                window.dispatchEvent(new CustomEvent('aiMusicStudioLearningStateUpdated', { detail: newState }));
            } catch (err) {
                // ignore
            }
            
            // Restore session library if available
            if (importedData.sessionLibrary) {
                localStorage.setItem('aiMusicStudioSessionLibrary', JSON.stringify(importedData.sessionLibrary));
            }
            
            // Restore last activity if available
            if (importedData.lastActivity) {
                localStorage.setItem('aiMusicStudioLastActivity', importedData.lastActivity);
            }
            
            // Restore processed files if available
            if (importedData.processedFiles) {
                localStorage.setItem('aiMusicStudioProcessedFiles', JSON.stringify(importedData.processedFiles));
            }
            
            console.log('Import successful:', { sampleCount: newState.sampleCount, confidence: newState.confidence });
        } catch (error) {
            console.error('Import failed:', error);
            throw error;
        }
    }, []);

    const getDataStats = useCallback(async () => {
        try {
            const lastBackup = localStorage.getItem('aiMusicStudioLastBackup');
            const sessionLibrary = localStorage.getItem('aiMusicStudioSessionLibrary');
            const sessionLibraryData = sessionLibrary ? JSON.parse(sessionLibrary) : [];
            
            return {
                samples: state.sampleCount,
                lastBackup: lastBackup ? new Date(lastBackup) : null,
                dbSize: JSON.stringify(state).length + (sessionLibrary ? sessionLibrary.length : 0),
                sessionItems: sessionLibraryData.length
            };
        } catch (error) {
            console.error('Failed to get data stats:', error);
            return {
                samples: 0,
                lastBackup: null,
                dbSize: 0,
                sessionItems: 0
            };
        }
    }, [state]);

    const isInitialized = true; // Always initialized since we use localStorage

    // Manual data loading function
    const loadDataFromFile = useCallback(async (file: File) => {
        try {
            const text = await file.text();
            const importedData = JSON.parse(text);
            
            if (!importedData.learningSystem) {
                throw new Error('Invalid backup file format: missing learningSystem');
            }

            const learningData = importedData.learningSystem;
            
            // Validate structure
            if (!learningData.preferences || typeof learningData.sampleCount !== 'number') {
                throw new Error('Invalid learning system data structure');
            }

            // Ensure all dimensions exist
            Object.values(MusicalDimension).forEach(dimension => {
                if (!learningData.preferences[dimension]) {
                    learningData.preferences[dimension] = {};
                }
            });

            // Update state with imported data
            const newState: LearningSystemState = {
                isEnabled: learningData.isEnabled ?? false,
                preferences: learningData.preferences,
                sampleCount: learningData.sampleCount,
                confidence: learningData.confidence ?? Math.min(100, (learningData.sampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };

            setState(newState);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
            // Notify other hook instances in the same window to update their state
            try {
                window.dispatchEvent(new CustomEvent('aiMusicStudioLearningStateUpdated', { detail: newState }));
            } catch (err) {
                // ignore
            }
            
            // Restore session library if available
            if (importedData.sessionLibrary) {
                localStorage.setItem('aiMusicStudioSessionLibrary', JSON.stringify(importedData.sessionLibrary));
            }
            
            // Restore last activity if available
            if (importedData.lastActivity) {
                localStorage.setItem('aiMusicStudioLastActivity', importedData.lastActivity);
            }
            
            // Restore processed files if available
            if (importedData.processedFiles) {
                localStorage.setItem('aiMusicStudioProcessedFiles', JSON.stringify(importedData.processedFiles));
            }
            
            // Restore API config if available
            if (importedData.apiConfig) {
                localStorage.setItem('aiMusicStudioApiKey', importedData.apiConfig.apiKey || '');
                localStorage.setItem('aiMusicStudioEndpoint', importedData.apiConfig.endpoint || 'google');
            }
            
            localStorage.setItem('aiMusicStudioLastBackup', new Date().toISOString());
            
            console.log('Manual load successful:', { sampleCount: newState.sampleCount, confidence: newState.confidence });
            
            return true;
        } catch (error) {
            console.error('Failed to load data from file:', error);
            throw error;
        }
    }, []);

    // Listen for updates dispatched by other hook instances in the same window.
    useEffect(() => {
        const handler = (ev: Event) => {
            try {
                // CustomEvent carries the new state in detail
                const custom = ev as CustomEvent<LearningSystemState>;
                if (custom && custom.detail) {
                    setState(custom.detail);
                }
            } catch (err) {
                // ignore malformed events
            }
        };

        window.addEventListener('aiMusicStudioLearningStateUpdated', handler as EventListener);
        return () => window.removeEventListener('aiMusicStudioLearningStateUpdated', handler as EventListener);
    }, []);

    // Check if data exists in localStorage
    const hasStoredData = useCallback(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored && stored !== 'null' && stored !== '{}';
        } catch (error) {
            return false;
        }
    }, []);

    /**
     * 🎵 NEW: Learn from extracted MIDI patterns (bulk upload)
     * This merges patterns from uploaded MIDI files into the learning system
     */
    const learnFromExtractedPatterns = useCallback((patterns: any) => {
        if (!state.isEnabled) return;
        
        console.log(`🎓 Learning from extracted patterns...`);
        
        try {
            setState(s => {
                const newPrefs = JSON.parse(JSON.stringify(s.preferences));
                
                // Merge melodic intervals
                if (patterns.melodic_intervals && patterns.melodic_intervals.length > 0) {
                    if (!newPrefs.melodic_intervals) {
                        newPrefs.melodic_intervals = [];
                    }
                    // Add new patterns, keeping only the most recent MAX_INTERVALS
                    newPrefs.melodic_intervals = [
                        ...newPrefs.melodic_intervals,
                        ...patterns.melodic_intervals
                    ].slice(-MAX_INTERVALS);
                    
                    console.log(`  ✅ Stored ${patterns.melodic_intervals.length} melodic patterns (total: ${newPrefs.melodic_intervals.length})`);
                }
                
                // Merge rhythmic patterns
                if (patterns.rhythmic_patterns && patterns.rhythmic_patterns.length > 0) {
                    if (!newPrefs.rhythmic_patterns) {
                        newPrefs.rhythmic_patterns = [];
                    }
                    newPrefs.rhythmic_patterns = [
                        ...newPrefs.rhythmic_patterns,
                        ...patterns.rhythmic_patterns
                    ].slice(-MAX_RHYTHMS);
                    
                    console.log(`  🥁 Stored ${patterns.rhythmic_patterns.length} rhythmic patterns (total: ${newPrefs.rhythmic_patterns.length})`);
                }
                
                // Update note density (weighted average)
                if (patterns.note_density) {
                    const currentDensity = newPrefs.note_density || 8;
                    newPrefs.note_density = currentDensity * 0.7 + patterns.note_density * 0.3;
                    console.log(`  📊 Updated note density: ${newPrefs.note_density.toFixed(1)} notes/bar`);
                }
                
                // Update velocity profile
                if (patterns.velocity_profile) {
                    newPrefs.velocity_profile = patterns.velocity_profile;
                    console.log(`  🎚️ Updated velocity profile: ${patterns.velocity_profile.min}-${patterns.velocity_profile.max} (avg: ${patterns.velocity_profile.avg.toFixed(0)})`);
                }
                
                // Prune to prevent memory bloat
                const prunedPrefs = prunePreferences(newPrefs);
                const newSampleCount = Math.min(s.sampleCount + 1, MAX_SAMPLE_COUNT);
                
                return {
                    ...s,
                    preferences: prunedPrefs,
                    sampleCount: newSampleCount,
                    confidence: Math.min(100, (newSampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
                };
            });
        } catch (error) {
            console.error('Failed to learn from extracted patterns:', error);
        }
    }, [state.isEnabled]);

    return {
        ...state,
        toggleLearning,
        resetLearning,
        handleFeedback,
        handleBulkFeedback,
        learnFromSnippetAnalysis,
        learnFromMidiPattern, // 🎯 Learn from actual MIDI patterns (rating feedback)
        learnFromExtractedPatterns, // 🎵 NEW: Learn from extracted patterns (bulk upload)
        exportData,
        importData,
        getDataStats,
        isInitialized,
        loadDataFromFile,
        hasStoredData,
    };
};

// Add file I/O functions
const saveToFile = async (state: LearningSystemState) => {
    const dataToSave = {
        learningSystem: state,
        sessionLibrary: localStorage.getItem('aiMusicStudioSessionLibrary'),
        lastActivity: localStorage.getItem('aiMusicStudioLastActivity'),
        timestamp: new Date().toISOString(),
    };

    // If using Electron
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await (window as any).electronAPI.saveData(DATA_DIR, DATA_FILE, dataToSave);
        return;
    }

    // If using File System Access API
    if ('showDirectoryPicker' in window) {
        try {
            const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
            const fileHandle = await dirHandle.getFileHandle(DATA_FILE, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(JSON.stringify(dataToSave, null, 2));
            await writable.close();
            return;
        } catch (err) {
            console.warn('File System Access API save failed:', err);
        }
    }

    // Fallback to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const readFromFile = async (): Promise<LearningSystemState | null> => {
    // If using Electron
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
        const data = await (window as any).electronAPI.loadData(DATA_DIR, DATA_FILE);
        return data?.learningSystem || null;
    }

    // If using File System Access API
    if ('showDirectoryPicker' in window) {
        try {
            const dirHandle = await (window as any).showDirectoryPicker({ mode: 'read' });
            const fileHandle = await dirHandle.getFileHandle(DATA_FILE);
            const file = await fileHandle.getFile();
            const text = await file.text();
            const data = JSON.parse(text);
            return data.learningSystem || null;
        } catch (err) {
            console.warn('File System Access API read failed:', err);
        }
    }

    // Fallback to localStorage
    return null;
};