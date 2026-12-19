// The glyph set from the site brief: 24px grid, 1.75px strokes, round caps, currentColor.
// One idea each. Test: someone who has never heard of the item can guess its topic at 24px.
// Keys are registry slugs; box glyphs are prefixed "box-".
export const GLYPHS = {
  // Box: Hands-on AI. Aperture with a spark
  'box-hands-on-ai': '<circle cx="11" cy="13" r="7"/><path d="M11 6l2.5 5"/><path d="M18 13l-5 .5"/><path d="M14 19l-3-4.5"/><path d="M4 13l5-1.5"/><path d="M7 7.5l3 4"/><path d="M20 2v4"/><path d="M18 4h4"/>',
  // Box: Personal finance. Stack of coins with a rupee
  'box-personal-finance': '<path d="M4 16v2.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V16"/><path d="M4 16c0 1.4 2.7 2.5 6 2.5"/><circle cx="14.5" cy="9.5" r="6.5"/><path d="M12 6.8h5"/><path d="M12 9h5"/><path d="M13.4 6.8c2.4 0 2.4 3.6 0 3.6H12.6l3.6 2.9"/>',
  // Box: Investing. A rising line
  'box-investing': '<path d="M3 20h18"/><path d="M4 16l5-5 4 3 7-7"/><path d="M15 7h5v5"/>',
  // Box: Own your data. Padlock on a small house
  'box-own-your-data': '<path d="M3 11l9-7 9 7"/><path d="M5 9.5V20h14V9.5"/><rect x="9" y="13.5" width="6" height="4.5" rx="1"/><path d="M10.2 13.5v-1.3a1.8 1.8 0 0 1 3.6 0v1.3"/>',

  // Box: Inner work. A crescent moon with a small star
  'box-inner-work': '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M17 2.5v3.5"/><path d="M15.25 4.25h3.5"/>',

  // Transformers, Explained. Two word tiles flowing into one node
  'ai-transformers-explained': '<rect x="2" y="4.5" width="7" height="4.5" rx="1"/><rect x="2" y="15" width="7" height="4.5" rx="1"/><path d="M9 6.75l5 4.25"/><path d="M9 17.25l5-4.25"/><circle cx="17" cy="12" r="3"/><path d="M20 12h2"/>',
  // Cybersecurity Fundamentals. A padlock with a keyhole
  'cybersecurity-fundamentals': '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="14.8" r="1.4"/><path d="M12 16.2V18"/>',
  // Thinking Fourth-Dimensionally. Two offset squares joined: a cube drawn from another angle
  'neville-goddard-summary': '<rect x="3" y="9" width="11" height="11" rx="1"/><rect x="10" y="4" width="11" height="11" rx="1"/><path d="M3 9l7-5"/><path d="M14 9l7-5"/><path d="M3 20l7-5"/><path d="M14 20l7-5"/>',
  // Imagination in Practice. A closed eye with a spark above it
  'neville-goddard-imagination-in-practice': '<path d="M3 12.5s3.5-3.5 9-3.5 9 3.5 9 3.5"/><path d="M5.5 14.5L4 16.5"/><path d="M12 15.5V18"/><path d="M18.5 14.5l1.5 2"/><path d="M12 2.5v3.5"/><path d="M10.25 4.25h3.5"/>',

  // ImaGen. Picture frame with a spark in one corner
  imagen: '<rect x="3" y="5" width="15" height="14" rx="1.5"/><path d="M3 15l4-4 4 4 3-3 4 4"/><path d="M20 2v4"/><path d="M18 4h4"/>',
  // Rent a GPU. Chip with a price tag
  rentagpu: '<rect x="4" y="4" width="11" height="11" rx="1.5"/><rect x="7" y="7" width="5" height="5" rx=".5"/><path d="M7 2v2M12 2v2M7 15v2M2 7h2M2 12h2M15 7h2"/><path d="M13.5 15.5l3.5-3.5h4.5v4.5L18 20a1.4 1.4 0 0 1-2 0l-2.5-2.5a1.4 1.4 0 0 1 0-2z"/><circle cx="19" cy="14.5" r=".6" fill="currentColor" stroke="none"/>',
  // AI Agents Primer. Two nodes joined, one with a tiny gear
  'ai-agents-short-primer': '<circle cx="6" cy="17" r="3"/><path d="M8.3 15l5.2-5"/><circle cx="16.5" cy="7.5" r="2.4"/><path d="M16.5 2.6v1.6M16.5 10.8v1.6M11.6 7.5h1.6M19.8 7.5h1.6M13 4l1.1 1.1M18.9 9.9L20 11M20 4l-1.1 1.1"/>',
  // Advanced Agentic. Three agents meshed through a shared controller
  'advanced-agentic': '<circle cx="12" cy="5" r="2.4"/><circle cx="5" cy="18" r="2.4"/><circle cx="19" cy="18" r="2.4"/><path d="M10.4 6.8L6.6 15.6M13.6 6.8l3.8 8.8M7.4 18h9.2"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/>',
  // Personal Finance. A wallet
  'personal-finance': '<path d="M4 7.5V18a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-3"/><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v2.5"/><path d="M4 7.5h15a1 1 0 0 1 1 1V11"/><path d="M15 11h6v5h-6a2.5 2.5 0 0 1 0-5z"/><circle cx="16" cy="13.5" r=".6" fill="currentColor" stroke="none"/>',
  // Investing Basics. Seedling growing from a coin
  'investing-basics': '<ellipse cx="12" cy="18.5" rx="7" ry="2.5"/><path d="M12 16V8"/><path d="M12 11c0-3 2-5 6-5 0 3.5-2 5-6 5z"/><path d="M12 9c0-2.4-1.6-4-4.5-4 0 2.8 1.6 4 4.5 4z"/>',
  // Personal Privacy. Eye behind a shield
  'personal-privacy': '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 12s1.4-2.5 3.5-2.5 3.5 2.5 3.5 2.5-1.4 2.5-3.5 2.5-3.5-2.5-3.5-2.5z"/><circle cx="12" cy="12" r=".8" fill="currentColor" stroke="none"/>',
  // Personal Cloud. A cloud with a door
  'personal-cloud': '<path d="M7 19a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 10z"/><path d="M10.5 19v-4.5a1.5 1.5 0 0 1 3 0V19"/>',
  // ASS Screener. A balance scale
  abass: '<path d="M12 4v16"/><path d="M8 20h8"/><path d="M5 7h14"/><path d="M12 4.5a1 1 0 1 0 0-.01"/><path d="M5 7l-3 6a3 3 0 0 0 6 0z"/><path d="M19 7l-3 6a3 3 0 0 0 6 0z"/>',
  // SeeMyMoney. Pie chart with one slice out
  seemymoney: '<path d="M11 4.1A8 8 0 1 0 19.9 13H11z"/><path d="M14 2a8 8 0 0 1 8 8h-8z"/>',
  // Budgetio. A jar with coins
  budgetio: '<path d="M8 3h8"/><path d="M8.5 3v2.5C6 6.5 5 8.5 5 11v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7c0-2.5-1-4.5-3.5-5.5V3"/><ellipse cx="12" cy="17" rx="3.2" ry="1.2"/><ellipse cx="12" cy="14.2" rx="3.2" ry="1.2"/>',
  // BLR Now. Skyline with a clock
  blrnow: '<path d="M2 21h20"/><path d="M4 21v-8h4v8"/><path d="M8 21V9h5v12"/><path d="M13 21v-5h3v5"/><circle cx="18.5" cy="7" r="3.5"/><path d="M18.5 5.3V7l1.2.9"/>',
  // See1Day. Sun on a horizon
  // After the Hello. A compass star with a small ring at the centre (the site's own mark)
  afterhello: '<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/><circle cx="12" cy="12" r="1.9"/>',
  see1day: '<path d="M2 18h20"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 6V4M5.6 8.6L4.2 7.2M18.4 8.6l1.4-1.4M3 13H1.5M22.5 13H21"/><path d="M5 21.5h14"/>',
  // Browser Fingerprinting. Concentric fingerprint ridges on a browser window
  'browser-fingerprinting': '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M6.5 3v3h11V3"/><path d="M9 17.5v-4a3 3 0 0 1 6 0v4"/><path d="M7 17.5v-4a5 5 0 0 1 9.2-2.7"/><path d="M12 13.5v4"/>',
  // AyeBee DARU. Radar arcs with a swept arrow — a model being measured
  daru: '<path d="M3.5 20.5a17 17 0 0 1 17-17"/><path d="M3.5 20.5a11 11 0 0 1 11-11"/><path d="M3.5 20.5a5 5 0 0 1 5-5"/><circle cx="4.6" cy="19.4" r="1.5" fill="currentColor" stroke="none"/><path d="M12.5 15.5L20 8"/><path d="M16.5 7.5H20v3.5"/>',
  // Fallback for a new thing that has no glyph of its own yet: a closed book
  _book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7h6"/>',
  // AyeBee Talks. A microphone
  'ayebee-talks': '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/>',
  // ITGuy. A chat bubble that drives a server: prompt + reply
  itguy: '<path d="M3.5 5.5h17v10.5H9.5L5 20v-4H3.5z"/><path d="M7.5 9l-2 2 2 2"/><path d="M11.5 13h5"/>',
  // WeGro. Four rising bars with a growth arrow
  wegro: '<path d="M3 20.5h18"/><path d="M6.5 20.5V14"/><path d="M11 20.5V10.5"/><path d="M15.5 20.5V7.5"/><path d="M20 15V4.5"/><path d="M17.5 7l2.5-2.5L22.5 7"/>',
  // Prospect Call Intelligence. A waveform resolving into coded tags
  'prospect-call-intelligence': '<path d="M3 12h1.5"/><path d="M7 8.5v7"/><path d="M10.5 4.5v15"/><path d="M14 9.5v5"/><rect x="17.5" y="3.5" width="4" height="2.6" rx=".8"/><rect x="17.5" y="10.7" width="4" height="2.6" rx=".8"/><rect x="17.5" y="17.9" width="4" height="2.6" rx=".8"/>',
  // PRD to GTM. One document fanning into a package of outputs
  'prd-gtm': '<rect x="2.5" y="4.5" width="6.5" height="15" rx="1.5"/><path d="M9 12h3"/><path d="M12 12l2.5-6.5"/><path d="M12 12h2.5"/><path d="M12 12l2.5 6.5"/><rect x="15.5" y="3" width="6" height="4" rx="1"/><rect x="15.5" y="10" width="6" height="4" rx="1"/><rect x="15.5" y="17" width="6" height="4" rx="1"/>',
  // Equity Analysis. Candles against a graded axis
  'equity-analysis': '<path d="M3 20.5h18"/><path d="M6.5 16.5V9.5"/><rect x="5" y="11" width="3" height="4" rx=".6"/><path d="M11 14V4.5"/><rect x="9.5" y="6" width="3" height="5.5" rx=".6"/><path d="M15.5 17.5V8"/><rect x="14" y="9.5" width="3" height="5" rx=".6"/><path d="M18.5 6.5l1.8-1.8"/><path d="M20.6 8.6h-2.4"/><path d="M20.6 8.6V6.2"/>',
  // E-commerce Listing Automation. A parcel with its label
  'ecommerce-automation': '<path d="M3 7.5l9-4 9 4v9l-9 4-9-4z"/><path d="M3 7.5l9 4 9-4"/><path d="M12 11.5v9"/><path d="M16.5 13.2v2.2"/><path d="M16.5 17.6v1"/>',
};

// Same glyph as the personalised box's flagship lesson.
GLYPHS['personal-finance-explained'] = GLYPHS['personal-finance'];

export function glyphSvg(key, size = 24, extra = '') {
  const inner = GLYPHS[key] || (String(key).startsWith('box-') ? '' : GLYPHS._book);
  if (!inner) return '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;
}
