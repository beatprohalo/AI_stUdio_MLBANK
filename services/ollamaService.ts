/**
 * Ollama Integration Service
 * Provides AI-powered file categorization and music analysis using local LLM
 */

export interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface CategoryResult {
  category: 'chord' | 'melody' | 'bass' | 'rhythm' | 'humanization' | 'general';
  confidence: number;
  reasoning?: string;
}

export type LLMProvider = 'ollama' | 'lmstudio';

export interface LLMConfig {
  provider: LLMProvider;
  baseUrl: string;
  model: string;
}

export class OllamaService {
  private baseUrl: string;
  private model: string;
  private isAvailable: boolean = false;
  private provider: LLMProvider = 'ollama';

  constructor(
    baseUrl: string = 'http://localhost:11434',
    model: string = 'llama3:latest',
    provider: LLMProvider = 'ollama'
  ) {
    this.baseUrl = baseUrl;
    this.model = model;
    this.provider = provider;
  }

  /**
   * Switch between Ollama and LM Studio
   */
  switchProvider(config: LLMConfig) {
    this.provider = config.provider;
    this.baseUrl = config.baseUrl;
    this.model = config.model;
    this.isAvailable = false;
    return this.checkAvailability();
  }

  /**
   * Check if local LLM (Ollama or LM Studio) is running and accessible
   */
  async checkAvailability(): Promise<boolean> {
    try {
      if (this.provider === 'lmstudio') {
        // LM Studio uses OpenAI-compatible API
        const response = await fetch(`${this.baseUrl}/v1/models`, {
          method: 'GET',
          signal: AbortSignal.timeout(3000),
        });
        
        if (response.ok) {
          const data = await response.json();
          this.isAvailable = true;
          console.log(`✅ LM Studio connected on ${this.baseUrl} (no API key needed)`);
          console.log(`📦 Available models:`, data.data?.map((m: any) => m.id).join(', ') || 'Loading...');
          return true;
        }
      } else {
        // Ollama API
        const response = await fetch(`${this.baseUrl}/api/tags`, {
          method: 'GET',
          signal: AbortSignal.timeout(3000),
        });
        
        if (response.ok) {
          const data = await response.json();
          const availableModels = data.models || [];
          this.isAvailable = availableModels.some((m: any) => m.name === this.model);
          
          if (this.isAvailable) {
            console.log(`✅ Ollama connected - Model "${this.model}" ready (no API key needed)`);
          } else {
            console.warn(`⚠️ Ollama running but model "${this.model}" not found.`);
            if (availableModels.length > 0) {
                // Auto-switch to the first available model
                const fallbackModel = availableModels[0].name;
                console.log(`🔄 Falling back to available model: "${fallbackModel}"`);
                this.model = fallbackModel;
                this.isAvailable = true;
            } else {
                console.error('❌ No models found in Ollama. Please pull a model (e.g., "ollama pull llama3").');
            }
          }
          
          return this.isAvailable;
        }
      }
      return false;
    } catch (error: any) {
      // Check if it's a CORS error
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        console.error(`❌ Cannot connect to ${this.provider.toUpperCase()} - This is likely a CORS issue.`);
        console.error('💡 Solution: The server needs to allow browser requests from your app.');
        if (this.provider === 'ollama') {
          console.error('📝 Run this command to fix:');
          console.error('   OLLAMA_ORIGINS="*" ollama serve');
        } else {
          console.error('📝 In LM Studio: Enable CORS in Settings → Server');
        }
      } else {
        console.warn(`⚠️ ${this.provider.toUpperCase()} not available:`, error.message || error);
      }
      
      this.isAvailable = false;
      return false;
    }
  }

  /**
   * Generate a response from local LLM (Ollama or LM Studio)
   * Note: Both are LOCAL - no API key required!
   */
  async generate(prompt: string, options?: {
    temperature?: number;
    max_tokens?: number;
  }): Promise<string> {
    if (!this.isAvailable) {
      throw new Error(`${this.provider.toUpperCase()} service is not available. Please ensure it's running with CORS enabled.`);
    }

    try {
      if (this.provider === 'lmstudio') {
        // LM Studio uses OpenAI-compatible chat completion API
        const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.model || 'default',
            messages: [
              { role: 'user', content: prompt }
            ],
            temperature: options?.temperature ?? 0.3,
            max_tokens: options?.max_tokens ?? 100,
          }),
        });

        if (!response.ok) {
          throw new Error(`LM Studio API error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0]?.message?.content?.trim() || '';
      } else {
        // Ollama API
        const response = await fetch(`${this.baseUrl}/api/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.model,
            prompt: prompt,
            stream: false,
            options: {
              temperature: options?.temperature ?? 0.3,
              num_predict: options?.max_tokens ?? 100,
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`Ollama API error: ${response.statusText}`);
        }

        const data: OllamaResponse = await response.json();
        return data.response.trim();
      }
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        console.error(`❌ CORS Error with ${this.provider.toUpperCase()}`);
      }
      console.error(`Error generating response from ${this.provider.toUpperCase()}:`, error);
      throw error;
    }
  }

  /**
   * Categorize a music file based on its name using AI
   */
  async categorizeFile(fileName: string): Promise<CategoryResult> {
    const prompt = `You are a music file categorization expert. Analyze this file name and categorize it into ONE of these exact categories:
- chord (for chord progressions, harmonies)
- melody (for melodic lines, leads, riffs)
- bass (for bass lines, low-end patterns)
- rhythm (for drums, percussion, rhythmic patterns)
- humanization (for audio files with timing/feel variations)
- general (if it doesn't clearly fit the above)

File name: "${fileName}"

Respond ONLY with a JSON object in this exact format:
{
  "category": "one_of_the_categories_above",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}`;

    try {
      const response = await this.generate(prompt, {
        temperature: 0.1, // Low temperature for consistent categorization
        max_tokens: 150,
      });

      // Try to parse JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          category: parsed.category || 'general',
          confidence: parsed.confidence || 0.5,
          reasoning: parsed.reasoning,
        };
      }

      // Fallback: extract category from text
      const categoryMatch = response.toLowerCase().match(/category["']?\s*:\s*["']?(\w+)/);
      if (categoryMatch) {
        return {
          category: categoryMatch[1] as CategoryResult['category'],
          confidence: 0.7,
          reasoning: response,
        };
      }

      // If AI fails, return general
      return {
        category: 'general',
        confidence: 0.3,
        reasoning: 'Could not parse AI response',
      };
    } catch (error) {
      console.error('Error categorizing file:', error);
      return {
        category: 'general',
        confidence: 0.0,
        reasoning: 'Error during categorization',
      };
    }
  }

  /**
   * Batch categorize multiple files with progress tracking
   */
  async categorizeFiles(
    fileNames: string[],
    onProgress?: (current: number, total: number, fileName: string) => void
  ): Promise<Map<string, CategoryResult>> {
    const results = new Map<string, CategoryResult>();

    for (let i = 0; i < fileNames.length; i++) {
      const fileName = fileNames[i];
      
      if (onProgress) {
        onProgress(i + 1, fileNames.length, fileName);
      }

      try {
        const result = await this.categorizeFile(fileName);
        results.set(fileName, result);
        
        // Small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error categorizing ${fileName}:`, error);
        results.set(fileName, {
          category: 'general',
          confidence: 0.0,
          reasoning: 'Error during categorization',
        });
      }
    }

    return results;
  }

  /**
   * Get music theory insights for a set of files
   */
  async analyzePatterns(fileNames: string[]): Promise<string> {
    const prompt = `You are a music theory expert. Analyze this collection of music files and provide insights:

Files: ${fileNames.join(', ')}

Provide a brief analysis (2-3 sentences) about:
1. What musical patterns are present
2. What genre/style this collection suggests
3. Any recommendations for additional patterns to balance the collection

Keep it concise and actionable.`;

    try {
      return await this.generate(prompt, {
        temperature: 0.5,
        max_tokens: 200,
      });
    } catch (error) {
      console.error('Error analyzing patterns:', error);
      return 'Analysis unavailable.';
    }
  }

  /**
   * Suggest file organization based on content
   */
  async suggestOrganization(fileNames: string[]): Promise<{
    suggestion: string;
    folders: { name: string; files: string[] }[];
  }> {
    const prompt = `Given these music files, suggest a logical folder organization structure:

Files: ${fileNames.join(', ')}

Respond with ONLY a JSON object in this format:
{
  "suggestion": "Brief explanation of the organization strategy",
  "folders": [
    { "name": "folder_name", "files": ["file1.mid", "file2.mid"] }
  ]
}`;

    try {
      const response = await this.generate(prompt, {
        temperature: 0.3,
        max_tokens: 500,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return {
        suggestion: 'Unable to generate organization suggestion',
        folders: [],
      };
    } catch (error) {
      console.error('Error suggesting organization:', error);
      return {
        suggestion: 'Error generating suggestion',
        folders: [],
      };
    }
  }

  /**
   * Get the availability status
   */
  getAvailability(): boolean {
    return this.isAvailable;
  }
}

// Singleton instance - will auto-detect Ollama or LM Studio
export const ollamaService = new OllamaService();

// Initialize and check availability on module load
// Try Ollama first, then fall back to LM Studio
ollamaService.checkAvailability().then(available => {
  if (available) {
    console.log('✅ Local LLM service is available and ready');
  } else {
    console.log('⚠️ Ollama not found, trying LM Studio...');
    // Try LM Studio
    ollamaService.switchProvider({
      provider: 'lmstudio',
      baseUrl: 'http://localhost:1234',
      model: 'default'
    }).then(lmAvailable => {
      if (lmAvailable) {
        console.log('✅ Switched to LM Studio successfully');
      } else {
        console.warn('⚠️ No local LLM available. AI categorization will be disabled.');
        console.warn('To enable:');
        console.warn('  - Ollama: Run "OLLAMA_ORIGINS=\'*\' ollama serve"');
        console.warn('  - LM Studio: Start the server (already running on port 1234)');
      }
    });
  }
});
