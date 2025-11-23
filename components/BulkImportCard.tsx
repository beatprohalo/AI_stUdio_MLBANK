
import React, { useState, useRef, useEffect } from 'react';
import { FeedbackAction, ApiConfig, MidiNote } from '../types';
import { FolderPlusIcon } from './icons';
import { createLLMService } from '../services/localLLMService';
import { extractAllPatterns, type ExtractedMusicPatterns } from '../services/midiPatternExtractor';
import { parseMidiFileComplete } from '../utils/midiFileParser';

interface ProgressState {
  processing: boolean;
  total: number;
  processed: number;
  eta: number; // in seconds
  currentFile?: string; // Show which file is currently being processed
}

interface ImportSectionProps {
  title: string;
  description: string;
  acceptedFiles: string;
  onImport: (files: FileList) => void;
  isLoading: boolean;
  isEnabled: boolean;
}

const ImportSection: React.FC<ImportSectionProps> = ({ title, description, acceptedFiles, onImport, isLoading, isEnabled }) => {
  const [files, setFiles] = useState<FileList | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles(event.target.files);
    }
  };

  const handleImportClick = () => {
    if (files) {
      onImport(files);
      setFiles(null); 
      const input = document.getElementById(`file-input-${title}`) as HTMLInputElement;
      if (input) input.value = "";
    }
  };

  return (
    <div className="bg-bkg/50 p-4 rounded-md">
      <h3 className="font-semibold text-on-surface">{title}</h3>
      <p className="text-sm text-on-surface-muted mt-1 mb-3">{description}</p>
      <div className="flex items-center space-x-2">
        <label className="flex-1">
          <span className="sr-only">Choose files for {title}</span>
          <input
            type="file"
            id={`file-input-${title}`}
            multiple
            accept={acceptedFiles}
            onChange={handleFileChange}
            disabled={!isEnabled || isLoading}
            className="block w-full text-sm text-on-surface-muted
              file:mr-4 file:py-2 file:px-4
              file:rounded-full file:border-0
              file:text-sm file:font-semibold
              file:bg-primary/20 file:text-primary
              hover:file:bg-primary/30 disabled:opacity-50 disabled:hover:file:bg-primary/20"
          />
        </label>
        <button
          onClick={handleImportClick}
          disabled={isLoading || !files || files.length === 0 || !isEnabled}
          className="flex items-center justify-center px-4 py-2 bg-secondary text-bkg text-sm font-bold rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          Import
        </button>
      </div>
      {files && files.length > 0 && (
        <p className="text-xs text-on-surface-muted mt-2">{files.length} file(s) selected.</p>
      )}
    </div>
  );
};


interface BulkImportCardProps {
  onBulkLearn: (descriptions: string[], action: FeedbackAction) => void;
  onPatternLearn?: (patterns: ExtractedMusicPatterns) => void; // NEW: Accept extracted patterns
  isEnabled: boolean;
  processedFiles?: Set<string>;
  apiConfig: ApiConfig;
}

const BulkImportCard: React.FC<BulkImportCardProps> = ({ onBulkLearn, onPatternLearn, isEnabled, processedFiles, apiConfig }) => {
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [llmAvailable, setLlmAvailable] = useState<boolean>(false);
  const [useAI, setUseAI] = useState<boolean>(true);
  const [llmProvider, setLlmProvider] = useState<string>('checking...');
  const isProcessing = progress?.processing ?? false;
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Check LLM availability using configured settings
  useEffect(() => {
    const checkLLM = async () => {
      if (!apiConfig.apiKey && !apiConfig.endpoint.includes('localhost')) {
        setLlmAvailable(false);
        setLlmProvider('none - configure in settings');
        console.log('⚠️ AI categorization disabled - no API key or local LLM configured');
        return;
      }

      const llmService = createLLMService(apiConfig);
      if (!llmService) {
        setLlmAvailable(false);
        setLlmProvider('none');
        console.log('⚠️ AI categorization disabled - invalid configuration');
        return;
      }

      try {
        const available = await llmService.testConnection();
        setLlmAvailable(available);
        
        if (available) {
          const providerName = apiConfig.provider === 'google' ? 'Google Gemini' : 
                              apiConfig.provider === 'lmstudio' ? 'LM Studio' :
                              apiConfig.provider === 'ollama' ? 'Ollama' : apiConfig.provider;
          setLlmProvider(providerName);
          console.log(`✅ AI categorization enabled with ${providerName}`);
        } else {
          setLlmProvider('unavailable');
          console.log('⚠️ AI categorization unavailable - connection failed');
        }
      } catch (error) {
        setLlmAvailable(false);
        setLlmProvider('error');
        console.error('❌ Error checking LLM availability:', error);
      }
    };
    
    checkLLM();
  }, [apiConfig]);

  // Helper function for keyword-based categorization (fallback)
  const categorizeByKeywords = (cleanedName: string, nameWithoutExt: string): string => {
    if (cleanedName.includes('chord') || cleanedName.includes('progression') || cleanedName.includes('harmony')) {
      return `${nameWithoutExt.replace(/[_-]/g, ' ')} chord progression pattern`;
    } else if (cleanedName.includes('melody') || cleanedName.includes('lead') || cleanedName.includes('riff')) {
      return `${nameWithoutExt.replace(/[_-]/g, ' ')} melodic pattern`;
    } else if (cleanedName.includes('bass') || cleanedName.includes('low')) {
      return `${nameWithoutExt.replace(/[_-]/g, ' ')} bass pattern`;
    } else if (cleanedName.includes('drum') || cleanedName.includes('rhythm') || cleanedName.includes('beat')) {
      return `${nameWithoutExt.replace(/[_-]/g, ' ')} rhythmic pattern`;
    } else {
      return `${nameWithoutExt.replace(/[_-]/g, ' ')} musical pattern`;
    }
  };

  const handleImport = async (files: FileList, type: 'chords' | 'melodies' | 'humanization') => {
    setSuccessMessage(null);

    // Filter out already processed files
    const unprocessedFiles = Array.from(files).filter(file => 
      !processedFiles?.has(file.name)
    );

    if (unprocessedFiles.length === 0) {
      setSuccessMessage('All selected files have already been processed. Please choose different files.');
      setTimeout(() => setSuccessMessage(null), 3000);
      return;
    }

    if (unprocessedFiles.length < files.length) {
      const skippedCount = files.length - unprocessedFiles.length;
      setSuccessMessage(`${skippedCount} file(s) were skipped as they were already processed. Processing ${unprocessedFiles.length} new file(s)...`);
      setTimeout(() => setSuccessMessage(null), 2000);
    }

    const descriptions = unprocessedFiles.map(file => {
      const nameWithoutExt = file.name.split('.').slice(0, -1).join('.');
      const cleanedName = nameWithoutExt.replace(/[_-]/g, ' ');
      
      switch(type) {
        case 'chords': return `${cleanedName} chord progression pattern`;
        case 'melodies': return `${cleanedName} melodic pattern`;
        case 'humanization': return `${cleanedName} humanized natural feel performance`;
        default: return cleanedName;
      }
    });
    
    const totalFiles = unprocessedFiles.length;
    setProgress({ processing: true, total: totalFiles, processed: 0, eta: Infinity });
    const startTime = Date.now();

    // 🎵 NEW: Parse MIDI files and extract patterns
    const allPatterns: ExtractedMusicPatterns[] = [];
    
    for (let i = 0; i < totalFiles; i++) {
      const file = unprocessedFiles[i];
      
      // Parse MIDI file if it's a MIDI file
      if (file.name.toLowerCase().endsWith('.mid') || file.name.toLowerCase().endsWith('.midi')) {
        try {
          const arrayBuffer = await file.arrayBuffer();
          const { notes, bpm } = await parseMidiFileComplete(arrayBuffer);
          
          if (notes.length > 0) {
            const patterns = extractAllPatterns(notes, bpm);
            allPatterns.push(patterns);
            console.log(`🎼 Extracted patterns from ${file.name}: ${patterns.melodic_intervals?.length || 0} melodic, ${patterns.rhythmic_patterns?.length || 0} rhythmic`);
          }
        } catch (error) {
          console.warn(`⚠️ Could not parse MIDI file ${file.name}:`, error);
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 50));

      const processedCount = i + 1;
      const elapsedTime = (Date.now() - startTime) / 1000;
      const timePerFile = elapsedTime / processedCount;
      const remainingFiles = totalFiles - processedCount;
      const estimatedTimeRemaining = Math.round(timePerFile * remainingFiles);
      
      setProgress({
        processing: true,
        total: totalFiles,
        processed: processedCount,
        currentFile: file.name,
        eta: estimatedTimeRemaining,
      });
    }

    // Send text descriptions for keyword learning
    onBulkLearn(descriptions, FeedbackAction.LIKE);
    
    // 🎵 NEW: Send extracted patterns for numeric learning
    if (allPatterns.length > 0 && onPatternLearn) {
      // Merge all patterns into one
      const mergedPatterns: ExtractedMusicPatterns = {
        melodic_intervals: allPatterns.flatMap(p => p.melodic_intervals || []),
        rhythmic_patterns: allPatterns.flatMap(p => p.rhythmic_patterns || []),
        note_density: allPatterns.reduce((sum, p) => sum + (p.note_density || 0), 0) / allPatterns.length,
        velocity_profile: {
          min: Math.min(...allPatterns.map(p => p.velocity_profile?.min || 127)),
          max: Math.max(...allPatterns.map(p => p.velocity_profile?.max || 0)),
          avg: allPatterns.reduce((sum, p) => sum + (p.velocity_profile?.avg || 64), 0) / allPatterns.length,
        },
        pitch_range: {
          min: Math.min(...allPatterns.map(p => p.pitch_range?.min || 127)),
          max: Math.max(...allPatterns.map(p => p.pitch_range?.max || 0)),
        },
      };
      
      onPatternLearn(mergedPatterns);
      console.log(`✅ Learned ${mergedPatterns.melodic_intervals?.length || 0} melodic patterns from ${allPatterns.length} MIDI files`);
    }

    setProgress(null);
    setSuccessMessage(`Successfully learned from ${unprocessedFiles.length} ${type} file(s)!`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Handle automatic folder import - processes all compatible files in a folder
  const handleFolderImport = async () => {
    if (!folderInputRef.current) return;
    
    const input = folderInputRef.current;
    const files = input.files;
    
    if (!files || files.length === 0) return;

    setSuccessMessage(null);

    // Separate MIDI and audio files
    const midiFiles: File[] = [];
    const audioFiles: File[] = [];
    
    Array.from(files).forEach((file: File) => {
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith('.mid') || fileName.endsWith('.midi')) {
        if (!processedFiles?.has(file.name)) {
          midiFiles.push(file);
        }
      } else if (fileName.endsWith('.wav') || fileName.endsWith('.mp3') || fileName.endsWith('.ogg')) {
        if (!processedFiles?.has(file.name)) {
          audioFiles.push(file);
        }
      }
    });

    const totalFiles = midiFiles.length + audioFiles.length;
    const skippedCount = files.length - totalFiles;

    if (totalFiles === 0) {
      setSuccessMessage('No new compatible files found. All files have been processed or no MIDI/audio files in folder.');
      setTimeout(() => setSuccessMessage(null), 3000);
      return;
    }

    if (skippedCount > 0) {
      setSuccessMessage(`Found ${totalFiles} new file(s) to process (${skippedCount} already processed or incompatible)`);
      setTimeout(() => setSuccessMessage(null), 2000);
    }

    setProgress({ processing: true, total: totalFiles, processed: 0, eta: Infinity });
    const startTime = Date.now();

    const allDescriptions: string[] = [];
    const allPatterns: ExtractedMusicPatterns[] = [];
    let processedCount = 0;

    // Process MIDI files (auto-categorize based on content hints)
    for (const file of midiFiles) {
      const nameWithoutExt = file.name.split('.').slice(0, -1).join('.');
      const cleanedName = nameWithoutExt.replace(/[_-]/g, ' ').toLowerCase();
      
      // 🎵 NEW: Parse MIDI file and extract patterns
      try {
        const arrayBuffer = await file.arrayBuffer();
        const { notes, bpm } = await parseMidiFileComplete(arrayBuffer);
        
        if (notes.length > 0) {
          const patterns = extractAllPatterns(notes, bpm);
          allPatterns.push(patterns);
          console.log(`🎼 Extracted patterns from ${file.name}: ${patterns.melodic_intervals?.length || 0} melodic, ${patterns.rhythmic_patterns?.length || 0} rhythmic`);
        }
      } catch (error) {
        console.warn(`⚠️ Could not parse MIDI file ${file.name}:`, error);
      }
      
      // Smart categorization - use AI if available, otherwise use keywords
      let description: string;
      
      if (llmAvailable && useAI) {
        try {
          const llmService = createLLMService(apiConfig);
          if (llmService) {
            const prompt = `Categorize this music file into ONE category: chord, melody, bass, or rhythm.
File name: "${file.name}"
Respond with only the category word.`;
            
            const response = await llmService.generateResponse(prompt);
            const category = response.toLowerCase().trim();
            
            // Map AI category to description
            if (category.includes('chord')) {
              description = `${nameWithoutExt.replace(/[_-]/g, ' ')} chord progression pattern`;
            } else if (category.includes('melody')) {
              description = `${nameWithoutExt.replace(/[_-]/g, ' ')} melodic pattern`;
            } else if (category.includes('bass')) {
              description = `${nameWithoutExt.replace(/[_-]/g, ' ')} bass pattern`;
            } else if (category.includes('rhythm') || category.includes('drum')) {
              description = `${nameWithoutExt.replace(/[_-]/g, ' ')} rhythmic pattern`;
            } else {
              description = `${nameWithoutExt.replace(/[_-]/g, ' ')} musical pattern`;
            }
            
            console.log(`🤖 AI categorized "${file.name}" as ${category}`);
          } else {
            description = categorizeByKeywords(cleanedName, nameWithoutExt);
          }
        } catch (error) {
          console.warn(`AI categorization failed for ${file.name}, falling back to keyword matching`);
          // Fallback to keyword matching
          description = categorizeByKeywords(cleanedName, nameWithoutExt);
        }
      } else {
        // Keyword-based categorization (original logic)
        description = categorizeByKeywords(cleanedName, nameWithoutExt);
      }
      
      allDescriptions.push(description);
      processedCount++;

      const elapsedTime = (Date.now() - startTime) / 1000;
      const timePerFile = elapsedTime / processedCount;
      const remainingFiles = totalFiles - processedCount;
      const estimatedTimeRemaining = Math.round(timePerFile * remainingFiles);
      
      setProgress({
        processing: true,
        total: totalFiles,
        processed: processedCount,
        currentFile: file.name,
        eta: estimatedTimeRemaining,
      });

      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 50));
    }

    // Process audio files (categorize as humanization data)
    for (const file of audioFiles) {
      const nameWithoutExt = file.name.split('.').slice(0, -1).join('.');
      const description = `${nameWithoutExt.replace(/[_-]/g, ' ')} humanized natural feel performance`;
      
      allDescriptions.push(description);
      processedCount++;

      const elapsedTime = (Date.now() - startTime) / 1000;
      const timePerFile = elapsedTime / processedCount;
      const remainingFiles = totalFiles - processedCount;
      const estimatedTimeRemaining = Math.round(timePerFile * remainingFiles);
      
      setProgress({
        processing: true,
        total: totalFiles,
        processed: processedCount,
        currentFile: file.name,
        eta: estimatedTimeRemaining,
      });

      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 50));
    }

    // Submit all for learning
    onBulkLearn(allDescriptions, FeedbackAction.LIKE);
    
    // 🎵 NEW: Send extracted patterns for numeric learning
    if (allPatterns.length > 0 && onPatternLearn) {
      const mergedPatterns: ExtractedMusicPatterns = {
        melodic_intervals: allPatterns.flatMap(p => p.melodic_intervals || []),
        rhythmic_patterns: allPatterns.flatMap(p => p.rhythmic_patterns || []),
        note_density: allPatterns.reduce((sum, p) => sum + (p.note_density || 0), 0) / allPatterns.length,
        velocity_profile: {
          min: Math.min(...allPatterns.map(p => p.velocity_profile?.min || 127)),
          max: Math.max(...allPatterns.map(p => p.velocity_profile?.max || 0)),
          avg: allPatterns.reduce((sum, p) => sum + (p.velocity_profile?.avg || 64), 0) / allPatterns.length,
        },
        pitch_range: {
          min: Math.min(...allPatterns.map(p => p.pitch_range?.min || 127)),
          max: Math.max(...allPatterns.map(p => p.pitch_range?.max || 0)),
        },
      };
      
      onPatternLearn(mergedPatterns);
      console.log(`✅ Learned ${mergedPatterns.melodic_intervals?.length || 0} melodic patterns from ${allPatterns.length} MIDI files`);
    }

    setProgress(null);
    setSuccessMessage(`Successfully learned from ${midiFiles.length} MIDI file(s) and ${audioFiles.length} audio file(s)!`);
    setTimeout(() => setSuccessMessage(null), 4000);

    // Reset the input
    input.value = '';
  };


  return (
    <div className="bg-surface border border-surface-border rounded-lg p-6 mb-6 shadow-lg">
      <div className="flex items-center mb-4">
        <FolderPlusIcon className="h-6 w-6 text-secondary mr-3" />
        <h2 className="text-xl font-bold text-secondary">Bulk Import to Train AI</h2>
      </div>
      
      {!isEnabled && (
        <div className="mb-4 p-3 text-center bg-yellow-900/50 text-yellow-300 rounded-md text-sm">
          Enable the AI Learning System to import files for training.
        </div>
      )}

      {/* Quick Folder Import - NEW FEATURE */}
      <div className="bg-primary/10 border-2 border-primary/30 rounded-lg p-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-primary text-lg flex items-center">
            ⚡ Quick Folder Import
            <span className="ml-2 text-xs bg-primary text-bkg px-2 py-0.5 rounded-full">FASTEST</span>
          </h3>
          {llmAvailable && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-green-400 font-semibold">
                🤖 AI Powered ({llmProvider})
              </span>
              <button
                onClick={() => setUseAI(!useAI)}
                className="text-xs px-2 py-1 rounded bg-bkg/50 hover:bg-bkg/70 transition-colors"
                title={useAI ? 'Switch to keyword matching' : 'Switch to AI categorization'}
              >
                {useAI ? '✨ AI On' : '🔤 Keywords'}
              </button>
            </div>
          )}
          {!llmAvailable && (
            <span className="text-xs text-yellow-400" title="Configure LLM settings in Model Selection">
              ⚠️ AI Offline (Keywords Only)
            </span>
          )}
        </div>
        <p className="text-sm text-on-surface-muted mb-4">
          Select a folder and automatically process ALL MIDI and audio files at once. 
          {llmAvailable && useAI ? (
            <span className="text-green-400 font-semibold"> AI will intelligently analyze and categorize each file.</span>
          ) : (
            <span> The system will categorize files based on keywords and skip already-processed ones.</span>
          )}
        </p>
        <div className="flex items-center space-x-2">
          <label className="flex-1">
            <span className="sr-only">Choose folder</span>
            <input
              ref={folderInputRef}
              type="file"
              /* @ts-ignore - webkitdirectory is not in the standard types but is widely supported */
              webkitdirectory=""
              directory=""
              multiple
              onChange={handleFolderImport}
              disabled={!isEnabled || isProcessing}
              className="block w-full text-sm text-on-surface-muted
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-primary file:text-bkg
                hover:file:bg-primary/90 disabled:opacity-50 disabled:hover:file:bg-primary/20"
            />
          </label>
        </div>
        <div className="mt-3 text-xs text-on-surface-muted bg-bkg/30 p-3 rounded">
          <strong>Smart Auto-Categorization:</strong>
          <ul className="list-disc list-inside mt-1 space-y-1">
            <li>MIDI files with "chord" → Chord progressions</li>
            <li>MIDI files with "melody/lead" → Melodic patterns</li>
            <li>MIDI files with "bass" → Bass patterns</li>
            <li>MIDI files with "drum/rhythm" → Rhythmic patterns</li>
            <li>Audio files (.wav, .mp3) → Humanization data</li>
          </ul>
        </div>
      </div>

      <div className="text-center text-xs text-on-surface-muted mb-4 py-2 bg-bkg/20 rounded">
        <strong>OR</strong> use the manual file selection below for specific categorization
      </div>

      <div className="grid grid-cols-1 gap-4">
        <ImportSection
          title="MIDI Chords"
          description="Import MIDI files of chord progressions to teach the AI your harmonic style."
          acceptedFiles=".mid,.midi"
          onImport={(files) => handleImport(files, 'chords')}
          isLoading={isProcessing}
          isEnabled={isEnabled}
        />
        <ImportSection
          title="MIDI Melodies"
          description="Import MIDI files of melodies to teach the AI your melodic preferences."
          acceptedFiles=".mid,.midi"
          onImport={(files) => handleImport(files, 'melodies')}
          isLoading={isProcessing}
          isEnabled={isEnabled}
        />
        <ImportSection
          title="Audio for Humanization"
          description="Import audio files (loops, stems) to teach the AI about your preferred rhythmic feel and dynamics."
          acceptedFiles="audio/wav,audio/mpeg"
          onImport={(files) => handleImport(files, 'humanization')}
          isLoading={isProcessing}
          isEnabled={isEnabled}
        />
      </div>
      
      {isProcessing && progress && (
        <div className="mt-4">
          <div className="flex justify-between mb-1">
            <span className="text-sm font-medium text-on-surface">Processing Files...</span>
            <span className="text-sm font-medium text-on-surface-muted">{progress.processed} / {progress.total}</span>
          </div>
          <div className="w-full bg-surface-border rounded-full h-2.5">
            <div className="bg-secondary h-2.5 rounded-full transition-width duration-150" style={{ width: `${(progress.processed / progress.total) * 100}%` }}></div>
          </div>
          <div className="flex justify-between items-center text-xs text-on-surface-muted mt-2">
            {progress.currentFile && (
              <span className="truncate max-w-[70%]" title={progress.currentFile}>
                📄 {progress.currentFile}
              </span>
            )}
            <span className={progress.currentFile ? '' : 'ml-auto'}>
              ETA: {progress.eta < Infinity && progress.eta > 0 ? `${progress.eta}s remaining` : 'Calculating...'}
            </span>
          </div>
        </div>
      )}


      {successMessage && !isProcessing && (
        <div className="mt-4 text-center text-green-400 font-semibold transition-opacity duration-300">
          {successMessage}
        </div>
      )}
    </div>
  );
};

export default BulkImportCard;
