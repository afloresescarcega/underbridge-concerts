attribute vec4 seed;
uniform float uTime;
uniform float uEnergy;
uniform float uTrails;
uniform vec4 uSeason;
uniform sampler2D uHistory;
varying vec4 vTint;
varying vec2 vUv;

vec4 motes(float t, out float size) {
  float a = seed.x * 6.28318;
  float radius = 1.9 + 12.0 * seed.y;
  float shimmer = sin(a * 11.0 + t * (0.52 + seed.z));
  vec3 p = vec3(cos(a) * radius, 0.38 + 4.4 * seed.z, sin(a) * radius);
  p.x += 0.42 * sin(t * 0.15 + seed.z * 44.0);
  p.y += 0.24 * shimmer;
  p.z += 0.59 * cos(t * 0.21 + seed.w * 18.0);
  size = 0.044 + 0.145 * pow(seed.w, 5.0);
  float alpha = (0.38 + 0.32 * shimmer) * (0.36 + seed.w) * (0.78 + 0.48 * uEnergy);
  return vec4(p, alpha * dot(uSeason, vec4(1.0, 0.14, 0.42, 0.35)));
}

vec4 trail(float t, out float size) {
  float lane = floor(seed.z * 3.0);
  float u = fract(seed.x + t * (0.021 + lane * 0.004));
  float x = 2.0 * u - 1.0;
  float offset = x * 3.25 + 0.41 * sin(x * 4.2 - t * 0.39);
  float lead = abs(x) * 0.61 + 0.13 * lane;
  vec2 band = texture2D(uHistory, vec2(lead, 0.5)).rg;
  float spread = (seed.w - 0.5) * (0.027 + 0.52 * pow(seed.y, 4.0));
  float angle = (t * 0.55 + offset * 2.08 + lane * 2.094 + band.y * 0.72);
  float swell = 0.22 + 0.29 * sin(offset + t * 0.26) + 0.31 * band.x;
  float path = 0.98 + 0.28 * sin(offset * 1.8 - t * 0.31) + 0.64 * band.x;
  float y = path + sin(angle) * swell + spread;
  float z = -8.9 + 1.9 * sin(offset - t * 0.23) + (1.3 + band.y) * cos(angle) + spread;
  float brightness = 0.09 + 0.52 * pow(seed.y, 4.0);
  brightness *= (0.5 + 0.5 * sin(t * 1.99 + 23.0 * seed.z));
  float fade = smoothstep(0.01, 0.54, band.x) * (1.0 - smoothstep(0.62, 1.0, abs(x)));
  size = 0.066 + 0.085 * pow(seed.w, 14.0);
  return vec4(x * 8.2, max(0.04, y), z, brightness * fade * uTrails);
}

void main() {
  float size;
  vec4 p;
  if (gl_InstanceID < 580) p = motes(uTime, size);
  else p = trail(uTime, size);
  vec3 color = mat4x3(vec3(1.,.68,.27),vec3(.59,.77,1.),vec3(.37,1.,.81),vec3(1.,.64,.69)) * uSeason;
  color += vec3(.17,.22,.31) * seed.y;
  vec4 eye = modelViewMatrix * vec4(p.xyz, 1.0);
  eye.xy += position.xy * size;
  vTint = vec4(color, p.w * smoothstep(0.9, 1.8, -eye.z));
  vUv = uv;
  gl_Position = p.w > 0.001 ? projectionMatrix * eye : vec4(2.0,2.0,2.0,1.0);
}
