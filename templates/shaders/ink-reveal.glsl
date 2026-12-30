// MIT License - anti-slop-ui
// Organic editorial ink-bleed wipe reveal with zero neon glow slop.

// --- VERTEX ---
attribute vec2 a_position;
attribute vec2 a_uv;
varying vec2 v_uv;

void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_position, 0.0, 1.0);
}

// --- FRAGMENT ---
precision mediump float;

uniform sampler2D u_tex;
uniform float u_progress; // 0.0 = hidden, 1.0 = fully revealed
uniform vec2 u_resolution;
uniform vec3 u_paper;

varying vec2 v_uv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 nUv = vec2(v_uv.x * aspect, v_uv.y) * 5.0;
  float n = valueNoise(nUv) * 0.65 + valueNoise(nUv * 2.1) * 0.35;

  float edge = u_progress * 1.35 - 0.175;
  float gradient = v_uv.y * 0.55 + n * 0.45;
  float mask = smoothstep(edge + 0.06, edge - 0.06, gradient);

  vec3 imgColor = texture2D(u_tex, v_uv).rgb;
  vec3 finalColor = mix(u_paper, imgColor, mask);
  gl_FragColor = vec4(finalColor, 1.0);
}
