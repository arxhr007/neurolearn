// A brain made of ink grains: two folded hemispheres, temporal lobes, cerebellum
// and stem, drawn with raw WebGL on a transparent canvas. It breathes, turns a
// little, moves away from the pointer and comes apart as the page scrolls.

const VERT = `
attribute vec3 aPos;
attribute vec3 aStart;
attribute vec2 aInfo;            // random seed, ridge height
uniform float uTime, uYaw, uPitch, uScatter, uAssemble, uAspect, uScale, uDpr;
uniform vec2 uMouse;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float seed = aInfo.x, ridge = aInfo.y;
  vec3 p = aPos * (1.0 + 0.012 * sin(uTime * 1.3 + seed * 6.283));

  float ease = 1.0 - pow(1.0 - clamp(uAssemble * 1.35 - seed * 0.35, 0.0, 1.0), 3.0);
  p = mix(aStart, p, ease * (1.0 - uScatter * (0.35 + 0.65 * seed)));

  float cy = cos(uYaw), sy = sin(uYaw), cx = cos(uPitch), sx = sin(uPitch);
  p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);

  float w = 3.4 - p.z;
  float f = 3.0 * uScale;
  vec2 clip = vec2(p.x * f / uAspect, p.y * f);

  vec2 d = (clip / w - uMouse) * vec2(uAspect, 1.0);
  float push = smoothstep(0.28, 0.0, length(d));
  clip += normalize(d + 1e-5) * push * 0.08 * w / vec2(uAspect, 1.0);

  gl_Position = vec4(clip, 0.0, w);
  gl_PointSize = uDpr * (1.5 + 2.2 * seed * seed) * 3.3 / w;

  float depth = smoothstep(-0.45, 0.65, p.z);
  float pulse = smoothstep(0.985, 1.0, sin(p.z * 3.5 + p.y * 2.2 - uTime * 1.4));
  float red = max(clamp(pulse + push, 0.0, 1.0), step(0.992, seed));
  vColor = mix(vec3(0.09, 0.085, 0.08), vec3(0.8, 0.13, 0.17), red);
  vAlpha = mix(0.12, 0.92, depth) * (0.4 + 0.6 * ridge) + red * 0.3;
}`;

const FRAG = `
precision mediump float;
uniform float uLine;
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (uLine > 0.0) { gl_FragColor = vec4(vColor, vAlpha * 0.16 * uLine); return; }
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.2, d));
}`;

const rand = (a, b) => a + Math.random() * (b - a);

function onSphere() {
  const z = rand(-1, 1), t = rand(0, Math.PI * 2), r = Math.sqrt(1 - z * z);
  return [r * Math.cos(t), r * Math.sin(t), z];
}

// Ridge height for a surface point, or 0 to drop it. Winding level sets of the
// field are used as the folds of the cortex.
function ridgeAt(x, y, z) {
  const n = Math.abs(Math.sin(6.2 * x + 2.4 * Math.sin(4.1 * y))
                   + Math.sin(6.2 * y + 2.4 * Math.sin(4.1 * z))
                   + Math.sin(6.2 * z + 2.4 * Math.sin(4.1 * x)));
  if (n < 0.24) return 1 - n;
  return Math.random() < 0.035 ? 0.3 : 0;
}

// Each part returns [x, y, z, ridge].
function hemisphere() {
  for (;;) {
    const [ux, uy, uz] = onSphere();
    const g = ridgeAt(ux, uy, uz);
    if (!g) continue;
    const side = Math.random() < 0.5 ? -1 : 1;
    const r = 0.92 + 0.09 * g;
    const z = uz * r;
    let y = uy * 0.77 * r * (1 - 0.1 * Math.max(0, z - 0.3));
    if (y < -0.24) y = -0.24 + (y + 0.24) * 0.5;     // flatter underside
    const fissure = -0.02 - (z - 0.1) * 0.42;        // gap above the temporal lobe
    if (z > -0.2 && z < 0.62 && Math.abs(y - fissure) < 0.045) continue;
    const x = side * (0.045 + Math.abs(ux) * 0.64 * r * (1 - 0.14 * Math.max(0, z) ** 2));
    return [x, y + 0.16, z, g];
  }
}

function temporal() {
  for (;;) {
    const [ux, uy, uz] = onSphere();
    const g = ridgeAt(ux + 2, uy, uz);
    if (!g) continue;
    const side = Math.random() < 0.5 ? -1 : 1;
    const r = 0.92 + 0.09 * g;
    const z = uz * 0.52 * r;
    return [side * (0.36 + ux * side * 0.27 * r), uy * 0.24 * r - 0.2 - z * 0.3, z + 0.14, g];
  }
}

function cerebellum() {
  for (;;) {
    const [x, y, z] = onSphere();
    if (Math.sin(y * 24) < -0.2) continue;           // horizontal banding
    return [x * 0.46, y * 0.25 - 0.42, z * 0.36 - 0.6, 0.55 + 0.45 * Math.max(0, Math.sin(y * 24))];
  }
}

function stem() {
  const t = Math.random(), a = rand(0, Math.PI * 2), r = 0.13 - 0.06 * t;
  return [Math.cos(a) * r, -0.34 - t * 0.54, -0.24 + t * 0.12 + Math.sin(a) * r, 0.75];
}

function build(small) {
  const n = small ? 12000 : 26000;
  const pos = new Float32Array(n * 3), start = new Float32Array(n * 3), info = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const pick = Math.random();
    const [x, y, z, ridge] = pick < 0.72 ? hemisphere() : pick < 0.86 ? temporal() : pick < 0.96 ? cerebellum() : stem();
    const s = onSphere(), far = rand(1.4, 2.6);
    pos.set([x, y, z], i * 3);
    start.set([s[0] * far, s[1] * far, s[2] * 1.3], i * 3);
    info.set([Math.random(), ridge], i * 2);
  }
  const links = [];
  const want = small ? 400 : 900;
  for (let tries = 0; links.length < want * 2 && tries < 300000; tries++) {
    const a = (Math.random() * n) | 0, b = (Math.random() * n) | 0;
    const d = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
    if (a !== b && d < 0.12) links.push(a, b);
  }
  return { n, pos, start, info, links: new Uint16Array(links) };
}

/**
 * Starts the animation. `state` is read every frame:
 * { scroll: pages scrolled, mouse: [x, y] in this canvas's clip space or null, paused }
 * Returns a cleanup function, or null when WebGL is unavailable.
 */
export function startBrain(canvas, state) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const data = build(window.innerWidth < 768);
  const buffers = [];
  const buffer = (target, array) => {
    const buf = gl.createBuffer();
    buffers.push(buf);
    gl.bindBuffer(target, buf);
    gl.bufferData(target, array, gl.STATIC_DRAW);
  };
  for (const [name, array, size] of [['aPos', data.pos, 3], ['aStart', data.start, 3], ['aInfo', data.info, 2]]) {
    buffer(gl.ARRAY_BUFFER, array);
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }
  buffer(gl.ELEMENT_ARRAY_BUFFER, data.links);

  const u = Object.fromEntries(['uTime', 'uYaw', 'uPitch', 'uScatter', 'uAssemble', 'uAspect', 'uScale', 'uDpr', 'uMouse', 'uLine']
    .map(name => [name, gl.getUniformLocation(program, name)]));

  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let frame, last = performance.now(), time = 0;
  const born = performance.now();
  let scroll = state.scroll, mx = 0, my = 0;

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.paused) time += dt;
    scroll += (state.scroll - scroll) * 0.08;
    mx += ((state.mouse ? state.mouse[0] : 0) - mx) * 0.05;
    my += ((state.mouse ? state.mouse[1] : 0) - my) * 0.05;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const assemble = state.paused ? 1 : Math.min(1, (now - born) / 2600);
    const scatter = Math.min(0.85, scroll * 1.1);

    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uYaw, -1.42 + Math.sin(time * 0.2) * 0.3 + scroll * 0.9 + mx * 0.25);
    gl.uniform1f(u.uPitch, 0.12 - my * 0.15);
    gl.uniform1f(u.uScatter, scatter);
    gl.uniform1f(u.uAssemble, assemble);
    gl.uniform1f(u.uAspect, w / h);
    gl.uniform1f(u.uScale, Math.min(0.9, (w / h) * 0.78));
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform2f(u.uMouse, state.mouse ? state.mouse[0] : 9, state.mouse ? state.mouse[1] : 9);

    gl.clear(gl.COLOR_BUFFER_BIT);
    const synapses = Math.max(0, (assemble - 0.8) * 5) * Math.max(0, 1 - scatter * 3);
    if (synapses > 0) {
      gl.uniform1f(u.uLine, synapses);
      gl.drawElements(gl.LINES, data.links.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.uniform1f(u.uLine, 0);
    gl.drawArrays(gl.POINTS, 0, data.n);
  };
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    buffers.forEach(b => gl.deleteBuffer(b));
    gl.deleteProgram(program);
  };
}
