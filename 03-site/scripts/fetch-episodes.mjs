// Pulls the AyeBee Talks channel feed into data/episodes.json.
// Runs on the VPS at build time. If the feed cannot be reached, the last good copy is kept
// and the build carries on (the Talks shelf just shows what it had).
//   node scripts/fetch-episodes.mjs                 # fetch (3 tries, channel feed then uploads-playlist feed)
//   node scripts/fetch-episodes.mjs --file feed.xml # parse a saved copy of the feed (e.g. saved from a browser)
// Fixed 24 Nov 2026: the feed-level <yt:channelId> omits the "UC" prefix, which made every fetch fail the
// channel check and the Talks shelf build with zero episodes.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const reg = JSON.parse(readFileSync('../registry.json', 'utf8'));
const { channelId, feed } = reg.site.youtube;
const OUT = 'data/episodes.json';

const unxml = s => (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const tag = (xml, name) => unxml((xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || [])[1]);
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');

const bare = id => String(id || '').replace(/^UC/, '');
async function getXml() {
  const fi = process.argv.indexOf('--file');
  if (fi > 0) return readFileSync(process.argv[fi + 1], 'utf8');
  const urls = [feed, `https://www.youtube.com/feeds/videos.xml?playlist_id=UU${bare(channelId)}`];
  let last;
  for (let attempt = 0; attempt < 3; attempt++) for (const u of urls) {
    try {
      const res = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (ayebee-online-build)', accept: 'application/atom+xml,application/xml' }, signal: AbortSignal.timeout(15000) });
      if (res.ok) { const x = await res.text(); if (x.includes('<feed')) return x; last = new Error(`${u}: not a feed`); }
      else last = new Error(`${u}: HTTP ${res.status}`);
    } catch (e) { last = e; }
    await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw last;
}

try {
  const xml = await getXml();
  const feedChannel = tag(xml.split('<entry>')[0], 'yt:channelId');
  if (feedChannel && bare(feedChannel) !== bare(channelId)) throw new Error(`feed is for channel ${feedChannel}, registry says ${channelId}`);
  const channelTitle = tag(xml.split('<entry>')[0], 'title');
  const seen = new Set();
  const episodes = xml.split('<entry>').slice(1).map(e => {
    const id = tag(e, 'yt:videoId');
    const title = tag(e, 'title');
    let slug = slugify(title) || id.toLowerCase();
    if (seen.has(slug)) slug = `${slug}-${id.slice(0, 6).toLowerCase()}`;
    seen.add(slug);
    const thumb = (e.match(/<media:thumbnail[^>]*url="([^"]+)"/) || [])[1];
    return {
      id, slug, title,
      description: tag(e, 'media:description'),
      published: tag(e, 'published'),
      short: /youtube\.com\/shorts\//.test(e),
      thumbnail: thumb || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }).filter(e => e.id);
  writeFileSync(OUT, JSON.stringify(episodes, null, 2) + '\n');
  console.log(`episodes: ${episodes.length} from "${channelTitle}" (${channelId})`);
} catch (err) {
  const kept = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).length : 0;
  if (!existsSync(OUT)) writeFileSync(OUT, '[]\n');
  console.warn(`episodes: feed not reachable (${err.message}); keeping the last copy (${kept} episodes)`);
}
