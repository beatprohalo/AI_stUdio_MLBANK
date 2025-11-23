// Check localStorage values
const items = [
  'aiMusicStudioEndpoint',
  'aiMusicStudioProvider', 
  'aiMusicStudioModelName',
  'aiMusicStudioApiKey'
];

console.log('=== Current localStorage Settings ===');
items.forEach(key => {
  const val = localStorage.getItem(key);
  console.log(`${key}: ${val || '(not set)'}`);
});
