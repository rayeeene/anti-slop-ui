/**
 * webgl-monolith.js - Zero-dependency pure WebGL2 extruded architectural monolith sculpture.
 * Builds 3 solid architectural slabs + deterministic orbiting micro-cubes with Blinn-Phong
 * specular, cursor-tracked accent rim light, Fresnel edge sheen, scroll-coupled tilt/dolly,
 * transparent alpha blending (zero rectangle seam), and automatic Canvas2D fallback.
 * MIT License.
 */

function hexToUnitRgb(hex) {
  const clean = String(hex || '#D96B27').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.85, 0.42, 0.15];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function pushTri(pos, norm, mat, a, b, c, n, m) {
  pos.push(...a, ...b, ...c);
  norm.push(...n, ...n, ...n);
  mat.push(m, m, m);
}

function addBox(pos, norm, mat, cx, cy, cz, sx, sy, sz, mId) {
  const x0 = cx - sx, x1 = cx + sx;
  const y0 = cy - sy, y1 = cy + sy;
  const z0 = cz - sz, z1 = cz + sz;
  const faces = [
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
  ];
  for (const [a, b, c, d, n] of faces) {
    pushTri(pos, norm, mat, a, b, c, n, mId);
    pushTri(pos, norm, mat, a, c, d, n, mId);
  }
}

function buildMonolithGeometry(shardCount) {
  const pos = [];
  const norm = [];
  const mat = [];

  // 3 staggered solid architectural monolith slabs
  addBox(pos, norm, mat, -0.34, 0.04, 0.0, 0.14, 0.72, 0.22, 0.0);
  addBox(pos, norm, mat, 0.02, 0.16, 0.08, 0.14, 0.56, 0.24, 0.85);
  addBox(pos, norm, mat, 0.36, -0.08, -0.06, 0.14, 0.64, 0.20, 0.35);

  // Subtle horizontal datum crossbar
  addBox(pos, norm, mat, 0.0, -0.28, -0.04, 0.56, 0.04, 0.08, 0.5);

  // Deterministic orbiting micro-cubes
  let seed = 4219;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const count = Math.max(0, Math.min(64, Number(shardCount) || 24));
  for (let i = 0; i < count; i++) {
    const ang = (i / Math.max(1, count)) * Math.PI * 2 + rand() * 0.3;
    const rad = 1.08 + rand() * 0.88;
    const elev = (rand() - 0.5) * 1.1;
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad * 0.82;
    const sz = 0.026 + rand() * 0.05;
    addBox(pos, norm, mat, cx, elev, cz, sz, sz * (0.7 + rand() * 0.8), sz, i % 5 === 0 ? 1.0 : 0.2);
  }

  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(norm),
    materials: new Float32Array(mat),
    vertexCount: pos.length / 3,
  };
}

function mat4Perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4ModelView(rx, ry, rz, tz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return new Float32Array([
    cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy, 0,
    -sz * cx, cz * cx, sx, 0,
    cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy, 0,
    0, 0, tz, 1,
  ]);
}

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const VERT_SRC = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aMat;
uniform mat4 uProj;
uniform mat4 uView;
uniform float uTime;
out vec3 vNormal;
out vec3 vViewPos;
out float vMat;
void main() {
  vec3 p = aPos;
  if (length(aPos.xz) > 0.98) {
    p.y += sin(uTime * 1.1 + aPos.x * 2.1 + aPos.z * 1.6) * 0.04;
  }
  vec4 vp = uView * vec4(p, 1.0);
  vViewPos = vp.xyz;
  vNormal = mat3(uView) * aNormal;
  vMat = aMat;
  gl_Position = uProj * vp;
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vViewPos;
in float vMat;
uniform vec3 uKeyLight;
uniform vec3 uRimLight;
uniform vec3 uBase;
uniform vec3 uBone;
uniform vec3 uAccent;
uniform float uImpulse;
out vec4 outColor;
void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vViewPos);
  vec3 L1 = normalize(uKeyLight);
  vec3 L2 = normalize(uRimLight);

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 40.0);
  float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 22.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

  vec3 base = mix(uBase, uBase * 1.65, smoothstep(0.0, 0.5, vMat));
  vec3 col = base * (0.4 + diff1 * 0.72)
           + uBone * (spec1 * 0.78 + fresnel * 0.34)
           + uAccent * (diff2 * 0.42 + spec2 * 0.92 + fresnel * (0.36 + uImpulse * 0.42));

  if (vMat > 0.78) {
    col = mix(col, uAccent * (1.02 + uImpulse * 0.32), 0.48);
  }
  outColor = vec4(col, 1.0);
}`;

function createFallback2D(canvas, accent, bone, base) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setScroll() {}, pulse() {}, destroy() {} };
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 1, height = 1, dpr = 1, rafId = 0, visible = true, destroyed = false, lastDraw = 0;
  let scrollProgress = 0;
  const t0 = performance.now();

  function measure() {
    const r = canvas.getBoundingClientRect();
    width = Math.max(160, Math.round(r.width));
    height = Math.max(120, Math.round(r.height));
    dpr = Math.min(window.innerWidth <= 640 ? 2 : 1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(sec) {
    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const unit = Math.min(width, height) * 0.14;
    const shift = Math.sin(sec * 0.6) * unit * 0.12;
    const slabs = [
      { x: -1.15, y: 0.1 + scrollProgress * 0.1, h: 2.3, col: base },
      { x: 0, y: -0.25 - shift * 0.02, h: 1.9, col: accent },
      { x: 1.15, y: 0.25 - scrollProgress * 0.1, h: 2.1, col: base },
    ];
    for (const s of slabs) {
      const x = cx + s.x * unit - unit * 0.34;
      const y = cy - s.h * unit * 0.5 + s.y * unit;
      ctx.fillStyle = s.col;
      ctx.strokeStyle = bone;
      ctx.lineWidth = 1.2;
      ctx.fillRect(x, y, unit * 0.68, s.h * unit);
      ctx.strokeRect(x, y, unit * 0.68, s.h * unit);
    }
  }

  function loop(now) {
    if (destroyed || !visible || mqReduced.matches) { rafId = 0; return; }
    if (now - lastDraw >= 33) {
      lastDraw = now;
      draw((now - t0) * 0.001);
    }
    rafId = requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(() => { measure(); draw(0); });
  ro.observe(canvas);
  const io = new IntersectionObserver((en) => {
    visible = en[0]?.isIntersecting ?? true;
    if (visible && !rafId && !mqReduced.matches) rafId = requestAnimationFrame(loop);
  });
  io.observe(canvas);
  measure();
  draw(0);
  if (!mqReduced.matches) rafId = requestAnimationFrame(loop);

  return {
    setScroll(p) { scrollProgress = Math.max(0, Math.min(1, p)); },
    pulse() {},
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      disposeGL();
    },
  };
}

export function createWebglMonolith(canvas, {
  accent = '#D96B27',
  bone = '#EDECEC',
  base = '#1A1A1F',
  shards = 24,
} = {}) {
  if (!canvas) return { setScroll() {}, pulse() {}, destroy() {} };

  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return createFallback2D(canvas, accent, bone, base);

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const accentRgb = hexToUnitRgb(accent);
  const boneRgb = hexToUnitRgb(bone);
  const baseRgb = hexToUnitRgb(base);

  let prog = null, vao = null, mesh = null, uniforms = {};
  let vsRef = null, fsRef = null, buffers = [];
  let width = 1, height = 1, dpr = 1;
  let visible = true, destroyed = false, contextLost = false;
  let rafId = 0, lastDraw = 0, lastSec = 0;
  let scrollProgress = 0, impulse = 0;
  let px = 0, py = 0, tpx = 0, tpy = 0;
  const t0 = performance.now();

  function disposeGL() {
    if (gl.isContextLost()) {
      prog = null; vao = null; vsRef = null; fsRef = null; buffers = [];
      return;
    }
    for (const b of buffers) { try { gl.deleteBuffer(b); } catch {} }
    buffers = [];
    if (vao) { try { gl.deleteVertexArray(vao); } catch {} vao = null; }
    if (prog) { try { gl.deleteProgram(prog); } catch {} prog = null; }
    if (vsRef) { try { gl.deleteShader(vsRef); } catch {} vsRef = null; }
    if (fsRef) { try { gl.deleteShader(fsRef); } catch {} fsRef = null; }
  }

  function initGL() {
    disposeGL();
    if (gl.isContextLost()) return false;
    vsRef = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    fsRef = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vsRef || !fsRef) { disposeGL(); return false; }
    prog = gl.createProgram();
    gl.attachShader(prog, vsRef);
    gl.attachShader(prog, fsRef);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { disposeGL(); return false; }

    mesh = buildMonolithGeometry(shards);
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const pBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const mBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, mBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.materials, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    buffers = [pBuf, nBuf, mBuf];

    uniforms = {
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uView: gl.getUniformLocation(prog, 'uView'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uKeyLight: gl.getUniformLocation(prog, 'uKeyLight'),
      uRimLight: gl.getUniformLocation(prog, 'uRimLight'),
      uBase: gl.getUniformLocation(prog, 'uBase'),
      uBone: gl.getUniformLocation(prog, 'uBone'),
      uAccent: gl.getUniformLocation(prog, 'uAccent'),
      uImpulse: gl.getUniformLocation(prog, 'uImpulse'),
    };
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    return true;
  }

  if (!initGL()) return createFallback2D(canvas, accent, bone, base);

  function measure() {
    if (contextLost) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(160, Math.round(rect.width));
    height = Math.max(120, Math.round(rect.height));
    dpr = Math.min(window.innerWidth <= 640 ? 2 : 1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw(sec) {
    if (contextLost || !prog || !vao) return;
    lastSec = sec;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);

    const aspect = width / Math.max(1, height);
    const proj = mat4Perspective(0.62, aspect, 0.1, 20.0);
    const rx = 0.22 + Math.sin(sec * 0.45) * 0.08 + py * 0.22 + scrollProgress * 0.36;
    const ry = -0.32 + sec * (0.24 + impulse * 1.1) + px * 0.46 + scrollProgress * 1.2;
    const rz = -0.04 + Math.cos(sec * 0.32) * 0.04;
    const tz = -3.75 + Math.min(0.6, scrollProgress * 1.0);
    const view = mat4ModelView(rx, ry, rz, tz);

    gl.uniformMatrix4fv(uniforms.uProj, false, proj);
    gl.uniformMatrix4fv(uniforms.uView, false, view);
    gl.uniform1f(uniforms.uTime, sec);
    gl.uniform3f(uniforms.uKeyLight, 0.55 + px * 0.55, 0.72 - py * 0.35, 0.9);
    gl.uniform3f(uniforms.uRimLight, -0.85 + px * 0.4, -0.25 + py * 0.35, 0.42);
    gl.uniform3f(uniforms.uBase, baseRgb[0], baseRgb[1], baseRgb[2]);
    gl.uniform3f(uniforms.uBone, boneRgb[0], boneRgb[1], boneRgb[2]);
    gl.uniform3f(uniforms.uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
    gl.uniform1f(uniforms.uImpulse, impulse);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.vertexCount);
  }

  function loop(now) {
    if (destroyed || !visible || mqReduced.matches || contextLost) { rafId = 0; return; }
    if (now - lastDraw >= 32) {
      lastDraw = now;
      px += (tpx - px) * 0.08;
      py += (tpy - py) * 0.08;
      impulse *= 0.94;
      if (impulse < 0.008) impulse = 0;
      draw((now - t0) * 0.001);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (mqReduced.matches) { draw(0.35); return; }
    if (!rafId && visible && !destroyed && !contextLost) rafId = requestAnimationFrame(loop);
  }

  const onMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    tpx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
    tpy = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
  };
  const onLeave = () => { tpx = 0; tpy = 0; };
  const onVis = () => { if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; } else start(); };
  const onReduced = () => { if (mqReduced.matches && rafId) { cancelAnimationFrame(rafId); rafId = 0; draw(0.35); } else start(); };
  const onLost = (e) => { e.preventDefault(); contextLost = true; if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } };
  const onRestored = () => { contextLost = false; initGL(); measure(); draw(lastSec); start(); };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  mqReduced.addEventListener?.('change', onReduced);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const ro = new ResizeObserver(() => { measure(); draw(lastSec); });
  ro.observe(canvas);
  const io = new IntersectionObserver((en) => {
    visible = en[0]?.isIntersecting ?? true;
    if (visible) start();
    else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  });
  io.observe(canvas);

  measure();
  draw(mqReduced.matches ? 0.35 : 0);
  start();

  return {
    setScroll(p) { scrollProgress = Math.max(0, Math.min(1, p)); },
    pulse() { impulse = 1; },
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      mqReduced.removeEventListener?.('change', onReduced);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      ro.disconnect();
      io.disconnect();
      disposeGL();
    },
  };
}
