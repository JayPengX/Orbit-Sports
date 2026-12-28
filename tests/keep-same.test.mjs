// A live game's sheet jumped once on opening (Jay 12-28: "still jump once"): it
// is first put in whole, a stack of cards, and its first live beat puts the
// cards into that stack. ui.js keepSame knew only the stack as drawn, none of
// its cards, so that beat swapped every card. The cards of a part put in are
// known as drawn too: the first beat keeps every card that didn't change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ui = readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8');
const src = ui.slice(ui.indexOf('const built = new WeakMap();'), ui.indexOf('function keepScrollers('));
const keepSame = new Function(`${src}; return keepSame;`)();

// Just enough of an element: its children, its class, and its HTML as drawn.
class Node {
  constructor(html, kids = []) {
    this.nodeType = 1;
    this.html = html;
    this.children = [];
    this.parentNode = null;
    this.classList = { contains: c => c === 'q-flow-col' && this.html === 'col' };
    kids.forEach(k => this.append(k));
  }
  append(k) {
    k.parentNode?.children.splice(k.parentNode.children.indexOf(k), 1);
    k.parentNode = this;
    this.children.push(k);
  }
  get outerHTML() {
    return `<${this.html}>${this.children.map(c => c.outerHTML).join('')}</${this.html}>`;
  }
}
// put() as far as keepSame goes: the list as kept, then in.
const put = (node, ...list) => {
  keepSame(node, list);
  node.children.splice(0).forEach(c => (c.parentNode = null));
  list.forEach(k => node.append(k));
  return list;
};

test("a sheet's first live beat keeps every card that didn't change, never swapping them all once", () => {
  const content = new Node('content');
  const card = text => new Node(`card ${text}`);
  const stack = new Node('stack', [card('score 1-0'), card('box score'), card('standings')]);
  const [lineScore, box, table] = stack.children;
  put(content, stack);
  // The first beat: the score changed, the box score and the table didn't.
  const kept = put(stack, card('score 2-0'), card('box score'), card('standings'));
  assert.notEqual(kept[0], lineScore);
  assert.equal(kept[1], box);
  assert.equal(kept[2], table);
  // And the next beat, as before.
  const again = put(stack, card('score 2-0'), card('box score'), card('standings'));
  assert.deepEqual(again, kept);
});
