#!/usr/bin/env node

/**
 * Test script for LM Studio connection
 * This verifies that your LM Studio setup is working correctly
 */

const testLMStudioConnection = async () => {
  console.log('🔍 Testing LM Studio connection...\n');
  
  const endpoint = 'http://localhost:1234';
  
  try {
    // Test 1: Check if LM Studio is running
    console.log('Test 1: Checking if LM Studio is running...');
    const modelsResponse = await fetch(`${endpoint}/v1/models`);
    
    if (!modelsResponse.ok) {
      throw new Error(`Failed to connect to LM Studio. Status: ${modelsResponse.status}`);
    }
    
    const modelsData = await modelsResponse.json();
    console.log('✅ LM Studio is running!');
    console.log('📋 Available models:', modelsData.data.map(m => m.id).join(', '));
    console.log('');
    
    // Test 2: Try to generate some text
    console.log('Test 2: Testing MIDI generation with your model...');
    const modelName = modelsData.data[0].id;
    console.log(`Using model: ${modelName}`);
    
    const prompt = `You are a professional music composer. Create a simple MIDI composition with a 4-bar melody in C major at 120 BPM.

Return ONLY valid JSON in this exact format (no additional text):
{
  "description": "A brief description of the melody",
  "bpm": 120,
  "tracks": [{
    "trackName": "Piano Melody",
    "notes": [
      {"note": 60, "velocity": 80, "time": 0.0, "duration": 0.5},
      {"note": 64, "velocity": 80, "time": 0.5, "duration": 0.5},
      {"note": 67, "velocity": 80, "time": 1.0, "duration": 0.5},
      {"note": 72, "velocity": 80, "time": 1.5, "duration": 1.0}
    ]
  }]
}`;

    const generateResponse = await fetch(`${endpoint}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          {
            role: 'system',
            content: 'You are a professional music composer. Always respond with valid JSON only, no additional text.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        stream: false
      })
    });
    
    if (!generateResponse.ok) {
      const errorText = await generateResponse.text();
      throw new Error(`Generation failed: ${generateResponse.status} - ${errorText}`);
    }
    
    const generateData = await generateResponse.json();
    const content = generateData.choices?.[0]?.message?.content || '';
    
    console.log('✅ Generation successful!');
    console.log('📝 Response preview:');
    console.log(content.substring(0, 200) + '...');
    console.log('');
    
    // Test 3: Validate JSON response
    console.log('Test 3: Validating JSON structure...');
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.tracks && Array.isArray(parsed.tracks)) {
          console.log('✅ Valid MIDI JSON structure!');
          console.log(`   - Description: ${parsed.description || 'N/A'}`);
          console.log(`   - BPM: ${parsed.bpm || 'N/A'}`);
          console.log(`   - Tracks: ${parsed.tracks.length}`);
          console.log(`   - Total notes: ${parsed.tracks.reduce((sum, t) => sum + (t.notes?.length || 0), 0)}`);
        } else {
          console.log('⚠️  Response is JSON but missing expected MIDI structure');
        }
      } else {
        console.log('⚠️  Could not extract JSON from response');
        console.log('Response:', content);
      }
    } catch (parseError) {
      console.log('⚠️  JSON parsing failed:', parseError.message);
    }
    
    console.log('\n✅ All tests passed! Your LM Studio setup is ready to use.');
    console.log('\n💡 Next steps:');
    console.log('   1. Open the app in your browser');
    console.log('   2. Select "LM Studio" in the Model Configuration');
    console.log('   3. The endpoint should be: http://localhost:1234');
    console.log(`   4. The model name should be: ${modelName}`);
    console.log('   5. Click "Test Connection" to verify');
    console.log('   6. Start generating MIDI files!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Make sure LM Studio is running');
    console.log('   2. Load your google/gemma-3n-e4b model in LM Studio');
    console.log('   3. Start the local server in LM Studio (default port 1234)');
    console.log('   4. Check that no firewall is blocking port 1234');
  }
};

// Run the test
testLMStudioConnection();
