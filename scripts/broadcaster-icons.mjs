// The Taiwan storefront returns the app artwork, including the background.
// Bundle it with the app so phones never call Apple, and a
// later deploy can reuse the published image when a lookup fails.
import { mkdir, writeFile } from 'node:fs/promises';

const apps = {
  hami: 879383077,
  appletv: 1174078549,
  netflix: 363590051,
  videoland: 6756598143,
  dazn: 1129523589,
  leaguepass: 484672289,
  youtube: 544007664
};
// ELTA's own app icon is already embedded in .replay-icon.
const root = new URL('../public/', import.meta.url);
const get = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(String(r.status));
  return r;
};
const lookup = async ids => {
  const r = await get('https://itunes.apple.com/lookup?country=tw&id=' + ids.join(','));
  return (await r.json()).results;
};
const readImage = async url => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !(u.hostname.endsWith('.mzstatic.com') || u.hostname === 'orbit.jaypengx.com')) throw new Error('Unexpected artwork host');
  const bytes = Buffer.from(await (await get(u)).arrayBuffer());
  if (bytes.length < 512 || bytes.length > 250000 || !(bytes.readUInt16BE() === 0xffd8 || bytes.readUInt32BE() === 0x89504e47)) throw new Error('Invalid app icon');
  return bytes;
};

const records = await lookup(Object.values(apps)).catch(() => []);
await mkdir(new URL('img/broadcasters/', root), { recursive: true });
await Promise.all(Object.entries(apps).map(async ([brand, id]) => {
  let bytes;
  try {
    const app = records.find(a => a.trackId === id) || (await lookup([id])).find(a => a.trackId === id);
    // (At 256 px: a phone draws a 40 px tile at three times, and an enlarged mark, ui.js MARK_ZOOM, with it.)
    bytes = await readImage(app.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/256x256bb.jpg'));
    console.log('Broadcaster artwork:', brand, app.trackName, bytes.length);
  } catch {
    // The public listing also publishes its icon if the lookup is rate limited.
    try {
      const html = await (await get('https://apps.apple.com/tw/app/id' + id)).text();
      const icon = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)?.[1];
      bytes = await readImage(icon.replace(/\d+x\d+[^/]*\.jpg$/, '256x256bb.jpg'));
      console.log('Broadcaster artwork from listing:', brand, bytes.length);
    } catch {
      try {
        bytes = await readImage('https://orbit.jaypengx.com/sports/img/broadcasters/' + brand + '.jpg');
        console.log('Reused broadcaster artwork:', brand);
      } catch {
        console.warn('No broadcaster artwork:', brand);
        return;
      }
    }
  }
  await writeFile(new URL('img/broadcasters/' + brand + '.jpg', root), bytes);
}));
