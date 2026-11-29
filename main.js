const translations = {
  es: {
    "ab.P.type": "Pasiva",
    "ab.P.name": "Curiosidad",
    "ab.P.desc": "Me paso el día leyendo y probando lo que va saliendo. Producto, IA y software, pero también negocios y ciencia.",
    "ab.Q.type": "Q",
    "ab.Q.name": "Entender el problema",
    "ab.Q.desc": "Antes de construir, converso con quien tiene el problema hasta entenderlo bien.",
    "ab.W.type": "W",
    "ab.W.name": "Prototipar",
    "ab.W.desc": "Armo una primera versión rápido para ver si la idea funciona.",
    "ab.E.type": "E",
    "ab.E.name": "Traducir",
    "ab.E.desc": "Me muevo entre producto y tecnología, y ayudo a que los dos lados se entiendan.",
    "ab.R.type": "R · Definitiva",
    "ab.R.name": "Llevarlo a producción",
    "ab.R.desc": "Lo que funciona, lo termino: agentes, infraestructura y despliegue, hasta que alguien lo use de verdad.",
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
    "home.title": "I'm an AI Engineer. I work between product and tech.",
    "home.lead": "I look for problems worth solving and check whether AI can solve them better. The rest of the time I'm reading something, playing LoL or watching a series.",
    "home.cta1": "About me",
    "home.cta2": "Work",
    "about.kicker": "About me",
    "about.title": "Technical, but not only that.",
    "about.lead": "I like learning a bit of everything: business, science, film, series. I also play League of Legends, so this is my champion card.",
    "ab.P.type": "Passive",
    "ab.P.name": "Curiosity",
    "ab.P.desc": "I spend my days reading and trying whatever comes out. Product, AI and software, but also business and science.",
    "ab.Q.type": "Q",
    "ab.Q.name": "Understand the problem",
    "ab.Q.desc": "Before building, I talk to whoever has the problem until I really get it.",
    "ab.W.type": "W",
    "ab.W.name": "Prototype",
    "ab.W.desc": "I put together a first version quickly to see if the idea works.",
    "ab.E.type": "E",
    "ab.E.name": "Translate",
    "ab.E.desc": "I move between product and tech, and help both sides understand each other.",
    "ab.R.type": "R · Ultimate",
    "ab.R.name": "Ship it",
    "ab.R.desc": "What works, I finish: agents, infrastructure and deployment, until someone actually uses it.",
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
    "footer.hint": "navigate",
    "footer.hint2": "abilities",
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
  setAbility(ability, false);
  scrambleIn(panels[current]);
}
document.querySelectorAll(".lang button").forEach((b) =>
  b.addEventListener("click", () => setLang(b.dataset.lang))
);

// ---------- small-label scramble ----------
const CHARS = "!<>-_\\/[]{}=+*^?#";
function scrambleIn(panel) {
  if (!panel || reduced) return;
  panel.querySelectorAll("[data-scramble]").forEach((el) => {
    const final = t(el.dataset.i18n);
    const token = (el._token = Symbol());
    const start = performance.now();
    (function tick(now) {
      if (el._token !== token) return;
      const p = Math.min((now - start) / 500, 1);
      const reveal = Math.floor(final.length * p);
      let out = final.slice(0, reveal);
      for (let i = reveal; i < final.length; i++)
        out += final[i] === " " ? " " : CHARS[(Math.random() * CHARS.length) | 0];
      el.textContent = p < 1 ? out : final;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  });
}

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

// ---------- ability kit ----------
const abilityBtns = [...document.querySelectorAll(".ability")];
const abType = document.getElementById("abType");
const abName = document.getElementById("abName");
const abDesc = document.getElementById("abDesc");
let ability = "P";

function setAbility(key, cast = true) {
  ability = key;
  abilityBtns.forEach((b) => {
    const on = b.dataset.key === key;
    b.setAttribute("aria-selected", String(on));
    if (on && cast && !reduced) {
      b.classList.remove("cast");
      void b.offsetWidth; // restart the cooldown animation
      b.classList.add("cast");
    }
  });
  abType.textContent = t(`ab.${key}.type`);
  abName.textContent = t(`ab.${key}.name`);
  abDesc.textContent = t(`ab.${key}.desc`);
}
abilityBtns.forEach((b) => {
  b.addEventListener("click", () => setAbility(b.dataset.key));
  b.addEventListener("mouseenter", () => setAbility(b.dataset.key, false));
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
    case 0: return [at(0.72), 0.0, 0.62];
    case 1: return [at(0.74), 0.02, 0.6];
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
  const k = e.key.toUpperCase();
  if ("PQWER".includes(k) && k.length === 1) {
    if (current !== 1) go(1);
    setAbility(k);
    return;
  }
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
