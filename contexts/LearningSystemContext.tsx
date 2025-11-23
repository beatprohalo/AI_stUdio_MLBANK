import React, { createContext, useContext, ReactNode, useState, useEffect, useCallback } from 'react';
import { LearningSystemState, LearnedPreferences, MusicalDimension, FeedbackAction, PreferenceWeights, SnippetAnalysisResult } from '../types';

const STORAGE_KEY = 'aiMusicStudioLearningSystem';
const LEARNING_RATE = 0.1;
const MAX_CONFIDENCE_SAMPLES = 50;
const AUTO_SAVE_INTERVAL = 30000; // Auto-save every 30 seconds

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

const getInitialState = (): LearningSystemState => {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.preferences && typeof parsed.sampleCount === 'number') {
                Object.values(MusicalDimension).forEach(dimension => {
                    if (!parsed.preferences[dimension]) {
                        parsed.preferences[dimension] = {};
                    }
                });

                // **LOAD LEARNED MELODIC INTERVALS FROM UPLOADED MIDI FILES**
                const storedIntervals = window.localStorage.getItem('aiMusicStudioMelodicIntervals');
                if (storedIntervals) {
                    try {
                        const intervals = JSON.parse(storedIntervals);
                        if (Array.isArray(intervals) && intervals.length > 0) {
                            parsed.preferences.melodic_intervals = intervals;
                            console.log(`🎓 Loaded ${intervals.length} learned melodic intervals from storage`);
                        }
                    } catch (e) {
                        console.warn('Failed to parse melodic intervals:', e);
                    }
                }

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
    
    // Load melodic intervals even for fresh state
    const initialPrefs = { ...INITIAL_PREFERENCES };
    const storedIntervals = window.localStorage.getItem('aiMusicStudioMelodicIntervals');
    if (storedIntervals) {
        try {
            const intervals = JSON.parse(storedIntervals);
            if (Array.isArray(intervals) && intervals.length > 0) {
                initialPrefs.melodic_intervals = intervals;
                console.log(`🎓 Loaded ${intervals.length} learned melodic intervals (fresh state)`);
            }
        } catch (e) {
            console.warn('Failed to parse melodic intervals:', e);
        }
    }
    
    return {
        isEnabled: false,
        preferences: initialPrefs,
        sampleCount: 0,
        confidence: 0,
    };
};

interface LearningSystemContextType extends LearningSystemState {
    toggleLearning: () => void;
    resetLearning: () => void;
    handleFeedback: (description: string, action: FeedbackAction) => void;
    handleBulkFeedback: (descriptions: string[], action: FeedbackAction) => void;
    learnFromSnippetAnalysis: (analysis: SnippetAnalysisResult) => void;
    learnFromMidiPattern: (result: any, feedback: 'like' | 'dislike') => void; // 🎯 Learn from MIDI patterns (rating)
    learnFromExtractedPatterns: (patterns: any) => void; // 🎵 NEW: Learn from extracted patterns (bulk upload)
    exportData: () => Promise<void>;
    importData: (file?: File) => Promise<void>;
    getDataStats: () => Promise<{ 
        samples: number; 
        lastBackup: Date | null; 
        dbSize: number; 
        sessionItems: number;
        fileExists?: boolean;
        filePath?: string;
        lastModified?: Date | null;
    }>;
    isInitialized: boolean;
    loadDataFromFile: (file: File) => Promise<boolean>;
    hasStoredData: () => boolean;
    openDataDirectory: () => Promise<boolean>;
}

const LearningSystemContext = createContext<LearningSystemContextType | undefined>(undefined);

export const LearningSystemProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [state, setState] = useState<LearningSystemState>(getInitialState);
    const [isAutoSaving, setIsAutoSaving] = useState(false);
    const [dataDirectory, setDataDirectory] = useState<string>('');

    // Load data from file on mount (Electron) or localStorage (browser)
    useEffect(() => {
        const loadInitialData = async () => {
            if (window.electronAPI) {
                try {
                    const data = await window.electronAPI.loadLearningData();
                    if (data?.learningSystem) {
                        const learningData = data.learningSystem;
                        Object.values(MusicalDimension).forEach(dimension => {
                            if (!learningData.preferences[dimension]) {
                                learningData.preferences[dimension] = {};
                            }
                        });
                        setState(learningData);
                        console.log('✅ Loaded learning data from file system');
                    } else {
                        console.log('ℹ️ No existing learning data file found, starting fresh');
                    }

                    // Get and display data directory path
                    const dir = await window.electronAPI.getDataDirectory();
                    setDataDirectory(dir);
                    console.log('📁 Data directory:', dir);
                } catch (error) {
                    console.error('Failed to load from file, using localStorage:', error);
                }
            }
        };

        loadInitialData();
    }, []);

    // Auto-save to file system (Electron) or localStorage (browser)
    // Use useRef to track last saved state and prevent excessive saves
    const lastSavedStateRef = React.useRef<string>('');
    const isSavingRef = React.useRef<boolean>(false);

    useEffect(() => {
        let saveTimeoutId: NodeJS.Timeout | null = null;
        let intervalId: NodeJS.Timeout | null = null;

        const autoSave = async () => {
            if (isSavingRef.current) return;
            
            // Check if state actually changed to prevent infinite loops
            const currentStateString = JSON.stringify(state);
            if (currentStateString === lastSavedStateRef.current) {
                return;
            }
            
            isSavingRef.current = true;
            try {
                const dataToSave = {
                    learningSystem: {
                        isEnabled: state.isEnabled,
                        preferences: state.preferences,
                        sampleCount: state.sampleCount,
                        confidence: state.confidence,
                    },
                    sessionLibrary: localStorage.getItem('aiMusicStudioSessionLibrary'),
                    lastActivity: localStorage.getItem('aiMusicStudioLastActivity'),
                    processedFiles: localStorage.getItem('aiMusicStudioProcessedFiles'),
                    apiConfig: {
                        apiKey: localStorage.getItem('aiMusicStudioApiKey') || '',
                        endpoint: localStorage.getItem('aiMusicStudioEndpoint') || 'google'
                    },
                    timestamp: new Date().toISOString(),
                    version: '2.1'
                };

                if (window.electronAPI) {
                    // Save to file system via Electron
                    const result = await window.electronAPI.saveLearningData(dataToSave);
                    if (result.success) {
                        lastSavedStateRef.current = currentStateString;
                        console.log('💾 Auto-saved to file system');
                    } else {
                        console.error('Auto-save failed:', result.error);
                    }
                } else {
                    // Fallback to localStorage
                    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave.learningSystem));
                    lastSavedStateRef.current = currentStateString;
                    console.log('💾 Auto-saved to localStorage');
                }
            } catch (error) {
                console.error('Auto-save error:', error);
            } finally {
                isSavingRef.current = false;
            }
        };

        // Debounce: Only save 2 seconds after the last state change
        if (saveTimeoutId) clearTimeout(saveTimeoutId);
        saveTimeoutId = setTimeout(autoSave, 2000);

        // Set up periodic auto-save every 30 seconds (only if no recent manual save)
        if (intervalId) clearInterval(intervalId);
        intervalId = setInterval(() => {
            if (!isSavingRef.current) autoSave();
        }, AUTO_SAVE_INTERVAL);

        return () => {
            if (saveTimeoutId) clearTimeout(saveTimeoutId);
            if (intervalId) clearInterval(intervalId);
        };
    }, [state]);

    // Listen for storage events (cross-tab synchronization)
    useEffect(() => {
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY && e.newValue) {
                try {
                    const newState = JSON.parse(e.newValue);
                    if (newState.preferences && typeof newState.sampleCount === 'number') {
                        setState(newState);
                        console.log('Learning state synchronized from another tab');
                    }
                } catch (error) {
                    console.error('Failed to parse storage event:', error);
                }
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Listen for custom events (same-tab synchronization for backwards compatibility)
    useEffect(() => {
        const handler = (ev: Event) => {
            try {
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

    const toggleLearning = useCallback(() => {
        setState(s => ({ ...s, isEnabled: !s.isEnabled }));
    }, []);

    const resetLearning = useCallback(() => {
        if (window.confirm("Are you sure you want to reset all learned preferences? This action cannot be undone.")) {
            setState(s => ({
                isEnabled: s.isEnabled,
                preferences: INITIAL_PREFERENCES,
                sampleCount: 0,
                confidence: 0,
            }));
        }
    }, []);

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
            } else if (action === FeedbackAction.REGENERATE) {
                newWeight -= LEARNING_RATE / 2;
            }
            
            weights[keyword] = Math.max(0.1, Math.min(1.0, newWeight));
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
     */
    const learnFromMidiPattern = useCallback((result: any, feedback: 'like' | 'dislike') => {
        if (!state.isEnabled) return;
        
        console.log(`🎓 Learning from MIDI pattern (${feedback})...`);
        
        try {
            const melodyTrack = result.tracks?.find((t: any) => 
                t.trackName?.toLowerCase().includes('melody') || 
                t.trackName?.toLowerCase().includes('lead')
            );
            
            if (melodyTrack && melodyTrack.notes && melodyTrack.notes.length > 1) {
                const intervals: number[] = [];
                const rhythms: number[] = [];
                
                for (let i = 1; i < melodyTrack.notes.length; i++) {
                    const interval = melodyTrack.notes[i].note - melodyTrack.notes[i - 1].note;
                    intervals.push(interval);
                    if (melodyTrack.notes[i].duration) {
                        rhythms.push(melodyTrack.notes[i].duration);
                    }
                }
                
                console.log(`  📊 Extracted ${intervals.length} melodic intervals`);
                
                setState(s => {
                    const newPrefs = JSON.parse(JSON.stringify(s.preferences));
                    
                    if (feedback === 'like') {
                        if (!newPrefs.melodic_intervals) {
                            newPrefs.melodic_intervals = [];
                        }
                        newPrefs.melodic_intervals = [...newPrefs.melodic_intervals, ...intervals].slice(-100);
                        
                        if (!newPrefs.rhythmic_pattern) {
                            newPrefs.rhythmic_pattern = [];
                        }
                        newPrefs.rhythmic_pattern = [...newPrefs.rhythmic_pattern, ...rhythms].slice(-100);
                        
                        const bpm = result.bpm || 120;
                        const bars = Math.ceil((melodyTrack.notes[melodyTrack.notes.length - 1].time || 8) / (60 / bpm * 4));
                        const noteDensity = melodyTrack.notes.length / bars;
                        newPrefs.note_density = (newPrefs.note_density || 8) * 0.7 + noteDensity * 0.3;
                        
                        console.log(`  ✅ Stored ${intervals.length} liked intervals`);
                    } else if (feedback === 'dislike') {
                        if (newPrefs.melodic_intervals && newPrefs.melodic_intervals.length > 0) {
                            newPrefs.melodic_intervals = newPrefs.melodic_intervals.filter((int: number) => {
                                return !intervals.includes(int);
                            });
                            console.log(`  🗑️ Removed disliked patterns`);
                        }
                    }
                    
                    return {
                        ...s,
                        preferences: newPrefs,
                        sampleCount: s.sampleCount + 1,
                        confidence: Math.min(100, ((s.sampleCount + 1) / MAX_CONFIDENCE_SAMPLES) * 100),
                    };
                });
            }
        } catch (error) {
            console.error('Failed to learn from MIDI pattern:', error);
        }
    }, [state.isEnabled]);
    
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
                    newPrefs.melodic_intervals = [
                        ...newPrefs.melodic_intervals,
                        ...patterns.melodic_intervals
                    ].slice(-100); // Keep last 100 patterns
                    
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
                    ].slice(-100);
                    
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
                
                return {
                    ...s,
                    preferences: newPrefs,
                    sampleCount: s.sampleCount + 1,
                    confidence: Math.min(100, ((s.sampleCount + 1) / MAX_CONFIDENCE_SAMPLES) * 100),
                };
            });
        } catch (error) {
            console.error('Failed to learn from extracted patterns:', error);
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
                    updatePreferences(dimension, keyword, FeedbackAction.LIKE);
                }
            });
        });
    }, [state.isEnabled, updatePreferences]);

    const exportData = useCallback(async () => {
        try {
            // Get the latest state
            const completeState = state;
            
            const sessionLibrary = localStorage.getItem('aiMusicStudioSessionLibrary');
            const lastActivity = localStorage.getItem('aiMusicStudioLastActivity');
            const processedFiles = localStorage.getItem('aiMusicStudioProcessedFiles');
            const apiKey = localStorage.getItem('aiMusicStudioApiKey');
            const apiEndpoint = localStorage.getItem('aiMusicStudioEndpoint');
            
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
                version: '2.1'
            };

            // Use Electron dialog if available
            if (window.electronAPI) {
                const result = await window.electronAPI.exportLearningData(dataToExport);
                if (result.success) {
                    localStorage.setItem('aiMusicStudioLastBackup', new Date().toISOString());
                    console.log('✅ Export successful to:', result.path);
                } else if (!result.cancelled) {
                    throw new Error(result.error || 'Export failed');
                }
                return;
            }
            
            // Fallback to browser download
            const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-music-studio-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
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

    const importData = useCallback(async (file?: File) => {
        try {
            let importedData;

            // Use Electron dialog if available and no file provided
            if (window.electronAPI && !file) {
                const result = await window.electronAPI.importLearningData();
                if (result.success && result.data) {
                    importedData = result.data;
                } else if (result.cancelled) {
                    return; // User cancelled
                } else {
                    throw new Error(result.error || 'Import failed');
                }
            } else if (file) {
                // Use provided file (browser fallback)
                const text = await file.text();
                importedData = JSON.parse(text);
            } else {
                throw new Error('No import method available');
            }
            
            if (!importedData.learningSystem) {
                throw new Error('Invalid backup file format: missing learningSystem');
            }

            const learningData = importedData.learningSystem;
            
            if (!learningData.preferences || typeof learningData.sampleCount !== 'number') {
                throw new Error('Invalid learning system data structure');
            }

            Object.values(MusicalDimension).forEach(dimension => {
                if (!learningData.preferences[dimension]) {
                    learningData.preferences[dimension] = {};
                }
            });

            const newState: LearningSystemState = {
                isEnabled: learningData.isEnabled ?? false,
                preferences: learningData.preferences,
                sampleCount: learningData.sampleCount,
                confidence: learningData.confidence ?? Math.min(100, (learningData.sampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };

            setState(newState);
            
            // Save to appropriate storage
            if (window.electronAPI) {
                await window.electronAPI.saveLearningData({
                    learningSystem: newState,
                    sessionLibrary: importedData.sessionLibrary,
                    lastActivity: importedData.lastActivity,
                    processedFiles: importedData.processedFiles,
                    apiConfig: importedData.apiConfig,
                    timestamp: new Date().toISOString(),
                    version: '2.1'
                });
            } else {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
            }
            
            if (importedData.sessionLibrary) {
                localStorage.setItem('aiMusicStudioSessionLibrary', JSON.stringify(importedData.sessionLibrary));
            }
            
            if (importedData.lastActivity) {
                localStorage.setItem('aiMusicStudioLastActivity', importedData.lastActivity);
            }
            
            if (importedData.processedFiles) {
                localStorage.setItem('aiMusicStudioProcessedFiles', JSON.stringify(importedData.processedFiles));
            }
            
            console.log('✅ Import successful:', { sampleCount: newState.sampleCount, confidence: newState.confidence });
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
            
            let fileStats = null;
            if (window.electronAPI) {
                fileStats = await window.electronAPI.getDataStats();
            }
            
            return {
                samples: state.sampleCount,
                lastBackup: lastBackup ? new Date(lastBackup) : null,
                dbSize: fileStats?.size || (JSON.stringify(state).length + (sessionLibrary ? sessionLibrary.length : 0)),
                sessionItems: sessionLibraryData.length,
                fileExists: fileStats?.exists || false,
                filePath: fileStats?.path || dataDirectory,
                lastModified: fileStats?.modified || null
            };
        } catch (error) {
            console.error('Failed to get data stats:', error);
            return {
                samples: 0,
                lastBackup: null,
                dbSize: 0,
                sessionItems: 0,
                fileExists: false,
                filePath: '',
                lastModified: null
            };
        }
    }, [state, dataDirectory]);

    const openDataDirectory = useCallback(async () => {
        if (window.electronAPI) {
            const result = await window.electronAPI.openDataDirectory();
            return result.success;
        }
        return false;
    }, []);

    const loadDataFromFile = useCallback(async (file: File) => {
        try {
            const text = await file.text();
            const importedData = JSON.parse(text);
            
            if (!importedData.learningSystem) {
                throw new Error('Invalid backup file format: missing learningSystem');
            }

            const learningData = importedData.learningSystem;
            
            if (!learningData.preferences || typeof learningData.sampleCount !== 'number') {
                throw new Error('Invalid learning system data structure');
            }

            Object.values(MusicalDimension).forEach(dimension => {
                if (!learningData.preferences[dimension]) {
                    learningData.preferences[dimension] = {};
                }
            });

            const newState: LearningSystemState = {
                isEnabled: learningData.isEnabled ?? false,
                preferences: learningData.preferences,
                sampleCount: learningData.sampleCount,
                confidence: learningData.confidence ?? Math.min(100, (learningData.sampleCount / MAX_CONFIDENCE_SAMPLES) * 100),
            };

            setState(newState);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
            
            if (importedData.sessionLibrary) {
                localStorage.setItem('aiMusicStudioSessionLibrary', JSON.stringify(importedData.sessionLibrary));
            }
            
            if (importedData.lastActivity) {
                localStorage.setItem('aiMusicStudioLastActivity', importedData.lastActivity);
            }
            
            if (importedData.processedFiles) {
                localStorage.setItem('aiMusicStudioProcessedFiles', JSON.stringify(importedData.processedFiles));
            }
            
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

    const hasStoredData = useCallback(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored && stored !== 'null' && stored !== '{}';
        } catch (error) {
            return false;
        }
    }, []);

    const value: LearningSystemContextType = {
        ...state,
        toggleLearning,
        resetLearning,
        handleFeedback,
        handleBulkFeedback,
        learnFromSnippetAnalysis,
        learnFromMidiPattern, // 🎯 Learn from MIDI patterns (rating)
        learnFromExtractedPatterns, // 🎵 NEW: Learn from extracted patterns (bulk upload)
        exportData,
        importData,
        getDataStats,
        isInitialized: true,
        loadDataFromFile,
        hasStoredData,
        openDataDirectory,
    };

    return (
        <LearningSystemContext.Provider value={value}>
            {children}
        </LearningSystemContext.Provider>
    );
};

export const useLearningSystemContext = (): LearningSystemContextType => {
    const context = useContext(LearningSystemContext);
    if (!context) {
        throw new Error('useLearningSystemContext must be used within a LearningSystemProvider');
    }
    return context;
};
