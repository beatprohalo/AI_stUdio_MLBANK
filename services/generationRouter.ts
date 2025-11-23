/**
 * Smart Generation Router - Best Practices Architecture
 * Routes generation requests to the optimal generator based on context
 */

import type { MidiGenerationResult, ApiConfig, LearnedPreferences, AnalysisResult, UserPreferences } from '../types';
import type { ProducerControls } from './producerControlsMapper';
import { mapUserPreferencesToProducerControls } from './producerControlsMapper';

export interface GenerationContext {
  prompt: string;
  config: ApiConfig;
  bpm?: number;
  preferences?: LearnedPreferences;
  analysisResult?: AnalysisResult;
  variation?: number;
  userControls?: ProducerControls;
  userPreferences?: UserPreferences; // NEW: Full user preferences for producer mode
}

export interface GenerationStrategy {
  name: string;
  canHandle: (context: GenerationContext) => boolean;
  priority: number;
  generate: (context: GenerationContext) => Promise<MidiGenerationResult>;
}

/**
 * Analyzes the generation context to determine optimal strategy
 */
function analyzeGenerationContext(context: GenerationContext): {
  complexity: 'simple' | 'moderate' | 'complex';
  hasLearning: boolean;
  hasAnalysis: boolean;
  style: 'jazz' | 'classical' | 'rock' | 'electronic' | 'other';
  needsLLM: boolean;
} {
  const lowerPrompt = context.prompt.toLowerCase();
  
  // Determine style
  let style: 'jazz' | 'classical' | 'rock' | 'electronic' | 'other' = 'other';
  if (/jazz|swing|bebop/.test(lowerPrompt)) style = 'jazz';
  else if (/classical|symphony|orchestral/.test(lowerPrompt)) style = 'classical';
  else if (/rock|metal|guitar/.test(lowerPrompt)) style = 'rock';
  else if (/electronic|synth|techno/.test(lowerPrompt)) style = 'electronic';
  
  // Determine complexity
  const complexWords = ['sophisticated', 'complex', 'advanced', 'jazz', 'classical'];
  const simpleWords = ['simple', 'basic', 'minimal', 'loop'];
  const complexityScore = complexWords.filter(w => lowerPrompt.includes(w)).length;
  const simplicityScore = simpleWords.filter(w => lowerPrompt.includes(w)).length;
  
  let complexity: 'simple' | 'moderate' | 'complex' = 'moderate';
  if (simplicityScore > complexityScore) complexity = 'simple';
  else if (complexityScore > 2) complexity = 'complex';
  
  // Check if LLM is available (local or cloud)
  const hasLocalLLM = context.config.endpoint && context.config.endpoint !== 'google' && 
                     (context.config.endpoint.includes('localhost') || 
                      context.config.endpoint.includes('127.0.0.1') || 
                      context.config.endpoint.includes('192.168'));
  const hasGoogleAPI = context.config.apiKey && context.config.apiKey.length > 10 && 
                       context.config.endpoint === 'google';
  const needsLLM = hasLocalLLM || hasGoogleAPI;
  
  return {
    complexity,
    hasLearning: !!context.preferences && Object.keys(context.preferences.style || {}).length > 0,
    hasAnalysis: !!context.analysisResult,
    style,
    needsLLM
  };
}

/**
 * Smart router that selects the best generation strategy
 */
export class GenerationRouter {
  private strategies: GenerationStrategy[] = [];
  
  /**
   * Register generation strategies in priority order
   */
  constructor() {
    this.registerStrategies();
  }
  
  private registerStrategies() {
    // Strategy 1: Fast fallback for simple requests (highest priority for speed)
    this.strategies.push({
      name: 'FastFallback',
      priority: 1,
      canHandle: (ctx) => {
        const analysis = analyzeGenerationContext(ctx);
        return analysis.complexity === 'simple' && !analysis.needsLLM;
      },
      generate: async (ctx) => {
        try {
          const { generateProfessionalMidi } = await import('./professionalMidiService');
          
          // For simple requests, use minimal processing
          return await generateProfessionalMidi(
            ctx.prompt,
            ctx.config,
            ctx.bpm || 120,
            ctx.preferences,
            ctx.analysisResult,
            ctx.userControls,
            ctx.userPreferences // PRODUCER MODE
          );
        } catch (error) {
          console.error('FastFallback generation failed:', error);
          throw error;
        }
      }
    });
    
    // Strategy 2: ML-enhanced generation with learned patterns
    this.strategies.push({
      name: 'MLEnhanced',
      priority: 2,
      canHandle: (ctx) => {
        const analysis = analyzeGenerationContext(ctx);
        return analysis.hasLearning && analysis.complexity !== 'simple';
      },
      generate: async (ctx) => {
        try {
          const { generateProfessionalMidi } = await import('./professionalMidiService');
          return await generateProfessionalMidi(
            ctx.prompt,
            ctx.config,
            ctx.bpm,
            ctx.preferences,
            ctx.analysisResult,
            ctx.userControls
          );
        } catch (error) {
          console.error('MLEnhanced generation failed:', error);
          throw error;
        }
      }
    });
    
    // Strategy 3: Professional generation with style templates
    this.strategies.push({
      name: 'Professional',
      priority: 3,
      canHandle: (ctx) => {
        return true; // Catch-all
      },
      generate: async (ctx) => {
        try {
          const { generateProfessionalMidi } = await import('./professionalMidiService');
          return await generateProfessionalMidi(
            ctx.prompt,
            ctx.config,
            ctx.bpm,
            ctx.preferences,
            ctx.analysisResult,
            ctx.userControls,
            ctx.userPreferences // PRODUCER MODE
          );
        } catch (error) {
          console.error('Professional generation failed:', error);
          throw error;
        }
      }
    });
  }
  
  /**
   * Route the generation request to the best strategy
   */
  async route(context: GenerationContext): Promise<MidiGenerationResult> {
    const analysis = analyzeGenerationContext(context);
    
    console.log('🎯 Generation Router Analysis:');
    console.log(`   Style: ${analysis.style}`);
    console.log(`   Complexity: ${analysis.complexity}`);
    console.log(`   Has Learning: ${analysis.hasLearning}`);
    console.log(`   Needs LLM: ${analysis.needsLLM}`);
    
    // Find the best strategy
    const strategy = this.strategies
      .filter(s => s.canHandle(context))
      .sort((a, b) => a.priority - b.priority)[0];
    
    if (!strategy) {
      throw new Error('No generation strategy could handle this request');
    }
    
    console.log(`   ✅ Selected Strategy: ${strategy.name}`);
    console.log(`   📋 Config:`, { endpoint: context.config.endpoint, hasApiKey: !!context.config.apiKey });
    
    try {
      const startTime = Date.now();
      console.log(`   🚀 Executing strategy ${strategy.name}...`);
      const result = await strategy.generate(context);
      const duration = Date.now() - startTime;
      
      console.log(`   ⚡ Generation completed in ${duration}ms`);
      
      return result;
    } catch (error) {
      console.error(`   ❌ Strategy ${strategy.name} failed:`, error);
      
      // Fallback to simplest strategy
      console.log('   🔄 Falling back to FastFallback strategy...');
      const fallbackStrategy = this.strategies.find(s => s.name === 'FastFallback');
      
      if (fallbackStrategy && fallbackStrategy.name !== strategy.name) {
        return fallbackStrategy.generate(context);
      }
      
      throw error;
    }
  }
}

// Singleton instance
export const generationRouter = new GenerationRouter();
