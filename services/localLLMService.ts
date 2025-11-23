import type { ApiConfig, AnalysisResult, MidiGenerationResult, SnippetAnalysisResult } from '../types';

export class LocalLLMService {
  private endpoint: string;
  private modelName?: string;

  constructor(config: ApiConfig) {
    this.endpoint = config.endpoint;
    this.modelName = config.modelName;
  }

  // Helper method to rewrite URL for Vite proxy in dev mode
  private getProxyUrl(url: string): string {
    // If we're in dev mode (localhost:3000) and not in Electron, use Vite proxy
    if (
      window.location.hostname === 'localhost' && 
      !window.electronAPI &&
      url.includes('192.168.1.68:1234')
    ) {
      // Rewrite to use Vite's proxy
      return url.replace('http://192.168.1.68:1234', '/api/lm-studio');
    }
    return url;
  }

  // Helper method to make fetch requests with CORS bypass in Electron
  private async safeFetch(url: string, options: any): Promise<any> {
    // Check if we're running in Electron
    if (window.electronAPI?.fetchProxy) {
      console.log('🔄 Using Electron proxy to bypass CORS for:', url);
      const result = await window.electronAPI.fetchProxy(url, options);
      if (!result.ok) {
        throw new Error(result.error || `HTTP error! status: ${result.status}`);
      }
      return {
        ok: result.ok,
        status: result.status,
        json: async () => result.data
      };
    } else {
      // In browser mode, use Vite proxy if in dev
      const proxyUrl = this.getProxyUrl(url);
      if (proxyUrl !== url) {
        console.log('🔄 Using Vite dev proxy:', url, '->', proxyUrl);
      }
      return fetch(proxyUrl, options);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.endpoint || typeof this.endpoint !== 'string') {
        console.error('Invalid endpoint configuration');
        return false;
      }
      const response = await this.safeFetch(`${this.endpoint}/api/tags`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.ok;
    } catch (error) {
      console.error('Local LLM connection test failed:', error);
      return false;
    }
  }

  async generateResponse(prompt: string, systemPrompt?: string): Promise<string> {
    if (!prompt || typeof prompt !== 'string') {
      throw new Error('Invalid prompt provided to generateResponse');
    }
    
    if (!this.endpoint || typeof this.endpoint !== 'string') {
      throw new Error('Invalid endpoint configuration');
    }
    
    const isLMStudio = this.endpoint.includes('1234') || this.endpoint.includes('lmstudio');
    let modelToUse = this.modelName;
    
    try {
      let response;
      
      if (isLMStudio) {
        // LM Studio uses OpenAI-compatible API
        const messages = [];
        if (systemPrompt) {
          messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });
        
        // First, try to get available models
        
        // Check if model name looks like an Ollama model (contains ':') or is invalid
        if (modelToUse && (modelToUse.includes(':') || modelToUse.trim() === '')) {
          if (modelToUse.includes(':')) {
            console.warn('⚠️ Model name looks like Ollama format:', modelToUse);
            console.warn('   LM Studio doesn\'t use the "model:tag" format.');
          }
          console.warn('   Attempting to auto-detect loaded model instead...');
          modelToUse = ''; // Clear it
        }
        
        // If no model specified, try to fetch the loaded model
        if (!modelToUse) {
          try {
            const modelsResponse = await this.safeFetch(`${this.endpoint}/v1/models`, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' }
            });
            
            if (modelsResponse.ok) {
              const modelsData = await modelsResponse.json();
              if (modelsData.data && modelsData.data.length > 0) {
                modelToUse = modelsData.data[0].id;
                console.log('✅ Auto-detected LM Studio model:', modelToUse);
              }
            }
          } catch (e) {
            console.warn('⚠️ Could not auto-detect model, will try without model field');
          }
        }
        
        const requestBody: any = {
          messages: messages,
          temperature: 0.7,
          max_tokens: 2000,
          stream: false
        };
        
        // Only include model if we have one
        if (modelToUse) {
          requestBody.model = modelToUse;
        }
        
        console.log('🚀 LM Studio request:', {
          endpoint: `${this.endpoint}/v1/chat/completions`,
          model: modelToUse || 'using loaded model',
          messagesCount: messages.length
        });
        
        response = await this.safeFetch(`${this.endpoint}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });
      } else {
        // Ollama API
        const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
        
        response = await this.safeFetch(`${this.endpoint}/api/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.modelName || 'llama3:latest',
            prompt: fullPrompt,
            stream: false,
            options: {
              temperature: 0.7,
              top_p: 0.9,
              num_predict: 2000,
            }
          }),
        });
      }

      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = { message: 'Could not parse error response' };
        }
        
        console.error('❌ Local LLM API error:', {
          endpoint: isLMStudio ? 'LM Studio' : 'Ollama',
          status: response.status,
          modelSent: modelToUse,
          error: errorData
        });
        
        // Provide helpful error message
        if (isLMStudio && response.status === 400) {
          console.error('💡 LM Studio troubleshooting:');
          console.error('   1. Make sure a model is loaded in LM Studio');
          console.error('   2. Check if the model name matches what\'s loaded');
          console.error('   3. Try removing the model name to use whatever is loaded');
          console.error('   4. Verify LM Studio server is running on:', this.endpoint);
        }
        
        throw new Error(`HTTP error! status: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      
      if (isLMStudio) {
        // OpenAI format: { choices: [{ message: { content: "..." } }] }
        const content = data.choices?.[0]?.message?.content || '';
        console.log('✅ LM Studio response received:', content.substring(0, 100) + '...');
        return content;
      } else {
        // Ollama format: { response: "..." }
        return data.response || '';
      }
    } catch (error) {
      console.error('Local LLM generation failed:', error);
      throw error;
    }
  }

  async analyzeAudio(fileName: string): Promise<AnalysisResult> {
    const systemPrompt = `You are a professional music analyst. Analyze the provided audio file and return a JSON response with the following structure:
    {
      "bpm": 120,
      "key": "C Major",
      "mood": "Energetic, Happy",
      "genre": "Indie Rock",
      "chords": ["C", "G", "Am", "F"],
      "instruments": ["Acoustic Drums", "Electric Bass", "Female Vocals", "Electric Guitar"],
      "tempoCategory": "Uptempo Dance",
      "loudness": -9.5
    }`;

    const prompt = `Analyze the audio file "${fileName}" and provide a detailed musical analysis.`;

    try {
      const response = await this.generateResponse(prompt, systemPrompt);
      
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        return {
          ...analysis,
          fingerprint: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        };
      } else {
        // Fallback if no JSON found
        return {
          bpm: 120,
          key: "C Major",
          mood: "Energetic",
          genre: "Unknown",
          chords: ["C", "G", "Am", "F"],
          instruments: ["Unknown"],
          tempoCategory: "Moderate",
          loudness: -12,
          fingerprint: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        };
      }
    } catch (error) {
      console.error('Audio analysis failed:', error);
      throw error;
    }
  }

  async analyzeSnippet(audioData: string): Promise<SnippetAnalysisResult> {
    const systemPrompt = `You are a professional music analyst specializing in performance analysis. Analyze the provided audio snippet and return a JSON response with the following structure:
    {
      "humanization": "Detailed description of the performance feel, focusing on timing, dynamics, and groove",
      "pattern": "Description of the core rhythmic or melodic pattern"
    }`;

    const prompt = `Analyze this audio snippet and provide detailed performance analysis.`;

    try {
      const response = await this.generateResponse(prompt, systemPrompt);
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        return {
          humanization: "Slightly behind the beat with a relaxed swing feel",
          pattern: "A classic four-on-the-floor kick pattern"
        };
      }
    } catch (error) {
      console.error('Snippet analysis failed:', error);
      throw error;
    }
  }

  async generateMidi(prompt: string, preferences?: any): Promise<MidiGenerationResult> {
    console.log('🎵 Local LLM MIDI Generation Starting...');
    console.log('   📝 Prompt:', prompt);
    console.log('   🎛️ Preferences:', preferences ? 'Yes' : 'No');
    
    const systemPrompt = `You are a professional music composer API that returns ONLY valid JSON data representing actual music.

ABSOLUTELY CRITICAL - READ CAREFULLY:
1. You MUST return ACTUAL music data with REAL MIDI notes - NOT a template, NOT an example, NOT a schema
2. NEVER include metadata fields like "type", "properties", "description", "required" - those are schema definitions
3. Generate COMPLETE musical compositions with MANY notes (at least 30-50 notes total across all tracks)
4. Each note object MUST have these 4 fields with ACTUAL numbers:
   - note: integer 21-108 (Middle C = 60, C4 = 60, C5 = 72, etc.)
   - velocity: integer 40-120 (40=soft, 80=medium, 120=loud)
   - time: float in seconds (0.0, 0.5, 1.0, 1.5, etc.)
   - duration: float in seconds (0.25=16th, 0.5=8th, 1.0=quarter note)

REQUIRED JSON STRUCTURE:
{
  "description": "Creative description of the music you generated",
  "bpm": 120,
  "tracks": [
    {
      "trackName": "Melody",
      "notes": [
        {"note": 60, "velocity": 80, "time": 0.0, "duration": 0.5},
        {"note": 64, "velocity": 85, "time": 0.5, "duration": 0.5},
        ...at least 10-15 more melody notes...
      ]
    },
    {
      "trackName": "Bass",
      "notes": [
        {"note": 36, "velocity": 100, "time": 0.0, "duration": 1.0},
        ...at least 8-10 more bass notes...
      ]
    },
    {
      "trackName": "Chords",
      "notes": [
        {"note": 60, "velocity": 70, "time": 0.0, "duration": 2.0},
        {"note": 64, "velocity": 70, "time": 0.0, "duration": 2.0},
        {"note": 67, "velocity": 70, "time": 0.0, "duration": 2.0},
        ...at least 12-15 more chord notes...
      ]
    },
    {
      "trackName": "Drums",
      "notes": [
        {"note": 36, "velocity": 100, "time": 0.0, "duration": 0.1},
        {"note": 42, "velocity": 60, "time": 0.0, "duration": 0.1},
        ...at least 20-30 more drum notes...
      ]
    }
  ]
}

DRUM NOTES (GM Standard):
- Kick: 36
- Snare: 38, 40
- Hi-hat closed: 42
- Hi-hat open: 46
- Tom (low/mid/high): 41, 43, 45, 47, 48, 50

Return ONLY the JSON - no explanations, no markdown, no code blocks.`;

    const fullPrompt = `${prompt}

Generate REAL MUSIC with at least 4 bars (8-16 seconds). Include melody, bass, chords, and drums tracks.`;

    try {
      console.log('   🌐 Calling Local LLM...');
      console.log('   📍 Endpoint:', this.endpoint);
      
      const response = await this.generateResponse(fullPrompt, systemPrompt);
      
      console.log('   ✅ LLM Response received:', response.substring(0, 200) + '...');
      
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        console.log('   ✓ Found JSON in response');
        const parsed = JSON.parse(jsonMatch[0]);
        
        // Validate the response has actual notes
        const totalNotes = parsed.tracks?.reduce((sum: number, t: any) => sum + (t.notes?.length || 0), 0) || 0;
        console.log('   ✓ Total notes generated:', totalNotes);
        
        if (totalNotes > 10) {
          console.log('   ✅ LOCAL LLM SUCCESS - Generated music with', totalNotes, 'notes');
          return parsed;
        } else {
          console.warn('   ⚠️ LLM returned too few notes:', totalNotes);
          throw new Error('LLM output insufficient');
        }
      } else {
        console.warn('   ⚠️ No valid JSON found in LLM response');
        throw new Error('No JSON in response');
      }
    } catch (error) {
      console.error('   ❌ Local LLM MIDI generation failed:', error);
      console.log('   🔄 Will fallback to professional system...');
      throw error;
    }
  }

  async generateAudio(prompt: string, preferences?: any): Promise<{ audioData: string; description: string }> {
    const systemPrompt = `You are a professional music composer. Generate an audio composition based on the user's request. Return a JSON response with:
    {
      "description": "Description of the generated audio",
      "audioData": "Base64 encoded audio data"
    }`;

    const fullPrompt = `Generate an audio composition: ${prompt}`;

    try {
      const response = await this.generateResponse(fullPrompt, systemPrompt);
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        return {
          description: "Generated audio composition",
          audioData: "" // Local models can't generate actual audio data
        };
      }
    } catch (error) {
      console.error('Audio generation failed:', error);
      throw error;
    }
  }
}

// Factory function to create the appropriate service
export function createLLMService(config: ApiConfig) {
  if (config.provider === 'google') {
    // Return the existing Gemini service
    return null; // Will be handled by existing service
  } else {
    // Return local LLM service
    return new LocalLLMService(config);
  }
}

// Fetch available models from LM Studio or Ollama
export async function fetchAvailableModels(endpoint: string, provider: string): Promise<string[]> {
  try {
    let url: string;
    
    if (provider === 'lm-studio') {
      // LM Studio uses OpenAI-compatible API
      url = `${endpoint}/v1/models`;
    } else {
      // Ollama uses its own API
      url = `${endpoint}/api/tags`;
    }

    // Helper for URL rewriting
    const getProxyUrl = (url: string): string => {
      if (
        window.location.hostname === 'localhost' && 
        !window.electronAPI &&
        url.includes('192.168.1.68:1234')
      ) {
        return url.replace('http://192.168.1.68:1234', '/api/lm-studio');
      }
      return url;
    };

    // Helper for CORS bypass
    const safeFetch = async (url: string, options: any) => {
      if (window.electronAPI?.fetchProxy) {
        const result = await window.electronAPI.fetchProxy(url, options);
        if (!result.ok) {
          throw new Error(result.error || 'HTTP error');
        }
        return {
          ok: result.ok,
          json: async () => result.data
        };
      }
      const proxyUrl = getProxyUrl(url);
      return fetch(proxyUrl, options);
    };

    const response = await safeFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('HTTP error fetching models');
    }

    const data = await response.json();
    
    if (provider === 'lm-studio') {
      // LM Studio returns OpenAI format: { data: [{ id: "model-name" }] }
      return data.data?.map((model: any) => model.id) || [];
    } else {
      // Ollama returns: { models: [{ name: "model-name" }] }
      return data.models?.map((model: any) => model.name) || [];
    }
  } catch (error) {
    console.error('Failed to fetch available models:', error);
    return [];
  }
}

