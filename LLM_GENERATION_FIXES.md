# LLM MIDI Generation Fixes

## Issues Fixed

### 1. **Timeout Issues (120s → 60s)**
- Reduced timeout from 2 minutes to 1 minute for local LLMs
- Reduced timeout from 60s to 45s for Google Gemini
- Faster failure allows quicker fallback to Google API

### 2. **JSON Parsing Errors**
The LLM was returning markdown-formatted text like:
```
## Dark Guitar Melody
{
  "description": "..."
}
```

**Fixes Applied:**
- Added markdown code block extraction (```` ```json ... ``` ````)
- Added JSON object extraction from text
- Enhanced prompt to explicitly request JSON-only output
- Added `format: 'json'` parameter for Ollama
- Added `response_format: { type: "json_object" }` for LM Studio

### 3. **Better Error Messages**
Now shows specific guidance when:
- Local LLM times out → Suggests using Google Gemini
- No API key configured → Instructs to set up Ollama or Google API
- Markdown instead of JSON → Suggests different model or Google fallback

## Changes Made

### `services/geminiService.ts`

1. **Enhanced JSON extraction:**
```typescript
// Extract JSON from markdown code blocks if present
if (typeof content === 'string') {
  const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (jsonMatch) {
    return jsonMatch[1];
  }
  
  const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
  if (jsonObjectMatch) {
    return jsonObjectMatch[0];
  }
}
```

2. **Improved prompts:**
```typescript
// For Ollama
prompt + '\n\nIMPORTANT: Return ONLY valid JSON, no markdown, no code blocks...'
format: 'json'

// For LM Studio
response_format: { type: "json_object" }
```

3. **Better parsing with cleanup:**
```typescript
// Remove markdown code blocks
cleanText = cleanText.replace(/```(?:json)?\s*/g, '').replace(/```\s*$/g, '');

// Extract JSON object
const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
```

### `components/GenerationCard.tsx`

Enhanced error messages to guide users:
```typescript
} else if (err.message.includes('markdown instead of JSON')) {
  errorMessage = 'The model is returning markdown text instead of JSON. Try using a different model or configure Google Gemini API as fallback.';
}
```

## Testing Recommendations

1. **Test with Ollama:**
   ```bash
   # Make sure Ollama is running
   ollama serve
   
   # Load a model
   ollama pull gemma3n:e4b
   ```

2. **Test with Google Gemini fallback:**
   - Add Google API key in settings
   - Ollama should fail → falls back to Google

3. **Test prompts:**
   - Simple: "a happy piano melody"
   - Complex: "a jazz fusion piece with syncopated drums"

## Expected Behavior

1. **Local LLM succeeds:** Uses Ollama/LM Studio
2. **Local LLM fails/times out:** Falls back to Google Gemini (if configured)
3. **Both fail:** Shows clear error message with next steps

## Additional Notes

- Ollama models may take 30-60 seconds for first generation (model loading)
- Subsequent generations should be faster (5-20 seconds)
- Google Gemini is typically faster (3-10 seconds)
- Consider using Google Gemini for production for faster response times
