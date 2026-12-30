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
uniform sampler2D u_tex;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_radius;
uniform float u_dispersion;

void main() {
  vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  vec2 delta = (v_uv - u_pointer) * aspect;
  float dist = length(delta);
  if (dist >= u_radius) {
    gl_FragColor = texture2D(u_tex, v_uv);
    return;
  }
  float t = dist / max(u_radius, 0.0001);
  float lens = pow(t, 2.2);
  vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);
  vec2 refractUv = u_pointer + (v_uv - u_pointer) / mix(1.22, 1.0, 1.0 - lens * 0.45);
  vec2 shift = (dir / aspect) * (lens * u_dispersion);
  float r = texture2D(u_tex, clamp(refractUv + shift, 0.0, 1.0)).r;
  float g = texture2D(u_tex, clamp(refractUv, 0.0, 1.0)).g;
  float b = texture2D(u_tex, clamp(refractUv - shift, 0.0, 1.0)).b;
  float rim = smoothstep(0.84, 0.99, t) * 0.16;
  gl_FragColor = vec4(vec3(r, g, b) + rim, 1.0);
}
