/*
 * Kachel-Navbar – schwebende Navigationsleiste für Home Assistant
 *
 * Pro Dashboard gibt es nur eine Leiste. Sie liegt neben den Ansichten, nicht darin:
 * Beim Seitenwechsel bleibt sie stehen und blendet nicht mit über.
 */

/*
 * Seitengrund – zeichnet in „feld“ genau den Hintergrund, den die Ansicht gerade wirklich zeigt.
 * Gelesen wird das fertige Ergebnis von Home Assistant, daher egal ob Theme, Bild, Farbe,
 * Hell/Dunkel oder ein eigener Hintergrund der Ansicht.
 */
// A former built-in header bell must not reappear via legacy custom item lists.
var MyhsHeaderItemsWithoutBell = items => items.filter(i => !/^(?:[^:]+:)?bell(?:$|[-_])/i.test(String(i?.icon || "").trim()));
var MyhsPopups = new Set();   // alle MYHS Pop-ups der gerade sichtbaren Ansicht
/* MYHS navigation accents, independent of the entity palette. */
var MyhsNavigationAccent = (() => {
  const clean = (x, style) => {
    if (typeof x !== "string") return "";
    let v=x.trim();
    if (!v || v==="default" || v==="theme") return "";
    if (v==="primary" || v==="home-assistant") v="var(--primary-color, #03A9F4)";
    if (v==="accent") v="var(--accent-color, #8DFF70)";
    // Resolve CSS variables in the active card's theme context, including a simple fallback.
    for(let n=0;n<6;n++){
      const m=/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(v);
      if(!m)break;
      const next=style.getPropertyValue(m[1]).trim()||m[2]||"";
      if(next===v)return "";
      v=next.trim();
    }
    if (!v || v.startsWith("var(") || /[;{}]/.test(v)) return "";
    return typeof CSS!=="undefined" && CSS.supports && !CSS.supports("color",v) ? "" : v;
  };
  const foreground = (value) => {
    let c=value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    let rgb=c ? (c[1].length===3 ? [...c[1]].map(x=>parseInt(x+x,16)) : c[1].match(/../g).map(x=>parseInt(x,16))) : null;
    if(!rgb && /^rgba?\(/i.test(value)) rgb=(value.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
    if(!rgb || rgb.length!==3) return "#000";
    const lin=rgb.map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
    const l=.2126*lin[0]+.7152*lin[1]+.0722*lin[2];
    return l > .179 ? "#000" : "#fff";
  };
  const apply = (target,card,c,kind,ref) => {
    if(!target||!card)return;
    const style=getComputedStyle(card);
    const own=clean(c?.accent_color,style);
    const theme=clean(style.getPropertyValue("--myhs-"+kind+"-accent"),style)||clean(style.getPropertyValue("--myhs-navigation-accent"),style);
    const device=clean(style.getPropertyValue("--myhs-appearance-"+kind+"-accent"),style);
    const color=device||own||theme||(ref?"#8DFF70":"");
    const ink=(device?foreground(device):clean(c?.accent_icon_color,style))||clean(style.getPropertyValue("--myhs-"+kind+"-accent-foreground"),style)||clean(style.getPropertyValue("--myhs-navigation-accent-foreground"),style)||(color?foreground(color):"");
    for(const [key,value] of [["--myhs-nav-resolved-accent",color],["--myhs-nav-resolved-ink",ink]]) {
      if(value){if(target.style.getPropertyValue(key)!==value)target.style.setProperty(key,value);}
      else if(target.style.getPropertyValue(key))target.style.removeProperty(key);
    }
  };
  return {apply,foreground};
})();
var MyhsSeitengrund = class {
  constructor(feld) {
    this.feld = feld;
    this.bild = document.createElement("i");
    feld.append(this.bild);
    this.bald = () => { this.uhr ||= requestAnimationFrame(() => { this.uhr = 0; this.zeichnen(); }); };
    this.schieben = () => { this.rollt ||= requestAnimationFrame(() => { this.rollt = 0; this.lage(); }); };
    this.rollen = () => { if (this.mit) this.schieben(); };
  }

  start(root) {
    this.stopp();
    const q = this.q = root?.querySelector("hui-view-background");
    if (!q) return;
    this.waechter = new MutationObserver(this.bald);
    for (const e of [q, q.parentElement, document.documentElement, document.body]) if (e) this.waechter.observe(e, { attributes: true, attributeFilter: ["style", "class", "fixed-background"] });
    this.groesse = new ResizeObserver(this.bald);
    this.groesse.observe(q);
    this.groesse.observe(this.feld);
    window.addEventListener("scroll", this.rollen, { passive: true, capture: true });
    this.spaeter = [300, 1500].map((ms) => setTimeout(this.bald, ms));   // falls UIX oder card-mod später dazukommt
    this.zeichnen();
  }

  stopp() {
    this.waechter?.disconnect();
    this.groesse?.disconnect();
    window.removeEventListener("scroll", this.rollen, { capture: true });
    (this.spaeter || []).forEach(clearTimeout);
    cancelAnimationFrame(this.uhr);
    cancelAnimationFrame(this.rollt);
    this.uhr = this.rollt = 0;
    this.q = null;
  }

  zeichnen() {
    const q = this.q;
    if (!q?.isConnected) return;
    const c = getComputedStyle(q), b = this.bild.style;
    // Fest am Bildschirm (background-attachment: fixed) oder am Element? Am Element zählt immer dessen gemessene Lage
    this.fest = /fixed/.test(c.backgroundAttachment) && c.position !== "fixed";
    this.mit = !this.fest;
    for (const k of ["backgroundImage", "backgroundColor", "backgroundSize", "backgroundPosition", "backgroundRepeat", "backgroundBlendMode", "opacity", "filter"]) if (b[k] !== c[k]) b[k] = c[k];
    this.lage();
  }

  /* Nur Lage und Größe: läuft beim Scrollen in jedem Bild mit */
  lage() {
    const q = this.q;
    if (!q?.isConnected) return;
    const b = this.bild.style, f = this.feld.getBoundingClientRect();
    const g = this.fest ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : q.getBoundingClientRect();
    if (!f.width || !g.width || !g.height) return;
    const w = `${g.width}px`, h = `${g.height}px`;
    if (b.width !== w) b.width = w;
    if (b.height !== h) b.height = h;
    b.transform = `translate(${g.left - f.left}px, ${g.top - f.top}px)`;
    this.feld.classList.add("echt");
  }
};

(() => {
  const NAME = "kachel-navbar", VERSION = "1.66.2";
  if (customElements.get(NAME)) return;

  /* ---------- Icons ---------- */
  // Die vier vorgegebenen Icons, normal und gefüllt. Gleiche Zeichnung wie die SVG-Dateien, daher ohne custom_icons nutzbar
  const FORMEN = {
    "star": "M13.55 1.09 16.28 6.83Q16.29 6.84 16.29 6.86Q16.34 6.96 16.39 6.97Q16.41 6.97 16.42 6.97L22.46 7.89Q22.96 7.96 23.34 8.32Q23.68 8.63 23.82 9.09Q23.95 9.54 23.85 9.99Q23.75 10.48 23.39 10.83L19.05 15.33Q19.04 15.34 19.03 15.34Q18.95 15.42 18.97 15.54L20.02 21.88Q20.11 22.39 19.91 22.85Q19.72 23.28 19.34 23.56Q18.96 23.84 18.5 23.88Q17.99 23.93 17.54 23.69L12.12 20.71Q12.02 20.66 11.92 20.71L6.5 23.69Q6.05 23.94 5.54 23.88Q5.08 23.83 4.69 23.55Q4.32 23.27 4.14 22.84Q3.94 22.38 4.02 21.88L5.07 15.47Q5.09 15.35 5.01 15.27L0.6 10.83Q0.24 10.47 0.14 9.96Q0.05 9.5 0.2 9.05Q0.35 8.59 0.71 8.28Q1.1 7.94 1.61 7.89L7.63 6.97Q7.64 6.97 7.65 6.97Q7.71 6.96 7.75 6.86Q7.76 6.84 7.77 6.83L10.5 1.09Q10.71 0.61 11.15 0.35Q11.55 0.1 12.03 0.11Q12.51 0.11 12.91 0.36Q13.34 0.62 13.55 1.09ZM12.19 1.72Q12.18 1.71 12.18 1.71Q12.14 1.61 12.02 1.61Q11.91 1.61 11.87 1.71Q11.86 1.71 11.86 1.72L9.13 7.46Q8.96 7.84 8.63 8.11Q8.27 8.4 7.84 8.46L1.81 9.37Q1.79 9.38 1.76 9.38Q1.67 9.39 1.62 9.52Q1.57 9.68 1.66 9.77L6.06 14.2Q6.7 14.83 6.55 15.72L5.5 22.13Q5.48 22.26 5.6 22.35Q5.69 22.42 5.78 22.37L11.22 19.39Q11.22 19.38 11.23 19.38Q12.02 18.98 12.81 19.38Q12.82 19.38 12.83 19.39L18.27 22.37Q18.35 22.42 18.45 22.35Q18.57 22.26 18.54 22.13L17.49 15.79Q17.34 14.9 17.98 14.28L22.32 9.78Q22.33 9.77 22.34 9.77Q22.43 9.68 22.38 9.52Q22.34 9.39 22.23 9.37L16.21 8.46Q15.77 8.4 15.41 8.11Q15.09 7.84 14.92 7.46Z",
    "star-filled": "M10.5 1.09Q10.71 0.61 11.15 0.35Q11.55 0.1 12.03 0.11Q12.51 0.11 12.91 0.36Q13.34 0.62 13.55 1.09L16.28 6.83Q16.29 6.84 16.29 6.86Q16.34 6.96 16.39 6.97Q16.41 6.97 16.42 6.97L22.46 7.89Q22.96 7.96 23.34 8.32Q23.68 8.63 23.82 9.09Q23.95 9.54 23.85 9.99Q23.75 10.48 23.39 10.83L19.05 15.33Q19.04 15.34 19.03 15.34Q18.95 15.42 18.97 15.54L20.02 21.88Q20.11 22.39 19.91 22.85Q19.72 23.28 19.34 23.56Q18.96 23.84 18.5 23.88Q17.99 23.93 17.54 23.69L12.12 20.71Q12.02 20.66 11.92 20.71L6.5 23.69Q6.05 23.94 5.54 23.88Q5.08 23.83 4.69 23.55Q4.32 23.27 4.14 22.84Q3.94 22.38 4.02 21.88L5.07 15.47Q5.09 15.35 5.01 15.27L0.6 10.83Q0.24 10.47 0.14 9.96Q0.05 9.5 0.2 9.05Q0.35 8.59 0.71 8.28Q1.1 7.94 1.61 7.89L7.63 6.97Q7.64 6.97 7.65 6.97Q7.71 6.96 7.75 6.86Q7.76 6.84 7.77 6.83Z",
    "house-add": "M10.29 20.46H2.57Q1.55 20.46 0.83 19.74Q0.11 19.02 0.11 18L0.11 10.19Q0.11 9.1 0.91 8.36L9.78 0.3Q9.83 0.26 9.89 0.22Q9.95 0.18 10.02 0.16Q10.08 0.13 10.15 0.12Q10.22 0.11 10.29 0.11Q10.35 0.11 10.42 0.12Q10.49 0.13 10.56 0.16Q10.62 0.18 10.68 0.22Q10.74 0.26 10.79 0.3L19.66 8.36Q20.46 9.1 20.46 10.19V10.71Q20.46 10.79 20.45 10.86Q20.44 10.93 20.41 11Q20.38 11.07 20.34 11.13Q20.3 11.19 20.24 11.24Q20.19 11.3 20.13 11.34Q20.07 11.38 20 11.41Q19.93 11.44 19.86 11.45Q19.79 11.46 19.71 11.46Q19.64 11.46 19.57 11.45Q19.5 11.44 19.43 11.41Q19.36 11.38 19.3 11.34Q19.24 11.3 19.18 11.24Q19.13 11.19 19.09 11.13Q19.05 11.07 19.02 11Q18.99 10.93 18.98 10.86Q18.96 10.79 18.96 10.71V10.19Q18.96 9.76 18.65 9.47L10.29 1.87L1.92 9.47Q1.61 9.76 1.61 10.19L1.61 18Q1.61 18.4 1.89 18.68Q2.17 18.96 2.57 18.96H10.29Q10.36 18.96 10.43 18.98Q10.5 18.99 10.57 19.02Q10.64 19.05 10.7 19.09Q10.76 19.13 10.82 19.18Q10.87 19.24 10.91 19.3Q10.95 19.36 10.98 19.43Q11.01 19.5 11.02 19.57Q11.04 19.64 11.04 19.71Q11.04 19.79 11.02 19.86Q11.01 19.93 10.98 20Q10.95 20.07 10.91 20.13Q10.87 20.19 10.82 20.24Q10.76 20.3 10.7 20.34Q10.64 20.38 10.57 20.41Q10.5 20.44 10.43 20.45Q10.36 20.46 10.29 20.46ZM19.18 13.71V17.68H23.14Q23.22 17.68 23.29 17.69Q23.36 17.71 23.43 17.74Q23.5 17.76 23.56 17.81Q23.62 17.85 23.67 17.9Q23.73 17.95 23.77 18.01Q23.81 18.07 23.84 18.14Q23.86 18.21 23.88 18.28Q23.89 18.35 23.89 18.43Q23.89 18.5 23.88 18.58Q23.86 18.65 23.84 18.72Q23.81 18.78 23.77 18.85Q23.73 18.91 23.67 18.96Q23.62 19.01 23.56 19.05Q23.5 19.09 23.43 19.12Q23.36 19.15 23.29 19.16Q23.22 19.18 23.14 19.18H19.18V23.14Q19.18 23.22 19.16 23.29Q19.15 23.36 19.12 23.43Q19.09 23.5 19.05 23.56Q19.01 23.62 18.96 23.67Q18.91 23.73 18.85 23.77Q18.78 23.81 18.72 23.84Q18.65 23.86 18.57 23.88Q18.5 23.89 18.43 23.89Q18.35 23.89 18.28 23.88Q18.21 23.86 18.14 23.84Q18.07 23.81 18.01 23.77Q17.95 23.73 17.9 23.67Q17.85 23.62 17.8 23.56Q17.76 23.5 17.74 23.43Q17.71 23.36 17.69 23.29Q17.68 23.22 17.68 23.14V19.18H13.71Q13.64 19.18 13.57 19.16Q13.5 19.15 13.43 19.12Q13.36 19.09 13.3 19.05Q13.24 19.01 13.18 18.96Q13.13 18.91 13.09 18.85Q13.05 18.78 13.02 18.72Q12.99 18.65 12.98 18.58Q12.96 18.5 12.96 18.43Q12.96 18.35 12.98 18.28Q12.99 18.21 13.02 18.14Q13.05 18.07 13.09 18.01Q13.13 17.95 13.18 17.9Q13.24 17.85 13.3 17.81Q13.36 17.76 13.43 17.74Q13.5 17.71 13.57 17.69Q13.64 17.68 13.71 17.68H17.68V13.71Q17.68 13.64 17.69 13.57Q17.71 13.5 17.74 13.43Q17.76 13.36 17.8 13.3Q17.85 13.24 17.9 13.18Q17.95 13.13 18.01 13.09Q18.07 13.05 18.14 13.02Q18.21 12.99 18.28 12.98Q18.35 12.96 18.43 12.96Q18.5 12.96 18.57 12.98Q18.65 12.99 18.72 13.02Q18.78 13.05 18.85 13.09Q18.91 13.13 18.96 13.18Q19.01 13.24 19.05 13.3Q19.09 13.36 19.12 13.43Q19.15 13.5 19.16 13.57Q19.18 13.64 19.18 13.71Z",
    "house-add-filled": "M2.57 20.46Q1.55 20.46 0.83 19.74Q0.11 19.02 0.11 18L0.11 10.19Q0.11 9.1 0.91 8.36L9.78 0.3Q9.83 0.26 9.89 0.22Q9.95 0.18 10.02 0.16Q10.08 0.13 10.15 0.12Q10.22 0.11 10.29 0.11Q10.35 0.11 10.42 0.12Q10.49 0.13 10.56 0.16Q10.62 0.18 10.68 0.22Q10.74 0.26 10.79 0.3L19.66 8.36Q20.46 9.1 20.46 10.19V12.76Q20.44 12.7 20.41 12.65Q20.36 12.56 20.3 12.46Q20.24 12.37 20.17 12.29Q20.1 12.2 20.02 12.12Q19.94 12.05 19.86 11.98Q19.77 11.91 19.68 11.84Q19.59 11.78 19.49 11.73Q19.39 11.68 19.29 11.64Q19.19 11.59 19.08 11.56Q18.98 11.53 18.87 11.51Q18.76 11.49 18.65 11.48Q18.54 11.46 18.43 11.46Q18.32 11.46 18.21 11.48Q18.1 11.49 17.99 11.51Q17.88 11.53 17.78 11.56Q17.67 11.59 17.57 11.64Q17.47 11.68 17.37 11.73Q17.27 11.78 17.18 11.84Q17.09 11.91 17 11.98Q16.92 12.05 16.84 12.12Q16.76 12.2 16.69 12.29Q16.62 12.37 16.56 12.46Q16.5 12.56 16.44 12.65Q16.39 12.75 16.35 12.85Q16.31 12.96 16.28 13.06Q16.24 13.17 16.22 13.28Q16.2 13.38 16.19 13.49Q16.18 13.6 16.18 13.71V16.18H13.71Q13.6 16.18 13.49 16.19Q13.38 16.2 13.28 16.22Q13.17 16.24 13.06 16.28Q12.96 16.31 12.85 16.35Q12.75 16.39 12.65 16.44Q12.56 16.5 12.46 16.56Q12.37 16.62 12.29 16.69Q12.2 16.76 12.12 16.84Q12.05 16.92 11.98 17Q11.9 17.09 11.84 17.18Q11.78 17.27 11.73 17.37Q11.68 17.47 11.64 17.57Q11.59 17.67 11.56 17.78Q11.53 17.88 11.51 17.99Q11.49 18.1 11.48 18.21Q11.46 18.32 11.46 18.43Q11.46 18.54 11.48 18.65Q11.49 18.76 11.51 18.87Q11.53 18.98 11.56 19.08Q11.59 19.19 11.64 19.29Q11.68 19.39 11.73 19.49Q11.78 19.59 11.84 19.68Q11.9 19.77 11.98 19.86Q12.05 19.94 12.12 20.02Q12.2 20.1 12.29 20.17Q12.37 20.24 12.46 20.3Q12.56 20.36 12.65 20.41Q12.7 20.44 12.76 20.46ZM19.18 13.71V17.68H23.14Q23.22 17.68 23.29 17.69Q23.36 17.71 23.43 17.74Q23.5 17.76 23.56 17.81Q23.62 17.85 23.67 17.9Q23.73 17.95 23.77 18.01Q23.81 18.07 23.84 18.14Q23.86 18.21 23.88 18.28Q23.89 18.35 23.89 18.43Q23.89 18.5 23.88 18.58Q23.86 18.65 23.84 18.72Q23.81 18.78 23.77 18.85Q23.73 18.91 23.67 18.96Q23.62 19.01 23.56 19.05Q23.5 19.09 23.43 19.12Q23.36 19.15 23.29 19.16Q23.22 19.18 23.14 19.18H19.18V23.14Q19.18 23.22 19.16 23.29Q19.15 23.36 19.12 23.43Q19.09 23.5 19.05 23.56Q19.01 23.62 18.96 23.67Q18.91 23.73 18.85 23.77Q18.78 23.81 18.72 23.84Q18.65 23.86 18.57 23.88Q18.5 23.89 18.43 23.89Q18.35 23.89 18.28 23.88Q18.21 23.86 18.14 23.84Q18.07 23.81 18.01 23.77Q17.95 23.73 17.9 23.67Q17.85 23.62 17.8 23.56Q17.76 23.5 17.74 23.43Q17.71 23.36 17.69 23.29Q17.68 23.22 17.68 23.14V19.18H13.71Q13.64 19.18 13.57 19.16Q13.5 19.15 13.43 19.12Q13.36 19.09 13.3 19.05Q13.24 19.01 13.18 18.96Q13.13 18.91 13.09 18.85Q13.05 18.78 13.02 18.72Q12.99 18.65 12.98 18.58Q12.96 18.5 12.96 18.43Q12.96 18.35 12.98 18.28Q12.99 18.21 13.02 18.14Q13.05 18.07 13.09 18.01Q13.13 17.95 13.18 17.9Q13.24 17.85 13.3 17.81Q13.36 17.76 13.43 17.74Q13.5 17.71 13.57 17.69Q13.64 17.68 13.71 17.68H17.68V13.71Q17.68 13.64 17.69 13.57Q17.71 13.5 17.74 13.43Q17.76 13.36 17.8 13.3Q17.85 13.24 17.9 13.18Q17.95 13.13 18.01 13.09Q18.07 13.05 18.14 13.02Q18.21 12.99 18.28 12.98Q18.35 12.96 18.43 12.96Q18.5 12.96 18.57 12.98Q18.65 12.99 18.72 13.02Q18.78 13.05 18.85 13.09Q18.91 13.13 18.96 13.18Q19.01 13.24 19.05 13.3Q19.09 13.36 19.12 13.43Q19.15 13.5 19.16 13.57Q19.18 13.64 19.18 13.71Z",
    "rooms": "M4.18 2.2H19.82Q20.64 2.2 21.22 2.78Q21.8 3.36 21.8 4.18V19.82Q21.8 20.64 21.22 21.22Q20.64 21.8 19.82 21.8H4.18Q3.36 21.8 2.78 21.22Q2.2 20.64 2.2 19.82L2.2 4.18Q2.2 3.36 2.78 2.78Q3.36 2.2 4.18 2.2ZM3.7 13.58 3.7 19.82Q3.7 20.02 3.84 20.16Q3.98 20.3 4.18 20.3H19.82Q20.02 20.3 20.16 20.16Q20.3 20.02 20.3 19.82V4.18Q20.3 3.98 20.16 3.84Q20.02 3.7 19.82 3.7L13.58 3.7V11.77Q13.58 12.52 13.05 13.05Q12.52 13.58 11.77 13.58H3.7ZM4.18 3.7Q3.98 3.7 3.84 3.84Q3.7 3.98 3.7 4.18L3.7 12.08H11.77Q11.9 12.08 11.99 11.99Q12.08 11.9 12.08 11.77V3.7Z",
    "rooms-filled": "M13.7 5H13.7V2.2H19.82Q20.64 2.2 21.22 2.78Q21.8 3.36 21.8 4.18V19.82Q21.8 20.64 21.22 21.22Q20.64 21.8 19.82 21.8H4.18Q3.36 21.8 2.78 21.22Q2.2 20.64 2.2 19.82L2.2 13.7H5V13.7H11.77Q12.57 13.7 13.14 13.14Q13.7 12.57 13.7 11.77ZM4.18 2.2H11.95V2.95H11.95V11.77Q11.95 11.95 11.77 11.95H2.95V11.95H2.2L2.2 4.18Q2.2 3.36 2.78 2.78Q3.36 2.2 4.18 2.2Z",
    "categories": "M14.18 0.55Q18.47 0.55 20.96 3.04Q23.45 5.53 23.45 9.82H21.95Q21.95 6.15 19.9 4.1Q17.85 2.05 14.18 2.05ZM23.45 14.18Q23.45 18.47 20.96 20.96Q18.47 23.45 14.18 23.45V21.95Q17.85 21.95 19.9 19.9Q21.95 17.85 21.95 14.18ZM9.82 23.45Q5.53 23.45 3.04 20.96Q0.55 18.47 0.55 14.18H2.05Q2.05 17.85 4.1 19.9Q6.15 21.95 9.82 21.95ZM9.82 2.05Q6.15 2.05 4.1 4.1Q2.05 6.15 2.05 9.82H0.55Q0.55 5.53 3.04 3.04Q5.53 0.55 9.82 0.55Z",
    "categories-filled": "M10.65 5.37H13.35C16.64 5.37 18.63 7.36 18.63 10.65V13.35C18.63 16.64 16.64 18.63 13.35 18.63H10.65C7.36 18.63 5.37 16.64 5.37 13.35V10.65C5.37 7.36 7.36 5.37 10.65 5.37ZM23.45 14.18Q23.45 18.47 20.96 20.96Q18.47 23.45 14.18 23.45V21.95Q17.85 21.95 19.9 19.9Q21.95 17.85 21.95 14.18ZM14.18 0.55Q18.47 0.55 20.96 3.04Q23.45 5.53 23.45 9.82H21.95Q21.95 6.15 19.9 4.1Q17.85 2.05 14.18 2.05ZM9.82 2.05Q6.15 2.05 4.1 4.1Q2.05 6.15 2.05 9.82H0.55Q0.55 5.53 3.04 3.04Q5.53 0.55 9.82 0.55ZM9.82 23.45Q5.53 23.45 3.04 20.96Q0.55 18.47 0.55 14.18H2.05Q2.05 17.85 4.1 19.9Q6.15 21.95 9.82 21.95Z",
  };
  const REF_HOME = {
    "house-add": "M3 10.1 12 2l9 8.1V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M5 10.9 5 20h14v-9.1L12 4.6Z",
    "house-add-filled": "M2 10.1 12 1l10 9.1V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z",
  };
  const zeichen = (icon, klasse, reference = false) => {
    const name = (/^local:(.+)$/.exec(icon || "") || [])[1];
    const d = (reference && REF_HOME[name]) || FORMEN[name];
    if (d) {
      const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
      s.setAttribute("viewBox", "0 0 24 24");
      s.setAttribute("class", klasse);
      p.setAttribute("fill", "currentColor");
      if (reference && REF_HOME[name]) p.setAttribute("fill-rule", "evenodd");
      p.setAttribute("d", d);
      s.append(p);
      return s;
    }
    const h = document.createElement("ha-icon");
    h.className = klasse;
    h.setAttribute("icon", icon || "mdi:circle-outline");
    return h;
  };

  /* ---------- Aussehen ---------- */
  const STIL = `
:host { --kn-rand: 24px; --kn-unten: 19.2px; --kn-height:58px; --kn-back-size:var(--kn-height); --kn-back-gap:8px; --kn-nav-surface:var(--myhs-navbar-surface,#1d1d1d); --kn-back-duration:240ms; --kn-back-ease:cubic-bezier(.2,.8,.2,1); }
.huelle {
  position: fixed; z-index: 3; left: var(--kn-rand); right: var(--kn-rand); bottom: var(--kn-unten);
  display:flex; justify-content:center; align-items:center; gap:0;
  opacity: 0; visibility: hidden; transition: opacity 180ms ease, visibility 0s linear 180ms;
}
.huelle.an { opacity: 1; visibility: visible; transition: opacity 180ms ease; }
.huelle.sofort { transition: none; }
/* Seite läuft nach unten leicht aus */
.auslauf {
  position: absolute; z-index: -1; left: calc(var(--kn-rand) * -1); right: calc(var(--kn-rand) * -1);
  bottom: calc(var(--kn-unten) * -1); height: 110px; pointer-events: none;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,.6) 0%, rgba(0,0,0,.35) 40%, rgba(0,0,0,.1) 75%, transparent 100%);
  mask-image: linear-gradient(to top, rgba(0,0,0,.6) 0%, rgba(0,0,0,.35) 40%, rgba(0,0,0,.1) 75%, transparent 100%);
}
.auslauf::before {
  content: ""; position: absolute; left: 0; bottom: 0; width: 100%; height: 100vh;
  background: var(--lovelace-background, var(--primary-background-color, #0f0f0f)); background-attachment: scroll;
}
.auslauf.echt { background: var(--primary-background-color); }
.auslauf.echt::before { display: none; }
.auslauf i { position: absolute; top: 0; left: 0; }
.leiste {
  position: relative; box-sizing: border-box; flex:0 1 388px; min-width:0; max-width: 388px; height:var(--kn-height); margin: 0; padding: 5px 10px;
  display: flex; border-radius: 29px; color: #fff;
  background:
    linear-gradient(180deg, rgba(255,255,255,.038) 0%, rgba(255,255,255,.01) 38%, rgba(0,0,0,.10) 78%, rgba(0,0,0,.04) 100%),
    var(--kn-nav-surface);
  box-shadow:
    inset 0 0 0 .6px rgba(255,255,255,.05), inset 0 1px .5px rgba(255,255,255,.06),
    inset 0 0 9px rgba(255,255,255,.035), inset 0 -5px 8px -6px rgba(255,255,255,.08),
    0 10px 28px rgba(0,0,0,.42), 0 2px 6px rgba(0,0,0,.28);
  touch-action: none; cursor: pointer;
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
}
.leiste::before { content: ""; position: absolute; inset: -7px; border-radius: 36px; } /* etwas größere Tippfläche */
.kapsel {
  position: absolute; left: 5px; top: 5px; height: 48px; width: calc((100% - 20px) / var(--n, 4) + 10px);
  border-radius: 24px; pointer-events: none; opacity: 0; will-change: transform;
  background: var(--myhs-nav-resolved-accent,linear-gradient(180deg, rgba(255,255,255,.12) 0%, rgba(255,255,255,.07) 100%));
  box-shadow: inset 0 .8px .5px rgba(255,255,255,.07), inset 0 0 8px rgba(255,255,255,.035), 0 2px 6px rgba(0,0,0,.16);
}
.kapsel.an { opacity: 1; }
.tab { position: relative; flex: 1 1 0; min-width: 0; height: 48px; display: flex; align-items: center; justify-content: center; }
.tab:focus-visible { outline: 2px solid rgba(255,255,255,.6); outline-offset: -4px; border-radius: 24px; }
.icon { position: relative; width: 23px; height: 23px; pointer-events: none; }
.icon > * { position: absolute; inset: 0; width: 23px; height: 23px; display: block; --mdc-icon-size: 23px; overflow: visible; }
.voll, .linie.weg { transition: opacity 130ms linear; }
.voll { opacity: 0; }
.tab.voll-an .voll { opacity: 1; }
.tab.voll-an .linie.weg { opacity: 0; }
/* Reference nav: opt-in through the same theme flag as the entity cards and header. */
/* Back and tab bar share a persistent flex row; only the back slot changes size. */
:host(.lx-reference) { --kn-rand: 16px; --kn-unten: max(32px, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))); --kn-height:66px; --kn-back-gap:7px; --kn-nav-surface:var(--myhs-navbar-surface,#000); }
:host(.lx-reference) .huelle { gap:0; }
:host(.lx-reference) .auslauf { display: none; }
:host(.lx-reference) .leiste {
  flex: 0 1 calc(var(--n, 4) * 68px + 8px); max-width: calc(var(--n, 4) * 68px + 8px);
  height:var(--kn-height); margin: 0; padding: 4px; border-radius: 33px;
  background:var(--kn-nav-surface); color: #808080; box-shadow: none;
}
:host(.lx-reference) .kapsel {
  left: 4px; top: 4px; height: 58px; width: calc((100% - 8px) / var(--n, 4));
  border-radius: 29px; background: var(--myhs-nav-resolved-accent,var(--myhs-navbar-accent,var(--myhs-navigation-accent,#8DFF70))); box-shadow: none;
}
:host(.lx-reference) .tab { height: 58px; }
:host(.lx-reference) .tab.voll-an { color: var(--myhs-nav-resolved-ink,#000); }
.tab.voll-an { color:var(--myhs-nav-resolved-ink,inherit); }
:host(.lx-reference) .icon, :host(.lx-reference) .icon > * { width: 22px; height: 22px; --mdc-icon-size: 22px; }
:host(.lx-reference) .tab:focus-visible { outline: 2px solid #fff; outline-offset: -3px; border-radius: 29px; }
:host(.lx-reference) .tab.voll-an:focus-visible { outline-color: var(--myhs-nav-resolved-ink,#000); }
/* MYHS back: centered chevron, same surface and height as the tab bar. The hidden
   button keeps a zero-width flex slot so the remaining tabs move smoothly. */
.nav-back {
  display:flex; justify-content:center; align-items:center;
  box-sizing:border-box; flex:0 0 var(--kn-back-size); width:var(--kn-back-size); height:var(--kn-back-size); min-width:0;
  border:0; box-shadow:none;
  margin:0 var(--kn-back-gap) 0 0; padding:0; border-radius:50%;
  background:var(--myhs-navbar-back-surface,var(--kn-nav-surface)); color:var(--myhs-navbar-back-ink,#fff);
  opacity:1; visibility:visible; transform:translateX(0) scale(1);
  transition:flex-basis var(--kn-back-duration) var(--kn-back-ease), width var(--kn-back-duration) var(--kn-back-ease),
    margin-right var(--kn-back-duration) var(--kn-back-ease), opacity 180ms ease,
    transform var(--kn-back-duration) var(--kn-back-ease), visibility 0s;
  overflow:hidden; touch-action:manipulation; cursor:pointer; -webkit-tap-highlight-color:transparent;
}
.nav-back[hidden] {
  display:flex; flex-basis:0; width:0; margin-right:0; opacity:0;
  visibility:hidden; transform:translateX(-8px) scale(.88); pointer-events:none;
  transition:flex-basis var(--kn-back-duration) var(--kn-back-ease), width var(--kn-back-duration) var(--kn-back-ease),
    margin-right var(--kn-back-duration) var(--kn-back-ease), opacity 150ms ease,
    transform var(--kn-back-duration) var(--kn-back-ease), visibility 0s linear var(--kn-back-duration);
}
.nav-back svg { flex:0 0 24px; height:24px; width:24px; pointer-events:none; }
.nav-back:focus-visible { outline:2px solid var(--myhs-nav-resolved-accent,#fff); outline-offset:-3px; }
.nav-back:not([hidden]):active { transform:scale(.94); }
.huelle.back-instant .nav-back { transition:none; }
@media (max-width:350px) { :host, :host(.lx-reference) { --kn-back-gap:5px; } }
@media (prefers-reduced-motion:reduce) { .nav-back,.nav-back[hidden] { transition:none; transform:none; } }
`;
  // Platz am Seitenende, damit die letzte Karte nicht hinter der Leiste liegt
  const PLATZ = `@media (max-width: 767px) { :not(.edit-mode) > hui-view::after { content: ""; display: block; height: 80px; width: 100%; } }`;
  const PLATZ_REF = (c) => `@media (max-width: 767px) { :not(.edit-mode) > hui-view::after { content: ""; display: block; height: calc(74px + ${c.bottom != null ? c.bottom + "px" : "max(32px, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))"}); width: 100%; } }`;
  const refMode = (karte, c) => !!(c?.reference_style ?? (getComputedStyle(karte).getPropertyValue("--myhs-loxone-reference").trim() === "1"));

  const grenze = (z, a, b) => Math.min(b, Math.max(a, z));
  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  const haptik = (art) => {
    const e = new Event("haptic", { bubbles: true, composed: true });
    e.detail = art;
    window.dispatchEvent(e);
  };
  const pfad = (u) => (u || "").split(/[?#]/)[0].replace(/\/+$/, "");

  /*
   * Keep a verified intra-app predecessor, including the complete popup hash.
   * Modern browsers expose the actual same-document entries via Navigation API.
   * Older WebViews use only history operations observed since this script loaded:
   * never guess an index from history.length or from an ambiguous URL.
   * No Home Assistant history.state fields are modified.
   */
  const MyhsBackHistory = (() => {
    const current = () => location.pathname + (location.search || "") + (location.hash || "");
    let entries = [current()], index = 0, pending = null, timer = null;
    let inFlight = false, flightTimer = null;
    const clearFlight = () => { clearTimeout(flightTimer); flightTimer = null; inFlight = false; };
    const clearPending = () => { clearTimeout(timer); timer = null; pending = null; };
    const reset = () => { clearPending(); entries = [current()]; index = 0; };
    const sync = () => { if (entries[index] !== current()) reset(); };
    const expect = (delta) => {
      sync();
      clearPending();
      const next = index + delta;
      if (!Number.isInteger(delta) || !delta || next < 0 || next >= entries.length) return;
      const expected = pending = { index: next, url: entries[next] };
      timer = setTimeout(() => { if (pending === expected) reset(); }, 1500);
    };

    for (const method of ["pushState", "replaceState"]) {
      const original = history[method];
      if (typeof original !== "function") continue;
      history[method] = function (...args) {
        sync();
        const result = original.apply(this, args);
        clearPending();
        const url = current();
        if (method === "pushState") {
          entries.splice(index + 1);
          entries.push(url);
          index++;
        } else {
          entries[index] = url;
        }
        // Retain a bounded, contiguous suffix. Older unobserved entries are
        // deliberately not candidates for the Navbar's Back button.
        if (entries.length > 200) { entries.shift(); index--; }
        return result;
      };
    }
    for (const method of ["back", "forward", "go"]) {
      const original = history[method];
      if (typeof original !== "function") continue;
      history[method] = function (...args) {
        const delta = method === "back" ? -1 : method === "forward" ? 1 : Number(args[0] ?? 0);
        expect(delta);
        return original.apply(this, args);
      };
    }
    window.addEventListener("popstate", () => {
      clearFlight();
      if (pending?.url === current()) {
        index = pending.index;
        clearPending();
      } else {
        // An unobserved traversal (gesture, browser toolbar, or hash link)
        // cannot be assigned a reliable index in the legacy ledger.
        reset();
      }
    }, true);
    window.addEventListener("hashchange", sync);

    // Check an immediate predecessor, skipping only exact duplicate entries.
    // The safe predicate admits the same dashboard or a verified Lovelace panel.
    const delta = (safe) => {
      const url = current();
      try {
        const nav = window.navigation, active = nav?.currentEntry;
        if (active && typeof nav.entries === "function" && active.index >= 0) {
          const list = nav.entries();
          const i = list.findIndex(entry => entry.key === active.key);
          if (i >= 0) {
            for (let j = i - 1; j >= 0; j--) {
              const entry = list[j];
              if (!entry.sameDocument || !entry.url) return null;
              const u = new URL(entry.url, location.href);
              if (u.origin !== location.origin) return null;
              const path = u.pathname + u.search + u.hash;
              if (path === url) continue;
              const step = entry.index - active.index;
              return safe(path) && Number.isInteger(step) && step < 0 ? step : null;
            }
            return null;
          }
        }
      } catch (_) { /* Navigation API unavailable in this WebView. */ }
      sync();
      for (let j = index - 1; j >= 0; j--) {
        if (entries[j] === url) continue;
        return safe(entries[j]) ? j - index : null;
      }
      return null;
    };

    const go = step => {
      if (inFlight) return;
      inFlight = true;
      flightTimer = setTimeout(clearFlight, 1500);
      try { history.go(step); }
      catch (error) { clearFlight(); throw error; }
    };
    return { delta, go, busy: () => inFlight || !!pending };
  })();

  /* ---------- Die eine Leiste ---------- */
  class Leiste {
    constructor(root) {
      this.root = root;
      this.karten = new Set();
      this.echt = {};
      this.x = 0;
      this.ziel = -1;
      this.voll = -1;
      this.tabs = [];
      this.el = document.createElement("div");
      this.el.className = "kachel-navbar-leiste";
      const s = this.el.attachShadow({ mode: "open" });
      s.innerHTML = `<style>${STIL}</style><nav class="huelle"><div class="auslauf"></div><button type="button" class="nav-back" aria-label="Zurück" aria-hidden="true" tabindex="-1" disabled hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="leiste"><div class="kapsel"></div></div></nav>`;
      this.huelle = s.querySelector(".huelle");
      this.leiste = s.querySelector(".leiste");
      this.kapsel = s.querySelector(".kapsel");
      this.back = s.querySelector(".nav-back");
      this.back.addEventListener("click", () => this.zurueck());
      this.platz = document.createElement("style");
      root.append(this.el);
      this.grund = new MyhsSeitengrund(s.querySelector(".auslauf"));
      this.bedienen();
      // Breite nur bei echten Änderungen messen, nie während einer Bewegung
      new ResizeObserver(() => this.messen()).observe(this.leiste);
      this.pruefen = () => this.zeigen();
      window.addEventListener("location-changed", this.pruefen);
      window.addEventListener("popstate", this.pruefen);
      window.addEventListener("hashchange", this.pruefen);
    }

    anmelden(karte) {
      clearTimeout(this.uhr);
      const erste = !this.karten.size && this.ziel < 0;
      this.karten.delete(karte);
      this.karten.add(karte);
      this.karte = karte;
      this.einrichten(karte._config, refMode(karte, karte._config));
      if (this.reference) this.grund.stopp(); else this.grund.start(this.root);
      this.abgleich(erste);
      this.zeigen(erste);
    }

    abmelden(karte) {
      this.karten.delete(karte);
      if (this.karte === karte) this.karte = [...this.karten].at(-1) || null;
      // Kurz warten: meist folgt sofort die nächste Ansicht mit eigener Navbar
      clearTimeout(this.uhr);
      this.uhr = setTimeout(() => this.zeigen(), 400);
    }

    zeigen(sofort) {
      // Offene Pop-ups (#…) sollen nicht verdeckt werden. MYHS Pop-ups liegen darüber: dort bleibt die Leiste ruhig stehen
      const an = this.karten.size > 0 && (location.hash.length < 2 || [...MyhsPopups].some((k) => k.passt()));
      this.huelle.classList.toggle("sofort", !!sofort);
      this.huelle.classList.toggle("an", an);
      this.platz.textContent = this.karten.size ? (this.reference ? PLATZ_REF(this.config) : PLATZ) : "";
      if (this.karten.size && !this.platz.isConnected) this.root.append(this.platz);
      if (!this.karten.size) { this.ziel = -1; this.grund.stopp(); }
    }

    syncReference(karte) {
      // Only the active view may supply the shared bar's appearance.
      if (karte !== this.karte || !karte?._config) return;
      const ref = refMode(karte, karte._config);
      MyhsNavigationAccent.apply(this.el,karte,karte._config,"navbar",ref);
      if (ref === this.reference) return;
      this.einrichten(karte._config, ref);
      if (ref) this.grund.stopp(); else this.grund.start(this.root);
      this.abgleich(true);
      this.zeigen(true);
    }

    messen() {
      const b = this.tabs[0]?.getBoundingClientRect().width || 0;
      if (b > 0 && b !== this.b) this.b = b;
    }

    einrichten(c, reference = false) {
      this.config = c;
      this.reference = reference;
      this.el.classList.toggle("lx-reference", reference);
      MyhsNavigationAccent.apply(this.el,this.karte,c,"navbar",reference);
      const host = this.el.style;
      c.margin != null ? host.setProperty("--kn-rand", `${c.margin}px`) : host.removeProperty("--kn-rand");
      c.bottom != null ? host.setProperty("--kn-unten", `${c.bottom}px`) : host.removeProperty("--kn-unten");
      // Tabs nur neu bauen, wenn sich die Icons ändern. Die Ziele wechseln je Ansicht.
      const bild = JSON.stringify([reference, c.routes.map((r) => [r.icon, r.icon_selected, r.name])]);
      if (bild === this.bild) return;
      this.bild = bild;
      this.tabs.forEach((t) => t.remove());
      this.tabs = c.routes.map((r, i) => {
        const t = document.createElement("div");
        t.className = "tab";
        t.tabIndex = 0;
        t.setAttribute("role", "link");
        t.setAttribute("aria-label", r.name || (r.icon || "").replace(/^.*:/, ""));
        t.addEventListener("keydown", (e) => { if (e.key === "Enter") this.wechseln(i); });
        const b = document.createElement("div");
        b.className = "icon";
        b.append(zeichen(r.icon, r.icon_selected ? "linie weg" : "linie", reference));
        if (r.icon_selected) b.append(zeichen(r.icon_selected, "voll", reference));
        t.append(b);
        this.leiste.append(t);
        return t;
      });
      this.leiste.style.setProperty("--n", this.tabs.length);
      this.voll = -1;
      this.messen();
    }

    abgleich(ohneWeg) {
      if (this.zieht) return;
      const hier = pfad(location.pathname);
      // „/dashboard“ leitet auf die erste Ansicht um: Ziel merken und den Umweg künftig sparen
      const f = this.frage;
      if (f && /^\/[^/]+\/?$/.test(f) && hier.startsWith(`${pfad(f)}/`)) this.echt[f] = location.pathname;
      this.frage = null;
      let i = this.config.routes.findIndex((r) => pfad(r.url) === hier);
      const subview = i < 0;
      // Explicit per-view overrides also work when the current view is configured as a tab.
      const showBack = this.config.show_back === true || (this.reference && subview && this.config.show_back !== false);
      const parent = this.config.back_path;
      const parentIndex = parent ? this.config.routes.findIndex(r => pfad(r.url) === pfad(parent)) : -1;
      if (!subview && !showBack) this.letzterTab = pfad(this.config.routes[i].url);
      this.backSichtbar(showBack, ohneWeg);
      if (showBack && parentIndex >= 0) i = parentIndex;
      else if (showBack && subview && this.letzterTab) i = this.config.routes.findIndex(r => pfad(r.url) === this.letzterTab);
      if (showBack && i < 0) i = this.config.routes.findIndex(r => pfad(r.url) !== hier);
      this.messen();
      this.aktiv = i;
      // Schon weitergetippt: die spät gemeldete Seite darf die Kapsel nicht zurückholen
      if (this.wunsch != null || this.druck) return;
      if (i < 0) {
        this.kapsel.classList.remove("an");
        this.ziel = -1;
        this.fuellen(-1);
        return;
      }
      const verborgen = !this.kapsel.classList.contains("an");
      this.kapsel.classList.add("an");
      if (ohneWeg || verborgen) this.setzen(i);
      else if (this.ziel !== i) this.gleiten(i);
      this.ziel = i;
      this.fuellen(i);
    }

    backSichtbar(show, sofort=false) {
      this.huelle.classList.toggle("back-instant", !!sofort || ruhig.matches);
      // Do not reset the button on each view registration: an unchanged
      // state must neither restart the transition nor flash the button.
      if(this.back.hidden === !show && this.back.disabled === !show) return;
      this.back.hidden = !show;
      this.back.disabled = !show;
      this.back.tabIndex = show ? 0 : -1;
      this.back.setAttribute("aria-hidden", show ? "false" : "true");
      this.huelle.classList.toggle("mit-zurueck", show);
    }

    zurueck() {
      if (this.back.hidden || !this.config) return;
      if (MyhsBackHistory.busy()) return;
      const here = pfad(location.pathname);
      const dashboard = u => pfad(u).split("/")[1];
      const panels = this.karte?._hass?.panels || document.querySelector?.("home-assistant")?.hass?.panels || {};
      const safe = u => typeof u === "string" && /^\/(?![\/\\])/.test(u) &&
        !/^[^?#]*\\/.test(u) && (dashboard(u) === dashboard(here) || panels[dashboard(u)]?.component_name === "lovelace");
      const delta = MyhsBackHistory.delta(safe);
      if (delta !== null) {
        if (this.config.haptic !== false) haptik("light");
        clearTimeout(this.wechsel); this.wunsch = null;
        MyhsBackHistory.go(delta);
        return;
      }
      // Direktaufruf oder unbekannter Verlauf: bisheriges sicheres Rücksprungziel.
      const candidates = [this.config.back_path, this.letzterTab, this.config.routes[this.aktiv]?.url,
        ...this.config.routes.map(r => r.url)];
      const target = candidates.find(u => typeof u === "string" && /^\/(?![\/\\])/.test(u) &&
        !/^[^?#]*\\/.test(u) && pfad(u) !== here && pfad(u).split("/")[1] === here.split("/")[1]);
      if (!target) return;
      if (this.config.haptic !== false) haptik("light");
      clearTimeout(this.wechsel); this.wunsch = null;
      history.replaceState(null, "", this.echt[target] || target);
      const event = new Event("location-changed", { bubbles: true, composed: true });
      event.detail = { replace: true };
      window.dispatchEvent(event);
    }

    fuellen(i) {
      if (i === this.voll) return;
      this.tabs[this.voll]?.classList.remove("voll-an");
      this.tabs[i]?.classList.add("voll-an");
      this.tabs.forEach((t, k) => (k === i ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
      this.voll = i;
    }

    // Der relative Kapselweg bleibt bei der Breitenanimation des Back-Slots stabil.
    // Im klassischen Design ist die Kapsel 10 px breiter als ein Tab.
    ort(x) { const pct=(x*100).toFixed(3); return this.reference ? `translate3d(${pct}%,0,0)` : `translate3d(calc(${pct}% - ${(x*10).toFixed(2)}px),0,0)`; }

    setzen(x) {
      if (this.anim) { this.anim.cancel(); this.anim = null; }
      this.feder = null;
      this.x = x;
      this.kapsel.style.transform = this.ort(x);
    }

    // Ort und Tempo der laufenden Feder, berechnet statt gemessen
    lauf(f, t) {
      const e = Math.exp(-f.w * t), c = f.v + f.w * f.d;
      return { x: f.ziel + (f.d + c * t) * e, v: (f.v - f.w * c * t) * e };
    }

    stand() {
      const f = this.feder, t = f ? (performance.now() - f.t0) / 1000 : 1;
      return f && t < f.dauer ? this.lauf(f, t) : { x: this.x, v: 0 };
    }

    jetzt() { return this.stand().x; }

    // Gedämpfte Feder: übernimmt das Tempo des Fingers und läuft weich aus, ohne nachzuschwingen
    gleiten(i, tempo, zug) {
      const s = this.stand(), n = this.tabs.length - 1;
      const f = { ziel: i, d: s.x - i, v: grenze(tempo ?? s.v, -10, 10), w: zug ? 25 : 31, dauer: zug ? 0.26 : 0.21, t0: performance.now() };
      this.setzen(i);
      this.ziel = i;
      this.fuellen(i);
      this.los = f.t0;
      // Ab hier fehlen der Kapsel nur noch ein, zwei Pixel
      this.frei = Math.abs(f.d) < 0.01 ? 0 : zug ? 200 : 165;
      if (Math.abs(f.d) < 0.004 || !this.b) return;
      if (ruhig.matches) { this.frei = 0; return; }
      const bilder = [];
      for (let k = 0; k <= 26; k++) {
        const a = k / 26, x = this.lauf(f, a * f.dauer).x;
        // Rest gegen Ende ausblenden, damit sie exakt auf dem Icon landet
        bilder.push({ transform: this.ort(grenze(i + (x - i) * (1 - a ** 4), 0, n)) });
      }
      this.feder = f;
      this.anim = this.kapsel.animate(bilder, { duration: f.dauer * 1000, easing: "linear" });
    }

    wechseln(i, tempo, zug) {
      const url = this.config.routes[i]?.url;
      if (!url) return;
      if (i === this.aktiv && pfad(url) === pfad(location.pathname)) {
        this.wunsch = null;
        this.gleiten(i);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (!this.kapsel.classList.contains("an")) { this.setzen(i); this.los = performance.now(); this.frei = 0; }
      else if (zug || this.ziel !== i) this.gleiten(i, tempo, zug);
      this.kapsel.classList.add("an");
      this.ziel = i;
      this.fuellen(i);
      this.wunsch = i;
      // Den Hauptweg der Kapsel abwarten: gleichzeitig eine Seite aufzubauen ruckelt auf dem iPhone.
      // Sie startet schon beim Auflegen des Fingers, beim Loslassen ist die Zeit meist schon um.
      clearTimeout(this.wechsel);
      this.wechsel = setTimeout(() => {
        if (this.wunsch !== i) return;
        this.wunsch = null;
        this.frage = url;
        history.pushState(null, "", this.echt[url] || url);
        const e = new Event("location-changed", { bubbles: true, composed: true });
        e.detail = { replace: false };
        window.dispatchEvent(e);
      }, Math.max(0, this.frei - (performance.now() - this.los)));
    }

    // Aktion beim Gedrückthalten: alles, was Home Assistant als Aktion kennt
    halteAktion(i) {
      const a = this.config.routes[i]?.hold_action;
      return a && a.action && a.action !== "none" ? a : null;
    }

    bedienen() {
      const l = this.leiste;
      let id = null, x0 = 0, y0 = 0, links = 0, uhr = 0, griff = 0, soll = 0, tempo = 0, zeit = 0, ev = null;
      const finger = (e) => (e.clientX - links) / this.b - 0.5;
      const max = () => this.tabs.length - 1;
      const ziehen = () => {
        const x = grenze(finger(ev) - griff, 0, max()), t = performance.now();
        if (t > zeit) tempo = 0.6 * tempo + 0.4 * (x - this.x) / (t - zeit) * 1000;
        zeit = t;
        this.x = x;
        this.kapsel.style.transform = this.ort(x);
        const n = Math.round(x);
        if (n !== this.voll) { this.fuellen(n); if (this.config.haptic !== false) haptik("selection"); }
      };
      // Der Finger wird weich eingeholt, die Kapsel springt beim Losziehen nicht
      const einholen = () => {
        if (!this.zieht || Math.abs(griff - soll) < 0.002) return;
        griff += (soll - griff) * 0.24;
        ziehen();
        requestAnimationFrame(einholen);
      };
      const zurueck = () => {
        if (this.aktiv >= 0) return this.gleiten(this.aktiv, 0, true);
        this.kapsel.classList.remove("an");
        this.ziel = -1;
        this.fuellen(-1);
      };
      const halten = (i) => {
        const a = this.halteAktion(i);
        if (id === null || this.zieht || !a) return;
        // Der Finger ist damit erledigt, das Loslassen löst nichts mehr aus
        id = null;
        this.druck = false;
        zurueck();
        if (this.config.haptic !== false) haptik("medium");
        const e = new Event("hass-action", { bubbles: true, composed: true });
        e.detail = { config: { hold_action: a }, action: "hold" };
        this.el.dispatchEvent(e);
      };
      const ende = (e, ok) => {
        if (e.pointerId !== id) return;
        clearTimeout(uhr);
        id = null;
        this.druck = false;
        if (!this.zieht) {
          // Finger vor dem Loslassen weggezogen: nichts auslösen
          if (!ok || Math.abs(e.clientY - y0) > 45) return zurueck();
          const i = grenze(Math.floor((e.clientX - links) / this.b), 0, max());
          if (this.config.haptic !== false) haptik("light");
          this.wechseln(i);
          return;
        }
        this.zieht = false;
        const v0 = performance.now() - zeit < 60 ? tempo : 0, v = grenze(v0 * 0.12, -0.4, 0.4);
        const i = ok ? grenze(Math.round(this.x + v), 0, max()) : this.aktiv;
        if (i < 0) zurueck();
        else if (i === this.aktiv && pfad(this.config.routes[i].url) === pfad(location.pathname)) { this.wunsch = null; this.gleiten(i, v0, true); }
        else this.wechseln(i, v0, true);
      };
      l.addEventListener("pointerdown", (e) => {
        if (!e.isPrimary || e.button || !this.b || !this.config) return;
        id = e.pointerId;
        x0 = e.clientX;
        y0 = e.clientY;
        links = this.tabs[0]?.getBoundingClientRect().left ?? (l.getBoundingClientRect().left + 10);
        soll = finger(e) - this.jetzt();
        if (Math.abs(soll) > 0.55) soll = 0;
        try { l.setPointerCapture(id); } catch (f) { /* egal */ }
        this.druck = true;
        this.wunsch = null;
        const t = grenze(Math.floor((x0 - links) / this.b), 0, max());
        if (this.kapsel.classList.contains("an") && t !== this.ziel) this.gleiten(t);
        clearTimeout(uhr);
        if (this.halteAktion(t)) uhr = setTimeout(() => halten(t), 500);
      });
      l.addEventListener("pointermove", (e) => {
        if (e.pointerId !== id) return;
        ev = e;
        if (this.zieht) return ziehen();
        if (Math.abs(e.clientY - y0) > 12) clearTimeout(uhr);
        if (Math.abs(e.clientX - x0) < 4) return;
        clearTimeout(uhr);
        this.wunsch = null;
        const an = this.kapsel.classList.contains("an");
        this.setzen(an ? this.jetzt() : grenze(Math.round(finger(e)), 0, max()));
        this.kapsel.classList.add("an");
        this.zieht = true;
        this.ziel = null;
        griff = finger(e) - this.x;
        zeit = performance.now();
        tempo = 0;
        einholen();
      });
      l.addEventListener("pointerup", (e) => ende(e, true));
      l.addEventListener("pointercancel", (e) => ende(e, false));
      // iOS soll beim Ziehen nicht scrollen
      l.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      // Kein zusätzlicher Klick nach dem Loslassen, er könnte ein gerade geöffnetes Pop-up schließen
      l.addEventListener("touchend", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      l.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }

  const LEISTEN = new WeakMap();
  const huiRoot = (el) => {
    for (let n = el; n; n = n.assignedSlot || n.parentNode || n.host) if (n.localName === "hui-root") return n.shadowRoot;
    return null;
  };

  /* ---------- Vorgaben ohne „routes“ ---------- */
  // Ziele im gerade geöffneten Dashboard: erste vorhandene Ansicht mit passendem Pfad oder Titel, sonst der erste Pfad
  const VORGABEN = [
    { icon: "local:star", name: "Favoriten", pfade: ["favoriten"] },
    { icon: "local:house-add", name: "Zentral", pfade: ["zentral"] },
    { icon: "local:rooms", name: "Räume", pfade: ["gebaude", "gebaeude", "raeume", "raume", "räume"] },
    { icon: "local:categories", name: "Gewerke", pfade: ["gewerke", "kategorien"] },
  ];
  const vorgaben = (root) => {
    const hui = root?.host, basis = `/${location.pathname.split("/")[1] || "lovelace"}`;
    const nutzer = hui?.hass?.user?.id;
    const sichtbar = (v) => v.visible === undefined || v.visible === true || (Array.isArray(v.visible) && v.visible.some((x) => x.user === nutzer));
    const views = (hui?.lovelace?.config?.views || []).map((v, i) => ({ v, ziel: `${basis}/${v.path || i}` })).filter((x) => sichtbar(x.v));
    const klein = (t) => String(t || "").toLowerCase();
    return VORGABEN.map(({ icon, name, pfade }, i) => {
      let x;
      for (const p of pfade) if ((x = views.find(({ v }) => klein(v.path) === p))) break;
      x = x || views.find(({ v }) => klein(v.title) === klein(name) || pfade.includes(klein(v.title)));
      // Ohne eigene Favoriten-Ansicht führt der Stern auf die Startseite des Dashboards
      if (!x && i === 0) x = views.find(({ v }) => !v.subview);
      return { icon, name, url: x ? x.ziel : `${basis}/${pfade[0]}` };
    });
  };

  /* ---------- Karte im Dashboard ---------- */
  // In „Karte hinzufügen“: kleines Bild der Leiste statt der echten, schwebenden Leiste
  const inAuswahl = (el) => {
    for (let host = el.getRootNode()?.host, n = 0; host && n < 4; host = host.getRootNode()?.host, n++) if (host.localName === "hui-card-picker") return true;
    return false;
  };
  class KachelNavbar extends HTMLElement {
    setConfig(config) {
      if (config.routes != null && !Array.isArray(config.routes)) throw new Error("„routes“ muss eine Liste sein. Ohne „routes“ nutzt die Karte die vier Standard-Icons.");
      this._eigene = config;
      this._config = this._mitVorgaben(huiRoot(this));
      if (this._auswahl) this._bild();
      if (this._l) this._l.anmelden(this);
      this._platzhalter();
    }

    // Eigene „routes“ gehen immer vor
    _mitVorgaben(root) {
      const c = this._eigene;
      const routes = c.routes?.length ? c.routes : vorgaben(root);
      return { ...c, routes: routes.map((r, i) => {
        // Fehlt nur das Icon, gilt das vorgegebene an dieser Stelle
        const icon = r.icon || VORGABEN[i]?.icon;
        // Die vier vorgegebenen Icons sind ausgewählt gefüllt
        const voll = r.icon_selected || (VORGABEN.some((v) => v.icon === icon) ? `${icon}-filled` : undefined);
        return { ...r, icon, icon_selected: voll };
      }) };
    }

    set hass(h) { this._hass = h; this._l?.syncReference(this); }

    set preview(p) {
      if (!!p === !!this._preview) return;
      this._preview = !!p;
      this._pruefen();
    }

    get preview() { return this._preview; }

    connectedCallback() {
      if (inAuswahl(this)) { this._bild(); return; }
      this._pruefen();
      this._appearanceChange ||= () => {this._l?.syncReference(this);};
      window.addEventListener("myhs-appearance-changed",this._appearanceChange);
      this._themeObserver?.disconnect();
      this._themeObserver = new MutationObserver(() => {
        if (!this._themeFrame) this._themeFrame = requestAnimationFrame(() => {
          this._themeFrame = 0;
          if (this.isConnected) this._l?.syncReference(this);
        });
      });
      for (let n = this; n; n = n.assignedSlot || n.parentNode || n.host) if (n.nodeType === 1) this._themeObserver.observe(n, { attributes: true, attributeFilter: ["style", "class"] });
    }

    _bild() {
      this._auswahl = true;
      const ref = refMode(this, this._config);
      this.classList.toggle("lx-reference", ref);
      this.style.cssText = "display:block;width:100%;max-width:" + (ref ? 280 : 260) + "px";
      MyhsNavigationAccent.apply(this,this,this._config,"navbar",ref);
      const s = this.shadowRoot || this.attachShadow({ mode: "open" });
      const previewCss = ref ? ".leiste{--n:4;pointer-events:none}.kapsel{opacity:1}" : ".leiste{height:50px;padding:5px 8px;--n:4;pointer-events:none}.kapsel{height:40px;width:calc((100% - 16px) / 4 + 6px);opacity:1}.tab{height:40px}";
      s.innerHTML = `<style>${STIL}${previewCss}</style>
        <div class="leiste"><div class="kapsel"></div>${["star-filled", "house-add", "rooms", "categories"].map((x, i) => `<div class="tab${ref && i === 0 ? " voll-an" : ""}"><div class="icon">${zeichen(`local:${x}`, "linie", ref).outerHTML}</div></div>`).join("")}</div>`;
    }

    disconnectedCallback() {
      window.removeEventListener("myhs-appearance-changed",this._appearanceChange);
      this._themeObserver?.disconnect(); cancelAnimationFrame(this._themeFrame); this._themeFrame = 0;
      this._weg();
    }

    _weg() {
      if (this._l) this._l.abmelden(this);
      this._l = null;
    }

    _pruefen() {
      if (this._auswahl) return;
      this._platzhalter();
      const root = this.isConnected && this._config && !this._preview ? huiRoot(this) : null;
      if (!root) return this._weg();
      let l = LEISTEN.get(root);
      if (!l) LEISTEN.set(root, l = new Leiste(root));
      this._l = l;
      this._config = this._mitVorgaben(root);
      l.anmelden(this);
    }

    // Beim Bearbeiten: antippbarer Hinweis statt der schwebenden Leiste
    _platzhalter() {
      this.style.display = "block";
      if (!this._preview) { this.replaceChildren(); return; }
      const k = document.createElement("ha-card");
      k.style.cssText = "padding:14px 16px;font-size:14px;opacity:.75";
      k.textContent = `Navbar (${this._config ? this._config.routes.length : 0} Icons) – schwebt unten im Bild`;
      this.replaceChildren(k);
    }

    getCardSize() { return 1; }

    static getStubConfig() {
      return {};
    }

    static getConfigElement() {const e=document.createElement("myhs-navigation-visual-editor");e.card=this;return e;}
    static getConfigForm() {
      return {
        schema: [
          { name: "routes", selector: { object: { multiple: true, label_field: "icon", description_field: "url", fields: {
            icon: { label: "Icon (leer = vorgegeben)", selector: { icon: {} } },
            url: { label: "Ziel", required: true, selector: { navigation: {} } },
            hold_action: { label: "Aktion beim Gedrückthalten", selector: { ui_action: { default_action: "none" } } },
            icon_selected: { label: "Icon, wenn ausgewählt", selector: { icon: {} } },
            name: { label: "Name (Vorlesefunktion)", selector: { text: {} } } } } } },
          { name: "margin", selector: { number: { min: 8, max: 80, step: 0.5, mode: "box", unit_of_measurement: "px" } } },
          { name: "bottom", selector: { number: { min: 0, max: 80, step: 0.5, mode: "box", unit_of_measurement: "px" } } },
          { name: "accent_color", selector: { text: {} } },
          { name: "accent_icon_color", selector: { text: {} } },
          { name: "show_back", selector: { boolean: {} } },
          { name: "back_path", selector: { navigation: {} } },
          { name: "haptic", selector: { boolean: {} } },
        ],
        computeLabel: (s) => ({ routes: "Eigene Icons (leer = Favoriten, Zentral, Räume, Gewerke)", margin: "Abstand links und rechts", bottom: "Abstand unten", show_back: "Separaten Zurück-Button anzeigen", back_path: "Rückfallziel (ohne Verlauf)", accent_color:"Akzentfarbe (leer = Theme)",accent_icon_color:"Symbolfarbe auf Akzent (leer = automatisch)", haptic: "Vibration" })[s.name] || s.name,
        computeHelper: s=>s.name==="show_back"?"Leer = automatisch auf Unterseiten; Ein = immer; Aus = nie.":s.name==="back_path"?"Sicheres Rückfallziel innerhalb desselben Dashboards, wenn kein interner Verlauf bekannt ist.":s.name==="accent_color"?"Zum Beispiel #03A9F4 (Home Assistant Blau), primary oder var(--primary-color). Leer = myhs-navigation-accent im Theme.":s.name==="accent_icon_color"?"Optional #FFFFFF oder #000000; bei Hex-/RGB-Akzentfarben wird der Kontrast automatisch berechnet.":undefined,
      };
    }
  }

  class MyhsNavigationVisualEditor extends HTMLElement {
    setConfig(c){this._c=c;this._render();}
    set hass(h){this._h=h;this._render();}
    connectedCallback(){this._render();}
    _ref(){const c=this._c;if(c.reference_style!==undefined)return c.reference_style;const marker=getComputedStyle(this).getPropertyValue("--myhs-loxone-reference").trim();if(marker)return marker==="1";const themes=this._h?.themes,t=themes?.themes?.[themes.theme];return String(t?.modes?.[themes.darkMode?"dark":"light"]?.["myhs-loxone-reference"]??t?.["myhs-loxone-reference"]??"")==="1";}
    _definition(){
      const c=this._c, form=this.card.getConfigForm(), header=form.schema.some(f=>f.name==="title"), ref=this._ref(), automaticItems=!Array.isArray(c.items)&&(c.button||"menu")==="menu";
      const choice=(name,options)=>({name,selector:{select:{mode:"dropdown",options:options.map(([value,label])=>({value,label}))}}});
      const schema=form.schema.flatMap(f=>{
        if(f.name==="reference_style"||f.name==="design_mode")return [];
        if(f.name==="show_back")return [choice("back_mode",[["auto","Automatisch"],["always","Immer"],["never","Nie"]])];
        if(f.name==="back_path"&&c.show_back===false)return [];
        if(header&&f.name==="temperature"&&(ref||!automaticItems))return [];
        if(header&&f.name==="pipeline_id"&&!automaticItems)return [];
        if(header&&["button_icon","button_action","button_hold_action"].includes(f.name)&&c.button==="none")return [];
        if(header&&f.name==="full_height"&&!["close","back"].includes(c.button))return [];
        if(header&&f.name==="entity"&&c.title)return [];
        return [f];
      });
      return {...form,schema,computeLabel:f=>({back_mode:"Separater Zurück-Button"})[f.name]||form.computeLabel?.(f)||f.name};
    }
    _data(){const c=this._c;return {...c,back_mode:c.show_back===true?"always":c.show_back===false?"never":"auto",...(this.card.getConfigForm().schema.some(f=>f.name==="title")?{button:c.button||"menu",...(Array.isArray(c.items)?{items:MyhsHeaderItemsWithoutBell(c.items)}:{}),full_height:c.full_height!==false}:{})};}
    _changed(v){
      const c={...this._c},shown=this._data();
      for(const f of this._definition().schema){const k=f.name;
        if(k==="back_mode"){if(v[k]==="auto")delete c.show_back;else if(v[k])c.show_back=v[k]==="always";continue;}
        if(JSON.stringify(v[k])===JSON.stringify(shown[k]))continue;
        if(v[k]===undefined||v[k]===null||v[k]==="")delete c[k];else c[k]=v[k];
      }
      if(this.card.getConfigForm().schema.some(f=>f.name==="title")){
        delete c.show_events;delete c.events_entity;delete c.events_color;
        if(Array.isArray(c.items))c.items=MyhsHeaderItemsWithoutBell(c.items);
      }
      if(JSON.stringify(c)===JSON.stringify(this._c))return;
      this._c=c;this._render();this.dispatchEvent(new CustomEvent("config-changed",{bubbles:true,composed:true,detail:{config:c}}));
    }
    async _render(){
      if(!this.isConnected||!this.card||!this._c||!this._h)return;
      if(!this._form){
        if(!customElements.get("ha-form")&&window.loadCardHelpers){try{const card=await (await window.loadCardHelpers()).createCardElement({type:"button",entity:"sun.sun"});await card.constructor.getConfigElement?.();await customElements.whenDefined("ha-form");}catch(e){console.warn("MYHS Editor",e);return;}}
        if(!this._form){this._form=document.createElement("ha-form");this._form.addEventListener("value-changed",e=>{e.stopPropagation();this._changed(e.detail.value);});this.append(this._form);}
      }
      const def=this._definition(),sig=JSON.stringify(def.schema);if(sig!==this._sig){this._sig=sig;this._form.schema=def.schema;}this._form.computeLabel=def.computeLabel;this._form.computeHelper=def.computeHelper;this._form.hass=this._h;
      const data=this._data();this._form.data=Object.fromEntries(def.schema.map(f=>[f.name,data[f.name]]).filter(([k,v])=>v!==undefined));
    }
  }
  if(!customElements.get("myhs-navigation-visual-editor"))customElements.define("myhs-navigation-visual-editor",MyhsNavigationVisualEditor);
  customElements.define(NAME, KachelNavbar);
  if (!customElements.get("myhs-navigation-bar")) customElements.define("myhs-navigation-bar", class extends KachelNavbar {});   // neue Bezeichnung im YAML-Code, die alte bleibt gültig
  if (!customElements.get("myhs-navigation-card")) customElements.define("myhs-navigation-card", class extends KachelNavbar {});   // Bezeichnung aus Version 1.6.0
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-navigation-bar", name: "MYHS Navigation", description: "Schwebende Navigationsleiste zum Tippen und Ziehen", preview: true });
  console.info(`%c MYHS Navigation Bar %c ${VERSION} `, "background:#1d1d1d;color:#fff", "background:#555;color:#fff");
})();

/*
 * Kachel-Topbar – feste Kopfleiste: links runder Button und Temperatur, Titel in der Mitte, rechts runde Buttons
 */
(() => {
  const NAME = "kachel-topbar", VERSION = "1.66.2";
  if (customElements.get(NAME)) return;

  const STIL = `
:host { display: block; --kt-e: calc(min(100vw, 430px) / 430); }   /* 1 Einheit = 1 Bildpunkt auf einem 430 breiten iPhone, unabhängig vom Seitenzoom */
.leiste {
  position: fixed; z-index: 1; top: 0; left: 0; width: 100%; box-sizing: border-box;
  display: grid; grid-template-columns: minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr); align-items: center;
  padding: var(--kt-oben, calc(62 * var(--kt-e))) var(--kt-rand, calc(16 * var(--kt-e))) calc(5 * var(--kt-e) + 2px);
  color: var(--primary-text-color);
  font-family: inherit; -webkit-transform: translate3d(0,0,0); transform: translate3d(0,0,0);
  -webkit-backface-visibility: hidden; backface-visibility: hidden;
}
/* Grund: derselbe Hintergrund wie die Seite, deckungsgleich gezeichnet. Endet genau an der Leiste, damit nichts auf die Kacheln darunter schimmert */
.grund {
  position: absolute; z-index: -1; inset: 0; overflow: hidden; pointer-events: none;
}
.grund::before {
  content: ""; position: absolute; top: 0; left: 0; width: 100vw; height: 100vh;
  background: var(--lovelace-background, var(--primary-background-color, #fff)); background-attachment: scroll;
}
.grund.echt { background: var(--primary-background-color); }
.grund.echt::before { display: none; }
.grund i { position: absolute; top: 0; left: 0; }
/* Kopf eines Bubble-Pop-ups: sitzt auf derselben Höhe wie die Kopfleiste der Seite, die Karte hält den Platz darunter frei */
.leiste.popup {
  z-index: 10; padding: var(--kt-oben-popup, 18px) var(--kt-rand, calc(16 * var(--kt-e))) 6px;
  background: var(--bubble-pop-up-main-background-color, var(--bubble-pop-up-background-color, var(--background-color, var(--primary-background-color))));
}
.leiste.lx-reference.popup { background: var(--myhs-lx-popup-background,var(--bubble-pop-up-main-background-color,var(--primary-background-color))); }
.popup .grund { display: none; }
.ton { display: none; position: absolute; z-index: -1; inset: 0; pointer-events: none; }
.popup .ton { display: block; }
.titel.tippbar { cursor: pointer; }
.leiste.fest { position: relative; padding: 8px; border-radius: 12px; background: var(--background-color, var(--primary-background-color, #fff)); }
.leiste.fest .grund { display: none; }
@media (min-width: 1000px) {
  .leiste:not(.fest):not(.popup) { width: calc(60% - 16px); left: calc(20% + 8px); }
  .grund::before { left: calc(-20vw - 8px); }
}
.links, .rechts { display: flex; align-items: center; }
.rechts { justify-content: flex-end; gap: calc(12 * var(--kt-e)); }
button {
  position: relative; display: flex; align-items: center; justify-content: center; flex: none; margin: 0; padding: 0;
  border: 0; background: none; color: inherit; font: inherit; cursor: pointer; outline: none;
  touch-action: manipulation; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
}
button > * { pointer-events: none; transition: transform .25s ease, opacity .25s ease; }
button:active > * { transform: scale(.94); opacity: .82; }
button:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-text-color) 60%, transparent); border-radius: 50%; }
.rund {
  width: calc(48 * var(--kt-e)); height: calc(48 * var(--kt-e)); border-radius: 50%; --mdc-icon-size: calc(22 * var(--kt-e));
  background: var(--myhs-header-button, color-mix(in srgb, var(--primary-text-color) 2.2%, transparent));
}
.rund { transition: background-color .25s ease, color .25s ease; }
.rund.an { color: var(--an); }   /* nur das Icon färben, der Button bleibt wie er ist */
.rund svg { display: block; width: 100%; height: 100%; }
/* Pop-up, das aus einem anderen geöffnet wurde: Pfeil zurück statt Kreuz (Werte setzt das MYHS Pop-up) */
.rund svg.zu { display: var(--myhs-popup-zu, block); }
.rund svg.zurueck { display: var(--myhs-popup-zurueck, none); }
.wert { height: calc(48 * var(--kt-e)); padding: 0 calc(8 * var(--kt-e)) 0 calc(13 * var(--kt-e)); }
.wert span { font-size: calc(21 * var(--kt-e)); font-weight: 400; line-height: 1; white-space: nowrap; }
.wert[hidden] { display: none; }
.titel {
  min-width: 0; margin: 0 calc(8 * var(--kt-e)); font-size: calc(24 * var(--kt-e)); font-weight: var(--myhs-header-font-weight, 700); line-height: 1.3; letter-spacing: -.3px;
  text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
/* Hauptansichten (mit Menü-Button): Titel größer, mit mehr Buchstabenabstand und Verlauf, Unterseiten und Pop-ups schlicht */
.haupt .titel {
  --kt-weit: var(--myhs-header-letter-spacing, .04em); text-transform: var(--myhs-header-text-transform, none);
  font-size: calc(var(--myhs-header-font-size, 28) * var(--kt-e)); line-height: 1.5; letter-spacing: var(--kt-weit); padding-left: var(--kt-weit);   /* gleicht den Abstand nach dem letzten Buchstaben aus */
  background: linear-gradient(100deg, var(--primary-text-color) 25%, var(--myhs-header-gradient-color, var(--custom_blue, #2196f3)));
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
}
/* Hauptansichten: MYHS-Logo statt des Namens */
.haupt .titel.logo { background: none; -webkit-text-fill-color: currentColor; padding-left: 0; line-height: 0; overflow: visible; color: var(--myhs-header-logo-color, var(--primary-text-color)); }
.titel.logo svg { display: inline-block; vertical-align: middle; width: calc(var(--myhs-header-logo-width, 76) * var(--kt-e)); height: auto; pointer-events: none; overflow: visible; }
.titel.logo > * { filter: var(--myhs-header-logo-glow, none); }   /* Schein um das Logo */
.titel.logo img { display: inline-block; vertical-align: middle; width: auto; height: auto; pointer-events: none;
  max-height: calc(var(--myhs-header-logo-size, 38) * var(--kt-e)); max-width: calc(var(--myhs-header-logo-width, 76) * var(--kt-e)); }
.titel.logo ha-icon { display: inline-flex; pointer-events: none; --mdc-icon-size: calc(var(--myhs-header-logo-size, 36) * var(--kt-e)); color: inherit; }
.leiste.linksbuendig { grid-template-columns: max-content minmax(0, 1fr) max-content; }
.linksbuendig .titel { text-align: left; }
/* Reference design: only active with the MYHS reference theme or reference_style: true. */
.titelblock { display: contents; }
.zusatz[hidden] { display: none; }
.leiste.lx-reference {
  --kt-ref-accent: var(--myhs-nav-resolved-accent,var(--myhs-header-accent,var(--myhs-navigation-accent,#8DFF70)));
  --kt-ref-button: var(--myhs-header-reference-button, transparent);
  grid-template-columns: max-content minmax(0, 1fr) max-content;
  column-gap: calc(8 * var(--kt-e));
  font-family: "MYHS Loxone Reference", "LOXONE Sans", var(--primary-font-family, sans-serif), sans-serif;
  font-synthesis: none;
  color: var(--primary-text-color);
  padding-left: var(--kt-rand, calc(16 * var(--kt-e)));
  padding-right: var(--kt-rand, calc(16 * var(--kt-e)));
  padding-bottom: calc(8 * var(--kt-e));
}
.leiste.lx-reference.fest { padding: 8px; }
.lx-reference .links { margin-left: calc(-6 * var(--kt-e)); }
.lx-reference .links:empty { display: none; }
.lx-reference.ohne-links { grid-template-columns: 0 minmax(0, 1fr) max-content; column-gap: 0; }
.lx-reference.ohne-links .links { display: block; }
.lx-reference.ohne-links .titelblock { padding-right: calc(8 * var(--kt-e)); }
.lx-reference .titelblock { display: flex; flex-direction: column; min-width: 0; justify-content: center; }
.lx-reference .titel, .lx-reference.haupt .titel {
  margin: 0; padding: 0; background: none; -webkit-text-fill-color: currentColor;
  font-size: calc(var(--myhs-header-reference-title-size, 28) * 1px);
  font-weight: 600; line-height: 36px; letter-spacing: 0; text-transform: none;
  text-align: left;
}
.lx-reference.titel-mitte .titel { text-align: center; }
.lx-reference .titel.logo { line-height: 0; }
.lx-reference .titel.logo > * { filter: none; }
.lx-reference .rechts { gap: calc(8 * var(--kt-e)); }
.lx-reference .rund { background: var(--kt-ref-button); --mdc-icon-size: calc(23 * var(--kt-e)); }
.lx-reference .links .rund { width: calc(40 * var(--kt-e)); }
.lx-reference .rechts .rund:not(.suche) { width: calc(36 * var(--kt-e)); height: calc(40 * var(--kt-e)); }
.lx-reference .rechts .rund.suche { background: var(--kt-ref-accent); color: var(--myhs-nav-resolved-ink,#000); }
.leiste:not(.lx-reference) .rechts .rund.suche { background:var(--myhs-nav-resolved-accent,var(--myhs-header-button,color-mix(in srgb,var(--primary-text-color) 2.2%,transparent)));color:var(--myhs-nav-resolved-ink,inherit); }
.leiste.haupt:not(.popup) .grund::after { content:""; position:absolute; inset:0; background:var(--myhs-appearance-header-bg,transparent); pointer-events:none; }
.leiste.haupt:not(.popup) { color:var(--myhs-appearance-header-ink,var(--primary-text-color)); }
.leiste.haupt:not(.popup):not(.lx-reference) .titel:not(.logo) { -webkit-text-fill-color:var(--myhs-appearance-header-ink,transparent); }
.leiste.haupt:not(.popup).lx-reference .titel:not(.logo) { -webkit-text-fill-color:var(--myhs-appearance-header-ink,currentColor); }
.leiste.haupt:not(.popup) .titel.logo { color:var(--myhs-appearance-header-ink,var(--myhs-header-logo-color,var(--primary-text-color))); }
.leiste.haupt:not(.popup) .rechts .rund.suche { background:var(--myhs-appearance-header-search-bg,var(--myhs-nav-resolved-accent,var(--kt-ref-accent,var(--myhs-header-button,transparent)))); color:var(--myhs-appearance-header-ink,var(--myhs-nav-resolved-ink,inherit)); }
.lx-reference .rechts .rund.suche.an { color: var(--an,var(--myhs-nav-resolved-ink,#000)); }
/* Reference detail views always return to the previous screen, including the first popup. */
.lx-reference.popup .links .rund { background:transparent; }
.lx-reference.popup .rund svg.zu { display:none; }
.lx-reference.popup .rund svg.zurueck { display:block; }
.lx-reference.popup .rechts .rund:not(.suche) {
  width:calc(48 * var(--kt-e));height:calc(48 * var(--kt-e));
  background:var(--myhs-popup-header-button,rgba(255,255,255,.05));
}
.lx-reference.popup .rechts .rund:not(.suche) svg { width:calc(48 * var(--kt-e));height:calc(48 * var(--kt-e)); }
.lx-reference .rechts .rund:not(.suche) svg { width: calc(44 * var(--kt-e)); height: calc(44 * var(--kt-e)); flex: none; }
.lx-reference .zusatz:not([hidden]) { display: flex; gap: calc(8 * var(--kt-e)); min-width: 0; overflow-x: auto; scrollbar-width: none; }
.lx-reference .zusatz .wert { height: calc(17 * var(--kt-e)); padding: 0; }
.lx-reference .zusatz .wert span { font-size: calc(14 * var(--kt-e)); font-weight: 400; line-height: 1.2; }
.lx-reference .zusatz .wert:not([style*="color:"]) { opacity: .8; }
.lx-reference .zusatz .wert:focus-visible { border-radius: 4px; }
`;

  const refFonts = () => {
    if (!document.head || document.getElementById("myhs-loxone-reference-fonts")) return;
    const style = document.createElement("style");
    style.id = "myhs-loxone-reference-fonts";
    const root = (typeof window.MYHS_LOXONE_ASSET_ROOT === "string" ? window.MYHS_LOXONE_ASSET_ROOT : "/local/myhs/loxone").replace(/\/$/, "");
    style.textContent = [400, 500, 600, 700].map((w) =>
      '@font-face{font-family:"MYHS Loxone Reference";font-style:normal;font-weight:' + w +
      ';font-display:swap;src:url("' + root + '/fonts/loxone-' + (w === 400 ? "regular" : "semibold") + '.woff") format("woff")}'
    ).join("\n");
    document.head.append(style);
  };
  const melden = (el, art, detail) => {
    const e = new Event(art, { bubbles: true, composed: true });
    e.detail = detail;
    el.dispatchEvent(e);
  };
  const gueltig = (a) => (a && a.action && a.action !== "none" ? a : null);
  const LINKS = { menu: ["menu", "Menü"], back: ["back", "Zurück"], close: ["close", "Schließen"], action: ["search", "Aktion"] };
  // Vorgegebene Icons im 48er-Kreis: [Zeichnung, Strichstärke]. Ohne custom_icons nutzbar
  const FORMEN = {
    menu: ["M14.7 16.4H33.3M14.7 24H26.7M14.7 31.6H30", 1.35],
    back: ["M27.4 15.6 19 24 27.4 32.4", 1.5],
    close: ["M16.9 16.9 31.1 31.1M31.1 16.9 16.9 31.1", 1.4],
    more: ["M16.7 24H16.71M24 24H24.01M31.3 24H31.31", 3.3],
    news: ["M17.6 31.2V16.4A2 2 0 0 1 19.6 14.4H33A2 2 0 0 1 35 16.4V31.6A2 2 0 0 1 33 33.6H15.2A2.4 2.4 0 0 1 12.8 31.2V21.4A1.4 1.4 0 0 1 14.2 20H17.6M17.6 31.2A2.4 2.4 0 0 1 15.2 33.6M21.4 18.4H31.2V23.6H21.4ZM21.4 27H31.2M21.4 30H27.6", 1.25],
    history: ["M14.9 19.8A10 10 0 1 1 14.6 27.4M14.2 14.6V20H19.6M24 18.2V24L28 26.4", 1.25],
    search: ["M22.2 13.6A8.6 8.6 0 1 1 22.2 30.8 8.6 8.6 0 1 1 22.2 13.6ZM28.4 28.4 34.3 34.3", 1.25],
  };
  // MYHS-Schriftzug in der Farbe des Textes
  const LOGO = `<svg viewBox="14.8 63.5 180.7 36.5" aria-hidden="true"><path fill="currentColor" d="M14.8 100V63.5H23.2L37.1 78.2L51.3 63.5H59.9V100H50.8V78.6L37.1 91L23.8 78.6V100ZM62.5 63.5H73.4L84.6 76.6L95.8 63.5H107.1L89.2 84.6V100H80V84.6ZM109.8 100V63.5H118.6V77.1H140.4V63.5H149.5V100H140.4V86.2H118.6V100Z"/><path fill="none" stroke="currentColor" stroke-width="8.4" d="M193.7 67.7H165.9A6.95 6.95 0 0 0 165.9 81.6H184.3A6.95 6.95 0 0 1 184.3 95.5H155.7"/></svg>`;
  const GLEICH = { "local:navigation-drawer": "menu", "local:arrow-left-2": "back", "local:delete-1": "close", "ios:ellipsis": "more", "local:search": "search" };
  const SUCHEN = (icon) => ["search", "mdi:magnify", "mdi:search-web"].includes(GLEICH[icon] || icon);
  const TEMPERATUR = "sensor.aussentemperatur_zentral";
  const farbe = (f) => (!f || f === "default" ? "var(--myhs-header-highlight, var(--custom_red, #f44336))" : /^[a-z][a-z-]*$/.test(f) ? `var(--${f}-color, ${f})` : f);
  const istAn = (st) => !!st && (["on", "open", "opening", "unlocked", "home", "playing", "triggered", "active"].includes(st.state) || Number(st.state) > 0);
  // Ohne eigene Angaben: Temperatur links, rechts Suche
  const vorgabe = (c) => [
    { entity: c.temperature || TEMPERATUR, name: "Außentemperatur", fest: true, tap_action: { action: "navigate", navigation_path: "#wetter" } },
    { icon: "search", name: "Assist", tap_action: { action: "assist", pipeline_id: c.pipeline_id || "preferred", start_listening: false } },
  ];

  /* Farbschein oben im Pop-up, je nach Kategorie. Erkannt am Titel, mit „tint“ fest wählbar */
  const TOENE = {
    yellow: "255,227,66", amber: "255,160,0", orange: "255,112,32", red: "244,67,54", pink: "233,30,99", purple: "146,107,199",
    blue: "33,150,243", cyan: "0,188,212", green: "76,175,80", light_green: "139,195,74",
  };
  const KATEGORIEN = [
    [/licht|weihnachtsbaum/i, "yellow"], [/heizung|warmwasser|intelligente regelung|temperatur/i, "orange"], [/^klima/i, "blue"],
    [/audio|sonos|klang|musik|heimkino|durchsagen/i, "cyan"], [/fernseh|senderliste|media|receiver|bundesliga/i, "blue"],
    [/rollladen|^zip|beschattung|sonnenautomatik|sturmschutz|jalousie|markise/i, "purple"], [/präsenz|anwesenheit|fahrzeuge/i, "pink"],
    [/lüftung|luftqualität/i, "light_green"], [/steckdose|energie|solar|strom|türschloss|zutritt/i, "green"], [/wecker/i, "amber"],
  ];
  const tonVon = (c) => (c.tint ? (TOENE[c.tint] ? c.tint : null) : KATEGORIEN.find(([m]) => m.test(c.title || ""))?.[1]);
  /* Maße von oben in px: so liegt derselbe Verlauf deckungsgleich im Pop-up und in der festen Kopfleiste */
  const verlauf = (ton) => {
    const f = (a) => `rgba(var(--custom_rgb_${ton}, ${TOENE[ton]}), calc(${a} * var(--myhs-tint, 1)))`;
    return `radial-gradient(ellipse 115% 150px at 0 0, ${f(.085)} 0%, ${f(.045)} 45%, ${f(.012)} 80%, ${f(0)} 100%), linear-gradient(180deg, ${f(.06)} 0px, ${f(.05)} 150px, ${f(.022)} 290px, ${f(.006)} 370px, ${f(0)} 430px)`;
  };

  class KachelTopbar extends HTMLElement {
    setConfig(config) {
      if (config.items && !Array.isArray(config.items)) throw new Error("„items“ muss eine Liste sein.");
      this._c = { button: "menu", ...config };
      this._defaultItems = !config.items;
      if (!config.items) this._c.items = this._c.button === "menu" ? vorgabe(config) : [];
      this._reference = this._referenceStyle();
      this._bauen();
    }

    _referenceStyle() {
      return !!(this._c?.reference_style ?? (getComputedStyle(this).getPropertyValue("--myhs-loxone-reference").trim() === "1"));
    }

    _syncReferenceStyle() {
      if (!this._c || !this._leiste) return;
      const reference = this._referenceStyle();
      MyhsNavigationAccent.apply(this._leiste,this,this._c,"header",reference);
      if (reference === this._reference) return;
      this._reference = reference;
      this._bauen();
      if (this.isConnected) this._platzBald();
    }

    // Theme changes may arrive through inherited CSS variables, without a new card configuration.
    _watchReferenceStyle() {
      this._themeObserver?.disconnect();
      this._themeObserver = new MutationObserver(() => {
        if (!this._themeFrame) this._themeFrame = requestAnimationFrame(() => {
          this._themeFrame = 0;
          if (this.isConnected) { this._syncReferenceStyle(); this._passt(); }
        });
      });
      for (let n = this; n; n = n.assignedSlot || n.parentNode || n.host) {
        if (n.nodeType === 1) this._themeObserver.observe(n, { attributes: true, attributeFilter: ["style", "class"] });
      }
    }

    set hass(h) {
      const alt = this._hass;
      this._hass = h;
      this._syncReferenceStyle();
      if (!this._c?.title && this._c?.entity && !this._leiste?.querySelector(".titel.logo")) {   // ohne Titel: Name des Geräts
        const t = this._leiste?.querySelector(".titel"), n = this._entName();
        if (t && n && t.textContent !== n) { t.textContent = n; this._passt(); }
      }
      if (!alt || alt.locale !== h.locale || (this._items || []).some((i) => i.entity && alt.states[i.entity] !== h.states[i.entity])) this._werte();
    }

    set preview(p) { this._preview = !!p; this._leiste?.classList.toggle("fest", this._preview); if (this.isConnected) this._hinter(); }
    get preview() { return this._preview; }

    _entName() { const e = this._c?.entity && this._hass?.states[this._c.entity]; return e ? e.attributes.friendly_name || this._c.entity : ""; }

    _bauen() {
      const c = this._c, s = this.shadowRoot || this.attachShadow({ mode: "open" });
      // Keep the legacy DOM unchanged; reference mode puts supplementary values under the title.
      const ref = this._reference;
      if (ref) refFonts();
      const mitTitel = ref ? '<div class="titelblock"><div class="titel"></div><div class="zusatz" hidden></div></div>' : '<div class="titel"></div>';
      s.innerHTML = `<style>${STIL}</style><div class="leiste"><div class="grund"></div><div class="ton"></div><div class="links"></div>${mitTitel}<div class="rechts"></div></div>`;
      const l = this._leiste = s.querySelector(".leiste"), titel = s.querySelector(".titel"), links = s.querySelector(".links"), rechts = s.querySelector(".rechts");
      const zusatz = s.querySelector(".zusatz");
      l.classList.toggle("lx-reference", ref);
      MyhsNavigationAccent.apply(l,this,c,"header",ref);
      l.classList.toggle("titel-mitte", ref && c.title_align === "center");
      l.classList.toggle("ohne-links", ref && !LINKS[c.button]);
      l.classList.toggle("fest", !!this._preview);
      this._grund?.stopp();
      this._grund = new MyhsSeitengrund(s.querySelector(".grund"));
      if (this.isConnected) this._hinter();
      if (c.top != null) l.style.setProperty("--kt-oben", `${c.top}px`);
      if (c.margin != null) l.style.setProperty("--kt-rand", `${c.margin}px`);
      const logo = c.logo ?? (!ref && c.button === "menu");   // Reference mode defaults to page title; explicit logos still work.
      titel.classList.toggle("logo", !!logo);
      if (logo) {
        titel.setAttribute("role", gueltig(c.title_action) ? "button" : "img");
        titel.setAttribute("aria-label", c.title || "MYHS");
        if (typeof logo === "string" && /^(\/|https?:)/.test(logo)) {   // eigenes Bild, z. B. /local/logo.png. Fehlt es, erscheint das MYHS-Logo
          const bild = document.createElement("img");
          bild.alt = "";
          bild.onerror = () => { titel.innerHTML = LOGO; };
          bild.src = logo;
          titel.replaceChildren(bild);
        } else if (typeof logo === "string") {       // eigenes Symbol
          const bild = document.createElement("ha-icon");
          bild.setAttribute("icon", logo);
          titel.replaceChildren(bild);
        } else titel.innerHTML = LOGO;
      } else titel.textContent = c.title || this._entName() || "";
      document.fonts?.ready.then(() => this._passt());
      l.classList.toggle("haupt", c.button === "menu");
      this._closeButton = null;
      const art = LINKS[c.button];
      if (art) {
        const b = this._knopf(c.button_icon || art[0], art[1]);
        b.classList.add("rund");
        if (c.button === "close" && !c.button_icon) {
          this._closeButton = b;
          b.firstChild.classList.add("zu");
          const pfeil = this._knopf("back", "").firstChild;
          pfeil.classList.add("zurueck");
          b.append(pfeil);
        }
        const tippen = c.button === "menu" ? () => melden(this, "hass-toggle-menu", {})
          : ["back", "close"].includes(c.button) ? () => history.back() : null;
        this._druecken(b, tippen, { tap_action: c.button_action, hold_action: c.button_hold_action });
        links.append(b);
      }
      titel.classList.toggle("tippbar", !!gueltig(c.title_action));
      // Führt der Titel zu der Ansicht, die schon offen ist, passiert nichts. So passt dasselbe Pop-up in jede Ansicht
      const hier = () => c.title_action.action === "navigate" && c.title_action.navigation_path === location.pathname;
      if (gueltig(c.title_action)) this._druecken(titel, null, { get tap_action() { return hier() ? { action: "none" } : c.title_action; } });
      this._breite?.disconnect();
      this._breite = new ResizeObserver(() => { this._popup(); this._passt(); this._platz(); });
      if (this.isConnected) this._breite.observe(l);
      l.classList.toggle("linksbuendig", c.title_align === "left");
      // No automatic outside temperature in the reference design. Explicitly configured items remain available.
      this._items = MyhsHeaderItemsWithoutBell(c.items || []).filter(i => !(ref && this._defaultItems && i.fest));
      this._teile = this._items.map((i) => {
        const b = this._knopf(i.icon, i.name || i.entity || "");
        b.classList.add(i.icon ? "rund" : "wert");
        if (SUCHEN(i.icon) || (i.icon && i.tap_action?.action === "assist")) b.classList.add("suche");
        this._druecken(b, null, { entity: i.entity, tap_action: i.tap_action || (i.entity ? { action: "more-info" } : undefined), hold_action: i.hold_action });
        (i.icon ? rechts : (zusatz || links)).append(b);   // Reference values below the title, legacy values on the left.
        return b;
      });
      this._werte();
      if (zusatz && !this._hass) zusatz.hidden = true;
      requestAnimationFrame(() => { if (this._leiste === l) this._passt(); });
    }

    _knopf(icon, name) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", name);
      const key = GLEICH[icon] || icon;
      const form = this._reference && key === "menu" ? ["M12 19H36M12 29H28", 1.6] : this._reference && key === "back" ? ["M29 12L17 24L29 36", 1.7] : FORMEN[key], NS = "http://www.w3.org/2000/svg";
      const k = form ? document.createElementNS(NS, "svg") : document.createElement(icon ? "ha-icon" : "span");
      if (form) {
        k.setAttribute("viewBox", "0 0 48 48");
        const p = document.createElementNS(NS, "path");
        for (const [n, w] of Object.entries({ d: form[0], fill: "none", stroke: "currentColor", "stroke-width": form[1], "stroke-linecap": "round", "stroke-linejoin": "round" })) p.setAttribute(n, w);
        k.append(p);
      } else if (icon) k.setAttribute("icon", icon);
      b.append(k);
      return b;
    }

    /* Tippen und Gedrückthalten (0,5 s) */
    _druecken(b, tippen, config) {
      let uhr = 0, gehalten = false, x = 0, y = 0;
      const vibrieren = (art) => { if (this._c.haptic !== false) melden(window, "haptic", art); };
      const aus = () => clearTimeout(uhr);
      b.addEventListener("pointerdown", (e) => {
        gehalten = false; x = e.clientX; y = e.clientY; aus();
        if (e.button || !gueltig(config.hold_action)) return;
        uhr = setTimeout(() => { gehalten = true; vibrieren("medium"); melden(this, "hass-action", { config, action: "hold" }); }, 500);
      });
      b.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) aus(); });
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(t, aus);
      b.addEventListener("contextmenu", (e) => { if (gueltig(config.hold_action)) e.preventDefault(); });
      b.addEventListener("click", () => {
        if (gehalten) { gehalten = false; return; }
        if (!tippen && !gueltig(config.tap_action)) return;
        vibrieren("light");
        if (tippen) return tippen();
        // App-Links (url): kurz warten, sonst wechselt iOS in die andere App, bevor die Vibration zu spüren ist
        const los = () => melden(this, "hass-action", { config, action: "tap" });
        if (config.tap_action?.action === "url") setTimeout(los, 90); else los();
      });
    }

    _werte() {
      const h = this._hass;
      if (!h || !this._teile) return;
      this._teile.forEach((b, n) => {
        const i = this._items[n], st = i.entity ? h.states[i.entity] : undefined;
        const ereignis = (GLEICH[i.icon] || i.icon) === "news";
        if (i.icon) {
          // Icon gefärbt, solange die Entität an ist. highlight: true = immer, false = nie
          const an = i.highlight === true || (i.highlight !== false && (ereignis || !!i.color || !!i.active_color) && istAn(st));
          b.style.setProperty("--an", farbe(i.color || i.active_color));
          b.classList.toggle("an", an);
          return;
        }
        b.style.color = i.active_color && st?.state === "on" ? i.active_color : "";
        if (i.fest) b.hidden = !st;   // vorgegebene Temperatur: ohne passende Entität ausblenden
        const grad = /^°/.test(st?.attributes.unit_of_measurement || "");
        const zahl = st && st.state !== "" ? Number(st.state) : NaN;
        b.firstChild.textContent = Number.isFinite(zahl) && grad
          ? `${zahl.toLocaleString(h.locale?.language || "de", { minimumFractionDigits: i.decimals || 0, maximumFractionDigits: i.decimals || 0 }).replace(/^-0$/, "0")}°`
          : grad || !st || ["unknown", "unavailable"].includes(st.state) ? "–" : h.formatEntityState ? h.formatEntityState(st) : st.state;
      });
      const zusatz = this.shadowRoot?.querySelector(".zusatz");
      if (zusatz) zusatz.hidden = !this._teile.some((b, n) => !this._items[n].icon && !b.hidden);
    }

    /* Langer Titel: Schrift etwas verkleinern statt abschneiden */
    _passt() {
      const t = this._leiste?.querySelector(".titel");
      if (!t || !t.clientWidth) return;
      t.style.fontSize = "";
      // The reference title uses the original 28px/36px typography; ellipsis on long titles.
      if (this._reference) return;
      const voll = parseFloat(getComputedStyle(t).fontSize);
      for (let k = .95; k > .68 && t.scrollWidth > t.clientWidth; k -= .05) t.style.fontSize = `${voll * k}px`;
    }

    /* In einem Bubble-Pop-up: Kopf auf die Höhe der Kopfleiste setzen und Platz darunter freihalten */
    _popup() {
      const l = this._leiste;
      if (!l || this._preview || !this.isConnected) return;
      let p = this;
      const dazwischen = [];
      while (p && !p.classList?.contains("bubble-pop-up")) { if (p !== this && p.style) dazwischen.push(p); p = p.assignedSlot || p.parentNode || p.host; }
      const innen = !!p && !p.classList.contains("editor");
      l.classList.toggle("popup", innen);
      if (this._closeButton) this._closeButton.setAttribute("aria-label", innen && this._reference ? "Zurück" : "Schließen");
      this._toenen(innen ? p : null);
      if (!innen) { this.style.height = ""; return; }
      this._ganzOben(p);
      // Bubble kapselt Karten zum Teil ein, dann wäre „fest“ nicht mehr fest
      for (const e of dazwischen) {
        const c = getComputedStyle(e);
        if (c.contain && c.contain !== "none") e.style.setProperty("contain", "none", "important");
        if (c.contentVisibility && c.contentVisibility !== "visible") e.style.setProperty("content-visibility", "visible", "important");
        if (c.transform !== "none") e.style.setProperty("transform", "none", "important");
      }
      const e = Math.min(innerWidth, 430) / 430, oben = this._c.top ?? 62 * e;
      const y = Math.min(90, Math.max(10, oben - (parseFloat(getComputedStyle(p).top) || 0)));
      l.style.setProperty("--kt-oben-popup", `${y}px`);
      const inhalt = this._reference ? Math.max(48 * e, ...[".links", ".titelblock", ".rechts"].map(sel => l.querySelector(sel)?.offsetHeight || 0)) : 48 * e;
      const abstand = this._reference && p.classList.contains("lx-popup-reference") ? 12 : 8;
      this.style.height = `${Math.max(0, y + inhalt + 12 - abstand - 18)}px`;   // 18 px Innenrand und 8 px Kartenabstand von Bubble
    }

    /* Am Handy reicht das Pop-up bis an den oberen Bildschirmrand, hinter Uhr und Dynamic Island */
    _ganzOben(p) {
      if (this._c.full_height === false || p.classList.contains("popup-mode-centered") || p.classList.contains("popup-mode-adaptive-dialog")) return;
      const n = "--custom-height-offset-mobile", w = "calc(-56px - var(--bubble-pop-up-safe-area-top, var(--safe-area-inset-top, 0px)))";
      if (p.style.getPropertyValue(n) !== w) p.style.setProperty(n, w);
      // Der kleine Strich zum Ziehen läge sonst mitten in der Statusleiste. Ziehen geht weiterhin
      const k = innerWidth < 768 && p.classList.contains("no-header") ? p.querySelector(".bubble-header-container") : null;
      if (k) {
        const zug = Math.round(54 * Math.min(innerWidth, 430) / 430 + 4);
        k.style.setProperty("opacity", "0", "important");
        k.style.setProperty("margin-bottom", `${24 - zug}px`, "important");
        k.style.setProperty("height", `${zug}px`, "important");   // Fläche zum Herunterwischen bis knapp über die runden Buttons
      }
    }

    _toenen(p) {
      const ton = p && tonVon(this._c), grund = ton && p.querySelector(".bubble-pop-up-background");
      const bild = ton ? verlauf(ton) : "", kopf = this.shadowRoot.querySelector(".ton");
      if (kopf.style.background !== bild) kopf.style.background = bild;
      if (!grund) { this._ton?.remove(); this._ton = null; return; }
      if (!this._ton) {
        this._ton = document.createElement("div");
        this._ton.className = "myhs-ton";
      }
      this._ton.style.cssText = "position:absolute;inset:0;pointer-events:none;border-radius:inherit";
      this._ton.style.background = bild;
      if (this._ton.parentNode !== grund) { grund.querySelector(".myhs-ton")?.remove(); grund.append(this._ton); }
    }

    /* Seite: die Kacheln beginnen immer erst unter der Leiste. Wie viel Platz oben frei ist, hängt vom iPhone und vom Seitenzoom ab,
       deshalb wird nachgemessen und die Ansicht nur dann nach unten gerückt, wenn es nicht reicht */
    _platz() {
      const l = this._leiste;
      if (!l || !this.isConnected || this._preview || l.classList.contains("popup")) return;
      let v = this;
      while (v && !/^hui-(sections|masonry|panel|sidebar)-view$/.test(v.localName || "")) v = v.assignedSlot || v.parentNode || v.host;
      if (!v || !l.offsetHeight) return;
      const teile = [...(v.shadowRoot?.querySelectorAll(".section") || [])].map((x) => x.getBoundingClientRect()).filter((x) => x.height > 0);
      const jetzt = parseFloat(v.style.marginTop) || 0;
      const start = (teile.length ? Math.min(...teile.map((x) => x.top)) : v.getBoundingClientRect().top) + (window.scrollY || 0) - jetzt;
      const luft = parseFloat(getComputedStyle(l).getPropertyValue("--myhs-header-space"));
      // Oben in der Ansicht liegen 20 px Leerraum (leere Zeile und Kartenabstand), die unter der Leiste verschwinden dürfen
      const fehlt = Math.max(0, Math.ceil(l.offsetHeight + (Number.isFinite(luft) ? luft : 8) - 20 - start));
      if (Math.abs(fehlt - jetzt) >= 1) v.style.marginTop = fehlt ? `${fehlt}px` : "";
    }

    /* Beim Laden ändert sich der Platz oben noch (Kopfzeile wird ausgeblendet), daher ein paar Mal nachmessen */
    _platzBald() {
      this._uhren?.forEach(clearTimeout);
      this._uhren = [0, 250, 1000, 2500].map((t) => setTimeout(() => this._platz(), t));
    }

    /* Hintergrund der Seite hinter der Leiste */
    _hinter() {
      this._popup();
      if (this._leiste?.classList.contains("popup")) { this._grund?.stopp(); return; }
      let n = this;
      while (n && n.localName !== "hui-root") n = n.assignedSlot || n.parentNode || n.host;
      if (this._preview) this._grund?.stopp(); else this._grund?.start(n?.shadowRoot);
    }

    disconnectedCallback() {
      window.removeEventListener("myhs-appearance-changed",this._appearanceChange);
      this._uhren?.forEach(clearTimeout); this._grund?.stopp(); this._breite?.disconnect(); this._ton?.remove(); this._ton = null;
      this._themeObserver?.disconnect(); cancelAnimationFrame(this._themeFrame); this._themeFrame = 0;
    }

    // In „Karte hinzufügen“: kleines Bild mit Beispieldaten
    connectedCallback() {
      this._syncReferenceStyle();
      this._appearanceChange ||= () => {this._syncReferenceStyle();this._grund?.bald();};
      window.addEventListener("myhs-appearance-changed",this._appearanceChange);
      this._watchReferenceStyle();
      this._hinter();
      this._platzBald();
      if (this._leiste) this._breite?.observe(this._leiste);
      let host = this.getRootNode()?.host;
      for (let n = 0; host && n < 4 && host.localName !== "hui-card-picker"; n++) host = host.getRootNode()?.host;
      if (host?.localName !== "hui-card-picker" || this._bild) return;
      this._bild = true;
      this.style.cssText = "display:block;width:100%;max-width:280px;zoom:.8";
      this._c = { button: "menu", title: "Zuhause", items: [{ icon: "search" }] };
      this._preview = true;
      this._reference = this._referenceStyle();
      this._bauen();
    }

    getCardSize() { return 1; }
    getGridOptions() { return { columns: 12, rows: "auto" }; }

    static getStubConfig() {
      return { title: "Favoriten" };
    }

    static getConfigElement(){const e=document.createElement("myhs-navigation-visual-editor");e.card=this;return e;}
    static getConfigForm() {
      const zahl = (min, max) => ({ number: { min, max, step: 0.5, mode: "box", unit_of_measurement: "px" } });
      const namen = {
        entity:"Entität als Titel (wenn Titel leer)",pipeline_id:"Assist-Pipeline (ID, optional)",full_height:"Popup in voller Höhe", accent_color:"Akzentfarbe (leer = Theme)",accent_icon_color:"Symbolfarbe auf Akzent (leer = automatisch)", title: "Titel", logo: "Logo statt Titel: leer = nach Theme, sonst Bild (/local/logo.png) oder Symbol (mdi:home)", title_action: "Aktion beim Tippen auf den Titel", tint: "Farbschein im Pop-up (leer = nach Titel)", title_align: "Titel ausrichten (leer = Mitte)", button: "Button links", button_icon: "Anderes Icon des Buttons", button_action: "Aktion (nur bei „Eigene Aktion“)",
        button_hold_action: "Aktion beim Gedrückthalten", items: "Eigene Inhalte (leer = Temperatur, Suche)", temperature: "Andere Außentemperatur", top: "Abstand oben", margin: "Abstand links und rechts", haptic: "Vibration" };
      return {
        schema: [
          { name: "accent_color", selector: { text: {} } },
          { name: "accent_icon_color", selector: { text: {} } },
          { name: "title", selector: { text: {} } },
          {name:"entity",selector:{entity:{}}},
          { name: "logo", selector: { text: {} } },
          { name: "title_align", selector: { select: { mode: "dropdown", options: [{ value: "left", label: "Links" }, { value: "center", label: "Mitte" }] } } },
          { name: "title_action", selector: { ui_action: { default_action: "none" } } },
          { name: "tint", selector: { select: { mode: "dropdown", options: [["none", "Aus"], ["yellow", "Gelb"], ["amber", "Amber"], ["orange", "Orange"], ["red", "Rot"], ["pink", "Pink"], ["purple", "Lila"], ["blue", "Blau"], ["cyan", "Türkis"], ["green", "Grün"], ["light_green", "Hellgrün"]].map(([value, label]) => ({ value, label })) } } },
          { name: "button", selector: { select: { mode: "dropdown", options: [
            { value: "menu", label: "Menü" }, { value: "back", label: "Zurück" }, { value: "close", label: "Schließen (Pop-up)" }, { value: "action", label: "Eigene Aktion" }, { value: "none", label: "Keiner" }] } } },
          { name: "button_icon", selector: { icon: {} } },
          { name: "button_action", selector: { ui_action: { default_action: "none" } } },
          { name: "button_hold_action", selector: { ui_action: { default_action: "none" } } },
          { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
          {name:"pipeline_id",selector:{text:{}}},
          {name:"full_height",selector:{boolean:{}}},
          { name: "items", selector: { object: { multiple: true, label_field: "entity", description_field: "icon", fields: {
            entity: { label: "Entität", selector: { entity: {} } },
            icon: { label: "Icon (leer = Wert anzeigen)", selector: { icon: {} } },
            tap_action: { label: "Aktion beim Tippen", selector: { ui_action: { default_action: "more-info" } } },
            hold_action: { label: "Aktion beim Gedrückthalten", selector: { ui_action: { default_action: "none" } } },
            color: { label: "Farbe des Icons, wenn die Entität an ist", selector: { ui_color: {} } },
            highlight: { label: "Immer gefärbt", selector: { boolean: {} } },
            active_color: { label: "Farbe, wenn die Entität an ist", selector: { text: {} } },
            decimals: { label: "Nachkommastellen", selector: { number: { min: 0, max: 2, mode: "box" } } },
            name: { label: "Name (Vorlesefunktion)", selector: { text: {} } } } } } },
          { name: "top", selector: zahl(0, 120) },
          { name: "margin", selector: zahl(0, 80) },
          { name: "haptic", selector: { boolean: {} } },
        ],
        computeLabel: (s) => namen[s.name] || s.name,
        computeHelper: s=>s.name==="accent_color"?"Zum Beispiel #03A9F4 (Home Assistant Blau), primary oder var(--primary-color). Leer = myhs-navigation-accent im Theme.":s.name==="accent_icon_color"?"Optional #FFFFFF oder #000000; bei Hex-/RGB-Akzentfarben wird der Kontrast automatisch berechnet.":undefined,
      };
    }
  }

  customElements.define(NAME, KachelTopbar);
  if (!customElements.get("myhs-header-card")) customElements.define("myhs-header-card", class extends KachelTopbar {});   // neue Bezeichnung im YAML-Code, die alte bleibt gültig
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-header-card", name: "MYHS Kopfleiste", description: "Feste Kopfleiste mit Menü, Temperatur, Titel und Buttons", preview: true });
  console.info(`%c MYHS Navigation Bar (Kopfleiste) %c ${VERSION} `, "background:#1d1d1d;color:#fff", "background:#555;color:#fff");
})();

/*
 * Vibration für die Buttons im Kopf der Bubble-Pop-ups (Mushroom-Chips): Mushroom vibriert beim
 * Schließen, Navigieren und bei Links nicht. Schalten und Aktionen meldet Home Assistant schon selbst.
 */
(() => {
  if (window.myhsChipHaptik) return;
  window.myhsChipHaptik = true;
  const SELBST = ["none", "toggle", "perform-action", "call-service"];
  window.addEventListener("action", (e) => {
    const art = e.detail?.action, weg = e.composedPath();
    if (!["tap", "hold", "double_tap"].includes(art) || !weg.some((n) => n.localName === "mushroom-chip")) return;   // Absender ist oft das Symbol im Chip
    if (!weg.some((n) => n.classList?.contains("bubble-pop-up"))) return;
    const chip = weg.find((n) => /^mushroom-.+-chip$/.test(n.localName || ""));
    const aktion = chip?.localName === "mushroom-back-chip" ? "back" : chip?._config?.[`${art}_action`]?.action;
    if (!aktion || SELBST.includes(aktion)) return;
    const h = new Event("haptic", { bubbles: true, composed: true });
    h.detail = art === "hold" ? "medium" : "light";
    window.dispatchEvent(h);
  }, true);
})();

/*
 * MYHS Pop-up – öffnet sich über die Adresse (#name) wie eine Unterseite, die Karten bleiben in derselben Ansicht.
 * Versteht die Angaben eines Pop-ups der Bubble Card (hash, cards, styles). Aufgebaut wird es erst beim Öffnen.
 */
(() => {
  if (customElements.get("myhs-popup-card")) return;
  const STIL = `
:host { position: fixed; inset: 0; z-index: 5; display: block; }
:host([hidden]) { display: none; }
.hinten { display: none; }
.bubble-pop-up {
  --ha-card-background: var(--myhs-menu-card, var(--card-background-color)); --kt-rand: var(--myhs-menu-padding, 18px);
  position: absolute; top: 0; right: 0; bottom: 0; left: 0; overflow: hidden; color: var(--primary-text-color);
  font-family: var(--ha-font-family-body, inherit); font-size: var(--ha-font-size-m, 14px); -webkit-font-smoothing: antialiased;
}
.bubble-pop-up-background {
  position: absolute; inset: 0; overflow: hidden; pointer-events: none;
  background: var(--myhs-menu-background, var(--bubble-pop-up-main-background-color, var(--primary-background-color)));
}
.bubble-pop-up-container {
  position: absolute; inset: 0; box-sizing: border-box; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
  padding: 18px var(--myhs-menu-padding, 18px) calc(40px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
  scrollbar-width: none; -webkit-overflow-scrolling: touch;
}
.bubble-pop-up-container::-webkit-scrollbar { display: none; }
/* Eigene Ebenen von Anfang an: beim Überblenden muss nichts neu gezeichnet werden */
.bubble-pop-up, .bubble-pop-up-background, .bubble-pop-up-container { will-change: opacity; }
/* 1 px höher als der Bildschirm: so scrollt nie die Seite dahinter mit */
.bubble-cards-container {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 8px; align-content: start; box-sizing: border-box;
  min-height: calc(100% + 23px + var(--safe-area-inset-bottom, 0px));
}
.card { position: relative; min-width: 0; grid-column: span var(--spalten, 12); }
.card > hui-card { display:block; min-width:0; width:100%; max-width:100%; box-sizing:border-box; }
.card:has(> [hidden]) { display: none; }
.card.hoehe > *, .card.hoehe > * > *, .card.hoehe > * > * > * { height: 100%; }
/* All existing nested cards receive the same detail palette as the reference light/climate pop-ups. */
.bubble-pop-up.lx-popup-reference {
  --myhs-loxone-reference: 1;
  --myhs-lx-popup-background: var(--myhs-popup-background, var(--bubble-pop-up-main-background-color,var(--primary-background-color,#0E0E0E)));
  --myhs-lx-popup-card-surface:var(--myhs-popup-card-surface,var(--myhs-menu-card,rgba(255,255,255,.05)));
  --myhs-menu-background:var(--myhs-lx-popup-background);
  --card-background-color:var(--myhs-lx-popup-card-surface);
  --ha-card-background:var(--myhs-lx-popup-card-surface);
  --myhs-card-flat:var(--myhs-lx-popup-card-surface);
  --ha-card-border-width:0px;--ha-card-border-radius:14px;--ha-card-box-shadow:none;
  /* Detail sizes use the same scale as the reference phone, with a desktop cap. */
  --myhs-popup-row-height:63px;--myhs-popup-row-radius:14px;--myhs-popup-action-size:var(--myhs-card-control-size,44px);--myhs-popup-two-line-height:72px;
  --myhs-popup-scene-height:clamp(112px,31vw,133px);--myhs-popup-scene-radius:20px;
  --myhs-popup-button-fill:rgba(0,0,0,.26);--myhs-popup-add-fill:rgba(255,255,255,.08);
  --myhs-popup-selected-neutral:rgba(255,255,255,.16);--myhs-popup-header-button:rgba(255,255,255,.05);
  --myhs-popup-section-text:var(--myhs-popup-heading-color-dark,#A3A3A3);
  --myhs-lx-section-title-size:var(--myhs-popup-section-title-size,14px);
  --myhs-lx-section-title-weight:var(--myhs-popup-section-title-weight,600);--myhs-lx-section-title-line-height:var(--myhs-popup-section-title-line-height,20px);
  --myhs-menu-bar:54px;--myhs-menu-bar-radius:12px;--myhs-font-weight-strong:600;
  --myhs-popup-toolbar-width:57px;--myhs-popup-toolbar-gap:7px;--myhs-popup-toolbar-font-size:18px;
  --myhs-popup-toolbar-icon-size:22px;--myhs-popup-toolbar-color-size:24px;
  --myhs-popup-slider-fill:var(--primary-text-color);--myhs-popup-slider-track:rgba(255,255,255,.12);
  --ha-card-backdrop-filter:none;
  --myhs-active-card-surface:var(--myhs-menu-card-active,var(--myhs-lx-popup-card-surface));
  --myhs-active-card-glow:0;--myhs-menu-glow:0;
  --myhs-menu-padding:var(--myhs-popup-padding,16px);
  --kt-rand:var(--myhs-menu-padding);
  --ha-font-family-body:"MYHS Loxone Reference","LOXONE Sans",var(--primary-font-family,sans-serif),sans-serif;
  --ha-font-family-heading:var(--ha-font-family-body);
  --ha-font-weight-normal:400;--ha-font-weight-medium:600;--ha-font-weight-bold:600;--ha-font-weight-heading:600;
  --grid-card-gap:12px;--ha-section-grid-row-gap:12px;--ha-section-grid-column-gap:12px;
  font-family:var(--ha-font-family-body);font-size:14px;font-synthesis:none;
}
.bubble-pop-up.lx-popup-reference.lx-popup-light {
  --myhs-lx-popup-card-surface:var(--myhs-popup-card-surface,var(--myhs-menu-card,rgba(0,0,0,.05)));
  --myhs-popup-button-fill:rgba(0,0,0,.06);--myhs-popup-add-fill:rgba(0,0,0,.07);
  --myhs-popup-selected-neutral:rgba(0,0,0,.06);--myhs-popup-header-button:rgba(0,0,0,.05);
  --myhs-popup-section-text:var(--myhs-popup-heading-color-light,#595959);--myhs-popup-slider-track:rgba(0,0,0,.13);
}
.lx-popup-reference .bubble-pop-up-background { background:var(--myhs-lx-popup-background); }
.lx-popup-reference .bubble-pop-up-container {
  padding:18px var(--myhs-menu-padding) calc(32px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));
}
.lx-popup-reference .bubble-cards-container { gap:10px 12px; --grid-card-gap:10px; }
/* Central pages use the same detail palette and controls, with a more spacious list rhythm. */
.bubble-pop-up.lx-popup-reference.myhs-central-popup {
  --myhs-popup-scene-height:clamp(112px,30vw,130px);
  --myhs-popup-scene-narrow-height:104px;
}
.lx-popup-reference.myhs-central-popup .bubble-cards-container {
  gap:var(--myhs-central-row-gap,12px);--grid-card-gap:var(--myhs-central-row-gap,12px);
}
.lx-popup-reference.myhs-central-popup .card.lx-heading {margin-top:4px;}

/* Audio screens do not scroll the surrounding popup. The player supplies its own middle pane. */
.bubble-pop-up.lx-audio-screen .bubble-pop-up-container{overflow:hidden;padding-bottom:max(6px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
.bubble-pop-up.lx-audio-screen .bubble-cards-container{display:flex;flex-direction:column;gap:8px;height:100%;min-height:0;min-width:0;align-content:stretch;overflow:hidden}
.bubble-pop-up.lx-audio-screen .bubble-cards-container>.card{flex:0 0 auto;min-width:0}
.bubble-pop-up.lx-audio-screen .bubble-cards-container>.card.lx-audio-body{flex:1 1 0;min-height:0;height:auto!important;overflow:hidden}
.bubble-pop-up.lx-audio-screen .card.lx-audio-body>hui-card{display:block;height:100%;min-height:0}
.bubble-pop-up.lx-audio-screen .card.lx-audio-body>hui-card>*{height:100%;min-height:0}

.lx-popup-reference .card.lx-heading {
  --primary-text-color:var(--myhs-popup-section-text);
  --secondary-text-color:var(--myhs-popup-section-text);
  --text-color:var(--myhs-popup-section-text);
  font-size:var(--myhs-popup-section-title-size,14px);font-weight:var(--myhs-popup-section-title-weight,600);line-height:var(--myhs-popup-section-title-line-height,20px);text-transform:uppercase;
  margin-top:8px;
}
@media (min-width: 768px) {
  .hinten { display: block; position: absolute; inset: 0; background: rgba(0, 0, 0, .55); }
  .bubble-pop-up { left: calc(50% - 280px); right: auto; width: 560px; top: 5vh; bottom: 5vh; border-radius: 24px; transform: translate(0); }
}
`;
  const KARTEN = MyhsPopups, stapel = [];   // stapel: offene Pop-ups, das letzte ist zu sehen
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  /* Beim Bearbeiten ist höchstens ein Pop-up aufgeklappt, dazu die Pop-ups, in denen es liegt (Untermenü).
     Beide Listen von außen nach innen. Bleibt nach dem Speichern offen */
  const MERKER = { offen: [], karten: [] };
  try { MERKER.offen = JSON.parse(sessionStorage.getItem("myhs-popup-offen") || "[]"); } catch (e) { /* ohne Speicher */ }
  if (!Array.isArray(MERKER.offen)) MERKER.offen = [];
  const hashVon = (h) => { let x = String(h || ""); try { x = decodeURIComponent(x); } catch (e) { /* so lassen */ } return x && x[0] !== "#" ? `#${x}` : x; };
  const huiRoot = (el) => { for (let n = el; n; n = n.assignedSlot || n.parentNode || n.host) if (n.localName === "hui-root") return n.shadowRoot; return null; };

  /* „visibility“ wie bei jeder Karte. Home Assistant prüft sie hier nicht, weil die Karte selbst immer versteckt ist */
  const erfuellt = (b, h) => {
    const liste = (x) => (x == null ? [] : [].concat(x)).map((v) => h?.states?.[v]?.state ?? String(v)), st = h?.states?.[b.entity || b.entity_id]?.state;
    switch (b.condition || (b.entity ? "state" : "")) {
      case "state": return b.state != null ? liste(b.state).includes(st) : b.state_not != null ? !liste(b.state_not).includes(st) : true;
      case "numeric_state": { const n = Number(st); return Number.isFinite(n) && (b.above == null || n > Number(liste(b.above)[0])) && (b.below == null || n < Number(liste(b.below)[0])); }
      case "and": return (b.conditions || []).every((x) => erfuellt(x, h));
      case "or": return (b.conditions || []).some((x) => erfuellt(x, h));
      case "not": return !(b.conditions || []).some((x) => erfuellt(x, h));
      case "user": return (b.users || []).includes(h?.user?.id);
      case "screen": return !b.media_query || matchMedia(b.media_query).matches;
      default: return true;
    }
  };

  /* Zwei Bilder abwarten: dann ist gezeichnet, was bis hier gebaut wurde */
  const gezeichnet = () => new Promise((fertig) => { requestAnimationFrame(() => requestAnimationFrame(fertig)); setTimeout(fertig, 250); });

  /*
   * Pop-ups aus anderen Ansichten und Dashboards: Jedes Pop-up muss nur einmal angelegt sein.
   * Reihenfolge: eigene Ansicht, übrige Ansichten dieses Dashboards, andere Dashboards.
   * Gesucht wird in der Konfiguration, die Home Assistant ohnehin geladen hat.
   */
  const istPopup = (c) => c?.type === "custom:myhs-popup-card";
  const VERZEICHNIS = new WeakMap(), GAESTE = new WeakMap(), bretter = new Map();
  const verzeichnis = (config) => {
    let v = VERZEICHNIS.get(config);
    if (v) return v;
    v = new Map();
    const lesen = (o, ansicht, eltern) => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { for (const x of o) lesen(x, ansicht, eltern); return; }
      let innen = eltern;
      if (typeof o.hash === "string" && typeof o.type === "string") {
        const h = hashVon(o.hash);
        if (!v.has(h)) v.set(h, []);
        v.get(h).push({ c: o, ansicht, eltern, eigen: istPopup(o) });
        if (istPopup(o)) innen = o;
      }
      for (const k in o) if (o[k] && typeof o[k] === "object") lesen(o[k], ansicht, innen);
    };
    (config.views || []).forEach((a, i) => lesen(a, i, null));
    VERZEICHNIS.set(config, v);
    return v;
  };

  const haupt = () => document.querySelector("home-assistant");
  const huiRootJetzt = () => {
    let n = haupt();
    for (const s of ["home-assistant-main", "ha-panel-lovelace", "hui-root"]) n = n?.shadowRoot?.querySelector(s);
    return n || null;
  };

  /* Bekommt jede Änderung von Home Assistant und reicht sie an die offenen Pop-ups aus anderen Ansichten weiter */
  const BOTE = { set hass(h) {
    if (!h) return;
    for (const k of stapel) if (k._gast) k.hass = h;
  } };
  let gemeldet = false, warten = 0, versuche = 0;
  const anmelden = () => {
    const ha = haupt();
    if (gemeldet || !ha?.provideHass) return;
    gemeldet = true;
    ha.provideHass(BOTE);
  };
  /* Dashboard noch nicht geladen, z. B. direkt nach dem Start: gleich noch einmal, höchstens 15 Sekunden */
  const spaeter = () => {
    clearTimeout(warten);
    if (versuche++ < 100) warten = setTimeout(() => abgleich(true), 150);
    return undefined;
  };

  /* Andere Dashboards werden erst geladen, wenn die Adresse im eigenen nicht vorkommt */
  let geaendert = null;
  const fremde = (h, eigenes) => {
    geaendert ||= h.connection?.subscribeEvents?.(() => bretter.clear(), "lovelace_updated")?.catch?.(() => {}) || true;
    return Object.values(h.panels || {}).filter((p) => p.component_name === "lovelace" && p.url_path !== eigenes && (!p.require_admin || h.user?.is_admin)).map((p) => {
      let b = bretter.get(p.url_path);
      if (!b) {
        b = { fertig: false, config: null };
        bretter.set(p.url_path, b);
        h.callWS({ type: "lovelace/config", url_path: p.url_path === "lovelace" ? null : p.url_path, force: false })
          .then((c) => { b.config = c; }, () => { /* kein eigenes Dashboard angelegt */ })
          .then(() => { b.fertig = true; abgleich(); });
      }
      return b;
    });
  };

  /* Pop-up aus einer anderen Ansicht. null = gibt es nicht, undefined = wird noch geladen */
  const gast = (hash) => {
    anmelden();
    const root = huiRootJetzt(), h = haupt()?.hass, config = root?.lovelace?.config;
    if (!location.pathname || !h) return spaeter();
    if (!root) return h.panels?.[location.pathname.split("/")[1]]?.component_name === "lovelace" ? spaeter() : null;
    if (!config) return spaeter();
    const [, brett, pfad] = location.pathname.split("/");
    if (root.panel?.url_path && root.panel.url_path !== brett) return spaeter();
    versuche = 0;
    if (root.lovelace.editMode) return null;
    const ansichten = config.views || [], name = (() => { try { return decodeURIComponent(pfad || ""); } catch (e) { return pfad; } })();
    let da = ansichten.findIndex((a) => a.path && a.path === name);
    if (da < 0) da = Number(name) || 0;
    const treffer = verzeichnis(config).get(hash) || [];
    // Liegt es in der sichtbaren Ansicht, öffnet es sich selbst, auch ein Pop-up der Bubble Card
    if (treffer.some((x) => x.ansicht === da && !x.eltern)) return null;
    const passend = (liste) => liste.filter((x) => x.eigen && (x.c.visibility || []).every((b) => erfuellt(b, h)));
    const offen = stapel.map((k) => k._c), hier = passend(treffer);
    let t = hier.find((x) => offen.includes(x.eltern)) || hier.find((x) => x.ansicht === da) || hier[0];
    if (!t && !treffer.some((x) => x.eigen)) {
      const andere = fremde(h, brett);
      for (const b of andere) if (!t && b.config) t = passend(verzeichnis(b.config).get(hash) || [])[0];
      if (!t && andere.some((b) => !b.fertig)) return undefined;
    }
    if (!t) return null;
    let k = GAESTE.get(t.c);
    if (!k) {
      k = document.createElement("myhs-popup-card");
      k._gast = true;
      k.setConfig(t.c);
      GAESTE.set(t.c, k);
    }
    if (k._root !== root.shadowRoot) { k._abbauen(); k._root = root.shadowRoot; }
    k.hass = h;
    return k;
  };

  /* Adresse und sichtbares Pop-up abgleichen */
  const abgleich = (sofort) => {
    const h = hashVon(location.hash), oben = stapel[stapel.length - 1];
    clearTimeout(warten);
    if (oben?._gast && oben._hash === h && oben._flaeche?.isConnected && !oben._flaeche.hidden) return;   // schon zu sehen
    const ziel = h.length > 1 ? [...KARTEN].reverse().find((k) => k.passt()) || gast(h) : null;
    if (ziel === undefined) return;
    if (ziel === oben || (!ziel && !oben)) return;
    if (!ziel) {
      for (const k of stapel.splice(0)) k === oben ? k._schliessen(sofort) : k._weg();
      return;
    }
    const i = stapel.indexOf(ziel);
    if (i >= 0) {                      // zurück zum Pop-up davor
      for (const k of stapel.splice(i + 1)) k === oben ? k._schliessen(sofort) : k._weg();
      ziel._zeigen();
      return;
    }
    stapel.push(ziel);
    ziel._oeffnen(sofort, oben);
  };
  // Zurückwischen am iPhone: iOS hat den Übergang dann schon selbst gezeigt, ein zweiter würde aufblitzen.
  // Nicht jede iOS-Version meldet das. Dort gilt: Was keine Schaltfläche ausgelöst hat, war die Geste.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent + navigator.platform) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let getippt = -1e9, gewischt = -1e9;
  for (const n of ["back", "forward", "go"]) {
    const echt = history[n];
    history[n] = function (...a) { getippt = performance.now(); return echt.apply(history, a); };
  }
  const wischen = () => performance.now() - gewischt < 400;
  // Zuerst merken (capture), damit auch die Meldungen von Home Assistant direkt danach Bescheid wissen
  window.addEventListener("popstate", (e) => {
    if (e.hasUAVisualTransition === true || (IOS && e.isTrusted && performance.now() - getippt > 1000)) gewischt = performance.now();
    getippt = -1e9;
  }, true);
  for (const t of ["popstate", "location-changed", "hashchange"]) window.addEventListener(t, () => { versuche = 0; abgleich(wischen()); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stapel.length && !e.defaultPrevented && !e.composedPath().some((n) => /dialog/.test(n.localName || ""))) history.back();
  });

  class MyhsPopup extends HTMLElement {
    connectedWhileHidden = true;       // Home Assistant soll die Karte trotz „hidden“ eingehängt lassen

    setConfig(c) {
      if (!c.hash) throw new Error("Bitte „hash“ angeben, z. B. #licht");
      if (c.cards && !Array.isArray(c.cards)) throw new Error("„cards“ muss eine Liste sein.");
      this._c = c;
      this._hash = hashVon(c.hash);
      if (this._flaeche) { const offen = stapel.includes(this); this._abbauen(); if (offen) this._zeigen(); }
      this._platzhalter();
    }

    set hass(h) {
      const erstes = !this._hass;
      this._hass = h;
      if (erstes && this.isConnected) abgleich(true);
      if (this._sektion) { this._sektionAktuell(); this._sektion.hass = h; }
      if (this._flaeche && !this._flaeche.hidden && stapel.includes(this)) {
        this._syncPopupReference();
        this._teile?.forEach((t) => { t.hass = h; });
      }
    }
    get hass() { return this._hass; }
    passt() { return this._hash === hashVon(location.hash) && !!this._hass && !this._preview && this._sichtbar(); }
    _sichtbar() { return (this._c.visibility || []).every((b) => erfuellt(b, this._hass)); }
    set preview(p) { this._preview = !!p; this._platzhalter(); if (p && stapel.includes(this)) { stapel.splice(stapel.indexOf(this), 1); this._weg(); } }
    get preview() { return this._preview; }

    connectedCallback() {
      clearTimeout(this._uhr);
      this._root = huiRoot(this);
      KARTEN.delete(this);
      if (!this._imPopup()) KARTEN.add(this);      // Untermenüs öffnet „gast“, unabhängig vom Pop-up darüber
      this._platzhalter();
      abgleich(true);
    }

    disconnectedCallback() {
      KARTEN.delete(this);
      // Kurz warten: Home Assistant hängt Karten beim Aufbau manchmal nur um
      this._uhr = setTimeout(() => {
        const i = stapel.indexOf(this);
        if (i >= 0) stapel.splice(i, 1);
        this._abbauen();
      }, 50);
    }

    _imPopup() { for (let n = this.parentNode; n; n = n.parentNode || n.host) if (n.localName === "myhs-popup-flaeche") return true; return false; }

    /* Pop-ups, in denen dieses beim Bearbeiten liegt, von außen nach innen */
    _darueber() { const l = []; for (let n = this.parentNode; n; n = n.assignedSlot || n.parentNode || n.host) if (n instanceof MyhsPopup) l.unshift(n); return l; }

    /* Beim Bearbeiten: Inhalt wie ein Abschnitt, sonst belegt die Karte keinen Platz */
    _platzhalter() {
      const zeigen = !!this._preview, vorher = this.hidden;
      this.hidden = !zeigen;
      this.style.display = zeigen ? "block" : "none";
      if (!zeigen || !this._c) { this._abschnittWeg(); this.replaceChildren(); }
      else if (this.isConnected) this._abschnitt();
      if (vorher !== this.hidden && this.isConnected) this.dispatchEvent(new Event("card-visibility-changed", { bubbles: true, cancelable: true }));
    }

    _rahmen() { for (let n = this.parentNode; n; n = n.assignedSlot || n.parentNode || n.host) { if (n.localName === "hui-card-edit-mode") return n; if (n.localName === "hui-view") return null; } return null; }

    _abschnittWeg() {
      this._sektion = this._rahmenEl = this._inhalt = null;
      const i = MERKER.karten.indexOf(this);
      if (i >= 0) MERKER.karten.length = i;
    }

    _abschnitt() {
      const c = this._c, karten = c.cards || [], kopf = karten.find((x) => /header-card|topbar/.test(x?.type || ""));
      const q = this._rahmenEl = this._rahmen(), neu = (art, stil, text) => { const e = document.createElement(art); e.style.cssText = stil; if (text) e.textContent = text; return e; };
      const box = neu("div", "border-radius:var(--ha-card-border-radius,16px);box-sizing:border-box;border:1px dashed var(--divider-color,#555);background:var(--bubble-pop-up-main-background-color,var(--primary-background-color));--ha-card-background:var(--myhs-menu-card,var(--card-background-color));color:var(--primary-text-color)");
      const titel = neu("div", "display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 48px 0 14px;font-size:14px;cursor:pointer;user-select:none;-webkit-user-select:none");
      this._pfeil = neu("span", "flex:none;width:7px;height:7px;margin:0 6px 0 2px;border:solid currentColor;border-width:0 1.5px 1.5px 0;opacity:.7;transition:transform .2s ease");
      titel.append(this._pfeil, neu("span", "font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", kopf?.title || c.name || this._hash),
        neu("span", "opacity:.6;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", `${this._darueber().length ? "Untermenü " : ""}${this._hash} · ${karten.length} Karten`));
      this._inhalt = neu("div", "display:none;padding:0 12px 12px;box-sizing:border-box");
      box.append(titel, this._inhalt);
      this._sektion = null;
      this.replaceChildren(box);
      this._drehen(false);
      if (!q || !customElements.get("hui-section")) { this._pfeil.style.display = "none"; titel.style.cursor = "default"; return; }     // z. B. Vorschau im Karten-Dialog
      this._freigeben(q);
      titel.setAttribute("role", "button");
      titel.tabIndex = 0;
      const umschalten = () => {
        const oben = this.getBoundingClientRect().top, auf = !this._sektion;
        const bleiben = this._darueber();
        if (auf) MERKER.karten.find((k, i) => k !== bleiben[i] && k !== this)?._zuklappen();
        auf ? this._aufklappen() : this._zuklappen();
        try { sessionStorage.setItem("myhs-popup-offen", JSON.stringify(MERKER.offen)); } catch (e) { /* egal */ }
        window.scrollBy(0, this.getBoundingClientRect().top - oben);      // die angetippte Zeile bleibt unter dem Finger
      };
      titel.addEventListener("click", umschalten);
      titel.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); umschalten(); } });
      for (const t of ["pointerdown", "touchstart", "dragstart"]) this._inhalt.addEventListener(t, () => this._sektionAktuell(), { capture: true, passive: true });
      const tiefe = this._darueber().length, schon = MERKER.karten[tiefe];
      if (MERKER.offen[tiefe] === this._hash && !(schon?.isConnected && schon !== this)) this._aufklappen();     // nach dem Speichern sofort, damit nichts springt
    }

    _drehen(auf) { this._pfeil.style.transform = auf ? "translateY(-2px) rotate(45deg)" : "rotate(-45deg)"; }

    _aufklappen() {
      const h = this._sektion = document.createElement("hui-section"), q = this._rahmenEl;
      h.style.display = "block";
      h.hass = this._hass;
      h.preview = true;
      this._sektionAktuell();
      h.config = { type: "grid", cards: this._c.cards || [] };
      this._inhalt.replaceChildren(h);
      this._inhalt.style.display = "block";
      this._drehen(true);
      const oben = this._darueber(), tiefer = MERKER.offen[oben.length] === this._hash ? MERKER.offen.slice(oben.length + 1) : [];
      MERKER.karten = [...oben, this];
      MERKER.offen = [...oben.map((k) => k._hash), this._hash, ...tiefer];     // tiefer: nach dem Speichern klappt auch das Untermenü wieder auf
      if (!this._neuePfade(q)) this._nurHier(h);
    }

    _zuklappen() {
      this._sektion = null;
      this._inhalt?.replaceChildren();
      if (this._inhalt) { this._inhalt.style.display = "none"; this._drehen(false); }
      const i = MERKER.karten.indexOf(this);
      if (i >= 0) { MERKER.karten.length = i; MERKER.offen.length = Math.min(i, MERKER.offen.length); }
    }

    /* Seit Home Assistant 2026.11 sind Pfade Listen wie ["views", 0, "sections", 1, "cards", 2] und beliebig tief */
    _neuePfade(q) { return typeof q.path?.[0] === "string"; }

    /* Immer den aktuellen Stand des Dashboards nutzen, nie einen alten überschreiben */
    _sektionAktuell() {
      const h = this._sektion, q = this._rahmenEl;
      if (!h || !q) return;
      const neu = this._neuePfade(q);
      if (neu) {
        if (JSON.stringify(h.path) !== JSON.stringify(q.path)) h.path = [...q.path];
      } else { h.index = 0; h.viewIndex = 0; }
      if (this._echt === q.lovelace && h.lovelace) return;
      this._echt = q.lovelace;
      if (neu) { h.lovelace = q.lovelace; return; }
      // Ältere Versionen kennen nur Ansicht/Abschnitt/Karte: kleines Dashboard nur mit diesen Karten vorspiegeln
      const l = q.lovelace;
      h.lovelace = { ...l, editMode: true, config: { views: [{ title: "Pop-up", sections: [{ type: "grid", cards: this._c.cards || [] }] }] },
        saveConfig: async (n) => {
          const karten = n.views[0].sections[0].cards || [], [v, a, k] = q.path, c = q.lovelace.config, ansicht = { ...c.views[v] };
          const setzen = (liste, i) => liste.map((x, m) => (m === i ? { ...x, cards: karten } : x));
          if (k === undefined) ansicht.cards = setzen(ansicht.cards, a);
          else ansicht.sections = ansicht.sections.map((x, m) => (m === a ? { ...x, cards: setzen(x.cards, k) } : x));
          await q.lovelace.saveConfig({ ...c, views: c.views.map((x, m) => (m === v ? ansicht : x)) });
        } };
    }

    /* Ältere Versionen: Ziehen nur innerhalb des Pop-ups, sonst würden Kartenplätze verwechselt */
    async _nurHier(h) {
      for (let n = 0; n < 40; n++) {
        const s = h.querySelector("hui-grid-section")?.shadowRoot?.querySelector("ha-sortable");
        if (s) { s.options = { ...s.options, group: `myhs${this._hash}` }; s.group = `myhs${this._hash}`; return; }
        await new Promise((f) => setTimeout(f, 50));
      }
    }

    /* Home Assistant sperrt den Inhalt einer Karte beim Bearbeiten. Hier bleibt nur das Menü ⋮ oben rechts für das Pop-up selbst */
    async _freigeben(q) {
      await q.updateComplete;
      const s = q.shadowRoot;
      if (!s || !this.isConnected) return;
      s.querySelector(".card-wrapper")?.removeAttribute("inert");
      if (!s.querySelector("style.myhs")) {
        const st = document.createElement("style");
        st.className = "myhs";
st.textContent = ".card-overlay { inset: 0 0 auto auto !important; width: 44px !important; height: 44px !important; opacity: 1 !important; pointer-events: auto !important; } .card-overlay .control { display: none !important; } .card-overlay .more ha-icon-button { top: 6px !important; right: 6px !important; inset-inline-end: 6px !important; background: none !important; }";
        s.append(st);
      }
    }

    _syncPopupReference() {
      if (!this._blatt || !this._flaeche) return;
      const theme = getComputedStyle(this.isConnected ? this : this._flaeche);
      const ref = !!(this._c.reference_style ?? (theme.getPropertyValue("--myhs-loxone-reference").trim() === "1"));
      const light = theme.getPropertyValue("--myhs-loxone-light").trim() === "1";
      const central = ref && (this._c.popup_layout === "central" || (this._c.popup_layout !== "standard" && /zentral$/i.test(String(this._c.hash||""))));
      this._blatt.classList.toggle("myhs-central-popup", central);
      this._flaeche.setAttribute("data-myhs-popup-layout",central ? "central" : "standard");
      this._blatt.classList.toggle("lx-popup-reference", ref);
      this._blatt.classList.toggle("lx-popup-light", ref && light);
      if (this._blatt.style.getPropertyValue("--myhs-loxone-reference") !== (ref ? "1" : "0")) this._blatt.style.setProperty("--myhs-loxone-reference", ref ? "1" : "0");
      // A guest or view-local theme may not be inherited by the overlay sibling. Transfer the reference flag.
      const wert = ref ? (light ? "1" : "0") : "";
      if (this._blatt.style.getPropertyValue("--myhs-loxone-light") !== wert) {
        if (wert) this._blatt.style.setProperty("--myhs-loxone-light", wert);
        else this._blatt.style.removeProperty("--myhs-loxone-light");
      }
    }

    _aufbauen() {
      const f = this._flaeche = document.createElement("myhs-popup-flaeche"), s = f.attachShadow({ mode: "open" });
      s.innerHTML = `<style>${STIL}</style><div class="hinten"></div><div id="root" class="bubble-pop-up no-header"><div class="bubble-pop-up-background"></div><div class="bubble-pop-up-container"><div class="bubble-cards-container bubble-cards-grid-container"></div></div></div>`;
      if (typeof this._c.styles === "string" && !/\$\{/.test(this._c.styles)) { const st = document.createElement("style"); st.textContent = this._c.styles; s.append(st); }
      s.querySelector(".hinten").addEventListener("click", () => history.back());
      this._blatt = s.querySelector("#root");
      this._blatt.classList.toggle("lx-audio-screen", (this._c.cards||[]).some(c=>c.type==="custom:myhs-audio-player-card"));
      this._rolle = s.querySelector(".bubble-pop-up-container");
      (this._root || document.body).append(f);
      this._syncPopupReference();
    }

    _fuellen() {
      if (!this._flaeche || this._teile) return;
      const g = this._flaeche.shadowRoot.querySelector(".bubble-cards-container");
      this._teile = (this._c.cards || []).filter((c) => !istPopup(c)).map((c) => {
        const w = document.createElement("div"), k = document.createElement("hui-card");
        w.className = "card";
        w.classList.toggle("lx-heading", c.type === "heading");
        w.classList.toggle("lx-audio-body", c.type === "custom:myhs-audio-player-card");
        const masse = () => {
          let o = {};
          try { o = k.getGridOptions?.() || {}; } catch (e) { /* Karte noch nicht geladen */ }
          o = { ...o, ...c.grid_options };
          const n = c.type === "custom:myhs-header-card" || o.columns === "full" ? 12 : Math.min(12, Math.max(1, Number(o.columns) || 12)), z = Number(o.rows);
          w.style.setProperty("--spalten", n);
          w.classList.toggle("hoehe", z > 0);
          w.style.height = z > 0 ? `${z * 64 - 8}px` : "";
        };
        k.hass = this._hass;
        k.layout = "grid";
        k.preview = false;
        k.config = c;
        k.addEventListener("card-updated", masse);
        k.load?.();
        masse();
        w.append(k);
        g.append(w);
        requestAnimationFrame(masse);
        return k;
      });
    }

    _abbauen() {
      this._nr = (this._nr || 0) + 1;
      this._laeufe?.forEach((l) => l.cancel());
      this._flaeche?.remove();
      this._flaeche = this._teile = null;
    }

    _zeigen(nurHuelle) {
      clearTimeout(this._muell);
      if (!this._flaeche) this._aufbauen();
      else {
        this._syncPopupReference();
        this._nr = (this._nr || 0) + 1;
        this._laeufe?.forEach((l) => l.cancel());
        this._laeufe = [];
        this._blatt.style.opacity = this._flaeche.shadowRoot.querySelector(".hinten").style.opacity = nurHuelle ? "0.001" : "";
        this._flaeche.style.pointerEvents = "";
        this._flaeche.hidden = false;
        this._teile?.forEach((t) => { t.hass = this._hass; });
      }
      if (!nurHuelle) this._fuellen();
    }

    _weg() {
      if (!this._flaeche) return;
      this._flaeche.hidden = true;                             // erst verstecken, dann zurücksetzen
      this._laeufe?.forEach((l) => l.cancel());
      this._laeufe = [];
      clearTimeout(this._muell);
      this._muell = setTimeout(() => this._abbauen(), 120000);   // zwei Minuten bereithalten, danach Speicher freigeben
    }

    /* Alle Bewegungen laufen auf dem Grafikprozessor (nur Deckkraft und Verschiebung) */
    _lauf(el, bilder, dauer, kurve) {
      const l = el.animate(bilder, { duration: dauer, easing: kurve, fill: "both" });
      this._laeufe.push(l);
      return new Promise((fertig) => { l.onfinish = fertig; });
    }

    async _oeffnen(sofort, davor) {
      const art = this._c.effect || "fade", ohne = sofort || art === "none" || !this.animate;
      this._zeigen(!ohne);
      const nr = this._nr = (this._nr || 0) + 1, gilt = () => nr === this._nr && !!this._flaeche;
      this._laeufe?.forEach((l) => l.cancel());
      this._laeufe = [];
      this._flaeche.parentNode.append(this._flaeche);     // zuletzt geöffnet = oben
      this._rolle.scrollTop = 0;
      // Aus einem anderen Pop-up geöffnet: Der Knopf oben links führt dorthin zurück und zeigt deshalb einen Pfeil
      this._blatt.style.setProperty("--myhs-popup-zu", davor ? "none" : "block");
      this._blatt.style.setProperty("--myhs-popup-zurueck", davor ? "block" : "none");
      const fertig = () => { if (davor && stapel[stapel.length - 1] !== davor) davor._weg(); };
      if (ohne) { fertig(); return; }
      // Erst unsichtbar fertig bauen, dann das ganze Pop-up in einem Zug über die Seite blenden. Nichts bewegt oder verschiebt sich dabei
      const hinten = this._flaeche.shadowRoot.querySelector(".hinten"), breit = innerWidth >= 768;
      this._blatt.style.opacity = hinten.style.opacity = "0.001";
      this._fuellen();
      await this._bereit();
      if (!gilt()) return;
      const weg = art === "page" && !ruhig.matches ? "translateX(56px)" : null, kurve = "cubic-bezier(.4,0,.2,1)";
      const alle = weg ? [this._lauf(this._blatt, [{ opacity: 0, transform: weg }, { opacity: 1, transform: "translate(0)" }], 340, kurve)]
        // Der Grund deckt die Seite zügig ab, der Inhalt kommt langsamer und weicher nach
        : [this._lauf(this._blatt.querySelector(".bubble-pop-up-background"), [{ opacity: 0 }, { opacity: 1 }], 280, "cubic-bezier(.3,0,.3,1)"),
          this._lauf(this._rolle, [{ opacity: 0 }, { opacity: 1 }], 520, kurve)];
      if (breit) this._lauf(hinten, [{ opacity: 0 }, { opacity: 1 }], 340, kurve);
      this._blatt.style.opacity = hinten.style.opacity = "";
      await Promise.all(alle);
      if (gilt()) { this._laeufe.forEach((l) => l.cancel()); this._laeufe = []; fertig(); }
    }

    /* Warten, bis die Karten gezeichnet sind und ihre Höhe steht, höchstens 200 ms */
    async _bereit() {
      const g = this._flaeche.shadowRoot.querySelector(".bubble-cards-container"), ende = performance.now() + 200;
      const lage = () => [...g.children].map((k) => Math.round(k.offsetTop)).join();
      await gezeichnet();
      let vor = "";
      while (this._flaeche && performance.now() < ende) {
        const jetzt = lage();
        if (jetzt === vor) return;
        vor = jetzt;
        await new Promise((f) => { requestAnimationFrame(f); setTimeout(f, 60); });
      }
    }

    async _schliessen(sofort) {
      if (!this._flaeche) return;
      const art = this._c.effect || "fade", nr = this._nr = (this._nr || 0) + 1, gilt = () => nr === this._nr && !!this._flaeche;
      const hinten = this._flaeche.shadowRoot.querySelector(".hinten");
      this._flaeche.style.pointerEvents = "none";              // die Seite darunter ist sofort wieder bedienbar
      if (sofort || art === "none" || !this.animate) { this._weg(); return; }
      this._laeufe = this._laeufe || [];
      const weg = art === "page" && !ruhig.matches ? "translateX(56px)" : null, kurve = "cubic-bezier(.45,.05,.35,1)", dauer = 380;
      // Von der gerade sichtbaren Deckkraft aus, falls das Einblenden noch läuft
      const da = Number(getComputedStyle(this._blatt).opacity);
      if (innerWidth >= 768) this._lauf(hinten, [{ opacity: 1 }, { opacity: 0 }], dauer, kurve);
      const lauf = this._lauf(this._blatt, weg ? [{ opacity: da, transform: "translate(0)" }, { opacity: 0, transform: weg }] : [{ opacity: da }, { opacity: 0 }], dauer, kurve);
      // Der Endzustand steht schon jetzt fest: auch wenn die Bewegung endet, kann nichts mehr aufblitzen
      this._blatt.style.opacity = hinten.style.opacity = "0";
      await lauf;
      await gezeichnet();
      if (gilt() && stapel[stapel.length - 1] !== this) this._weg();
    }

    getCardSize() { return 0; }
    getGridOptions() { return { columns: 12, rows: "auto" }; }
    static getStubConfig() { return { hash: "#neu", cards: [{ type: "custom:myhs-header-card", title: "Neu", button: "close" }] }; }
    static getConfigElement() { return document.createElement("myhs-popup-editor"); }
  }

  /* Editor: Adresse und Effekt */
  class MyhsPopupEditor extends HTMLElement {
    setConfig(c) { this._c = c; this._bauen(); }
    set hass(h) { this._hass = h; this._bauen(); }
    connectedCallback() { this._bauen(); }
    _melden(c) { this._c = c; this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config: c } })); }
    _bauen() {
      if (!this._c || !this._hass || !this.isConnected) return;
      if (!this._form) {
        this._form = document.createElement("ha-form");
        this._form.computeLabel = (s) => ({ hash: "Adresse, z. B. #licht", effect: "Effekt beim Öffnen", popup_layout:"Layout",styles:"Eigene CSS-Stile" })[s.name] || s.name;
        this._form.schema = [{ name: "hash", required: true, selector: { text: {} } },
          { name: "effect", selector: { select: { mode: "dropdown", options: [{ value: "fade", label: "Einblenden" }, { value: "page", label: "Wie eine Unterseite" }, { value: "none", label: "Ohne" }] } } },
          {name:"popup_layout",selector:{select:{options:[{value:"auto",label:"Automatisch"},{value:"standard",label:"Standard"},{value:"central",label:"Zentral-Liste"}]}}},
          {name:"styles",selector:{text:{multiline:true}}}];
        this._form.addEventListener("value-changed", (e) => { e.stopPropagation(); const input=e.detail.value,v={...this._c};
          for(const k of ["hash","effect","popup_layout","styles"]){if(input[k]===undefined||input[k]===""||input[k]===null)delete v[k];else v[k]=input[k];}
          if(v.effect==="fade")delete v.effect;if(v.popup_layout==="auto")delete v.popup_layout;
          this._melden(v);this._bauen(); });
        this.append(this._form);
        const hinweis = document.createElement("p");
        hinweis.style.cssText = "margin:16px 0 0;font-size:14px;opacity:.7";
        hinweis.textContent = "Die Karten bearbeitest du direkt auf der Seite: im Bearbeiten-Modus das Pop-up antippen, dann klappt sein Inhalt wie ein Abschnitt auf.";
        this.append(hinweis);
      }
      this._form.hass = this._hass;
      this._form.data = { hash: this._c.hash, effect: this._c.effect || "fade",popup_layout:this._c.popup_layout||"auto",styles:this._c.styles };
    }
  }

  customElements.define("myhs-popup-editor", MyhsPopupEditor);
  customElements.define("myhs-popup-card", MyhsPopup);
  abgleich(true);      // auch in Ansichten ohne eigenes Pop-up, z. B. nach dem Start mit #name in der Adresse
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-popup-card", name: "MYHS Pop-up", description: "Pop-up über die Adresse (#name), öffnet sich wie eine Unterseite" });
})();
