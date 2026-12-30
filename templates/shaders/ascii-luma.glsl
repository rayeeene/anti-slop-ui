// MIT License - anti-slop-ui
// Monochrome / single-accent luminance dot-matrix shader with calm typography pocket.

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
uniform vec2 u_resolution;
uniform vec2 u_cells;  // e.g., vec2(96.0, 54.0)
uniform vec3 u_ink;
uniform vec3 u_bg;
uniform vec4 u_pocket; // x, y, width, height in normalized UV for calm text area

varying vec2 v_uv;

void main() {
  vec2 gridUv = floor(v_uv * u_cells) / max(u_cells, vec2(1.0));
  vec2 localUv = fract(v_uv * u_cells) - 0.5;

  vec3 sampleCol = texture2D(u_tex, clamp(gridUv + 0.5 / max(u_cells, vec2(1.0)), 0.0, 1.0)).rgb;
  float luma = dot(sampleCol, vec3(0.2126, 0.7152, 0.0722));

  // Calm typography pocket dims density behind readable overlay text
  float inPocketX = smoothstep(u_pocket.x - 0.06, u_pocket.x + 0.04, v_uv.x)
                  * smoothstep(u_pocket.x + u_pocket.z + 0.06, u_pocket.x + u_pocket.z - 0.04, v_uv.x);
  float inPocketY = smoothstep(u_pocket.y - 0.06, u_pocket.y + 0.04, v_uv.y)
                  * smoothstep(u_pocket.y + u_pocket.w + 0.06, u_pocket.y + u_pocket.w - 0.04, v_uv.y);
  float pocketMask = 1.0 - (inPocketX * inPocketY * 0.85);

  float radius = mix(0.06, 0.44, luma) * pocketMask;
  float dotShape = smoothstep(radius, radius - 0.08, length(localUv));

  vec3 col = mix(u_bg, u_ink, dotShape * clamp(luma * 1.15, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
