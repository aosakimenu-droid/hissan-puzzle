import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';

const read = file => readFileSync(new URL('../'+file, import.meta.url),'utf8');
const host = 'https://hissan-puzzle.pages.dev';
const maps = ['/sitemap-index.xml','/sitemap.xml','/worksheets.xml','/sitemap.txt'];
const locations = file => [...read(file).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);

test('one sitemap index lists XML page and document maps and existing public files',()=>{
  assert.deepEqual(read('robots.txt').split(/\r?\n/).filter(line=>line.startsWith('Sitemap:')), ['Sitemap: '+host+maps[0]]);
  assert.deepEqual(locations('sitemap-index.xml'),maps.slice(1,3).map(path=>host+path));
  assert.deepEqual(locations('sitemap.xml'),read('sitemap.txt').trim().split(/\r?\n/));
  const urls = [...locations('sitemap.xml'),...locations('worksheets.xml')];
  assert.equal(urls.length,new Set(urls).size);
  for(const url of urls) {
    assert.equal(new URL(url).origin,host);
    const route = new URL(url).pathname.slice(1);
    if(route.endsWith('.pdf')) assert.ok(read(route).startsWith('%PDF'));
    else assert.ok(read((route || 'index')+'.html').includes('rel="canonical" href="'+url+'"'));
  }
  assert.deepEqual(JSON.parse(read('_routes.json')).include,['/api/learning-events',...maps]);
});

test('sitemap counts never change delivery and never contain request identifiers',async t=>{
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(read('migrations/0002_sitemap_fetches.sql'));
  const binding = {
    prepare: sql => ({bind:(...args)=>()=>db.prepare(sql).run(...args),run:()=>db.prepare(sql).run()}),
    batch: async ([a,b])=>[a(),b.run()],
  };
  const response = new Response('<urlset/>',{headers:{'Content-Type':'application/xml'}});
  async function check(url,ua,db=binding) {
    let pending;
    const result = await onRequest({request:new Request(url,{headers:{'User-Agent':ua}}),
      env:{LEARNING_DB:db},next:()=>response,waitUntil:p=>{pending=p}});
    assert.equal(result,response);
    await pending;
  }
  for (const ua of ['Google-InspectionTool/1.0','Googlebot/2.1','Googlebot/2.1','private-agent']) {
    await check(host+'/sitemap.xml?secret=hidden',ua);
  }
  await check(host+'/api/learning-events','Googlebot');
  await check('https://preview.example/sitemap.xml','Googlebot');
  await check(host+'/sitemap.xml','Googlebot',{prepare:()=>{throw Error('unavailable')}});
  assert.deepEqual(db.prepare('SELECT agent,hits FROM sitemap_fetches ORDER BY agent').all()
    .map(r=>[r.agent,r.hits]),[['googlebot',2],['inspection',1],['other',1]]);
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM sitemap_fetches').all()),/secret|private-agent/);
  assert.equal(await response.text(),'<urlset/>');
});
