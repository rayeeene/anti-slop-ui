// MIT License - anti-slop-ui
// 4x4 ordered Bayer stipple dithering with smooth light/dark polarity control.

// --- VERTEX ---
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}

// --- FRAGMENT ---
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_polarity; // 0.0 = light paper, 1.0 = dark obsidian
uniform vec2 u_pointer;
uniform vec3 u_paper;
uniform vec3 u_ink;

varying vec2 v_uv;

float bayer4x4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int index = y * 4 + x;
  if (index == 0) return 0.0 / 16.0;
  if (index == 1) return 8.0 / 16.0;
  if (index == 2) return 2.0 / 16.0;
  if (index == 3) return 10.0 / 16.0;
  if (index == 4) return 12.0 / 16.0;
  if (index == 5) return 4.0 / 16.0;
  if (index == 6) return 14.0 / 16.0;
  if (index == 7) return 6.0 / 16.0;
  if (index == 8) return 3.0 / 16.0;
  if (index == 9) return 11.0 / 16.0;
  if (index == 10) return 1.0 / 16.0;
  if (index == 11) return 9.0 / 16.0;
  if (index == 12) return 15.0 / 16.0;
  if (index == 13) return 7.0 / 16.0;
  if (index == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  vec2 st = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  float wave = 0.5 + 0.5 * sin(st.x * 4.2 + u_time * 0.45) * cos(st.y * 3.1 - u_time * 0.35);
  float focus = smoothstep(0.55, 0.0, distance(st, u_pointer));
  float luma = clamp(st.y * 0.65 + wave * 0.35 - focus * 0.18, 0.0, 1.0);
  luma = mix(luma, 1.0 - luma, u_polarity);

  float threshold = bayer4x4(floor(gl_FragCoord.xy / 2.0));
  float bit = step(threshold, luma);
  vec3 col = mix(u_paper, u_ink, bit * 0.88);
  gl_FragColor = vec4(col, 1.0);
}
