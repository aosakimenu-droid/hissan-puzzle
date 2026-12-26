import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const model = app.slice(0, app.indexOf('function registerOffline()'));

function session(saved = {}) {
  const storage = new Map(Object.entries(saved));
  let now = Date.parse('2026-12-26T07:00:00+09:00');
  const element = () => ({
    classList: { add() {}, remove() {} }, addEventListener() {}, append() {}, insertBefore() {},
    focus() {}, scrollIntoView() {},
  });
  const context = vm.createContext({
    Date: class extends Date { static now() { return now; } },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    window: { addEventListener() {}, setTimeout() {} },
    document: { querySelector: element, querySelectorAll: () => [], createElement: element, addEventListener() {} },
  });
  const run = code => vm.runInContext(code, context);
  run(model);
  run('renderProblem = showView = updateProgress = celebrate = setCharacterMood = scheduleNextProblem = showGachaParty = () => {};');
  const state = run('state');
  const solve = (course, problem, options = {}) => {
    Object.assign(state, {
      course, mode: run('COURSES')[course].mode, problem: run(problem),
      completed: false, steps: [], hintLevel: 0, problemMistakes: 0, ...options,
    });
    run('completeProblem(); completeProblem()');
  };
  return { state, storage, run, solve, win: context.window, setTime: time => { now = Date.parse(time); } };
}

test('all 24 visible stickers can be earned and stored, with a single award per clear or roll', () => {
  const { state, run, solve, setTime, storage } = session();
  solve('multiplyForest', 'buildMultiplyProblem(23, 4)', {
    steps: [{ classList: { contains: key => key === 'carry-input' } }],
  });
  assert.equal(state.coins, 100);
  assert.equal(state.stickers.clear, 1);
  assert.equal(state.stickers.coin, 1);
  assert.equal(state.stickers.morning, 1);
  assert.equal(state.stickers.night, undefined);
  run('rollGacha(); rollGacha()');
  assert.equal(state.stickers.gacha, 1);
  assert.equal(state.coins, 0);
  setTime('2026-12-26T18:00:00+09:00');
  state.sessionRemaining = 3;
  for (let i = 0; i < 3; i++) solve('multiplyFill', 'buildMultiplyFillProblem(7, 6, "right")');
  assert.equal(state.stickers.focus, 1);
  assert.equal(state.stickers.spark, 3);
  assert.equal(state.stickers.night, 3);
  solve('divideRiver', 'buildDivideProblem(3, 24)');
  assert.equal(state.stickers.borrow, undefined);
  solve('divideCave', 'buildDivideProblem(4, 2, 2)'); // 10 − 8
  assert.equal(state.stickers.borrow, 1);
  solve('divideSky', 'buildDivideProblem(24, 5000)');
  for (let i = 7; i < 49; i++) solve('starter', 'buildMultiplyProblem(2, 4)');
  assert.equal(state.stickers.master, undefined);
  assert.equal(state.stickers.streak5, 9);
  assert.equal(state.stickers.streak10, 4);
  assert.equal(state.stickers.combo, 16);
  state.weak = { 'かけ算': 2 };
  run('startReviewProblem()');
  solve('multiplyForest', 'state.customProblem', { hintLevel: 1, problemMistakes: 2 });
  assert.equal(state.stickers.review, 1);
  assert.equal(state.stickers.effort, 1);
  assert.equal(state.stickers.master, 1);
  assert.equal(state.stickers.clear, 50);
  assert.equal(state.stickers.noHint, 49);
  assert.equal(state.stickers.focus, 1);
  const keys = Array.from(run('STICKERS'), sticker => sticker.key);
  assert.equal(keys.length, 24);
  assert.deepEqual(Object.keys(JSON.parse(storage.get('hp_stickers'))).sort(), keys.sort());
  solve('multiplyForest', 'buildMultiplyProblem(26, 3)');
  assert.equal(state.stickers.review, 1);
});

test('corrected work, retries and hints count as effort, preserving earlier 九九 totals', () => {
  const { state, solve, run } = session({ hp_stickers: '{"fill":7}' });
  solve('multiplyFill', 'buildMultiplyFillProblem(4, 8)', { problemMistakes: 2 });
  solve('multiplyFill', 'buildMultiplyFillProblem(6, 4)', { hintLevel: 1 });
  solve('multiplyFill', '({ ...buildMultiplyFillProblem(8, 9), retried: true })');
  assert.equal(state.stickers.spark, 10);
  assert.equal(state.stickers.effort, 3);
  assert.equal(state.stickers.noHint, 1);
  assert.equal(run('divisionUsesBorrowing(buildDivideProblem(3, 102))'), false);
  assert.equal(run('divisionUsesBorrowing(buildDivideProblem(24, 4, 5))'), true); // 101 − 96
});

test('first roll excludes the starter without changing rarity, subsequent duplicates still earn fragments', () => {
  const { state, run } = session();
  state.coins = 200;
  run('Math.random = () => 0; rollGacha()');
  assert.equal(state.lastGachaPrize.rarity, 'N');
  assert.notEqual(state.lastGachaPrize.key, 'main');
  assert.equal(state.gachaFragments, 0);
  run('state.gachaRolling = false; rollGacha()');
  assert.equal(state.lastGachaPrize.key, 'main');
  assert.equal(state.gachaFragments, 1);
  assert.equal(state.stickers.gacha, 2);
});

test('success sound is opt-in and unavailable audio never prevents a clear', () => {
  const { win, state, solve } = session();
  let tones = 0;
  win.AudioContext = class {
    currentTime = 0;
    createOscillator() {
      return { frequency: {}, connect() {}, start() { tones++; }, stop() { this.onended(); } };
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    close() { return Promise.resolve(); }
  };
  solve('starter', 'buildMultiplyProblem(4, 3)');
  assert.equal(tones, 0);
  state.settings.sound = true;
  solve('starter', 'buildMultiplyProblem(4, 5)');
  assert.equal(tones, 1);
  win.AudioContext = class { constructor() { throw Error('unavailable'); } };
  solve('starter', 'buildMultiplyProblem(4, 6)');
  assert.equal(state.solvedToday, 3);
});
