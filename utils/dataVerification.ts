export const verifyDataPersistence = () => {
  const requiredKeys = [
    'aiMusicStudioLearningSystem',
    'aiMusicStudioSessionLibrary',
    'aiMusicStudioLastActivity',
    'aiMusicStudioProcessedFiles'
  ];

  requiredKeys.forEach(key => {
    const value = localStorage.getItem(key);
    if (value) {
      try {
        const parsed = JSON.parse(value);
        console.log(`✅ Data verification: ${key} exists and is valid JSON.`);
      } catch (error) {
        console.error(`❌ Data verification: ${key} exists but is INVALID JSON.`);
      }
    } else {
      console.warn(`⚠️ Data verification: ${key} not found in localStorage.`);
    }
  });
};
