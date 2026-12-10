// =========================================================
// CONTENT — text you can change any time, no coding needed.
// Keep the commas and quotes as they are.
// =========================================================

// Random fun facts (button on the left of "Order a Wish!")
export const FUN_FACTS = [
  '[Fun fact 1 from the ult crew]',
  '[Fun fact 2 from the ult crew]',
  '[Fun fact 3 from the ult crew]',
  '[Fun fact 4 from the ult crew]',
];

// Quiz. c = which answer is correct, counting from 0 (0 = first, 3 = fourth).
// These are MOCK questions. Replace them with the real ones.
export const QUIZ = [
  { q: "What's the cafe's signature drink?", a: ['Tyun Latte', 'Moa Mocha', 'Star Cream Soda', 'Tabby Tea'], c: 0 },
  { q: 'How many cats work the morning shift?', a: ['3', '5', '7', '9'], c: 1 },
  { q: 'Which snack always sells out first?', a: ['Paw macarons', 'Cheese tarts', 'Fish cookies', 'Honey toast'], c: 2 },
  { q: 'What colour is the cafe awning?', a: ['Mint green', 'Cherry red', 'Lilac', 'Teddy brown'], c: 3 },
  { q: 'Who runs the espresso machine?', a: ['The tabby', 'The tuxedo', 'The ginger', 'The calico'], c: 0 },
  { q: 'When does the cafe open?', a: ['04.02, midnight', '05.02, 00:00 KST', '05.02, 09:00 KST', '06.02, noon'], c: 1 },
  { q: 'What do guests get with every order?', a: ['A sticker', 'A song', 'A paw stamp', 'A cookie'], c: 2 },
  { q: 'What music plays in the cafe?', a: ['Metal', 'Opera', 'Polka', 'Lo-fi'], c: 3 },
  { q: 'How do you call a cat waiter?', a: ['Ring the bell', 'Clap twice', 'Whistle', 'Meow loudly'], c: 0 },
  { q: "What's the number one house rule?", a: ['No phones', 'No pulling tails', 'No talking', 'No sugar'], c: 1 },
];

// Score messages, checked from the top: first one whose "min" you reach wins
export const QUIZ_MESSAGES = [
  { min: 9, text: 'Certified Tyun expert. The cats bow to you.' },
  { min: 6, text: 'Nice! You clearly hang out at this cafe.' },
  { min: 3, text: 'Not bad, come by for more coffee and study up!' },
  { min: 0, text: 'Oops! Grab a latte and try again ~' },
];

// Cafe Playlist: the play button opens the Spotify link in a new tab
export const SONGS = [
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
  { title: '[Song title]', category: '[Category]', url: 'https://open.spotify.com/' },
];

// Meet The Crew! url is optional (leave '' for no link)
export const CREW = [
  { role: 'Quiz Master', people: [{ name: '[@username]', url: '' }, { name: '[@username]', url: '' }] },
  { role: 'Moartists', people: [{ name: '[@username]', url: '' }, { name: '[@username]', url: '' }] },
  { role: 'Cookie Artist', people: [{ name: '[@username]', url: '' }] },
  { role: 'Head Barista', people: [{ name: 'angelb1tten', url: '' }] },
];

// Blind Cookie. Put the commissioned art in assets/cookie/ with these names
// (transparent PNGs, all drawn on the SAME square canvas as face.png works best).
// x / y = where the part belongs, in % of the cookie (0 = left/top, 100 = right/bottom)
// w = how wide the part is, in % of the cookie.
export const COOKIE_PARTS = [
  { id: 'brows', label: 'eyebrows', img: 'assets/cookie/brows.png', x: 50, y: 34, w: 46 },
  { id: 'eye-l', label: 'left eye', img: 'assets/cookie/eye-left.png', x: 37, y: 47, w: 18 },
  { id: 'eye-r', label: 'right eye', img: 'assets/cookie/eye-right.png', x: 63, y: 47, w: 18 },
  { id: 'nose', label: 'nose', img: 'assets/cookie/nose.png', x: 50, y: 60, w: 10 },
  { id: 'mouth', label: 'mouth', img: 'assets/cookie/mouth.png', x: 50, y: 70, w: 22 },
];

// Gallery samples: only shown in local mode (no Supabase yet).
// Once Supabase is set up, fanarts come from the admin page instead.
export const SAMPLE_FANARTS = [
  { image_url: '', title: '[Fanart 1]', artist: '[Artist name]', handle: '@username', link: 'https://x.com/' },
  { image_url: '', title: '[Fanart 2]', artist: '[Artist name]', handle: '@username', link: 'https://x.com/' },
  { image_url: '', title: '[Fanart 3]', artist: '[Artist name]', handle: '@username', link: 'https://x.com/' },
  { image_url: '', title: '[Fanart 4]', artist: '[Artist name]', handle: '@username', link: 'https://x.com/' },
  { image_url: '', title: '[Fanart 5]', artist: '[Artist name]', handle: '@username', link: 'https://x.com/' },
];
