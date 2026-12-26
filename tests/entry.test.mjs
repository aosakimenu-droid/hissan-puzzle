import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync, existsSync, statSync} from "node:fs";
const root = new URL("../", import.meta.url);
const source = readFileSync(new URL("script.js",root),"utf8");
const helpers = source.slice(0, source.indexOf("function registerOffline()"));
const routes = source.slice(source.indexOf("// A guide's practice button"));
function run(path) {
  const context=vm.createContext({
    document: {addEventListener(){}, querySelector(){return null},querySelectorAll(){return[]}},
    window: {addEventListener(){},location:new URL(path, "https://hissan-puzzle.pages.dev/")},
    localStorage:{getItem(){return null}},URLSearchParams
  });
  vm.runInContext(helpers, context);
  vm.runInContext("function openCourse(key,options){window.result={key,...options}}; function startCustom(problem){window.result={problem}}; function startTables(table){window.result={table}};" + routes,context);
  return {result:context.window.result,exec:code=>vm.runInContext(code,context)};
}
test("links to guides start the correct example and reject unknown keys",()=>{
  for(const [kind,example,top,bottom] of [
    ["multiply","19x7",19,7],["multiply","23x4",23,4],["multiply","26x3",26,3],
    ["divide","72d3",72,3],["divide","84d3",84,3],["divide","306d3",306,3],
    ["divide","constructor",84,3],["multiply","__proto__",23,4],["multiply","72d3",23,4]]){
    const {problem,mission}=run("/?practice="+kind+"&example="+example).result;
    assert.equal(mission,true);
    assert.equal(problem.kind,kind);
    assert.equal(problem.top??problem.dividend,top);
    assert.equal(problem.bottom??problem.divisor,bottom);
  }
});
test("selected times table gives three different factors and valid products",()=>{
  for(let t=1;t<=9;t++){
    const {result,exec}=run("/?practice=kuku&table="+t);
    assert.equal(result.table,t);
    const questions=exec("state.kukuTable="+t+"; Array.from({length:3},makeMultiplyFillProblem)");
    assert.equal(new Set(questions.map(q=>q.missing)).size,3);
    for(const q of questions){assert.equal(q.left,t);assert.equal(q.missing*t,q.product);}
  }
  assert.equal(run("/?practice=kuku&table=-8").result.table,0);
});
test("shared problems are numeric only and home stays idle for invalid links",()=>{
  assert.equal(run("/#problem=117d9").result.problem.quotient,13);
  assert.equal(run("/#problem=445x45").result.problem.answer,20025);
  for(const link of ["/","/#problem=5d0","/#problem=8x9999","/#problem=abc","#problem=0x0"]){
    assert.equal(run(link).result,undefined);
  }
  assert.equal(run("/").exec('parseCustomProblem(" ２３ × ４ ").answer'),92);
});
test("offline shell is bounded and includes the exact game assets",()=>{
  const sw=readFileSync(new URL("sw.js",root),"utf8");
  const core=vm.runInNewContext(sw.slice(0,sw.indexOf("self.addEventListener"))+"CORE");
  const html=readFileSync(new URL("index.html",root),"utf8");
  let bytes=0;
  for(const entry of core){
    const file=new URL(entry==="./"?"./index.html":entry.split("?")[0],root);
    assert.ok(existsSync(file),entry);
    bytes+=statSync(file).size;
  }
  for(const [,src] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)\?v=\d+)"/g)){
    assert.ok(core.includes("./"+src.replace(/^\.\//,"")),src);
  }
  assert.ok(bytes<900000, "Over 900 kB: "+bytes);
});

test("every printable problem opens the same exercise without the child's answer",()=>{
  const worksheet = vm.createContext({});
  vm.runInContext(readFileSync(new URL("print-practice.js",root),"utf8"), worksheet);
  const context=vm.createContext({
    document: {addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}},
    window:{addEventListener(){}},localStorage:{getItem(){return null}},URLSearchParams
  });
  vm.runInContext(helpers,context);
  const route=new vm.Script(`{
    function openCourse(key, options){ window.problem=options.problem }
    function startCustom(problem){ window.problem=problem }
    ${routes}
  }`);
  for(const topic of ["multiply","divide","kuku"]) for(const level of [1,2]) {
    for(const q of worksheet.questionPool(topic,level)){
      context.window.problem=null;
      context.window.location=new URL(worksheet.lessonLink(topic,q),"https://hissan-puzzle.pages.dev/print-practice");
      assert.equal(context.window.location.search,"");
      route.runInContext(context);
      const p=context.window.problem;
      if(topic==="multiply")assert.deepEqual([p.top,p.bottom,p.answer],[q.a,q.b,q.a*q.b]);
      if(topic==="divide")assert.deepEqual([p.dividend,p.divisor,p.quotient,p.remainder],[q.a,q.b,...q.answers, ...(level===1?[0]:[])]);
      if(topic==="kuku")assert.deepEqual([p.left,p.missingSide,p.missing,p.product],[q.a,"right",q.b,q.a*q.b]);
    }
  }
  for(const url of ["/#problem=0k3","/#problem=5k10","/#problem=00k1"])assert.equal(run(url).result,undefined);
});
