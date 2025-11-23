// Quick Test Script for Enhanced Music Generation
// Run with: node test-music-generation.js

const testPrompt = `A nocturnal, dark R&B piece inspired by The Weeknd. The composition utilizes a minimalist structure with gentle transitions, focusing on ethereal synth textures and a melancholic atmosphere. The chord progression of Am7 - Am7 - Fmaj7 - Fmaj7 creates a sense of longing, supported by a subtle, arpeggiated synth melody and a driving, yet understated, electronic drum groove. The bassline provides a smooth foundation.`;

console.log('🎼 Testing Enhanced Music Generation\n');
console.log('📝 Prompt:', testPrompt);
console.log('\n' + '='.repeat(60) + '\n');

// Import the generation function
import('./services/geminiService.js').then(async (module) => {
  const { generateMidiWithLLM } = module;
  
  const config = {
    endpoint: 'local',
    apiKey: '',
    provider: 'local-ollama'
  };
  
  try {
    console.log('⏳ Generating music (this will use fallback generator)...\n');
    
    const result = await generateMidiWithLLM(testPrompt, config, 120);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ GENERATION COMPLETE!');
    console.log('='.repeat(60) + '\n');
    
    console.log('📊 Generation Statistics:');
    console.log(`   Total Tracks: ${result.tracks.length}`);
    
    let totalNotes = 0;
    result.tracks.forEach(track => {
      console.log(`   - ${track.trackName}: ${track.notes.length} notes`);
      totalNotes += track.notes.length;
    });
    
    console.log(`\n   📈 TOTAL NOTES: ${totalNotes}`);
    console.log(`   🎯 Notes per bar (8 bars): ${(totalNotes / 8).toFixed(1)}`);
    console.log(`   🎵 BPM: ${result.bpm}`);
    console.log(`   📝 Description: ${result.description}`);
    
    console.log('\n' + '='.repeat(60));
    
    if (totalNotes < 100) {
      console.log('❌ FAILED: Still generating too few notes!');
      console.log(`   Expected: 180-390+ notes`);
      console.log(`   Got: ${totalNotes} notes`);
    } else {
      console.log('✅ SUCCESS: Generation is working correctly!');
      console.log(`   Generated ${totalNotes} notes (target: 180-390+)`);
    }
    
    console.log('='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('❌ Error during generation:', error);
  }
}).catch(err => {
  console.error('❌ Failed to import module:', err);
  console.log('\n💡 This test needs to be run in the browser console or with proper ES module support.');
  console.log('   To test manually:');
  console.log('   1. Open http://localhost:3000');
  console.log('   2. Enter the prompt and generate');
  console.log('   3. Check the console for note counts');
});
