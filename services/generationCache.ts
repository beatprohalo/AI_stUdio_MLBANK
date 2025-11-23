// Simple caching system for MIDI generation to speed up repeated requests
import type { MidiGenerationResult, ApiConfig, LearnedPreferences } from '../types';

interface CacheEntry {
  result: MidiGenerationResult;
  timestamp: number;
}

class GenerationCache {
  private cache: Map<string, CacheEntry> = new Map();
  private maxAge = 1000 * 60 * 30; // 30 minutes
  private maxEntries = 50;

  /**
   * Generate a cache key from generation parameters
   */
  private generateKey(prompt: string, bpm?: number, preferences?: LearnedPreferences): string {
    const normalizedPrompt = prompt.toLowerCase().trim();
    const prefString = preferences ? JSON.stringify({
      style: Object.keys(preferences.style || {})[0],
      mood: Object.keys(preferences.mood || {})[0],
      key: Object.keys(preferences.key || {})[0]
    }) : '';
    return `${normalizedPrompt}:${bpm || 'auto'}:${prefString}`;
  }

  /**
   * Get cached result if available and not expired
   */
  get(prompt: string, bpm?: number, preferences?: LearnedPreferences): MidiGenerationResult | null {
    const key = this.generateKey(prompt, bpm, preferences);
    const entry = this.cache.get(key);
    
    if (!entry) return null;
    
    // Check if expired
    const age = Date.now() - entry.timestamp;
    if (age > this.maxAge) {
      this.cache.delete(key);
      return null;
    }
    
    console.log('✅ Cache hit! Using cached MIDI generation');
    return entry.result;
  }

  /**
   * Store result in cache
   */
  set(prompt: string, result: MidiGenerationResult, bpm?: number, preferences?: LearnedPreferences): void {
    const key = this.generateKey(prompt, bpm, preferences);
    
    // Implement LRU: if cache is full, remove oldest entry
    if (this.cache.size >= this.maxEntries) {
      const oldestKey = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
      this.cache.delete(oldestKey);
    }
    
    this.cache.set(key, {
      result,
      timestamp: Date.now()
    });
    
    console.log(`📦 Cached MIDI generation (${this.cache.size}/${this.maxEntries} entries)`);
  }

  /**
   * Clear all cached entries
   */
  clear(): void {
    this.cache.clear();
    console.log('🗑️ Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxSize: number; maxAge: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxEntries,
      maxAge: this.maxAge
    };
  }

  /**
   * Remove expired entries
   */
  cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    this.cache.forEach((entry, key) => {
      if (now - entry.timestamp > this.maxAge) {
        keysToDelete.push(key);
      }
    });
    
    keysToDelete.forEach(key => this.cache.delete(key));
    
    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} expired cache entries`);
    }
  }
}

// Export singleton instance
export const generationCache = new GenerationCache();

// Auto-cleanup every 5 minutes
if (typeof window !== 'undefined') {
  setInterval(() => {
    generationCache.cleanup();
  }, 1000 * 60 * 5);
}
