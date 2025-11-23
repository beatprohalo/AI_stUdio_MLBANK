/**
 * AI Music Discovery & Generation Workflow
 * Main orchestrator for the complete workflow from scanning to generation
 */

import { musicAnalysisService, MusicalElement } from './musicAnalysis';
import { llmArrangementService, ArrangementContext, LLMArrangementOutput } from './llmArrangementService';
import { midiGenerationService, MIDIGenerationOptions } from './midiGenerationService';
import { catchinessOptimizationService, CatchinessOptimization, OptimizationSuggestions } from './catchinessOptimization';
import { Midi } from '@tonejs/midi';

export interface WorkflowOptions {
  userGoal: 'catchy' | 'emotional' | 'energetic' | 'chill' | 'aggressive';
  targetBPM?: number;
  targetKey?: string;
  targetDuration?: number; // in bars
  optimizeForCatchiness?: boolean;
  llmApiUrl?: string;
  llmApiKey?: string;
}

export interface WorkflowResult {
  discoveredElements: MusicalElement[];
  arrangement: LLMArrangementOutput;
  optimizedArrangement?: LLMArrangementOutput;
  midi: Midi;
  catchinessScores?: CatchinessOptimization;
  qualityCheck: {
    passed: boolean;
    scores: any;
    suggestions: string[];
  };
  optimizationSuggestions?: OptimizationSuggestions;
}

export interface WorkflowProgress {
  phase: 'scanning' | 'analysis' | 'llm-processing' | 'optimization' | 'generation' | 'quality-check' | 'complete';
  progress: number; // 0-100
  message: string;
}

export class MusicGenerationWorkflow {
  private progressCallback?: (progress: WorkflowProgress) => void;

  constructor(progressCallback?: (progress: WorkflowProgress) => void) {
    this.progressCallback = progressCallback;
  }

  /**
   * Execute complete workflow: Scan → LLM → Generate → Optimize
   */
  async execute(
    midiFile: ArrayBuffer,
    options: WorkflowOptions
  ): Promise<WorkflowResult> {
    try {
      // Phase 1: Scan and analyze MIDI file
      this.updateProgress('scanning', 10, 'Scanning MIDI file for musical elements...');
      const discoveredElements = await musicAnalysisService.scanMidiFile(midiFile);

      if (discoveredElements.length === 0) {
        throw new Error('No musical elements discovered in the file');
      }

      this.updateProgress('analysis', 25, `Discovered ${discoveredElements.length} musical elements`);

      // Filter high-scoring elements
      const topElements = this.selectTopElements(discoveredElements, 5);

      // Phase 2: Prepare context for LLM
      this.updateProgress('analysis', 35, 'Preparing musical context for AI arrangement...');
      
      const arrangementContext: ArrangementContext = {
        discoveredElements: topElements,
        userGoal: options.userGoal,
        targetBPM: options.targetBPM || this.inferBPM(topElements),
        targetKey: options.targetKey || this.inferKey(topElements),
        duration: options.targetDuration || 32,
      };

      // Phase 3: Send to LLM for creative arrangement
      this.updateProgress('llm-processing', 45, 'AI is creating arrangement...');
      
      const { LLMArrangementService } = await import('./llmArrangementService');
      const llmService = new LLMArrangementService(
        options.llmApiUrl,
        options.llmApiKey
      );
      
      let arrangement = await llmService.createArrangement(arrangementContext);

      // Phase 4: Optimize for catchiness (optional)
      let optimizedArrangement: LLMArrangementOutput | undefined;
      let catchinessScores: CatchinessOptimization | undefined;
      let optimizationSuggestions: OptimizationSuggestions | undefined;

      if (options.optimizeForCatchiness !== false) {
        this.updateProgress('optimization', 60, 'Optimizing arrangement for catchiness...');
        
        const optimizationResult = catchinessOptimizationService.optimizeArrangement(arrangement);
        optimizedArrangement = optimizationResult.optimized;
        catchinessScores = optimizationResult.scores;
        optimizationSuggestions = optimizationResult.suggestions;

        // Use optimized version for generation
        arrangement = optimizedArrangement;
      }

      // Phase 5: Generate MIDI
      this.updateProgress('generation', 75, 'Generating MIDI file...');
      
      const midiOptions: MIDIGenerationOptions = {
        bpm: arrangementContext.targetBPM,
        timeSignature: [4, 4], // Could be inferred from context
        ticksPerBeat: 480,
      };

      const midi = midiGenerationService.generateMIDI(arrangement, midiOptions);

      // Phase 6: Quality check
      this.updateProgress('quality-check', 90, 'Running quality checks...');
      
      const qualityCheck = await midiGenerationService.qualityCheck(midi);

      this.updateProgress('complete', 100, 'Generation complete!');

      return {
        discoveredElements,
        arrangement,
        optimizedArrangement,
        midi,
        catchinessScores,
        qualityCheck,
        optimizationSuggestions,
      };
    } catch (error) {
      console.error('Workflow error:', error);
      throw error;
    }
  }

  /**
   * Execute workflow from discovered elements (skip scanning phase)
   */
  async executeFromElements(
    elements: MusicalElement[],
    options: WorkflowOptions
  ): Promise<WorkflowResult> {
    const topElements = this.selectTopElements(elements, 5);

    const arrangementContext: ArrangementContext = {
      discoveredElements: topElements,
      userGoal: options.userGoal,
      targetBPM: options.targetBPM || this.inferBPM(topElements),
      targetKey: options.targetKey || this.inferKey(topElements),
      duration: options.targetDuration || 32,
    };

    this.updateProgress('llm-processing', 30, 'AI is creating arrangement...');
    
    const { LLMArrangementService } = await import('./llmArrangementService');
    const llmService = new LLMArrangementService(
      options.llmApiUrl,
      options.llmApiKey
    );
    
    let arrangement = await llmService.createArrangement(arrangementContext);

    let optimizedArrangement: LLMArrangementOutput | undefined;
    let catchinessScores: CatchinessOptimization | undefined;
    let optimizationSuggestions: OptimizationSuggestions | undefined;

    if (options.optimizeForCatchiness !== false) {
      this.updateProgress('optimization', 50, 'Optimizing arrangement for catchiness...');
      
      const optimizationResult = catchinessOptimizationService.optimizeArrangement(arrangement);
      optimizedArrangement = optimizationResult.optimized;
      catchinessScores = optimizationResult.scores;
      optimizationSuggestions = optimizationResult.suggestions;

      arrangement = optimizedArrangement;
    }

    this.updateProgress('generation', 70, 'Generating MIDI file...');
    
    const midiOptions: MIDIGenerationOptions = {
      bpm: arrangementContext.targetBPM,
      timeSignature: [4, 4],
      ticksPerBeat: 480,
    };

    const midi = midiGenerationService.generateMIDI(arrangement, midiOptions);

    this.updateProgress('quality-check', 90, 'Running quality checks...');
    
    const qualityCheck = await midiGenerationService.qualityCheck(midi);

    this.updateProgress('complete', 100, 'Generation complete!');

    return {
      discoveredElements: elements,
      arrangement,
      optimizedArrangement,
      midi,
      catchinessScores,
      qualityCheck,
      optimizationSuggestions,
    };
  }

  /**
   * Regenerate with different parameters
   */
  async regenerate(
    result: WorkflowResult,
    newOptions: Partial<WorkflowOptions>
  ): Promise<WorkflowResult> {
    const mergedOptions: WorkflowOptions = {
      userGoal: newOptions.userGoal || 'catchy',
      targetBPM: newOptions.targetBPM,
      targetKey: newOptions.targetKey,
      targetDuration: newOptions.targetDuration,
      optimizeForCatchiness: newOptions.optimizeForCatchiness,
      llmApiUrl: newOptions.llmApiUrl,
      llmApiKey: newOptions.llmApiKey,
    };

    return this.executeFromElements(result.discoveredElements, mergedOptions);
  }

  /**
   * Tweak specific section and regenerate
   */
  async tweakSection(
    result: WorkflowResult,
    sectionName: string,
    tweaks: any
  ): Promise<WorkflowResult> {
    // Modify the arrangement for a specific section
    const modifiedArrangement = { ...result.arrangement };

    // Apply tweaks to the specified section
    const sectionIndex = modifiedArrangement.arrangement?.findIndex(
      s => s.section === sectionName
    );

    if (sectionIndex !== undefined && sectionIndex >= 0 && modifiedArrangement.arrangement) {
      modifiedArrangement.arrangement[sectionIndex] = {
        ...modifiedArrangement.arrangement[sectionIndex],
        ...tweaks,
      };
    }

    // Regenerate MIDI with modified arrangement
    this.updateProgress('generation', 50, 'Regenerating with tweaks...');
    
    const midiOptions: MIDIGenerationOptions = {
      bpm: 120, // Would use original BPM
      timeSignature: [4, 4],
      ticksPerBeat: 480,
    };

    const midi = midiGenerationService.generateMIDI(modifiedArrangement, midiOptions);

    this.updateProgress('quality-check', 80, 'Running quality checks...');
    
    const qualityCheck = await midiGenerationService.qualityCheck(midi);

    this.updateProgress('complete', 100, 'Tweaks applied!');

    return {
      ...result,
      arrangement: modifiedArrangement,
      midi,
      qualityCheck,
    };
  }

  /**
   * Select top-scoring musical elements
   */
  private selectTopElements(
    elements: MusicalElement[],
    count: number
  ): MusicalElement[] {
    return elements
      .sort((a, b) => b.scores.overall - a.scores.overall)
      .slice(0, count);
  }

  /**
   * Infer BPM from discovered elements
   */
  private inferBPM(elements: MusicalElement[]): number {
    if (elements.length === 0) return 120;

    // Use the BPM from the highest-scoring element
    const bpms = elements.map(e => e.metadata.bpm);
    const avgBPM = bpms.reduce((sum, bpm) => sum + bpm, 0) / bpms.length;

    return Math.round(avgBPM);
  }

  /**
   * Infer key from discovered elements
   */
  private inferKey(elements: MusicalElement[]): string {
    if (elements.length === 0) return 'C major';

    // Use the key from the highest-scoring element
    const topElement = elements[0];
    return `${topElement.metadata.key} ${topElement.metadata.scale}`;
  }

  /**
   * Update progress callback
   */
  private updateProgress(
    phase: WorkflowProgress['phase'],
    progress: number,
    message: string
  ): void {
    if (this.progressCallback) {
      this.progressCallback({ phase, progress, message });
    }
  }
}

/**
 * Batch processing for multiple files
 */
export class BatchMusicGeneration {
  private workflow: MusicGenerationWorkflow;

  constructor(progressCallback?: (fileIndex: number, progress: WorkflowProgress) => void) {
    this.workflow = new MusicGenerationWorkflow(
      progressCallback ? (p) => progressCallback(0, p) : undefined
    );
  }

  /**
   * Process multiple MIDI files
   */
  async processFiles(
    files: ArrayBuffer[],
    options: WorkflowOptions
  ): Promise<WorkflowResult[]> {
    const results: WorkflowResult[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.workflow.execute(files[i], options);
        results.push(result);
      } catch (error) {
        console.error(`Error processing file ${i}:`, error);
        // Continue with next file
      }
    }

    return results;
  }

  /**
   * Compare arrangements from different goals
   */
  async compareGoals(
    midiFile: ArrayBuffer,
    goals: WorkflowOptions['userGoal'][]
  ): Promise<Map<string, WorkflowResult>> {
    const results = new Map<string, WorkflowResult>();

    for (const goal of goals) {
      try {
        const result = await this.workflow.execute(midiFile, {
          userGoal: goal,
        });
        results.set(goal, result);
      } catch (error) {
        console.error(`Error with goal ${goal}:`, error);
      }
    }

    return results;
  }
}

/**
 * Export utilities
 */
export class MusicExportService {
  /**
   * Export MIDI file
   */
  exportMIDI(midi: Midi, filename: string): void {
    const arrayBuffer = midiGenerationService.exportToArrayBuffer(midi);
    const blob = new Blob([arrayBuffer], { type: 'audio/midi' });
    this.downloadBlob(blob, filename);
  }

  /**
   * Export arrangement as JSON
   */
  exportArrangementJSON(arrangement: LLMArrangementOutput, filename: string): void {
    const json = JSON.stringify(arrangement, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    this.downloadBlob(blob, filename);
  }

  /**
   * Export discovered elements as JSON
   */
  exportElementsJSON(elements: MusicalElement[], filename: string): void {
    const json = JSON.stringify(elements, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    this.downloadBlob(blob, filename);
  }

  /**
   * Download blob as file
   */
  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

export const musicGenerationWorkflow = new MusicGenerationWorkflow();
export const musicExportService = new MusicExportService();
