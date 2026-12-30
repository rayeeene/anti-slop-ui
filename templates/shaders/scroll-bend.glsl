// MIT License - anti-slop-ui
// DOM-synced scroll-velocity plane curvature + subtle chromatic micro-shift.

// --- VERTEX ---
attribute vec2 a_position;
attribute vec2 a_uv;

uniform float u_velocity;
uniform vec2 u_pointer;
uniform float u_time;

varying vec2 v_uv;
varying float v_curve;

void main() {
  v_uv = a_uv;
  vec2 pos = a_position;
  float strength = clamp(u_velocity * 0.0028, -0.14, 0.14);
  float arc = sin(a_uv.x * 3.14159265);
  float ripple = sin(a_uv.y * 6.2831853 + u_time * 1.4) * 0.004 * length(u_pointer - 0.5);
  pos.y += arc * strength + ripple;
  v_curve = abs(strength);
  gl_Position = vec4(pos, 0.0, 1.0);
}

// --- FRAGMENT ---
precision mediump float;

uniform sampler2D u_tex;
uniform float u_velocity;
uniform vec2 u_pointer;

varying vec2 v_uv;
varying float v_curve;

void main() {
  vec2 uv = clamp(v_uv, 0.0, 1.0);
  float dist = distance(uv, u_pointer);
  vec2 push = normalize(uv - u_pointer + 0.0001) * smoothstep(0.35, 0.0, dist) * 0.006;
  vec2 baseUv = clamp(uv + push, 0.0, 1.0);

  float shift = clamp(u_velocity * 0.00018, -0.006, 0.006);
  float r = texture2D(u_tex, clamp(baseUv + vec2(0.0, shift), 0.0, 1.0)).r;
  float g = texture2D(u_tex, baseUv).g;
  float b = texture2D(u_tex, clamp(baseUv - vec2(0.0, shift), 0.0, 1.0)).b;

  vec3 color = vec3(r, g, b);
  color *= 1.0 - v_curve * 0.12;
  gl_FragColor = vec4(color, 1.0);
}
