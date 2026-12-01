// Full-bleed raymarched 3D shapes rendered as soft halftone dots that fade into the page.
// Pass 1 shades the scene into a low-res luminance texture (one texel per cell).
// Pass 2 draws each cell as a halftone dot, an ASCII glyph (during transitions),
// or a flickering square pixel (near the cursor). The canvas is transparent.
(function () {
  const GLYPHS = " .:-=+*#%@";
  const BASE_CELL = 5; // css px per cell
  const SHAPES = ["MANDELBULB", "GYROID", "METABALLS", "PLANET"];

  const VERT = `
    attribute vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
  `;

  const SHADE = `
    precision highp float;
    uniform vec2 uLow;
    uniform float uTime, uFrom, uTo, uMix;
    uniform vec2 uMouse;
    uniform vec3 uOffset; // xy = screen offset (uv), z = scale

    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float smin(float a, float b, float k) {
      float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
      return mix(b, a, h) - k * h * (1.0 - h);
    }

    float sdBulb(vec3 p) {
      float b = length(p);
      if (b > 1.5) return b - 1.3;
      vec3 z = p;
      float dr = 1.0, r = 0.0;
      float power = 8.0 + 0.6 * sin(uTime * 0.25);
      for (int i = 0; i < 6; i++) {
        r = length(z);
        if (r > 2.0) break;
        float th = acos(clamp(z.y / r, -1.0, 1.0)) * power;
        float ph = atan(z.z, z.x) * power;
        dr = pow(r, power - 1.0) * power * dr + 1.0;
        z = pow(r, power) * vec3(sin(th) * cos(ph), cos(th), sin(th) * sin(ph)) + p;
      }
      return 0.5 * log(r) * r / dr;
    }

    float sdGyroid(vec3 p) {
      float k = 5.5;
      vec3 q = p * k + vec3(0.0, uTime * 0.4, 0.0);
      float g = abs(dot(sin(q), cos(q.zxy))) / k - 0.045;
      return max(length(p) - 1.05, g) * 0.8;
    }

    float sdMeta(vec3 p) {
      float d = 1e5;
      for (int i = 0; i < 6; i++) {
        float f = float(i);
        vec3 c = 0.62 * vec3(sin(uTime * 0.55 + f * 1.3), cos(uTime * 0.43 + f * 2.1), sin(uTime * 0.37 + f * 0.9));
        d = smin(d, length(p - c) - (0.26 + 0.06 * sin(f * 3.7)), 0.42);
      }
      return d;
    }

    float sdPlanet(vec3 p) {
      float s = length(p) - 0.72;
      vec3 q = p;
      q.xy *= rot(0.38);
      // exact distance to a thin rounded-rectangle ring (no step starvation near its plane)
      vec2 ring = abs(vec2(length(q.xz) - 1.18, q.y)) - vec2(0.2, 0.022);
      float r = length(max(ring, 0.0)) + min(max(ring.x, ring.y), 0.0) - 0.012;
      return min(s, r);
    }

    float shape(vec3 p, float id) {
      if (id < 0.5) return sdBulb(p);
      if (id < 1.5) return sdGyroid(p);
      if (id < 2.5) return sdMeta(p);
      return sdPlanet(p);
    }

    float map(vec3 p) {
      p.xz *= rot(uTime * 0.18 + uMouse.x * 0.5);
      p.yz *= rot(0.35 + uMouse.y * 0.35);
      if (uMix < 0.001) return shape(p, uTo) * 0.85;
      return mix(shape(p, uFrom), shape(p, uTo), uMix) * 0.75;
    }

    vec3 normal(vec3 p) {
      vec2 e = vec2(0.002, -0.002);
      return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
                       e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
    }

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
      return v;
    }

    void main() {
      vec2 suv = (gl_FragCoord.xy - 0.5 * uLow) / min(uLow.x, uLow.y);

      // Atmospheric dotted clouds drifting behind everything.
      float n = fbm(suv * 2.2 + vec2(uTime * 0.025, uTime * 0.01));
      float lum = smoothstep(0.58, 0.9, n) * 0.28; // no base grid: an even dot grid moires under the CRT warp

      vec2 uv = (suv - uOffset.xy) / uOffset.z;
      vec3 ro = vec3(0.0, 0.0, 3.1);
      vec3 rd = normalize(vec3(uv, -1.45));
      float t = 0.0, d = 1.0;
      bool hit = false;
      for (int i = 0; i < 120; i++) {
        d = map(ro + rd * t);
        if (d < 0.0015) { hit = true; break; }
        t += d;
        if (t > 6.0) break;
      }
      // Thin, conservative SDFs (the planet ring) can run out of steps while
      // still converging; count those as hits so they don't leave holes.
      if (!hit && t < 6.0 && d < 0.02) hit = true;
      if (hit) {
        vec3 p = ro + rd * t;
        vec3 nn = normal(p);
        vec3 l = normalize(vec3(-0.6, 0.75, 0.55));
        float dif = max(dot(nn, l), 0.0);
        // clamp: pow() of a tiny negative base is NaN in GLSL and leaves holes
        float rim = pow(clamp(1.0 - dot(nn, -rd), 0.0, 1.0), 2.2);
        float ao = clamp(map(p + nn * 0.08) / 0.08, 0.0, 1.0);
        float obj = (0.12 + 0.62 * dif + 0.4 * rim) * (0.55 + 0.45 * ao);
        lum = max(lum, clamp(obj, 0.0, 1.0));
      }
      gl_FragColor = vec4(lum, 0.0, 0.0, 1.0);
    }
  `;

  const DISPLAY = `
    precision highp float;
    uniform vec2 uRes, uMousePx;
    uniform float uTime, uCell, uAscii, uGlitch, uGlyphs, uDpr, uCrt;
    uniform vec2 uWarp;
    uniform vec3 uInk;
    uniform sampler2D uLum, uAtlas;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float lumAt(vec2 px) { return texture2D(uLum, px / uRes).r; }

    // Ink coverage (0..1) of the dot / glyph / cursor-pixel pattern at a screen position.
    float inkAt(vec2 frag) {
      float cs = uCell;
      vec2 cell = floor(frag / cs);
      vec2 center = (cell + 0.5) * cs;
      float row = hash(vec2(cell.y, floor(uTime * 16.0)));
      center.x += (row - 0.5) * uGlitch * cs * 6.0 * step(0.8, hash(vec2(cell.y * 1.7, 3.0)));
      float lum = lumAt(center);
      vec2 local = fract(frag / cs) - 0.5;
      float r = sqrt(lum) * 0.62;
      float dotv = 1.0 - smoothstep(r - 0.09, r + 0.09, length(local));
      float idx = floor(clamp(lum * 1.2, 0.0, 0.999) * uGlyphs);
      float glyph = texture2D(uAtlas, vec2((idx + local.x + 0.5) / uGlyphs, local.y + 0.5)).r;
      float ink = mix(dotv, glyph, uAscii);
      float md = length(center - uMousePx) / (110.0 * uDpr);
      float near = 1.0 - smoothstep(0.0, 1.0, md);
      float sq = step(max(abs(local.x), abs(local.y)), 0.4);
      float flick = step(0.45, hash(cell + floor(uTime * 9.0)));
      ink = max(ink, sq * flick * near * (0.35 + lum));
      ink *= step(uGlitch * 0.4, hash(cell * 1.31 + floor(uTime * 14.0)));
      return ink;
    }

    // CRT treatment adapted from Timothy Lottes' public-domain
    // "CRT styled scan-line shader" (libretro glsl-shaders/crt/crt-lottes.glsl):
    // anisotropic warp + gaussian scanlines, kept deliberately subtle here.
    vec2 warp(vec2 uv) {
      vec2 pos = uv * 2.0 - 1.0;
      pos *= vec2(1.0 + pos.y * pos.y * uWarp.x, 1.0 + pos.x * pos.x * uWarp.y);
      return pos * 0.5 + 0.5;
    }
    float gaus(float pos, float scale) { return exp2(scale * pos * pos); }

    void main() {
      vec2 uv = warp(gl_FragCoord.xy / uRes);
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0); return; }
      vec2 frag = uv * uRes;
      vec2 cc = uv - 0.5;

      // faint colour fringing, only towards the edges of the tube
      float ab = dot(cc, cc) * 4.0 * uDpr * uCrt;
      vec3 ink3 = vec3(inkAt(frag + vec2(ab, 0.0)), inkAt(frag), inkAt(frag - vec2(ab, 0.0)));

      // soft phosphor glow from neighbouring cells
      float o = uCell * 1.5;
      float glow = (lumAt(frag + vec2(o, 0.0)) + lumAt(frag - vec2(o, 0.0)) +
                    lumAt(frag + vec2(0.0, o)) + lumAt(frag - vec2(0.0, o))) * 0.25 * 0.12;

      // gaussian scanlines on a virtual 3-css-px line pitch (Lottes hardScan = -8)
      float lineH = 3.0 * uDpr;
      float dst = fract(frag.y / lineH) - 0.5;
      float scan = mix(1.0, 0.55 + 0.45 * gaus(dst, -8.0), uCrt * 0.5);

      // fade out right at the warped screen edge, like the tube's end of picture
      vec2 edge = smoothstep(0.0, 0.012, uv) * smoothstep(0.0, 0.012, 1.0 - uv);
      ink3 = clamp((ink3 * scan + glow * uCrt) * edge.x * edge.y, 0.0, 1.0);

      float a = max(ink3.r, max(ink3.g, ink3.b));
      gl_FragColor = vec4(uInk * ink3, a);
    }
  `;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function program(gl, frag) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  function setParams(gl, filter) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function makeAtlas(gl) {
    const size = 32;
    const c = document.createElement("canvas");
    c.width = size * GLYPHS.length;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    ctx.font = `500 ${size * 0.95}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    [...GLYPHS].forEach((g, i) => ctx.fillText(g, i * size + size / 2, size / 2 + 1));
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    setParams(gl, gl.LINEAR);
    return tex;
  }

  const smooth = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, k) => a + (b - a) * k;

  window.createDither = function (canvas, { onMouse, shape = 0, ink = [0.1, 0.35, 0.85], crt = 1 } = {}) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;

    let shadeProg, displayProg;
    try {
      shadeProg = program(gl, SHADE);
      displayProg = program(gl, DISPLAY);
    } catch (err) {
      console.error(err);
      return null;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const lumTex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const state = {
      atlas: makeAtlas(gl),
      w: 0, h: 0, lw: 0, lh: 0, dpr: 1,
      from: shape, to: shape, t0: performance.now() - 650, dur: 1300,
      mouse: [0, 0], mouseTarget: [0, 0], mousePx: [-9999, -9999],
      offset: [0, 0, 0.6], offsetTarget: [0, 0, 0.6],
      ink: [...ink], inkTarget: [...ink],
      crt: crt, crtTarget: crt,
    };
    document.fonts?.ready.then(() => {
      gl.deleteTexture(state.atlas);
      state.atlas = makeAtlas(gl);
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (w === state.w && h === state.h) return;
      Object.assign(state, { w, h, dpr });
      canvas.width = w;
      canvas.height = h;
      state.lw = Math.ceil(w / (BASE_CELL * dpr));
      state.lh = Math.ceil(h / (BASE_CELL * dpr));
      gl.bindTexture(gl.TEXTURE_2D, lumTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, state.lw, state.lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      setParams(gl, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lumTex, 0);
    }
    new ResizeObserver(resize).observe(canvas);
    resize();

    addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      state.mouseTarget = [(x / r.width) * 2 - 1, -((y / r.height) * 2 - 1)];
      state.mousePx = [x * state.dpr, (r.height - y) * state.dpr];
    });
    document.addEventListener("pointerleave", () => {
      state.mouseTarget = [0, 0];
      state.mousePx = [-9999, -9999];
    });

    function bindQuad(prog) {
      gl.useProgram(prog.p);
      const loc = gl.getAttribLocation(prog.p, "aPos");
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }

    let lastFrame = performance.now();
    function frame(now) {
      const dt = Math.min(0.25, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      const time = reduced ? 6 : now / 1000;
      let p = Math.min((now - state.t0) / state.dur, 1);
      if (reduced) p = 1;
      if (p >= 1 && state.from !== state.to) state.from = state.to;
      const mix = state.from === state.to ? 0 : smooth(p);
      // Exactly 0 once settled: sin(PI) is ~1e-16, which still lets the dropout hash punch holes.
      const bump = p >= 1 ? 0 : Math.sin(Math.PI * p);

      // Frame-rate independent easing (≈ 0.06 / 0.05 per frame at 60 fps).
      const k = reduced ? 1 : 1 - Math.pow(0.0245, dt);
      const km = 1 - Math.pow(0.046, dt);
      for (let i = 0; i < 2; i++) state.mouse[i] = lerp(state.mouse[i], state.mouseTarget[i], km);
      for (let i = 0; i < 3; i++) {
        state.offset[i] = lerp(state.offset[i], state.offsetTarget[i], k);
        state.ink[i] = lerp(state.ink[i], state.inkTarget[i], k);
      }
      state.crt = lerp(state.crt, state.crtTarget, k);
      onMouse?.(state.mouse);

      // Pass 1: shade into low-res texture
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, state.lw, state.lh);
      bindQuad(shadeProg);
      const su = shadeProg.u;
      gl.uniform2f(su.uLow, state.lw, state.lh);
      gl.uniform1f(su.uTime, time);
      gl.uniform1f(su.uFrom, state.from);
      gl.uniform1f(su.uTo, state.to);
      gl.uniform1f(su.uMix, mix);
      gl.uniform2f(su.uMouse, state.mouse[0], state.mouse[1]);
      gl.uniform3f(su.uOffset, ...state.offset);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Pass 2: dots to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, state.w, state.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      bindQuad(displayProg);
      const du = displayProg.u;
      gl.uniform2f(du.uRes, state.w, state.h);
      gl.uniform2f(du.uMousePx, ...state.mousePx);
      gl.uniform1f(du.uTime, time);
      gl.uniform1f(du.uDpr, state.dpr);
      // Lottes defaults are (0.031, 0.041); pushed further for a rounder tube.
      if (state.w < 900 * state.dpr) gl.uniform2f(du.uWarp, 0.03, 0.04);
      else gl.uniform2f(du.uWarp, 0.07, 0.09);
      gl.uniform1f(du.uCrt, state.crt);
      gl.uniform1f(du.uCell, BASE_CELL * state.dpr * (1 + 1.6 * bump));
      gl.uniform1f(du.uAscii, Math.min(1, bump * 1.3));
      gl.uniform1f(du.uGlitch, bump);
      gl.uniform1f(du.uGlyphs, GLYPHS.length);
      gl.uniform3f(du.uInk, ...state.ink);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, lumTex);
      gl.uniform1i(du.uLum, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, state.atlas);
      gl.uniform1i(du.uAtlas, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    return {
      shapes: SHAPES,
      setShape(i) {
        if (i === state.to) return;
        const now = performance.now();
        const p = Math.min((now - state.t0) / state.dur, 1);
        if (p < 1 && p > 0.5) state.from = state.to;
        state.to = i;
        state.t0 = now;
      },
      setLayout(x, y, scale) { state.offsetTarget = [x, y, scale]; },
      setInk(rgb) { state.inkTarget = rgb; },
      setCrt(v) { state.crtTarget = v; },
    };
  };
})();
