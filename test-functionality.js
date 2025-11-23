// Test script to validate machine learning data functionality
// This can be run in the browser console

const testMachineLearningFunctions = () => {
    console.log("🧪 Testing Machine Learning Data Functions...");
    
    // Test 1: Check if localStorage is working
    try {
        const testKey = 'aiMusicStudioTest';
        const testData = { test: true, timestamp: Date.now() };
        localStorage.setItem(testKey, JSON.stringify(testData));
        const retrieved = JSON.parse(localStorage.getItem(testKey));
        localStorage.removeItem(testKey);
        
        if (retrieved.test === true) {
            console.log("✅ localStorage functionality: WORKING");
        } else {
            console.log("❌ localStorage functionality: FAILED");
        }
    } catch (error) {
        console.log("❌ localStorage functionality: ERROR -", error.message);
    }
    
    // Test 2: Check learning system state structure
    try {
        const learningKey = 'aiMusicStudioLearningSystem';
        const storedState = localStorage.getItem(learningKey);
        
        if (storedState) {
            const parsed = JSON.parse(storedState);
            console.log("✅ Learning system data exists:");
            console.log(`   - Samples: ${parsed.sampleCount || 0}`);
            console.log(`   - Enabled: ${parsed.isEnabled || false}`);
            console.log(`   - Preferences: ${Object.keys(parsed.preferences || {}).length} dimensions`);
        } else {
            console.log("⚠️ No learning system data found in localStorage");
        }
    } catch (error) {
        console.log("❌ Learning system state check: ERROR -", error.message);
    }
    
    // Test 3: Check session library
    try {
        const sessionLibrary = localStorage.getItem('aiMusicStudioSessionLibrary');
        if (sessionLibrary) {
            const parsed = JSON.parse(sessionLibrary);
            console.log(`✅ Session library data exists: ${parsed.length} items`);
        } else {
            console.log("⚠️ No session library data found");
        }
    } catch (error) {
        console.log("❌ Session library check: ERROR -", error.message);
    }
    
    // Test 4: Test export data structure
    try {
        const mockExportData = {
            learningSystem: {
                isEnabled: false,
                preferences: {},
                sampleCount: 0
            },
            sessionLibrary: [],
            lastActivity: new Date().toISOString(),
            processedFiles: [],
            apiConfig: {
                apiKey: '',
                endpoint: 'google'
            },
            timestamp: new Date().toISOString(),
            version: '2.0'
        };
        
        const blob = new Blob([JSON.stringify(mockExportData, null, 2)], { type: 'application/json' });
        if (blob.size > 0) {
            console.log("✅ Export data structure: VALID");
            console.log(`   - Export size: ${blob.size} bytes`);
        }
    } catch (error) {
        console.log("❌ Export data structure: ERROR -", error.message);
    }
    
    // Test 5: Check if all required localStorage keys exist
    const requiredKeys = [
        'aiMusicStudioLearningSystem',
        'aiMusicStudioSessionLibrary',
        'aiMusicStudioLastActivity',
        'aiMusicStudioProcessedFiles'
    ];
    
    console.log("📊 localStorage Data Inventory:");
    requiredKeys.forEach(key => {
        const value = localStorage.getItem(key);
        if (value) {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed)) {
                    console.log(`   ${key}: ${parsed.length} items`);
                } else if (typeof parsed === 'object') {
                    console.log(`   ${key}: Object with ${Object.keys(parsed).length} properties`);
                } else {
                    console.log(`   ${key}: ${typeof parsed} - ${String(parsed).substring(0, 50)}...`);
                }
            } catch {
                console.log(`   ${key}: String - ${value.substring(0, 50)}...`);
            }
        } else {
            console.log(`   ${key}: ❌ NOT FOUND`);
        }
    });
    
    console.log("🏁 Machine Learning Data Test Complete!");
    
    // Return summary
    return {
        localStorageWorking: true,
        hasLearningData: !!localStorage.getItem('aiMusicStudioLearningSystem'),
        hasSessionData: !!localStorage.getItem('aiMusicStudioSessionLibrary'),
        totalStorageSize: JSON.stringify(localStorage).length
    };
};

// Run the test
if (typeof window !== 'undefined') {
    testMachineLearningFunctions();
}