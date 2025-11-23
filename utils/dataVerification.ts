/**
 * Utility functions for verifying data persistence
 */

const STORAGE_KEY = 'aiMusicStudioLearningSystem';

export const verifyDataPersistence = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      console.log('✅ Learning data found in localStorage:', {
        isEnabled: parsed.isEnabled,
        sampleCount: parsed.sampleCount,
        confidence: parsed.confidence,
        dimensionsCount: Object.keys(parsed.preferences || {}).length,
      });
      return true;
    } else {
      console.warn('⚠️ No learning data found in localStorage');
      return false;
    }
  } catch (error) {
    console.error('❌ Error verifying data persistence:', error);
    return false;
  }
};

export const getStorageSize = () => {
  try {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length + key.length;
      }
    }
    return (total / 1024).toFixed(2) + ' KB';
  } catch (error) {
    console.error('Error calculating storage size:', error);
    return 'Unknown';
  }
};

export const listAllStorageKeys = () => {
  try {
    const keys = Object.keys(localStorage).filter(key => 
      key.startsWith('aiMusicStudio')
    );
    console.log('📦 AI Music Studio storage keys:', keys);
    
    keys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          const parsed = JSON.parse(value);
          console.log(`  ${key}:`, typeof parsed === 'object' ? 
            `Object with ${Object.keys(parsed).length} keys` : 
            typeof parsed
          );
        } catch {
          console.log(`  ${key}:`, `String (${value.length} chars)`);
        }
      }
    });
    
    return keys;
  } catch (error) {
    console.error('Error listing storage keys:', error);
    return [];
  }
};

export const exportAllDataToConsole = () => {
  try {
    const allData: Record<string, any> = {};
    
    const keys = Object.keys(localStorage).filter(key => 
      key.startsWith('aiMusicStudio')
    );
    
    keys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          allData[key] = JSON.parse(value);
        } catch {
          allData[key] = value;
        }
      }
    });
    
    console.log('📊 All AI Music Studio Data:', JSON.stringify(allData, null, 2));
    return allData;
  } catch (error) {
    console.error('Error exporting data to console:', error);
    return null;
  }
};

// Make functions available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).verifyDataPersistence = verifyDataPersistence;
  (window as any).getStorageSize = getStorageSize;
  (window as any).listAllStorageKeys = listAllStorageKeys;
  (window as any).exportAllDataToConsole = exportAllDataToConsole;
}
