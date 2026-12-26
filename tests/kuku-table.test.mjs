import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../kuku-table.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../kuku-table.js', import.meta.url), 'utf8');
const markup = [...html.matchAll(/<tr><th scope="row">(\d)<\/th>(.*?)<\/tr>/g)];
const answers = markup.map(row => [...row[2].matchAll(/<td>(\d+)<\/td>/g)].map(match => Number(match[1])));

test('complete 9 x 9 table works without JavaScript and has a canonical URL', () => {
  assert.equal(answers.length, 9);
  for (const [i, row] of answers.entries()) {
    assert.equal(Number(markup[i][1]), i + 1);
    assert.deepEqual(row, Array.from({ length: 9 }, (_, j) => (i + 1) * (j + 1)));
  }
  const canonical = 'https://hissan-puzzle.pages.dev/kuku-table';
  assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
  for (const schema of html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)) {
    assert.doesNotThrow(() => JSON.parse(schema[1]));
  }
});

function load(search = '') {
  const elements = new Map();
  const element = () => ({
    children: [], attributes: {}, events: {}, style: { setProperty() {} },
    classList: { toggle(name, value) { this[name] = value; } },
    setAttribute(k, v) { this.attributes[k] = v; },
    addEventListener(k, fn) { this.events[k] = fn; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; this.firstElementChild = nodes[0]; },
    focus() { this.focused = true; },
  });
  const find = key => {
    if (!elements.has(key)) elements.set(key, element());
    return elements.get(key);
  };
  const rows = answers.map(row => ({
    ...element(), cells: [element(), ...row.map(n => ({ ...element(), textContent: String(n) }))],
  }));
  const table = find('table');
  table.tHead = { rows: [{ cells: Array.from({ length: 10 }, element) }] };
  table.tBodies = [{ rows }];
  table.querySelector = () => rows.flatMap(row => row.cells.slice(1)).find(cell => cell.firstElementChild.tabIndex === 0).firstElementChild;
  vm.runInNewContext(js, {
    document: { createElement: element, querySelector: find }, location: { search }, URLSearchParams,
  });
  return { find, cell: (a, b) => rows[a - 1].cells[b].firstElementChild };
}

test('all 81 cells reveal the correct product, number of dots, last group, and game link', () => {
  const { find, cell } = load();
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) {
    cell(a, b).events.click();
    assert.equal(find('#result h2').textContent, a + ' × ' + b + ' ＝ ' + a * b);
    assert.equal(find('#dots').children.length, a * b);
    assert.equal(find('#dots').children.filter(dot => dot.className === 'last').length, a);
    assert.equal(find('#game').href, './?practice=kuku&table=' + a);
    assert.equal(find('#pdfRow').href, './assets/kuku-puzzle.pdf#page=' + a);
  }
});

test('hidden answers stay covered when switching rows, reveal one at a time and hide again', () => {
  const { find, cell } = load('?table=3');
  assert.equal(find('#factor').value, '3');
  assert.equal(find('table').classList.single, true);
  find('#cover').events.click();
  find('#factor').value = '8';
  find('#factor').events.change();
  assert.equal(find('#dots').children.length, 0);
  assert.equal(cell(8, 7).attributes['aria-label'], '8 × 7 の答えを見る');
  cell(8, 7).events.click();
  assert.equal(find('#dots').children.length, 56);
  cell(8, 9).events.click();
  assert.equal(cell(8, 7).classList.covered, true);
  assert.equal(find('#dots').children.length, 72);
  cell(8, 9).events.click();
  assert.equal(find('#dots').hidden, true);
  find('#cover').events.click();
  assert.equal(cell(8, 7).classList.covered, false);
});

test('invalid links use default and keyboard arrows follow full and compact layouts', () => {
  const { find, cell } = load('?table=07');
  assert.equal(find('table').classList.single, false);
  assert.equal(find('#factor').value, '7');
  const down = { key: 'ArrowDown', preventDefault() {} };
  cell(7, 6).events.keydown(down);
  assert.equal(cell(8, 6).focused, true);
  find('#oneRow').events.click();
  cell(7, 6).events.keydown(down);
  assert.equal(cell(7, 9).focused, true);
});
