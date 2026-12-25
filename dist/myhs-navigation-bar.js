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
var MyhsSeitengrund = class {
  constructor(feld) {
    this.feld = feld;
    this.bild = document.createElement("i");
    feld.append(this.bild);
    this.bald = () => { this.uhr ||= requestAnimationFrame(() => { this.uhr = 0; this.zeichnen(); }); };
    this.rollen = () => { if (this.mit) this.bald(); };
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
    this.uhr = 0;
    this.q = null;
  }

  zeichnen() {
    const q = this.q;
    if (!q?.isConnected) return;
    const c = getComputedStyle(q), b = this.bild.style, f = this.feld.getBoundingClientRect();
    if (!f.width) return;
    // Steht der Hintergrund fest, oder rollt er mit der Seite mit?
    const fest = /fixed/.test(c.backgroundAttachment) && c.position !== "fixed";
    this.mit = c.position !== "fixed" && !fest;
    const g = fest ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : q.getBoundingClientRect();
    if (!g.width || !g.height) return;
    for (const k of ["backgroundImage", "backgroundColor", "backgroundSize", "backgroundPosition", "backgroundRepeat", "backgroundBlendMode", "opacity", "filter"]) if (b[k] !== c[k]) b[k] = c[k];
    b.width = `${g.width}px`;
    b.height = `${g.height}px`;
    b.left = `${g.left - f.left}px`;
    b.top = `${g.top - f.top}px`;
    this.feld.classList.add("echt");
  }
};

(() => {
  const NAME = "kachel-navbar", VERSION = "1.7.0";
  if (customElements.get(NAME)) return;

  /* ---------- Icons ---------- */
  const L = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
  const S = L.replace('linecap="round"', 'linecap="butt"'); // gerade Linienenden
  const ACHT = "M7.36 .875H16.64L23.125 7.36V16.64L16.64 23.125H7.36L.875 16.64V7.36Z";
  const PLUS = `<path ${L} d="M18.45 13.75V23.1M13.75 18.45H23.1"/>`;
  const FLUEGEL = `<path ${L} d="M19.7 2.65Q21.4 2.9 21.4 4.8V19.2Q21.4 21.1 19.7 21.45"/>`;
  const TUER = "M5.9 2.55L14.2 1.2Q16.2 .95 16.2 3V21Q16.2 23.05 14.2 22.8L5.9 21.5Q4.3 21.2 4.3 19.5V4.5Q4.3 2.85 5.9 2.55Z";
  let nr = 0;
  const maske = (weg, innen) => {
    const id = `kn-m${++nr}`;
    return `<mask id="${id}"><rect width="24" height="24" fill="#fff"/>${weg}</mask><g mask="url(#${id})">${innen}</g>`;
  };
  // [Linie, gefüllt]
  const FORMEN = {
    star: () => [
      `<path ${L} d="M11.2 1.75Q12 .5 12.8 1.75L15.75 7.85L22.1 8.75Q23.8 9.2 22.7 10.6L18.15 15.1L19.25 21.35Q19.2 23.1 17.6 22.5L12 19.5L6.4 22.5Q4.8 23.1 4.75 21.35L5.85 15.1L1.3 10.6Q.2 9.2 1.9 8.75L8.25 7.85Z"/>`,
      `<path fill="currentColor" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" d="M12 2.3L14.9 8.55L22.2 9.7L17.3 14.6L18.35 21.7L12 18.55L5.65 21.7L6.7 14.6L1.8 9.7L9.1 8.55Z"/>`],
    "house-add": () => [
      `<path ${L} d="M10.35 19.8H2.9Q.9 19.8 .9 17.8V10.1Q.9 9 1.8 8.2L9.6 1.4Q10.3 .8 11 1.4L18.75 8.15Q19.7 9 19.7 10.2V10.8"/>${PLUS}`,
      maske('<path d="M18.45 13.75V23.1M13.75 18.45H23.1" stroke="#000" stroke-width="4.7" stroke-linecap="round"/>',
        `<path ${F} d="M10.3 1L18.75 8.15Q19.7 9 19.7 10.2V19.8H2.9Q.9 19.8 .9 17.8V10.1Q.9 9 1.8 8.2Z"/>`) + PLUS],
    "door-open": () => [
      `<path ${L} d="${TUER}"/><path ${L} d="M11.95 12.9H12.95"/>${FLUEGEL}`,
      maske('<path d="M11.95 12.9H12.95" stroke="#000" stroke-width="1.9" stroke-linecap="round"/>', `<path ${F} d="${TUER}"/>`) + FLUEGEL],
    octagon: () => [`<path ${L} d="${ACHT}"/>`, `<path ${F} d="${ACHT}"/>`],
    rooms: () => [
      `<path ${S} d="M4.29 3.08H19.71C20.38 3.08 20.93 3.62 20.93 4.29V19.71C20.93 20.38 20.38 20.93 19.71 20.93H4.29C3.62 20.93 3.08 20.38 3.08 19.71V4.29C3.08 3.62 3.62 3.08 4.29 3.08ZM12.82 3.08V11.77C12.82 12.35 12.35 12.82 11.77 12.82H3.08"/>`,
      `<path fill="currentColor" d="M13.69 5H13.69V2.2H19.71Q20.58 2.2 21.19 2.81Q21.8 3.42 21.8 4.29V19.71Q21.8 20.58 21.19 21.19Q20.58 21.8 19.71 21.8H4.29Q3.42 21.8 2.81 21.19Q2.2 20.58 2.2 19.71L2.2 13.69H5V13.69H11.77Q12.57 13.69 13.13 13.13Q13.69 12.57 13.69 11.77ZM4.29 2.2H11.94V3.08H11.94V11.77Q11.94 11.94 11.77 11.94H3.08V11.94H2.2L2.2 4.29Q2.2 3.42 2.81 2.81Q3.42 2.2 4.29 2.2Z"/>`],
    categories: () => [
      `<path ${S} d="M9.84 1.43C4.6 1.43 1.43 4.6 1.43 9.84M14.16 1.43C19.4 1.43 22.57 4.6 22.57 9.84M22.57 14.16C22.57 19.4 19.4 22.57 14.16 22.57M9.84 22.57C4.6 22.57 1.43 19.4 1.43 14.16"/>`,
      `<path fill="currentColor" d="M13.1 23.45V13.1H23.45V14.16Q23.45 18.45 20.95 20.95Q18.45 23.45 14.16 23.45ZM10.9 13.1V23.45H9.84Q5.55 23.45 3.05 20.95Q0.55 18.45 0.55 14.16L0.55 13.1ZM23.45 10.9H13.1V0.55L14.16 0.55Q18.45 0.55 20.95 3.05Q23.45 5.55 23.45 9.84ZM9.84 0.55 10.9 0.55V10.9H0.55L0.55 9.84Q0.55 5.55 3.05 3.05Q5.55 0.55 9.84 0.55Z"/>`],
  };

  /* ---------- Aussehen ---------- */
  const STIL = `
:host { --kn-rand: 24px; --kn-unten: 19.2px; }
.huelle {
  position: fixed; z-index: 3; left: var(--kn-rand); right: var(--kn-rand); bottom: var(--kn-unten);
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
.auslauf i { position: absolute; }
.leiste {
  position: relative; box-sizing: border-box; max-width: 388px; height: 58px; margin: 0 auto; padding: 5px 10px;
  display: flex; border-radius: 29px; color: #fff;
  background:
    linear-gradient(180deg, rgba(255,255,255,.038) 0%, rgba(255,255,255,.01) 38%, rgba(0,0,0,.10) 78%, rgba(0,0,0,.04) 100%),
    #1d1d1d;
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
  background: linear-gradient(180deg, rgba(255,255,255,.12) 0%, rgba(255,255,255,.07) 100%);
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
`;
  // Platz am Seitenende, damit die letzte Karte nicht hinter der Leiste liegt
  const PLATZ = `@media (max-width: 767px) { :not(.edit-mode) > hui-view::after { content: ""; display: block; height: 80px; width: 100%; } }`;

  const grenze = (z, a, b) => Math.min(b, Math.max(a, z));
  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  const haptik = (art) => {
    const e = new Event("haptic", { bubbles: true, composed: true });
    e.detail = art;
    window.dispatchEvent(e);
  };
  const pfad = (u) => (u || "").split(/[?#]/)[0].replace(/\/+$/, "");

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
      s.innerHTML = `<style>${STIL}</style><nav class="huelle"><div class="auslauf"></div><div class="leiste"><div class="kapsel"></div></div></nav>`;
      this.huelle = s.querySelector(".huelle");
      this.leiste = s.querySelector(".leiste");
      this.kapsel = s.querySelector(".kapsel");
      this.platz = document.createElement("style");
      root.append(this.el);
      this.grund = new MyhsSeitengrund(s.querySelector(".auslauf"));
      this.bedienen();
      // Breite nur bei echten Änderungen messen, nie während einer Bewegung
      new ResizeObserver(() => {
        const b = this.kapsel.getBoundingClientRect().width - 10;
        if (b > 0 && b !== this.b) { this.b = b; this.setzen(this.x); }
      }).observe(this.leiste);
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
      this.einrichten(karte._config);
      this.grund.start(this.root);
      this.abgleich(erste);
      this.zeigen(erste);
    }

    abmelden(karte) {
      this.karten.delete(karte);
      // Kurz warten: meist folgt sofort die nächste Ansicht mit eigener Navbar
      clearTimeout(this.uhr);
      this.uhr = setTimeout(() => this.zeigen(), 400);
    }

    zeigen(sofort) {
      // Offene Pop-ups (#…) sollen nicht verdeckt werden
      const an = this.karten.size > 0 && location.hash.length < 2;
      this.huelle.classList.toggle("sofort", !!sofort);
      this.huelle.classList.toggle("an", an);
      this.platz.textContent = this.karten.size ? PLATZ : "";
      if (this.karten.size && !this.platz.isConnected) this.root.append(this.platz);
      if (!this.karten.size) { this.ziel = -1; this.grund.stopp(); }
    }

    einrichten(c) {
      this.config = c;
      const host = this.el.style;
      c.margin != null ? host.setProperty("--kn-rand", `${c.margin}px`) : host.removeProperty("--kn-rand");
      c.bottom != null ? host.setProperty("--kn-unten", `${c.bottom}px`) : host.removeProperty("--kn-unten");
      // Tabs nur neu bauen, wenn sich die Icons ändern. Die Ziele wechseln je Ansicht.
      const bild = JSON.stringify(c.routes.map((r) => [r.icon, r.icon_selected, r.name]));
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
        const form = r.icon_selected ? undefined : FORMEN[(r.icon || "").replace(/^local:/, "")];
        if (form) {
          const [linie, voll] = form();
          b.innerHTML = `<svg class="linie weg" viewBox="0 0 24 24">${linie}</svg><svg class="voll" viewBox="0 0 24 24">${voll}</svg>`;
        } else {
          const h = document.createElement("ha-icon");
          h.className = r.icon_selected ? "linie weg" : "linie";
          h.setAttribute("icon", r.icon || "mdi:circle-outline");
          b.append(h);
          if (r.icon_selected) {
            const v = document.createElement("ha-icon");
            v.className = "voll";
            v.setAttribute("icon", r.icon_selected);
            b.append(v);
          }
        }
        t.append(b);
        this.leiste.append(t);
        return t;
      });
      this.leiste.style.setProperty("--n", this.tabs.length);
      this.voll = -1;
    }

    abgleich(ohneWeg) {
      if (this.zieht) return;
      const hier = pfad(location.pathname);
      // „/dashboard“ leitet auf die erste Ansicht um: Ziel merken und den Umweg künftig sparen
      const f = this.frage;
      if (f && /^\/[^/]+\/?$/.test(f) && hier.startsWith(`${pfad(f)}/`)) this.echt[f] = location.pathname;
      this.frage = null;
      const i = this.config.routes.findIndex((r) => pfad(r.url) === hier);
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

    fuellen(i) {
      if (i === this.voll) return;
      this.tabs[this.voll]?.classList.remove("voll-an");
      this.tabs[i]?.classList.add("voll-an");
      this.tabs.forEach((t, k) => (k === i ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
      this.voll = i;
    }

    // Nur feste Pixelwerte: so übernimmt der Grafikprozessor die Bewegung
    ort(x) { return `translate3d(${(x * (this.b || 0)).toFixed(2)}px,0,0)`; }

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
        links = l.getBoundingClientRect().left + 10;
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

  /* ---------- Karte im Dashboard ---------- */
  // In „Karte hinzufügen“: kleines Bild der Leiste statt der echten, schwebenden Leiste
  const inAuswahl = (el) => {
    for (let host = el.getRootNode()?.host, n = 0; host && n < 4; host = host.getRootNode()?.host, n++) if (host.localName === "hui-card-picker") return true;
    return false;
  };
  class KachelNavbar extends HTMLElement {
    setConfig(config) {
      if (!Array.isArray(config.routes) || !config.routes.length) throw new Error("Bitte mindestens einen Eintrag unter „routes“ anlegen.");
      this._config = config;
      if (this._l) this._l.anmelden(this);
      this._platzhalter();
    }

    set hass(h) { this._hass = h; }

    set preview(p) {
      if (!!p === !!this._preview) return;
      this._preview = !!p;
      this._pruefen();
    }

    get preview() { return this._preview; }

    connectedCallback() {
      if (inAuswahl(this)) { this._bild(); return; }
      this._pruefen();
    }

    _bild() {
      this._auswahl = true;
      this.style.cssText = "display:block;width:100%;max-width:260px";
      const s = this.shadowRoot || this.attachShadow({ mode: "open" });
      s.innerHTML = `<style>${STIL}.leiste{height:50px;padding:5px 8px;--n:4;pointer-events:none}.kapsel{height:40px;width:calc((100% - 16px) / 4 + 6px);opacity:1}.tab{height:40px}</style>
        <div class="leiste"><div class="kapsel"></div>${["star", "house-add", "door-open", "octagon"].map((x, i) => `<div class="tab"><div class="icon"><svg viewBox="0 0 24 24">${FORMEN[x]()[i ? 0 : 1]}</svg></div></div>`).join("")}</div>`;
    }

    disconnectedCallback() { this._weg(); }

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
      return { routes: [
        { icon: "local:star", url: "/lovelace/0" }, { icon: "local:house-add", url: "/lovelace/1" },
        { icon: "local:door-open", url: "/lovelace/2" }, { icon: "local:octagon", url: "/lovelace/3" }] };
    }

    static getConfigForm() {
      return {
        schema: [
          { name: "routes", required: true, selector: { object: { multiple: true, label_field: "icon", description_field: "url", fields: {
            icon: { label: "Icon", required: true, selector: { icon: {} } },
            url: { label: "Ziel", required: true, selector: { navigation: {} } },
            hold_action: { label: "Aktion beim Gedrückthalten", selector: { ui_action: { default_action: "none" } } },
            icon_selected: { label: "Icon, wenn ausgewählt", selector: { icon: {} } },
            name: { label: "Name (Vorlesefunktion)", selector: { text: {} } } } } } },
          { name: "margin", selector: { number: { min: 8, max: 80, step: 0.5, mode: "box", unit_of_measurement: "px" } } },
          { name: "bottom", selector: { number: { min: 0, max: 80, step: 0.5, mode: "box", unit_of_measurement: "px" } } },
          { name: "haptic", selector: { boolean: {} } },
        ],
        computeLabel: (s) => ({ routes: "Icons", margin: "Abstand links und rechts", bottom: "Abstand unten", haptic: "Vibration" })[s.name] || s.name,
      };
    }
  }

  customElements.define(NAME, KachelNavbar);
  if (!customElements.get("myhs-navigation-bar")) customElements.define("myhs-navigation-bar", class extends KachelNavbar {});   // neue Bezeichnung im YAML-Code, die alte bleibt gültig
  if (!customElements.get("myhs-navigation-card")) customElements.define("myhs-navigation-card", class extends KachelNavbar {});   // Bezeichnung aus Version 1.6.0
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-navigation-bar", name: "MYHS Navigation", description: "Schwebende Navigationsleiste zum Tippen und Ziehen", preview: true });
  console.info(`%c MYHS Navigation Bar %c ${VERSION} `, "background:#1d1d1d;color:#fff", "background:#555;color:#fff");
})();

/*
 * Kachel-Topbar – feste Kopfleiste: runder Button links, Titel, Pille rechts
 */
(() => {
  const NAME = "kachel-topbar", VERSION = "1.7.0";
  if (customElements.get(NAME)) return;

  const STIL = `
:host { display: block; }
.leiste {
  position: fixed; z-index: 1; top: 0; left: 0; width: 100%; box-sizing: border-box;
  display: flex; align-items: center; padding: var(--kt-oben, 56px) var(--kt-rand, 17px) 8px;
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
.grund i { position: absolute; }
.leiste.fest { position: relative; padding: 8px; border-radius: 12px; background: var(--background-color, var(--primary-background-color, #fff)); }
.leiste.fest .grund { display: none; }
@media (min-width: 1000px) {
  .leiste:not(.fest) { width: calc(60% - 16px); left: calc(20% + 8px); }
  .grund::before { left: calc(-20vw - 8px); }
}
.glas {
  box-sizing: border-box; flex: none; height: 38px; border-radius: 19px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--primary-text-color) 7%, transparent) 0%, color-mix(in srgb, var(--primary-text-color) 9%, transparent) 100%);
  border: .5px solid color-mix(in srgb, var(--primary-text-color) 14%, transparent);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.10), inset 0 -1px 0 rgba(0,0,0,.035), 0 1px 2px rgba(0,0,0,.025);
}
button {
  position: relative; display: flex; align-items: center; justify-content: center; flex: none; margin: 0; padding: 0;
  border: 0; background: none; color: inherit; font: inherit; cursor: pointer; outline: none;
  touch-action: manipulation; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
}
button > * { pointer-events: none; transition: transform .25s ease, opacity .25s ease; }
button:active > * { transform: scale(.94); opacity: .82; }
button:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-text-color) 60%, transparent); border-radius: 19px; }
button.links { width: 38px; --mdc-icon-size: 17px; }
button.links::before { content: ""; position: absolute; inset: -6px; }   /* etwas größere Tippfläche */
.titel {
  flex: 1; min-width: 0; margin: 0 12px 0 11.8px; padding-top: 2px; font-size: 23px; font-weight: 700; line-height: 1.3; letter-spacing: -.5px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.titel.erster { margin-left: 0; }
.pille { display: flex; align-items: center; gap: 13.5px; padding: 0 13px; }   /* überall gleich, egal ob Wert oder Icon */
.pille:empty { display: none; }
.pille button { height: 37px; --mdc-icon-size: 20px; }
.pille button::before { content: ""; position: absolute; inset: 0 -6.75px; }
.pille .wert span { font-size: 23px; font-weight: 400; line-height: 1; letter-spacing: -.2px; white-space: nowrap; position: relative; top: 1.2px; margin: 0 -1px; }
.pille ha-icon { position: relative; top: -1px; }
`;

  const melden = (el, art, detail) => {
    const e = new Event(art, { bubbles: true, composed: true });
    e.detail = detail;
    el.dispatchEvent(e);
  };
  const gueltig = (a) => (a && a.action && a.action !== "none" ? a : null);
  const LINKS = { menu: ["local:navigation-drawer", "Menü"], back: ["mdi:chevron-left", "Zurück"], action: ["mdi:magnify", "Aktion"] };

  class KachelTopbar extends HTMLElement {
    setConfig(config) {
      if (config.items && !Array.isArray(config.items)) throw new Error("„items“ muss eine Liste sein.");
      this._c = { button: "menu", ...config };
      this._bauen();
    }

    set hass(h) {
      const alt = this._hass;
      this._hass = h;
      if (!alt || alt.locale !== h.locale || (this._c?.items || []).some((i) => i.entity && alt.states[i.entity] !== h.states[i.entity])) this._werte();
    }

    set preview(p) { this._preview = !!p; this._leiste?.classList.toggle("fest", this._preview); if (this.isConnected) this._hinter(); }
    get preview() { return this._preview; }

    _bauen() {
      const c = this._c, s = this.shadowRoot || this.attachShadow({ mode: "open" });
      s.innerHTML = `<style>${STIL}</style><div class="leiste"><div class="grund"></div><div class="titel"></div><div class="pille glas"></div></div>`;
      const l = this._leiste = s.querySelector(".leiste"), titel = s.querySelector(".titel"), pille = s.querySelector(".pille");
      l.classList.toggle("fest", !!this._preview);
      this._grund?.stopp();
      this._grund = new MyhsSeitengrund(s.querySelector(".grund"));
      if (this.isConnected) this._hinter();
      if (c.top != null) l.style.setProperty("--kt-oben", `${c.top}px`);
      if (c.margin != null) l.style.setProperty("--kt-rand", `${c.margin}px`);
      titel.textContent = c.title || "";
      const art = LINKS[c.button];
      if (art) {
        const b = this._knopf(c.button_icon || art[0], art[1]);
        b.classList.add("links", "glas");
        const tippen = c.button === "menu" ? () => melden(this, "hass-toggle-menu", {})
          : c.button === "back" ? () => history.back() : null;
        this._druecken(b, tippen, { tap_action: c.button_action, hold_action: c.button_hold_action });
        l.prepend(b);
      }
      titel.classList.toggle("erster", !art);
      this._teile = (c.items || []).map((i) => {
        const b = this._knopf(i.icon, i.name || i.entity || "");
        b.classList.toggle("wert", !i.icon);
        this._druecken(b, null, { entity: i.entity, tap_action: i.tap_action || (i.entity ? { action: "more-info" } : undefined), hold_action: i.hold_action });
        pille.append(b);
        return b;
      });
      this._werte();
    }

    _knopf(icon, name) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", name);
      const k = document.createElement(icon ? "ha-icon" : "span");
      if (icon) k.setAttribute("icon", icon);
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
        if (tippen) tippen(); else melden(this, "hass-action", { config, action: "tap" });
      });
    }

    _werte() {
      const h = this._hass;
      if (!h || !this._teile) return;
      this._teile.forEach((b, n) => {
        const i = this._c.items[n], st = i.entity ? h.states[i.entity] : undefined;
        b.style.color = i.active_color && st?.state === "on" ? i.active_color : "";
        if (i.icon) return;
        const grad = /^°/.test(st?.attributes.unit_of_measurement || "");
        const zahl = st && st.state !== "" ? Number(st.state) : NaN;
        b.firstChild.textContent = Number.isFinite(zahl) && grad
          ? `${zahl.toLocaleString(h.locale?.language || "de", { minimumFractionDigits: i.decimals || 0, maximumFractionDigits: i.decimals || 0 }).replace(/^-0$/, "0")}°`
          : grad || !st || ["unknown", "unavailable"].includes(st.state) ? "–" : h.formatEntityState ? h.formatEntityState(st) : st.state;
      });
    }

    /* Hintergrund der Seite hinter der Leiste */
    _hinter() {
      let n = this;
      while (n && n.localName !== "hui-root") n = n.assignedSlot || n.parentNode || n.host;
      if (this._preview) this._grund?.stopp(); else this._grund?.start(n?.shadowRoot);
    }

    disconnectedCallback() { this._grund?.stopp(); }

    // In „Karte hinzufügen“: kleines Bild mit Beispieldaten
    connectedCallback() {
      this._hinter();
      let host = this.getRootNode()?.host;
      for (let n = 0; host && n < 4 && host.localName !== "hui-card-picker"; n++) host = host.getRootNode()?.host;
      if (host?.localName !== "hui-card-picker" || this._bild) return;
      this._bild = true;
      this.style.cssText = "display:block;width:100%;max-width:280px;zoom:.8";
      this._c = { button: "menu", button_icon: "mdi:menu", title: "Zuhause", items: [{ icon: "mdi:bell-outline" }] };
      this._preview = true;
      this._bauen();
    }

    getCardSize() { return 1; }
    getGridOptions() { return { columns: 12, rows: "auto" }; }

    static getStubConfig() {
      return { title: "Favoriten", items: [{ icon: "mdi:bell-outline", tap_action: { action: "none" } }] };
    }

    static getConfigForm() {
      const zahl = (min, max) => ({ number: { min, max, step: 0.5, mode: "box", unit_of_measurement: "px" } });
      const namen = {
        title: "Titel", button: "Button links", button_icon: "Icon des Buttons", button_action: "Aktion (nur bei „Eigene Aktion“)",
        button_hold_action: "Aktion beim Gedrückthalten", items: "Pille rechts", top: "Abstand oben", margin: "Abstand links und rechts", haptic: "Vibration" };
      return {
        schema: [
          { name: "title", selector: { text: {} } },
          { name: "button", selector: { select: { mode: "dropdown", options: [
            { value: "menu", label: "Menü" }, { value: "back", label: "Zurück" }, { value: "action", label: "Eigene Aktion" }, { value: "none", label: "Keiner" }] } } },
          { name: "button_icon", selector: { icon: {} } },
          { name: "button_action", selector: { ui_action: { default_action: "none" } } },
          { name: "button_hold_action", selector: { ui_action: { default_action: "none" } } },
          { name: "items", selector: { object: { multiple: true, label_field: "entity", description_field: "icon", fields: {
            entity: { label: "Entität", selector: { entity: {} } },
            icon: { label: "Icon (leer = Wert anzeigen)", selector: { icon: {} } },
            tap_action: { label: "Aktion beim Tippen", selector: { ui_action: { default_action: "more-info" } } },
            hold_action: { label: "Aktion beim Gedrückthalten", selector: { ui_action: { default_action: "none" } } },
            active_color: { label: "Farbe, wenn die Entität an ist", selector: { text: {} } },
            decimals: { label: "Nachkommastellen", selector: { number: { min: 0, max: 2, mode: "box" } } },
            name: { label: "Name (Vorlesefunktion)", selector: { text: {} } } } } } },
          { name: "top", selector: zahl(0, 120) },
          { name: "margin", selector: zahl(0, 80) },
          { name: "haptic", selector: { boolean: {} } },
        ],
        computeLabel: (s) => namen[s.name] || s.name,
      };
    }
  }

  customElements.define(NAME, KachelTopbar);
  if (!customElements.get("myhs-header-card")) customElements.define("myhs-header-card", class extends KachelTopbar {});   // neue Bezeichnung im YAML-Code, die alte bleibt gültig
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-header-card", name: "MYHS Kopfleiste", description: "Feste Kopfleiste mit Button, Titel und Pille", preview: true });
  console.info(`%c MYHS Navigation Bar (Kopfleiste) %c ${VERSION} `, "background:#1d1d1d;color:#fff", "background:#555;color:#fff");
})();
