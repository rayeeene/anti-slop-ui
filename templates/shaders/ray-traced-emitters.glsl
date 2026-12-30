// --- VERTEX ---
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}

// --- FRAGMENT ---
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform vec3 u_bg;
uniform vec3 u_emit;

float sdCircle(vec2 p, float r) {
  return length(p) - r;
}

float sceneSdf(vec2 p) {
  float a = sdCircle(p - vec2(-0.24, 0.08), 0.11);
  float b = sdCircle(p - vec2(0.24, -0.06), 0.085);
  return min(a, b);
}

float softShadow(vec2 ro, vec2 rd, float maxDist) {
  float res = 1.0;
  float t = 0.015;
  for (int i = 0; i < 20; i++) {
    float h = sceneSdf(ro + rd * t);
    if (h < 0.001) return 0.0;
    res = min(res, 6.0 * h / t);
    t += clamp(h, 0.02, 0.12);
    if (t > maxDist) break;
  }
  return clamp(res, 0.0, 1.0);
}

void main() {
  vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  vec2 p = (v_uv - 0.5) * aspect;
  vec2 lp = (u_pointer - 0.5) * aspect;
  float d = sceneSdf(p);
  vec2 toLight = lp - p;
  float lDist = length(toLight);
  vec2 rd = toLight / max(lDist, 0.0001);
  float sh = softShadow(p, rd, lDist);
  float atten = 1.0 / (1.0 + lDist * lDist * 5.2);
  vec3 col = u_bg + u_emit * atten * (0.25 + 0.75 * sh);
  if (d < 0.0) {
    col = mix(u_bg * 0.65, u_emit * 0.25, smoothstep(-0.02, 0.0, d));
  }
  gl_FragColor = vec4(col, 1.0);
}
