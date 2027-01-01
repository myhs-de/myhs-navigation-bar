const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '../dist/myhs-navigation-bar.js'),'utf8');
const pfad = source.slice(source.indexOf('  const pfad ='), source.indexOf('\n', source.indexOf('  const pfad =')));
const helper = source.slice(source.indexOf('  const MyhsBackHistory ='), source.indexOf('  /* ---------- Die eine Leiste ---------- */'));
const method = source.slice(source.indexOf('    zurueck() {'), source.indexOf('    fuellen(i) {')).trim();
const ORIGIN='https://ha.example.test';
function env(start='/dashboard-mobil/zentral', modern=false, preceding=[]) {
  let seq=0, entries=preceding.map(x=>({url:x,sameDocument:false,key:String(seq++),state:null}));
  entries.push({url:start,sameDocument:true,key:String(seq++),state:null});
  let i=entries.length-1, listeners={}, goHistory=[], replaceHistory=[], location={}, timers=new Set();
  // URL fields are getters on URL.prototype, not own properties.
  for(const k of ['pathname','search','hash','href','origin'])Object.defineProperty(location,k,{get:()=>new URL(entries[i].url,ORIGIN)[k]});
  const fire=type=>(listeners[type]||[]).forEach(f=>f({type}));
  const traverse=delta=>{const next=i+delta;if(next<0||next>=entries.length||next===i)return;const hashBefore=location.hash;i=next;fire('popstate');if(hashBefore!==location.hash)fire('hashchange');};
  const history={
   get state(){return entries[i].state},
   pushState(state,_title,url){entries.splice(i+1);entries.push({url:url??entries[i].url,state,sameDocument:true,key:String(seq++)});i++;},
   replaceState(state,_title,url){entries[i]={...entries[i],url:url??entries[i].url,state};replaceHistory.push(url);},
   go(delta){goHistory.push(delta);traverse(delta)},
   back(){traverse(-1)},
   forward(){traverse(1)},
  };
  const nav={get currentEntry(){return {key:entries[i].key,index:i}},entries(){return entries.map((e,j)=>({...e,url:new URL(e.url,ORIGIN).href,index:j}))}};
  const window={addEventListener(type,cb){(listeners[type]??=[]).push(cb)},dispatchEvent(e){fire(e.type)}};
  if(modern)window.navigation=nav;
  const panels={ 'dashboard-mobil':{component_name:'lovelace'}, 'dashboard-tablet':{component_name:'lovelace'},config:{component_name:'config'} };
  const context=vm.createContext({window,location,history,URL,console,document:{querySelector:()=>({hass:{panels}})},haptik(){},Event:class {constructor(type){this.type=type}},setTimeout(fn){const t={fn};timers.add(t);return t;},clearTimeout(t){timers.delete(t);}});
  vm.runInContext(pfad+'\n'+helper+'\n globalThis.backState=MyhsBackHistory;globalThis.Nav=class { '+method+' };',context);
  // Mimic the later iOS wrapper in the real resource, so calls reach both wrappers.
  for(const name of ['back','forward','go']){const native=history[name];history[name]=(...a)=>native.apply(history,a);}
  const bar=new context.Nav();
  bar.back={hidden:false};bar.config={back_path:'/dashboard-mobil/gewerke',routes:[{url:'/dashboard-mobil/zentral'},{url:'/dashboard-mobil/gewerke'}],haptic:false};bar.aktiv=1;bar.echt={};bar.karte={_hass:{panels}};
  const push=(url,state=null)=>history.pushState(state,'',url);
  return {history,bar,push,goHistory,replaceHistory,at:()=>location.pathname+location.search+location.hash, nativeTraverse:traverse, state:context.backState};
}
let cases=0;
function test(name,fun){fun();cases++;console.log('PASS',name);}
for(const modern of [false,true]) {
 const label=modern?'Navigation API':'Legacy WebView';
 test(label+' – popup origin preserved, repeated Back',()=>{
  const e=env('/dashboard-mobil/zentral',modern);
  e.push('/dashboard-mobil/zentral#lichtzentral');
  e.push('/dashboard-mobil/beleuchtung');
  e.push('/dashboard-mobil/energie');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/beleuchtung');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/zentral#lichtzentral');
  e.history.back();assert.equal(e.at(),'/dashboard-mobil/zentral');
  assert.deepEqual(e.goHistory,[-1,-1]);assert.equal(e.replaceHistory.length,0);
 });
 test(label+' – direct view falls back, not external browser page',()=>{
  const e=env('/dashboard-mobil/beleuchtung',modern,['https://outside.test/']);
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/gewerke');assert.equal(e.goHistory.length,0);
 });
 test(label+' – verified different dashboard returns to its popup',()=>{
  const e=env('/dashboard-tablet/start#popup',modern);
  e.push('/dashboard-mobil/beleuchtung');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-tablet/start#popup');
 });
 test(label+' – non-Lovelace predecessor rejected',()=>{
  const e=env('/config/dashboard',modern);
  e.push('/dashboard-mobil/beleuchtung');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/gewerke');assert.equal(e.goHistory.length,0);
 });
 test(label+' – duplicate entries skipped and queries/hash preserved',()=>{
  const e=env('/dashboard-mobil/zentral?display=1#lichtzentral',modern);
  e.push('/dashboard-mobil/beleuchtung');
  e.push('/dashboard-mobil/beleuchtung');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/zentral?display=1#lichtzentral');assert.deepEqual(e.goHistory,[-2]);
 });
 test(label+' – replace during canonicalization retains earlier popup',()=>{
  const e=env('/dashboard-mobil/zentral#lichtzentral',modern);
  e.push('/dashboard-mobil'); e.history.replaceState({custom:'kept'},'','/dashboard-mobil/beleuchtung');
  assert.equal(e.history.state.custom,'kept');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/zentral#lichtzentral');
 });
 test(label+' – browser Back then new branch of history',()=>{
  const e=env('/dashboard-mobil/zentral',modern);
  e.push('/dashboard-mobil/zentral#lichtzentral');
  e.push('/dashboard-mobil/beleuchtung');
  e.history.back();e.push('/dashboard-mobil/energie');
  e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/zentral#lichtzentral');
 });
 test(label+' – state remains untouched',()=>{
  const e=env('/dashboard-mobil/zentral#lichtzentral',modern);
  const state={foo:[1,2],custom:3};
  e.push('/dashboard-mobil/beleuchtung',state);assert.deepEqual(e.history.state,state);
  e.bar.zurueck();assert.equal(e.history.state,null);
 });
}
test('Legacy – untracked native gesture conservatively falls back',()=>{
 const e=env('/dashboard-mobil/zentral');e.push('/dashboard-mobil/audio');e.push('/dashboard-mobil/beleuchtung');
 e.nativeTraverse(-1);e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/gewerke');
});
test('Modern – native gesture retains real browser history',()=>{
 const e=env('/dashboard-mobil/zentral',true);e.push('/dashboard-mobil/audio');e.push('/dashboard-mobil/beleuchtung');
 e.nativeTraverse(-1);e.bar.zurueck();assert.equal(e.at(),'/dashboard-mobil/zentral');
});
console.log(cases+' tests passed.');
