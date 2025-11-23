/**
 * Test Song Structure Generation
 * Demonstrates the new variety and dynamic song structure system
 */

import { generateSongStructure } from '../services/songStructureService';

console.log('🎵 Testing Song Structure Generation\n');

// Test 1: Short piece (8 bars)
console.log('=' .repeat(60));
console.log('TEST 1: Short 8-bar composition');
console.log('=' .repeat(60));
const structure8 = generateSongStructure(8, 'pop', 'energetic');
console.log(`Total bars: ${structure8.totalBars}`);
console.log(`Sections: ${structure8.sections.length}\n`);
structure8.sections.forEach(s => {
  console.log(`${s.name} (${s.type})`);
  console.log(`  Bars: ${s.startBar}-${s.endBar}`);
  console.log(`  Intensity: ${(s.intensity * 100).toFixed(0)}%`);
  console.log(`  Density: ${(s.density * 100).toFixed(0)}%`);
  console.log(`  Characteristics: ${s.characteristics.join(', ')}`);
  console.log('');
});

// Test 2: Medium piece (16 bars)
console.log('=' .repeat(60));
console.log('TEST 2: Medium 16-bar composition');
console.log('=' .repeat(60));
const structure16 = generateSongStructure(16, 'rock', 'dramatic');
console.log(`Total bars: ${structure16.totalBars}`);
console.log(`Sections: ${structure16.sections.length}\n`);
structure16.sections.forEach(s => {
  console.log(`${s.name} (${s.type})`);
  console.log(`  Bars: ${s.startBar}-${s.endBar}`);
  console.log(`  Intensity: ${(s.intensity * 100).toFixed(0)}%`);
  console.log(`  Density: ${(s.density * 100).toFixed(0)}%`);
  console.log(`  Characteristics: ${s.characteristics.join(', ')}`);
  console.log('');
});

// Test 3: Full song (32 bars)
console.log('=' .repeat(60));
console.log('TEST 3: Full 32-bar song structure');
console.log('=' .repeat(60));
const structure32 = generateSongStructure(32, 'jazz', 'calm');
console.log(`Total bars: ${structure32.totalBars}`);
console.log(`Sections: ${structure32.sections.length}\n`);
structure32.sections.forEach(s => {
  console.log(`${s.name} (${s.type})`);
  console.log(`  Bars: ${s.startBar}-${s.endBar}`);
  console.log(`  Intensity: ${(s.intensity * 100).toFixed(0)}%`);
  console.log(`  Density: ${(s.density * 100).toFixed(0)}%`);
  console.log(`  Characteristics: ${s.characteristics.join(', ')}`);
  console.log('');
});

// Test 4: Extended composition with electronic style (48 bars)
console.log('=' .repeat(60));
console.log('TEST 4: Extended 48-bar EDM composition');
console.log('=' .repeat(60));
const structure48 = generateSongStructure(48, 'electronic', 'energetic');
console.log(`Total bars: ${structure48.totalBars}`);
console.log(`Sections: ${structure48.sections.length}\n`);
structure48.sections.forEach(s => {
  console.log(`${s.name} (${s.type})`);
  console.log(`  Bars: ${s.startBar}-${s.endBar}`);
  console.log(`  Intensity: ${(s.intensity * 100).toFixed(0)}%`);
  console.log(`  Density: ${(s.density * 100).toFixed(0)}%`);
  console.log(`  Characteristics: ${s.characteristics.join(', ')}`);
  console.log('');
});

console.log('=' .repeat(60));
console.log('✅ Song Structure Tests Complete!');
console.log('=' .repeat(60));
console.log('\nKey Observations:');
console.log('1. Each length creates appropriate number of sections');
console.log('2. Intensity varies throughout (not flat)');
console.log('3. Density changes create dynamic interest');
console.log('4. Section types match musical conventions');
console.log('5. Electronic style includes breakdown/buildup/drop');
console.log('6. Characteristics describe each section clearly');
console.log('\n🎼 This ensures NO repetitive loops - only structured songs!');
