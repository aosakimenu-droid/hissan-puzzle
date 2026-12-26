import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const model = source.slice(0, source.indexOf('function registerOffline()'));
const { buildDivideProblem, divideWork } = vm.runInNewContext(
  model + '\n({buildDivideProblem, divideWork})',
  {
    document: { addEventListener() {}, querySelector() {}, querySelectorAll: () => [] },
    window: { addEventListener() {} },
    localStorage: { getItem() { return null; } },
  },
);

// Reconstruct only the cells the child can actually enter, in collectSteps order.
// q = quotient, p = product, c = carry, r = subtraction result, d = brought down digit.
function trace(dividend, divisor) {
  const width = String(dividend).length;
  const problem = buildDivideProblem(divisor, Math.floor(dividend / divisor), dividend % divisor);
  const work = divideWork(problem, width);
  const key = dividend + ' ÷ ' + divisor;
  assert.equal(work.quotientText, String(problem.quotient).padStart(width), key);
  const cells = [];
  function readRow(kind, text, metas) {
    if (kind !== 'c') assert.equal(text.length, width, key);
    for (const [column, meta] of Object.entries(metas)) {
      const digit = kind === 'c' ? String(meta.answer) : text[column];
      assert.ok(/^[0-9]$/.test(digit), key + ' metadata targets an empty cell at column ' + column);
      assert.ok(Number(column) >= 0 && Number(column) < width, key);
      cells.push({ kind, digit, col: Number(column), seq: meta.seq });
    }
    if (kind !== 'c') {
      for (let col = 0; col < width; col++) {
        if (text[col] !== ' ') assert.ok(metas[col], key + ' digit has no step at column ' + col);
      }
    }
  }
  readRow('q', work.quotientText, work.quotientMetas);
  for (const row of work.rows) {
    if (row.line) continue;
    const kind = row.carryLine ? 'c' : row.className === 'division-product-row' ? 'p' : 'r';
    readRow(kind, row.text, row.metas);
  }
  cells.sort((a, b) => a.seq - b.seq);
  let quotientColumn;
  return cells.map(({ kind, digit, col, seq }, i) => {
    assert.equal(seq, i, key + ' non-contiguous step order');
    if (kind === 'q') quotientColumn = col;
    if (kind === 'r' && col === quotientColumn + 1) {
      assert.equal(digit, String(dividend)[col], key + ' wrong digit brought down');
      kind = 'd';
    }
    return kind + digit;
  }).join(' ');
}

test('each cycle writes a single quotient digit, the product from the right, then subtracts and brings down', () => {
  assert.equal(trace(72, 3), 'q2 p6 r1 d2 q4 p2 p1 r0');
  assert.equal(trace(84, 3), 'q2 p6 r2 d4 q8 p4 p2 r0');
  assert.equal(trace(117, 9), 'q1 p9 r2 d7 q3 p7 p2 r0');
});

test('suggest recording a carry before the units digit, and keep the final leading digit in a regular cell', () => {
  assert.equal(trace(96, 12), 'q8 c1 p6 p9 r0');
  assert.equal(trace(245, 35), 'q7 c3 p5 p4 p2 r0');
  assert.equal(trace(398, 26), 'q1 p6 p2 r3 r1 d8 q5 c3 p0 p3 p1 r8');
});

test('zero after subtracting remains a separate step before the next digit comes down', () => {
  assert.equal(trace(48, 2), 'q2 p4 r0 d8 q4 p8 r0');
  assert.equal(trace(306, 3), 'q1 p3 r0 d0 q0 p0 r0 d6 q2 p6 r0');
  assert.equal(trace(108, 5), 'q2 p0 p1 r0 d8 q1 p5 r3');
});

test('a zero quotient digit has one product cell, even with a two-digit divisor', () => {
  assert.equal(trace(5, 13), 'q0 p0 r5');
  assert.equal(trace(251, 24), 'q1 p4 p2 r1 d1 q0 p0 r1 r1');
  assert.equal(trace(1224, 12), 'q1 p2 p1 r0 d2 q0 p0 r2 d4 q2 p4 p2 r0');
});

test('largest supported widths preserve alignment, one subtraction per quotient digit and exact final remainder', () => {
  for (const divisor of [1, 2, 3, 7, 9, 10, 12, 35, 81, 99]) {
    for (const dividend of [1, 9, 10, 80, 100, 101, 909, 1008, 10101, 200000, 999999]) {
      const steps = trace(dividend, divisor).split(' ');
      const quotient = String(Math.floor(dividend / divisor));
      assert.equal(steps.filter(step => step.startsWith('q')).map(step => step[1]).join(''), quotient);
      assert.equal(steps.filter(step => step.startsWith('d')).length, quotient.length - 1);
      assert.equal(steps.filter((step, index) => step.startsWith('r') && !steps[index - 1].startsWith('r')).length, quotient.length);
      const remainder = [...String(dividend % divisor)].reverse().map(digit => 'r' + digit);
      assert.deepEqual(steps.slice(-remainder.length), remainder);
    }
  }
});
