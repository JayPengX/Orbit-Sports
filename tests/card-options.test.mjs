// Jay 12-13: 首頁's 更多賽事 had the MLS Cup as 待定 v 待定 while the list and bracket named the two
// who could be in it. A game ESPN still lists with a side TBD: its card on 首頁 shows that side as the
// bracket has it (app.js withOptions), as a list's row does. Drawn in a real page (Chromium).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname } from 'node:path';

let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}

const root = new URL('../public/', import.meta.url);
const kit = new URL('../.kit/', import.meta.url);
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const page = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"#kit/":"/kit/"}}</script><body></body>`;

test("a TBD game's card on 首頁 names the sides the bracket has", { skip: !chromium && 'no browser here' }, async () => {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page);
    try {
      const file = path.startsWith('/kit/') ? new URL(path.slice(5), kit) : new URL(path.slice(1), root);
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(path)] || 'text/plain' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    const text = await p.evaluate(async () => {
      const { ctx } = await import('/ui.js');
      const { scoreCard } = await import('/cards.js');
      ctx.withOptions = e => ({ ...e, home: { id: '9727', name: 'Vancouver Whitecaps', short: 'Vancouver', abbr: 'VAN' }, away: { id: '189', name: 'New England Revolution', short: 'New England', abbr: 'NE' } });
      const e = { id: '401938809', kind: 'match', league: 'mls', start: '2026-12-19T02:00:00Z', status: { state: 'pre', detail: '', short: '' }, home: { id: '131556', name: 'TBD Home', abbr: 'TBD' }, away: { id: '131554', name: 'TBD Away', abbr: 'TBD' } };
      return scoreCard(e, () => {}).textContent;
    });
    assert.match(text, /Vancouver|溫哥華/);
    assert.match(text, /New England|新英格蘭/);
    assert.doesNotMatch(text, /TBD|待定 v|待定待定/);
  } finally {
    await browser.close();
    server.close();
  }
});
