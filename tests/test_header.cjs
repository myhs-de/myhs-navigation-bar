const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert/strict");
const source = fs.readFileSync(path.join(__dirname, "../dist/myhs-navigation-bar.js"), "utf8");
const defs = new Map(), events = [];
let theme = "0", nextFrame = 0, back = 0, themeVars={};
const frames = new Map();
class Element {
  constructor(tag = "element") {
    this.localName = tag; this.nodeType = 1; this.children = []; this.attributes = {}; this.listeners = {}; this.hidden = false; this.isConnected = false; this.offsetHeight = 48; this.clientWidth = 0;
    this.classList = { set: new Set(), add: (...k)=>k.forEach(x=>this.classList.set.add(x)), contains:k=>this.classList.set.has(k), remove:(...k)=>k.forEach(x=>this.classList.set.delete(x)), toggle:(k,b)=>{if(b===undefined)b=!this.classList.contains(k);b?this.classList.set.add(k):this.classList.set.delete(k);return b;} };
    this.style = { setProperty(k,v){this[k]=v}, getPropertyValue(k){return this[k]||""}, removeProperty(k){delete this[k]} };
  }
  set className(v) { this.classList.set = new Set(v.split(/\s+/).filter(Boolean)); }
  get className() { return [...this.classList.set].join(" "); }
  append(...els) { els.forEach(e=>{e.parentNode = this;this.children.push(e)}); }
  replaceChildren(...els) {this.children=[];this.append(...els)}
  get firstChild(){return this.children[0]}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null}
  removeAttribute(n){delete this.attributes[n]}
  getBoundingClientRect(){return {width:this.localName==="div"&&this.classList.contains("tab")?68:280,height:66,left:20,top:0}}
  animate(){return {cancel(){}}}
  setAttribute(n,v){this.attributes[n]=String(v)}
  addEventListener(n,f){(this.listeners[n] ||= []).push(f)}
  dispatchEvent(e){ events.push(e); (this.listeners[e.type]||[]).forEach(f=>f(e)); return true; }
  click(){this.dispatchEvent({type:"click"})}
  getRootNode(){return {}}
  attachShadow(){const s=this.shadowRoot=new Element("shadow");s.host=this;return s}
  querySelector(sel){
    const matches = el=>sel.startsWith(".") ? sel.slice(1).split(".").every(c=>el.classList.contains(c)):false;
    for(const c of this.children){if(matches(c))return c;const x=c.querySelector(sel);if(x)return x}
    return null;
  }
  set textContent(v){this.text=String(v);this.children=[]}
  get textContent(){return this.text||""}
  set innerHTML(v){
    this.html=v;this.children=[];
    if(this.localName==="shadow" && v.includes('<nav class="huelle"')){
      const el=(klass)=>{let item=new Element("div");item.className=klass;return item};
      const h=el("huelle"), back=el("nav-back"), l=el("leiste"), capsule=el("kapsel");
      back.hidden=true;this.append(h);h.append(el("auslauf"),back,l);l.append(capsule);return;
    }
    if(this.localName==="shadow" && v.includes('class="leiste"')){
      const el=(klass)=>{let item=new Element("div");item.className=klass;return item};
      const l=el("leiste"), title=el("titel"), refs=v.includes('class="titelblock"');
      this.append(l); l.append(el("grund"),el("ton"),el("links"));
      if(refs){const block=el("titelblock"), extra=el("zusatz");extra.hidden=true;block.append(title,extra);l.append(block)}else l.append(title);
      l.append(el("rechts"));
    }
  }
  get innerHTML(){return this.html||""}
}
const w=new Element("window"); w.removeEventListener=()=>{}; w.matchMedia=()=>({matches:false,addEventListener(){}});
const document={head:new Element("head"),body:new Element("body"),documentElement:new Element("html"),createElement:(t)=>new Element(t),createElementNS:(_,t)=>new Element(t),getElementById:(id)=>document.head.children.find(e=>e.id===id),fonts:{ready:Promise.resolve()}};
const box={HTMLElement:Element, window:w, document, customElements:{get:n=>defs.get(n),define:(n,v)=>defs.set(n,v)},
  console:{info(){}},navigator:{userAgent:"",platform:"",maxTouchPoints:0}, location:{pathname:"/dashboard/zentral",hash:""},matchMedia:w.matchMedia,
  Event:class{constructor(type,opts){this.type=type;Object.assign(this,opts)}},
  performance:{now:()=>1000},history:{length:2,back(){back++},replaceState(state,title,target){box.location.pathname=target;}},sessionStorage:{getItem(){return null}},
  MutationObserver:class{observe(){}disconnect(){}}, ResizeObserver:class{observe(){}disconnect(){}},
  getComputedStyle:()=>({getPropertyValue:n=>n==="--myhs-loxone-reference"?theme:(themeVars[n]||""),fontSize:"25px"}),
  requestAnimationFrame:f=>{frames.set(++nextFrame,f);return nextFrame},cancelAnimationFrame:i=>frames.delete(i),
  setTimeout:()=>0,clearTimeout(){},innerWidth:430,innerHeight:900,Math};
vm.createContext(box);vm.runInContext(source,box);
assert.deepEqual([...defs.keys()].sort(),["kachel-navbar","myhs-navigation-bar","myhs-navigation-card","kachel-topbar","myhs-header-card","myhs-popup-editor","myhs-popup-card","myhs-navigation-visual-editor"].sort());
const Header=defs.get("myhs-header-card");
const hass=(temp=true, bell="on")=>({locale:{language:"de"},states:{...(temp?{"sensor.aussentemperatur_zentral":{state:"12.3",attributes:{unit_of_measurement:"°C"}}}:{}),"binary_sensor.fenster_zentral":{state:bell,attributes:{}}}});
const header=new Header();
header.setConfig({title:"Favoriten",pipeline_id:"preferred"});
header.hass=hass();
assert(header.shadowRoot.querySelector(".titel").classList.contains("logo"));
assert(!header._leiste.classList.contains("lx-reference"));
assert.equal(header.shadowRoot.querySelector(".links").children.length,2);
assert.equal(header.shadowRoot.querySelector(".rechts").children.length,1);
assert(!header.shadowRoot.querySelector(".zusatz"));
theme="1"; header.hass=hass();
assert(header._leiste.classList.contains("lx-reference"));
assert.equal(header.shadowRoot.querySelector(".titel").textContent,"Favoriten");
assert(!header.shadowRoot.querySelector(".titel").classList.contains("logo"));
assert.equal(header.shadowRoot.querySelector(".links").children.length,1);
assert.equal(header.shadowRoot.querySelector(".zusatz").children.length,0);
assert(header.shadowRoot.querySelector(".zusatz").hidden);
assert.equal(header._teile.length,1);
assert(header._teile[0].classList.contains("suche"));
assert(source.includes("myhs-header-reference-title-size, 28"));
assert(source.includes("font-weight: 600; line-height: 36px"));
const longTitle = header.shadowRoot.querySelector(".titel");
longTitle.clientWidth = 100; longTitle.scrollWidth = 200; longTitle.style.fontSize = "20px";
header._passt(); assert.equal(longTitle.style.fontSize, "");
assert.equal(document.head.children.length,1);
assert(document.head.firstChild.textContent.includes("/local/myhs/loxone/fonts/loxone-semibold.woff"));
header.shadowRoot.querySelector(".links").firstChild.click();
assert(events.some(e=>e.type==="hass-toggle-menu"));
header._teile[0].click();
assert(events.some(e=>e.type==="hass-action" && e.detail.config.tap_action.action==="assist"));
header.hass=hass(false,"off");assert(header.shadowRoot.querySelector(".zusatz").hidden);assert(header._teile[0].classList.contains("suche"));
theme="0"; header.hass=hass();assert(!header._leiste.classList.contains("lx-reference"));assert(header.shadowRoot.querySelector(".titel").classList.contains("logo"));
assert.equal(header._teile[0].firstChild.textContent,"12°");
header._teile[0].click();
assert(events.some(e=>e.type==="hass-action" && e.detail.config.tap_action.navigation_path==="#wetter"));
header.setConfig({title:"Küche", reference_style:true, logo:false, button:"back", title_align:"center", items:[{icon:"local:search",tap_action:{action:"assist"}}]});
assert(header._leiste.classList.contains("lx-reference"));assert(header._leiste.classList.contains("titel-mitte"));assert.equal(header.shadowRoot.querySelector(".titel").textContent,"Küche");
header.shadowRoot.querySelector(".links").firstChild.click();assert.equal(back,1);
header.setConfig({title:"Zuhause",reference_style:true,logo:"mdi:home",button:"none"});
assert(header.shadowRoot.querySelector(".titel").classList.contains("logo"));
assert(header._leiste.classList.contains("ohne-links"));
assert.equal(document.head.children.length,1);
theme="1";header.setConfig({title:"Alt",reference_style:false});assert(!header._leiste.classList.contains("lx-reference"));
let popup=new Header();popup.setConfig({title:"Licht Bad",button:"close",items:[{icon:"more",tap_action:{action:"navigate",navigation_path:"#menue"}}]});popup.hass=hass();
assert(popup._leiste.classList.contains("lx-reference"));assert.equal(popup.shadowRoot.querySelector(".titel").textContent,"Licht Bad");
let close=popup.shadowRoot.querySelector(".links").firstChild;
assert(close.children[0].classList.contains("zu"));assert(close.children[1].classList.contains("zurueck"));
popup._teile[0].click();assert(events.some(e=>e.type==="hass-action"&&e.detail.config.tap_action.navigation_path==="#menue"));
const ent=new Header();ent.setConfig({entity:"light.bad",button:"back",items:[]});ent.hass={...hass(),states:{"light.bad":{state:"on",attributes:{friendly_name:"Licht Bad"}}}};assert.equal(ent.shadowRoot.querySelector(".titel").textContent,"Licht Bad");
header.setConfig({title:"Werte",reference_style:true,items:[{entity:"sensor.aussentemperatur_zentral"}]});header.hass=hass();
assert.equal(header.shadowRoot.querySelector(".zusatz").firstChild.firstChild.textContent,"12°");
assert(!header.shadowRoot.querySelector(".zusatz").hidden);
console.log("PASS: header registration, theme switching, fixed 28px title, default temperature removed, explicit values/legacy temperature retained, event/menu/search/back/popup actions.");

const Nav=defs.get("myhs-navigation-bar");
const hui=new Element("hui-root");hui.attachShadow();
const nav=new Nav();nav.parentNode=hui.shadowRoot;nav.isConnected=true;
const routes=[{url:"/dashboard/favoriten"},{url:"/dashboard/zentral"},{url:"/dashboard/raeume"},{url:"/dashboard/gewerke"}];
theme="1";box.location.pathname="/dashboard/zentral";nav.setConfig({routes});nav.connectedCallback();
let bar=nav._l;
assert(bar.el.classList.contains("lx-reference"));
assert.equal(bar.tabs.length,4);assert.equal(bar.aktiv,1);assert(bar.tabs[1].classList.contains("voll-an"));assert(bar.back.hidden);
assert.equal(bar.b,68);assert(bar.platz.textContent.includes("76px"));
assert.equal(bar.tabs[1].firstChild.children[1].firstChild.attributes.d, "M2 10.1 12 1l10 9.1V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z");
box.location.pathname="/dashboard/raeume";bar.abgleich(true);
assert.equal(bar.aktiv,2);assert(bar.back.hidden);
box.location.pathname="/dashboard/bad";bar.abgleich(true);
assert.equal(bar.aktiv,2);assert(!bar.back.hidden);
assert(bar.tabs[2].classList.contains("voll-an"));bar.back.click();assert.equal(back,1);assert.equal(box.location.pathname,"/dashboard/raeume");
box.location.pathname="/dashboard/bad";bar.abgleich(true);
theme="0";nav.hass=hass();assert(!bar.el.classList.contains("lx-reference"));assert(bar.back.hidden);assert.equal(bar.aktiv,-1);
theme="1";nav.hass=hass();assert(bar.el.classList.contains("lx-reference"));assert(!bar.back.hidden);assert.equal(bar.aktiv,2);
nav.setConfig({routes,show_back:false});assert(bar.back.hidden);
nav.setConfig({routes,reference_style:false});assert(!bar.el.classList.contains("lx-reference"));assert(bar.back.hidden);
// Explicit backed view that was also configured as a tab (original regression).
theme="1";box.location.pathname="/dashboard/bad";
const oldChildRoutes=[...routes.slice(0,2),{url:"/dashboard/bad"},routes[3]];
nav.setConfig({routes:oldChildRoutes,show_back:true,back_path:"/dashboard/raeume"});
assert(!bar.back.hidden);assert(bar.huelle.classList.contains("mit-zurueck"));
box.history.length=1;
bar.back.click();assert.equal(box.location.pathname,"/dashboard/raeume");assert.equal(back,1);
// Direct opening: parent tab is selected even without any recorded navigation history.
box.location.pathname="/dashboard/bad";bar.letzterTab=undefined;
nav.setConfig({routes,show_back:true,back_path:"/dashboard/raeume"});assert.equal(bar.aktiv,2);
assert(!bar.back.hidden);bar.back.click();assert.equal(box.location.pathname,"/dashboard/raeume");
box.location.pathname="/dashboard/bad";
nav.setConfig({routes,show_back:true,back_path:"//external.invalid"});bar.back.click();
assert(box.location.pathname.startsWith("/dashboard/"));assert.equal(back,1);
box.location.pathname="/dashboard/raeume";nav.setConfig({routes,show_back:false});assert(bar.back.hidden);
box.location.pathname="/dashboard/bad";nav.setConfig({routes,reference_style:false,show_back:true,back_path:"/dashboard/raeume"});
assert(!bar.back.hidden);assert(bar.huelle.classList.contains("mit-zurueck"));
box.location.pathname="/dashboard/bad";nav.setConfig({routes,reference_style:false});assert(bar.back.hidden);

console.log("PASS: tab bar reference activation, four routes, selected icon/pill, subview parent selection and back action, theme switching, overrides and legacy mode.");
const Popup=defs.get("myhs-popup-card"), p=new Popup();
p._c={hash:"#test"};p._blatt=new Element("div");p._flaeche=new Element("myhs-popup-flaeche");p.isConnected=true;
theme="1";p._syncPopupReference();assert(p._blatt.classList.contains("lx-popup-reference"));
theme="0";p._syncPopupReference();assert(!p._blatt.classList.contains("lx-popup-reference"));
theme="0";p._c.reference_style=true;p._syncPopupReference();assert(p._blatt.classList.contains("lx-popup-reference"));
assert(source.includes("--myhs-lx-popup-card-surface"));assert(source.includes(".lx-popup-reference .bubble-cards-container { gap:10px 12px; --grid-card-gap:10px; }"));
console.log("PASS: popup reference theme activation/restoration and inherited surface variables.");

assert(source.includes(".lx-reference.popup .rund svg.zu { display:none; }"));assert(source.includes(".lx-reference.popup .rund svg.zurueck { display:block; }"));assert(source.includes("M29 12L17 24L29 36"));assert(source.includes("--myhs-menu-bar:54px"));assert(source.includes("--myhs-popup-row-height:63px"));
console.log("PASS: top-level and nested reference popup back-arrow CSS, toolbar and row dimensions.");
assert(source.includes(".bubble-pop-up.lx-audio-screen .bubble-pop-up-container{overflow:hidden"));
assert(source.includes(".card.lx-audio-body{flex:1 1 0;min-height:0"));
assert(source.includes('w.classList.toggle("lx-audio-body", c.type === "custom:myhs-audio-player-card")'));
console.log("PASS: audio popup fixed outer layout, flex-height media body and separate scrolling pane contract.");

theme="1";themeVars={"--myhs-navigation-accent":"#03A9F4","--primary-color":"#1565C0"};
header.setConfig({title:"Blau",items:[{icon:"local:search",tap_action:{action:"assist"}}]});
nav.setConfig({routes});
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-accent"),"#03A9F4");
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-accent"),"#03A9F4");
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-ink"),"#000");
nav.setConfig({routes,accent_color:"primary"});assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-accent"),"#1565C0");assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-ink"),"#fff");
header.setConfig({title:"Violett",accent_color:"#552288",accent_icon_color:"#FFFFFF"});
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-accent"),"#552288");
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-ink"),"#FFFFFF");
nav.setConfig({routes});header.setConfig({title:"Blau"});
themeVars["--myhs-navigation-accent"]="#A470FF";
nav.hass=hass();header.hass=hass();
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-accent"),"#A470FF");
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-accent"),"#A470FF");
themeVars={};nav.hass=hass();header.hass=hass();
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-accent"),"#8DFF70");
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-accent"),"#8DFF70");
assert(Nav.getConfigForm().schema.some(f=>f.name==="accent_color"));
assert(Header.getConfigForm().schema.some(f=>f.name==="accent_color"));
console.log("PASS: common theme accent, local override, HA primary color, automatic ink contrast, live updates and green fallback.");
themeVars={"--myhs-appearance-header-accent":"#e49f84","--myhs-appearance-navbar-accent":"#3f4668"};
header.setConfig({title:"Gerätefarbe",accent_color:"#552288"});nav.setConfig({routes,accent_color:"#03A9F4"});
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-accent"),"#e49f84");
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-accent"),"#3f4668");
assert.equal(header._leiste.style.getPropertyValue("--myhs-nav-resolved-ink"),"#000");
assert.equal(bar.el.style.getPropertyValue("--myhs-nav-resolved-ink"),"#fff");
themeVars={};
console.log("PASS: device-local independent header/navbar accent precedence and contrast.");

assert(source.includes("--myhs-popup-action-size:var(--myhs-card-control-size,44px)"));
assert(source.includes("--myhs-popup-section-title-size,14px"));
assert(source.includes("--myhs-popup-heading-color-dark,#A3A3A3"));
console.log("PASS: shared control dimensions, separate popup heading tokens.");
p._c={hash:"#lichtzentral"};theme="1";p._syncPopupReference();assert(p._blatt.classList.contains("myhs-central-popup"));assert.equal(p._flaeche.attributes["data-myhs-popup-layout"],"central");
p._c.popup_layout="standard";p._syncPopupReference();assert(!p._blatt.classList.contains("myhs-central-popup"));
p._c={hash:"#test",popup_layout:"central"};p._syncPopupReference();assert(p._blatt.classList.contains("myhs-central-popup"));
theme="0";p._syncPopupReference();assert(!p._blatt.classList.contains("myhs-central-popup"));
console.log("PASS: explicit/automatic central popup layout, scoped to active MYHS theme.");
theme="1";header.setConfig({title:"Favoriten",show_events:false,pipeline_id:"preferred"});header.hass=hass();
assert.equal(header._teile.length,1);assert(header._teile[0].classList.contains("suche"));
header._teile[0].click();assert(events.some(e=>e.type==="hass-action"&&e.detail.config.tap_action.action==="assist"));
theme="0";header.hass=hass();assert.equal(header._teile.length,2);
header.setConfig({title:"Favoriten",show_events:true});header.hass=hass();assert.equal(header._teile.length,2);
header.setConfig({title:"Favoriten",items:[{icon:"bell"},{icon:"local:bell"},{icon:"mdi:bell-outline"},{icon:"search",tap_action:{action:"assist"}},{icon:"news",highlight:true}]});header.hass=hass();
assert.equal(header._teile.length,2);assert(header._teile[0].classList.contains("suche"));assert(header._teile[1].classList.contains("an"));
for(const name of ["show_events","events_entity","events_color"])assert(!Header.getConfigForm().schema.some(s=>s.name===name));
console.log("PASS: header bell removed even with legacy config, other header items retained.");
const visual=new (defs.get("myhs-navigation-visual-editor"))();
visual.card=Header;visual._c={title:"Test",reference_style:true,temperature:"sensor.old",show_events:false,custom_option:"keep"};
visual._render=()=>{};visual.dispatchEvent=()=>{};box.CustomEvent=class{constructor(t,o){this.type=t;this.detail=o.detail}};
const fields=()=>visual._definition().schema.map(x=>x.name);
assert(!fields().includes("temperature"));assert(!fields().includes("events_color"));
assert(!fields().includes("design_mode"));visual._c.reference_style=false;visual._changed({...visual._data(),title:"Alt"});assert(fields().includes("temperature"));assert.equal(visual._c.reference_style,false);assert.equal(visual._c.temperature,"sensor.old");
delete visual._c.reference_style;visual._changed({...visual._data(),title:"Theme"});assert(!("reference_style" in visual._c));assert.equal(visual._c.custom_option,"keep");assert(!("show_events" in visual._c));
visual.card=Nav;visual._c={show_back:false,back_path:"/dashboard/rooms"};assert(!fields().includes("back_path"));
visual._changed({...visual._data(),back_mode:"auto"});assert(fields().includes("back_path"));assert.equal(visual._c.back_path,"/dashboard/rooms");
console.log("PASS: header and navbar conditional visual editor, theme and back mode, hidden YAML preserved.");

// Geometry from the 440pt Italian reference screenshot; preserve safe-area handling.
assert(source.includes("--kn-height:68px; --kn-back-gap:6px"));
assert(source.includes("calc(var(--n, 4) * 70px + 8px)"));
assert(source.includes("left: 4px; top: 4px; height: 60px;"));
assert(source.includes("--kn-unten: max(34px,"));
