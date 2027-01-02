// MIT License - anti-slop-ui
// Vanilla WebGL image plane renderer with scroll-velocity bend, pointer ripple,
// full GL resource rebuild on webglcontextrestored, and runtime reduced-motion listener.

const VERT = `
attribute vec2 a_position;
attribute vec2 a_uv;
uniform float u_velocity;
uniform vec2 u_pointer;
varying vec2 v_uv;
void main() {
  v_uv = a_uv;
  vec2 pos = a_position;
  float arc = sin(a_uv.x * 3.14159265);
  pos.y += arc * clamp(u_velocity * 0.0028, -0.14, 0.14);
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_velocity;
uniform vec2 u_pointer;
varying vec2 v_uv;
void main() {
  vec2 uv = clamp(v_uv, 0.0, 1.0);
  float dist = distance(uv, u_pointer);
  vec2 push = normalize(uv - u_pointer + 0.0001) * smoothstep(0.35, 0.0, dist) * 0.006;
  vec2 baseUv = clamp(uv + push, 0.0, 1.0);
  float shift = clamp(u_velocity * 0.00018, -0.006, 0.006);
  float r = texture2D(u_tex, clamp(baseUv + vec2(0.0, shift), 0.0, 1.0)).r;
  float g = texture2D(u_tex, baseUv).g;
  float b = texture2D(u_tex, clamp(baseUv - vec2(0.0, shift), 0.0, 1.0)).b;
  gl_FragColor = vec4(r, g, b, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function createWebGLImagePlane({ img, canvas }) {
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const noop = { setVelocity() {}, refresh() {}, destroy() {} };
  if (!img || !canvas || mqReduced.matches) return noop;

  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return noop;

  const verts = new Float32Array([
    -1, -1, 0, 1,
     1, -1, 1, 1,
    -1,  1, 0, 0,
     1,  1, 1, 0,
  ]);

  let vs = null;
  let fs = null;
  let prog = null;
  let buf = null;
  let tex = null;
  let uVel = null;
  let uPtr = null;

  let targetVel = 0;
  let currentVel = 0;
  let ptrX = 0.5;
  let ptrY = 0.5;
  let ready = false;
  let visible = true;
  let contextLost = false;
  let destroyed = false;
  let rafId = 0;

  function disposeResources() {
    if (gl.isContextLost()) {
      tex = null; buf = null; prog = null; vs = null; fs = null;
      return;
    }
    if (tex) { gl.deleteTexture(tex); tex = null; }
    if (buf) { gl.deleteBuffer(buf); buf = null; }
    if (prog) { gl.deleteProgram(prog); prog = null; }
    if (vs) { gl.deleteShader(vs); vs = null; }
    if (fs) { gl.deleteShader(fs); fs = null; }
  }

  function initResources() {
    disposeResources();
    if (gl.isContextLost() || destroyed) return false;
    vs = compile(gl, gl.VERTEX_SHADER, VERT);
    fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { disposeResources(); return false; }

    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { disposeResources(); return false; }

    gl.useProgram(prog);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_position');
    const aUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

    uVel = gl.getUniformLocation(prog, 'u_velocity');
    uPtr = gl.getUniformLocation(prog, 'u_pointer');

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }

  function upload() {
    if (destroyed || contextLost || mqReduced.matches || !tex || !img.complete || img.naturalWidth === 0) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    ready = true;
    img.style.opacity = '0';
    schedule();
  }

  function resize() {
    if (destroyed || contextLost) return;
    const isMobile = window.innerWidth <= 640;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      schedule();
    }
  }

  function render() {
    if (destroyed || contextLost || mqReduced.matches || !ready || !visible || document.hidden || !prog) {
      rafId = 0;
      return;
    }
    currentVel += (targetVel - currentVel) * 0.14;
    targetVel *= 0.88;
    if (Math.abs(currentVel) < 0.05) currentVel = 0;

    gl.uniform1f(uVel, currentVel);
    gl.uniform2f(uPtr, ptrX, ptrY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (Math.abs(currentVel) > 0.05) rafId = requestAnimationFrame(render);
    else rafId = 0;
  }

  function schedule() {
    if (!rafId && ready && visible && !document.hidden && !destroyed && !contextLost && !mqReduced.matches) {
      rafId = requestAnimationFrame(render);
    }
  }

  function onPointerMove(e) {
    if (mqReduced.matches || contextLost) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ptrX = (e.clientX - r.left) / r.width;
    ptrY = (e.clientY - r.top) / r.height;
    schedule();
  }

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
    ready = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    img.style.opacity = '';
  }

  function onContextRestored() {
    contextLost = false;
    if (destroyed || mqReduced.matches) return;
    if (initResources()) {
      resize();
      upload();
    }
  }

  function onReducedChange() {
    if (mqReduced.matches) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      ready = false;
      img.style.opacity = '';
    } else if (!contextLost && !destroyed) {
      if (!prog) initResources();
      resize();
      upload();
    }
  }

  function onVisibility() {
    if (!document.hidden && visible) schedule();
  }

  if (!initResources()) return noop;

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) schedule();
  });
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  document.addEventListener('visibilitychange', onVisibility);
  mqReduced.addEventListener?.('change', onReducedChange);
  img.addEventListener('load', upload);

  resize();
  upload();

  return {
    setVelocity(v) {
      if (mqReduced.matches || contextLost) return;
      targetVel = v;
      schedule();
    },
    refresh: resize,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibility);
      mqReduced.removeEventListener?.('change', onReducedChange);
      img.removeEventListener('load', upload);
      img.style.opacity = '';
      disposeResources();
    },
  };
}
