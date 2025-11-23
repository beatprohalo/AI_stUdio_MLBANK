// Global type declarations for Electron API
// This file should be imported wherever electronAPI is used

declare global {
  interface Window {
    electronAPI?: {
      // File operations
      openFile: () => Promise<any>;
      saveFile: (data: any) => Promise<any>;
      
      // Learning data persistence
      saveLearningData: (data: any) => Promise<{ success: boolean; path?: string; error?: string }>;
      loadLearningData: () => Promise<any>;
      getDataStats: () => Promise<any>;
      getDataDirectory: () => Promise<string>;
      openDataDirectory: () => Promise<{ success: boolean }>;
      exportLearningData: (data: any) => Promise<{ success: boolean; path?: string; error?: string; cancelled?: boolean }>;
      importLearningData: () => Promise<{ success: boolean; data?: any; error?: string; cancelled?: boolean }>;
      
      // CORS bypass proxy
      fetchProxy: (url: string, options: any) => Promise<any>;
      
      // App controls
      newSession: () => void;
      openFileDialog: () => void;
      
      // System info
      getVersion: () => Promise<string>;
      getPlatform: () => string;
      
      // Event listeners
      onNewSession: (callback: () => void) => void;
      onOpenFile: (callback: () => void) => void;
      removeAllListeners: (channel: string) => void;
    };
    
    electronProcess?: {
      platform: string;
      versions: {
        node: string;
        chrome: string;
        electron: string;
      };
      env: {
        NODE_ENV: string;
      };
    };
  }
}

export {};
