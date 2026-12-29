// The record of each day's 推薦 (app.js pickRecord, kept as fx.pickdays.v3 and on the Pass):
// { 'YYYY-MM-DD': { league: ['@<ms>', '*id', 'id', …] } }. An id is a game on TV here that
// day; '*' marks the league's chosen game of its hour. '@<ms>' (first, optional) says when the
// list was written: a newer list stands whole over an older one, so a choice that changed during
// the day, or a game that left the TV list, goes with it (Jay 12-29: 12/28 kept three games 緯來
// carried, chosen for twenty minutes while the broadcaster settings defaulted to every
// service, beside the one ELTA aired). Two lists of the same time (or none, as before) are one
// with every id of either.

const stamp = list => {
  let at = 0;
  for (const x of list || []) if (typeof x === 'string' && x.startsWith('@')) at = Math.max(at, Number(x.slice(1)) || 0);
  return at;
};
export const idsOf = list => (list || []).filter(x => typeof x === 'string' && !x.startsWith('@'));
export const chosenOf = list => idsOf(list).filter(x => x.startsWith('*')).map(x => x.slice(1));
export const tvOf = list => idsOf(list).map(x => x.replace(/^\*/, ''));

// A list written now: its stamp and its ids.
export const written = (ids, at = Date.now()) => [`@${at}`, ...ids];

// One league's day, two lists made one: the newer whole, or (the same time) every id of
// either, chosen when either has it chosen.
export function join(a = [], b = []) {
  const ta = stamp(a);
  const tb = stamp(b);
  if (ta !== tb) return ta > tb ? [...a] : [...b];
  const ids = new Map();
  for (const x of [...idsOf(a), ...idsOf(b)]) {
    const id = x.replace(/^\*/, '');
    ids.set(id, ids.get(id) || x.startsWith('*'));
  }
  return [...(ta ? [`@${ta}`] : []), ...[...ids].map(([id, c]) => (c ? `*${id}` : id))];
}

export const same = (a = [], b = []) => a.length === b.length && a.every((x, i) => x === b[i]);

// A list without these games (they weren't on TV here): written now, so it stands over the old.
export const without = (list, gone, at = Date.now()) => written(idsOf(list).filter(x => !gone.has(x.replace(/^\*/, ''))), Math.max(at, stamp(list) + 1));
