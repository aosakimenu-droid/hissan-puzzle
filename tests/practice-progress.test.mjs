import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
// Load the model and its helpers without starting the UI or registering a worker.
const model = app.slice(0, app.indexOf('function registerOffline()'));

function session(values = {}, options = {}) {
  const notice = { hidden: true };
  const storage = Object.create({
    getItem(key) {
      if (options.blocked) throw Error('Storage blocked');
      return this[key] ?? null;
    },
    setItem(key, value) {
      if (options.quota === key) throw Error('Storage quota exceeded');
      this[key] = String(value);
    },
    removeItem(key) { delete this[key]; },
  });
  Object.assign(storage, values);
  let now = Date.parse('2026-12-26T14:59:59Z');
  const context = vm.createContext({
    localStorage: storage,
    Date: class extends Date { static now() { return now; } },
    window: { addEventListener() {}, confirm: () => true },
    document: {
      querySelector: key => key === '#storageNotice' ? notice : null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
  });
  const run = source => vm.runInContext(source, context);
  run(model);
  run('showView = name => { window.view = name; }; renderProblem = updateProgress = updateCompanion = () => {};');
  return { run, storage, notice, state: run('state'), midnight() { now += 1000; } };
}

test('blocked storage does not prevent play or overwrite saved records on later access', () => {
  const options = { blocked: true };
  const { state, run, storage, notice } = session({ hp_coins: '321' }, options);
  assert.equal(notice.hidden, false);
  options.blocked = false;
  state.coins += 30;
  assert.equal(run('saveProgress()'), false);
  assert.equal(state.coins, 30);
  assert.equal(storage.hp_coins, '321');
});

test('a quota error rolls back preceding writes but keeps the in-memory reward', () => {
  const original = { hp_coins: '321', hp_streak: '4' };
  const { state, run, storage, notice } = session(original, { quota: 'hp_history' });
  state.coins += 20;
  state.streak++;
  assert.equal(run('saveProgress()'), false);
  assert.equal(notice.hidden, false);
  assert.deepEqual({ ...storage }, original);
  assert.equal(state.coins, 341);
});

test('Tokyo midnight in an open tab starts a fresh count and reset preserves opt-out', () => {
  const { state, run, storage, midnight } = session({
    'hp_solved_2026-12-26': '7', hp_usage_disabled: '1', hp_settings: '{"dailyGoal":5}', hp_coins: '150',
  });
  assert.equal(state.solvedToday, 7);
  midnight();
  run('refreshPracticeDay(); state.solvedToday++; saveProgress()');
  assert.equal(storage['hp_solved_2026-12-26'], '7');
  assert.equal(storage['hp_solved_2026-12-27'], '1');
  run('resetAllProgressData()');
  assert.equal(storage['hp_solved_2026-12-26'], undefined);
  assert.equal(storage['hp_solved_2026-12-27'], '0');
  assert.equal(storage.hp_usage_disabled, '1');
  assert.equal(JSON.parse(storage.hp_settings).dailyGoal, 5);
  assert.equal(storage.hp_coins, '0');
});

test('both parent-selected focus modes stick to the chosen topic at every level', () => {
  const { state, run } = session();
  for (state.settings.focus of ['divide', 'multiply']) {
    for (let stage = 0; stage < 9; stage++) {
      state.autoProgress.stage = stage;
      assert.equal(run('makeAutoProblem().kind'), state.settings.focus);
    }
  }
});

test('review remembers the actual missing factor across a reload, without recording the answer typed', () => {
  const { storage, run } = session();
  run('state.problem = buildMultiplyFillProblem(6, 7, "right"); recordWeakness({dataset: {}, value: "secret"})');
  assert.ok(!JSON.stringify(storage).includes('secret'));
  const next = session(storage);
  next.run('startReviewProblem()');
  assert.equal(next.run('window.view'), 'challenge');
  assert.equal(next.state.course, 'multiplyFill');
  assert.equal(next.state.customProblem.missingSide, 'right');
  assert.equal(next.state.customProblem.product, 42);
  assert.equal(next.state.customProblem.shown, 6);
});

test('review targets carry, quotient and bringing-down errors, and handles empty and legacy history', () => {
  const { run } = session();
  run('startReviewProblem()');
  assert.equal(run('window.view'), 'courseSelect');
  assert.equal(run('buildReviewProblem("九九あなうめ").kind'), 'multiplyFill');
  assert.equal(run('buildReviewProblem("ひく").kind'), 'divide');
  run('state.problem = buildMultiplyProblem(19, 7); recordWeakness({dataset: {}, classList: {contains: () => true}})');
  assert.equal(run('topWeakness()[0]'), 'かけ算のくり上がり');
  assert.equal(run('buildReviewProblem(topWeakness()[0]).answer'), 133);
  run('state.problem = buildDivideProblem(3, 24)');
  assert.equal(run('weaknessLabel({dataset: {}, closest: s => s === ".quotient-row"})'), 'わり算の商');
  const rows = run('divideWork(state.problem, 2).rows');
  assert.ok(rows.some(row => row.metas?.[1]?.label === 'わり算のおろす数'));
});
