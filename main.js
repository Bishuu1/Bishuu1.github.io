const translations = {
  es: {
    "work.p1.d": "Un agente que arma cotizaciones de materiales.",
    "work.p2.d": "Un agent-harness que funciona como copiloto para equipos de la construcción.",
    "work.p3.d": "Monté y gestiono infraestructura con Kubernetes, Cloud Run y más.",
    "work.p4.d": "Un sistema de gestión de proveedores para un organismo del Estado.",
    "work.p1.tag": "Agente IA",
    "work.p2.tag": "Agent harness",
    "work.p3.tag": "Infraestructura",
    "work.p4.tag": "Sector público",
  },
  en: {
    "nav.home": "Home",
    "nav.about": "About",
    "nav.work": "Work",
    "nav.contact": "Contact",
    "home.kicker": "Hi, I'm Paolo",
    "home.lead": "I'm an AI Engineer. I look for problems worth solving and check whether AI can solve them better. The rest of the time I'm reading something, playing LoL or watching a series.",
    "home.cta1": "About me",
    "home.cta2": "Work",
    "about.kicker": "About me",
    "about.title": "Technical, but not only that.",
    "about.lead": "I like learning a bit of everything: business, science, film and series. Right now I'm learning about product, AI and software.",
    "how.1.t": "Understand the problem",
    "how.1.d": "Before building, I talk to whoever has the problem until I really get it.",
    "how.2.t": "Prototype",
    "how.2.d": "I put together a first version quickly to see if the idea works.",
    "how.3.t": "Translate",
    "how.3.d": "I move between product and tech, and help both sides understand each other.",
    "how.4.t": "Ship it",
    "how.4.d": "What works, I finish: agents, infrastructure and deployment.",
    "work.kicker": "Some things I've worked on.",
    "work.p1.t": "Materials quoting agent",
    "work.p1.d": "An agent that builds quotes for construction materials.",
    "work.p2.t": "Construction copilot",
    "work.p2.d": "An agent harness that works as a copilot for construction teams.",
    "work.p3.t": "Cloud native infra",
    "work.p3.d": "I set up and run infrastructure on Kubernetes, Cloud Run and more.",
    "work.p4.t": "Supplier management",
    "work.p4.d": "A supplier management system for a government agency.",
    "work.p1.tag": "AI agent",
    "work.p2.tag": "Agent harness",
    "work.p3.tag": "Infrastructure",
    "work.p4.tag": "Public sector",
    "contact.title": "Want to talk?",
    "contact.lead": "If you have a problem you think AI could help with, or just want to chat, write me.",
    "contact.cta": "Write me",
    "contact.h1": "Social",
    "contact.h2": "Direct",
    "contact.cv": "Résumé (PDF)",
    "footer.hint": "or scroll to navigate",
  },
};

const panels = [...document.querySelectorAll(".panel")];
const tabs = [...document.querySelectorAll(".tabs a")];
const bars = [...document.querySelectorAll(".progress b")];
const works = [...document.querySelectorAll(".worklist button")];
const figEl = document.getElementById("fig");
const descEl = document.getElementById("pdesc");
const yearEl = document.getElementById("pyear");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const t = (key) => translations[lang][key] ?? translations.es[key] ?? "";

// ---------- i18n ----------
const i18nNodes = document.querySelectorAll("[data-i18n]");
i18nNodes.forEach((el) => (translations.es[el.dataset.i18n] ??= el.textContent));
let lang = "es";
let current = -1;
let project = 0;

function setLang(next) {
  lang = translations[next] ? next : "es";
  i18nNodes.forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.documentElement.lang = lang;
  document.querySelectorAll(".lang button").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang))
  );
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  try { localStorage.setItem("lang", lang); } catch {}
  setProject(project);
  rotator.setAttribute("aria-label", HEADLINES[lang][0]);
  showHeadline(rotIdx, false);
  scrambleIn(panels[current]);
}
document.querySelectorAll(".lang button").forEach((b) =>
  b.addEventListener("click", () => setLang(b.dataset.lang))
);

// ---------- text scramble ----------
const CHARS = "!<>-_\\/[]{}=+*^?#";
function scrambleText(el, final, dur = 500) {
  const token = (el._token = Symbol());
  if (reduced) { el.textContent = final; return; }
  const start = performance.now();
  (function tick(now) {
    if (el._token !== token) return;
    const p = Math.min((now - start) / dur, 1);
    const reveal = Math.floor(final.length * p);
    let out = final.slice(0, reveal);
    for (let i = reveal; i < final.length; i++)
      out += final[i] === " " ? " " : CHARS[(Math.random() * CHARS.length) | 0];
    el.textContent = p < 1 ? out : final;
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}
function scrambleIn(panel) {
  panel?.querySelectorAll("[data-scramble]").forEach((el) => scrambleText(el, t(el.dataset.i18n)));
}

// ---------- rotating headline ----------
const HEADLINES = {
  es: ["Lanzando a prod desde 2020.", "Construyendo productos con IA.", "Entre producto y tecnología.", "Siempre aprendiendo algo nuevo."],
  en: ["Shipping to prod since 2020.", "Building products with AI.", "Between product and tech.", "Always learning something new."],
};
const rotator = document.getElementById("rotator");
const rotText = rotator.querySelector(".rot-text");
let rotIdx = 0;
let rotTimer = null;
function showHeadline(i, animate = true) {
  rotIdx = i % HEADLINES[lang].length;
  const text = HEADLINES[lang][rotIdx];
  if (animate) scrambleText(rotText, text, 700);
  else { rotText._token = null; rotText.textContent = text; }
}
function startRotation() {
  stopRotation();
  if (reduced) return;
  rotTimer = setInterval(() => showHeadline(rotIdx + 1), 3800);
}
function stopRotation() { clearInterval(rotTimer); rotTimer = null; }
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopRotation();
  else if (current === 0) startRotation();
});

// ---------- projects ----------
function setProject(i) {
  project = i;
  works.forEach((a, k) => a.classList.toggle("is-on", k === i));
  descEl.textContent = t(`work.p${i + 1}.d`);
  yearEl.textContent = `P.0${i + 1} — ${t(`work.p${i + 1}.tag`)}`;
}
works.forEach((a, i) => {
  a.addEventListener("mouseenter", () => setProject(i));
  a.addEventListener("focus", () => setProject(i));
});

// ---------- 3D dots ----------
const dither = window.createDither?.(document.getElementById("gl"));
const INK = { light: [0.04, 0.37, 0.82], blue: [0.93, 0.96, 1.0] };

function layoutFor(i) {
  const w = innerWidth, h = innerHeight;
  const aspect = w / h;
  const mobile = w <= 860;
  if (mobile) return [0, aspect < 1 ? 0.28 / aspect : 0.25, 0.42];
  // x positions are in uv units where the shorter side spans 1.
  const at = (fx) => (fx - 0.5) * aspect;
  switch (i) {
    case 0:
    case 1: {
      // Fit the shape in the free space right of the text column.
      // A scale of 1 draws the shape roughly 0.95 * viewport-height wide.
      const textRight = Math.max(...[...panels[i].children].map((c) => c.getBoundingClientRect().right));
      const free = w - textRight - 24;
      const scale = Math.max(0.3, Math.min(0.62, free / (0.95 * h)));
      const cx = textRight + 24 + Math.max(free, scale * 0.95 * h) / 2;
      return [at(cx / w), i === 1 ? 0.02 : 0, scale];
    }
    case 2: { // sit inside the project card
      const r = document.querySelector(".card").getBoundingClientRect();
      const cx = (r.left + r.width / 2) / w, cy = (r.top + r.height / 2) / h;
      return [at(cx), (0.5 - cy), (r.height / h) * 0.75];
    }
    default: return [at(0.82), -0.22, 0.95];
  }
}
function applyLayout() {
  dither?.setLayout(...layoutFor(current));
}
addEventListener("resize", applyLayout);

// ---------- navigation ----------
function go(i, { push = true } = {}) {
  i = (i + panels.length) % panels.length;
  if (i === current) return;
  current = i;
  const panel = panels[i];
  panels.forEach((p, k) => p.classList.toggle("is-active", k === i));
  tabs.forEach((a) => a.setAttribute("aria-current", String(Number(a.dataset.go) === i)));
  bars.forEach((b, k) => b.classList.toggle("on", k <= i));
  const theme = panel.dataset.theme;
  document.body.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "blue" ? "#0a5fd1" : "#f1f2f4";
  if (dither) {
    dither.setShape(i);
    dither.setInk(INK[theme]);
    requestAnimationFrame(applyLayout); // after the panel is laid out
    figEl.textContent = `FIG.0${i + 1} ${dither.shapes[i]}`;
  }
  scrambleIn(panel);
  if (i === 0) { showHeadline(0); startRotation(); } else stopRotation();
  const url = new URL(location.href);
  url.hash = panel.id;
  history[push ? "pushState" : "replaceState"](null, "", url);
}

document.querySelectorAll("[data-go]").forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    go(Number(a.dataset.go));
  })
);

addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") go(current + 1);
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") go(current - 1);
  else if (/^[1-4]$/.test(e.key)) go(Number(e.key) - 1);
});

// Wheel / trackpad: one gesture = one section (desktop only).
const desktop = matchMedia("(min-width: 861px)");
let wheelAcc = 0, wheelLock = 0;
addEventListener("wheel", (e) => {
  if (!desktop.matches) return;
  e.preventDefault();
  const now = performance.now();
  if (now < wheelLock) return;
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) > 40) {
    go(current + Math.sign(wheelAcc));
    wheelAcc = 0;
    wheelLock = now + 1000;
  }
}, { passive: false });

const fromHash = () => Math.max(0, panels.findIndex((p) => "#" + p.id === location.hash));
addEventListener("popstate", () => go(fromHash(), { push: false }));

// ---------- init ----------
let initial = new URLSearchParams(location.search).get("lang");
if (!initial) { try { initial = localStorage.getItem("lang"); } catch {} }
if (!initial) initial = navigator.language?.startsWith("es") ? "es" : "en";

go(fromHash(), { push: false });
setLang(initial);

const clock = document.getElementById("clock");
const fmt = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", timeZone: "America/Santiago" });
const tickClock = () => (clock.textContent = fmt.format(new Date()));
tickClock();
setInterval(tickClock, 30000);
