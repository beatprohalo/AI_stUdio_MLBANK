const performAISearch = async (query: string) => {
  setLoading(true);
  setError(null);
  
  try {
    // ✅ Use the centralized LLM service instead
    const { generateWithLLM } = useLearningSystemContext();
    
    const prompt = `Search query: "${query}". 
    Return relevant items from this dataset based on semantic meaning.
    Return results as a JSON array of IDs.`;
    
    // ✅ This respects user's LLM settings
    const response = await generateWithLLM(prompt);
    
    const results = JSON.parse(response);
    setSearchResults(results);
  } catch (err) {
    setError('AI search failed. Check your LLM settings.');
    console.error('AI search error:', err);
  } finally {
    setLoading(false);
  }
};