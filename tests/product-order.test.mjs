import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const model = source.slice(0,source.indexOf('function registerOffline()'));
const app = vm.runInNewContext(model + `
  els.feedback = {};
  activateCurrentStep = () => {};
  applyMistakeAssist = () => {state.problemMistakes++};
  ({state, buildMultiplyProblem, multiplyMetas, columnProductWork, guideForInput, enterDigit})
`, {
  document: {addEventListener(){}, querySelector(){}, querySelectorAll(){return []}},
  window: {addEventListener(){}}, localStorage: {getItem(){return null}},
});

function play(top,bottom) {
  const p = app.buildMultiplyProblem(top,bottom);
  const meta = app.multiplyMetas(p);
  const cells = [];
  for (let i=0; i<p.rawPartials.length; i++) {
    const row = String(p.rawPartials[i]).padStart(p.width-i);
    for (const [col,m] of Object.entries(meta.partials[i])) add(m,row[col],false);
    for (const m of Object.values(meta.carries[i])) add(m,String(m.answer),true);
  }
  if (p.rawPartials.length>1) for (const [col,m] of Object.entries(meta.answer)) {
    add(m,String(p.answer).padStart(p.width)[col],false);
  }
  function add(m,answer,memo) {
    assert.match(answer,/^[0-9]$/);
    cells.push({dataset:{...m,pair:String(m.pair ?? ''),answer}, value:'',
      classList:{add(){},remove(){},contains:n=>memo && n==='carry-input'},closest(){return null}});
  }
  cells.sort((a,b)=>a.dataset.seq-b.dataset.seq);
  cells.forEach((c,i)=>assert.equal(c.dataset.seq,i));
  Object.assign(app.state,{problem:p,steps:cells,stepIndex:0,completed:false,trialMode:false,
    answerShown:false,problemMistakes:0,sessionRemaining:0});
  return cells;
}

test('19 × 7 suggests the carry first. Only the two cells of the current calculation can swap.',()=>{
  for (const input of ['6331','6313','3631','3613']) {
    const cells=play(19,7);
    const initial=[...cells];
    assert.equal(cells[0].dataset.answer,'6');
    assert.match(app.guideForInput(cells[0]).text,/9 × 7/);
    app.enterDigit(input[0]);
    assert.match(app.guideForInput(cells[1]).text,input[0]==='6'?/一の位/:/メモ/);
    app.enterDigit(input[1]);
    assert.match(app.guideForInput(cells[2]).text,/1 × 7 .*メモの 6/);
    app.enterDigit(input[2]);app.enterDigit(input[3]);
    assert.equal(app.state.problemMistakes,0);
    assert.equal(app.state.stepIndex,4);
    assert.deepEqual(initial.map(c=>c.value),['6','3','3','1']);
  }
  play(19,7);
  app.enterDigit('1');
  assert.equal(app.state.stepIndex,0);
  assert.equal(app.state.problemMistakes,1);
});

test('zero partial products, repeated digits and column sums have one step per visible digit',()=>{
  for(const a of [1,9,10,11,19,25,38,56,99,104,505,908,999]){
    for(const b of [1,3,7,9,10,11,23,99,100,105,201,999]){
      const cells=play(a,b);
      const digits = [...String(b)].map(Number);
      const expected = digits.reduce((n,d)=>n+String(a*d).length,0) + (b>=10?String(a*b).length:0);
      assert.equal(cells.filter(c=>!c.classList.contains('carry-input')).length,expected);
      for(const c of cells) app.enterDigit(c.dataset.answer);
      assert.equal(app.state.stepIndex,cells.length);
      assert.equal(app.state.problemMistakes,0);
    }
  }
});
