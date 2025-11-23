import { ModelProvider } from '../types';
import type { ApiConfig } from '../types';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export const validateApiKey = (apiKey: string, provider: ModelProvider): ValidationResult => {
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    return {
      isValid: false,
      error: 'API key is required. Please configure your API key in the Status Panel.',
    };
  }

  // Trim whitespace from API key
  const trimmedKey = apiKey.trim();

  // Google Gemini API key format validation
  if (provider === ModelProvider.GOOGLE) {
    // Gemini keys typically start with "AI" and have specific length
    if (!trimmedKey.startsWith('AI')) {
      return {
        isValid: false,
        error: 'Invalid Google Gemini API key format. Keys should start with "AI". Please check your key.',
      };
    }
    if (trimmedKey.length < 20) {
      return {
        isValid: false,
        error: 'Google Gemini API key appears too short. Please check your key.',
      };
    }
  }

  // Local LLM providers might not need validation
  if (provider === ModelProvider.LOCAL_OLLAMA || 
      provider === ModelProvider.LOCAL_LLAMA || 
      provider === ModelProvider.LOCAL_GEMMA ||
      provider === ModelProvider.CUSTOM) {
    // For local providers, endpoint is more important than API key
    return { isValid: true };
  }

  return { isValid: true };
};

export const validateApiConfig = (config: ApiConfig): ValidationResult => {
  // Check if config object is valid
  if (!config || typeof config !== 'object') {
    return {
      isValid: false,
      error: 'Invalid API configuration object.',
    };
  }
  
  // Check if provider is set
  if (!config.provider) {
    return {
      isValid: false,
      error: 'No AI provider selected. Please configure your API settings.',
    };
  }

  // Validate API key for cloud providers
  if (config.provider === ModelProvider.GOOGLE) {
    return validateApiKey(config.apiKey, config.provider);
  }

  // Validate endpoint for local providers
  if (config.provider === ModelProvider.LOCAL_OLLAMA || 
      config.provider === ModelProvider.LOCAL_LLAMA || 
      config.provider === ModelProvider.LOCAL_GEMMA ||
      config.provider === ModelProvider.CUSTOM) {
    if (!config.endpoint || config.endpoint === 'google') {
      return {
        isValid: false,
        error: `Please configure the ${config.provider} endpoint URL in the Status Panel.`,
      };
    }

    // Basic URL validation
    try {
      new URL(config.endpoint);
    } catch {
      return {
        isValid: false,
        error: 'Invalid endpoint URL format. Please check your configuration.',
      };
    }

    // Check for model name for local LLMs
    if (!config.modelName) {
      return {
        isValid: false,
        error: `Please specify a model name for ${config.provider}.`,
      };
    }
  }

  return { isValid: true };
};

export const getConfigurationHelp = (provider: ModelProvider): string => {
  switch (provider) {
    case ModelProvider.GOOGLE:
      return 'Get your free API key from Google AI Studio: https://aistudio.google.com/app/apikey';
    case ModelProvider.LOCAL_OLLAMA:
      return 'Make sure Ollama is running locally. Default endpoint: http://localhost:11434';
    case ModelProvider.LOCAL_LLAMA:
      return 'Ensure llama.cpp server is running with --host and --port parameters';
    case ModelProvider.LOCAL_GEMMA:
      return 'Configure your local Gemma model endpoint and model name';
    case ModelProvider.CUSTOM:
      return 'Configure your custom AI endpoint URL and model parameters';
    default:
      return 'Please configure your AI provider settings in the Status Panel.';
  }
};
