uniform sampler2D uNoise;
uniform sampler2D uMirror;
uniform float uTime;
uniform float uEnergy;
uniform mat4 uMatrix;
uniform vec3 uWater;
uniform vec4 uSeason;
varying vec3 vPosition;
varying vec4 vMirror;

vec2 wave(vec2 uv) {
  return texture2D(uNoise, uv).rg * 2.0 - 1.0;
}

vec2 rain(vec2 p) {
  vec2 tile = floor(p);
  vec2 hash = texture2D(uNoise, (tile + 0.5) / 512.0).rg;
  vec2 d = fract(p) - 0.18 - hash * 0.64;
  float radius = length(d);
  float age = fract(uTime * 0.72 + dot(hash, vec2(5.33, 8.4)));
  float delta = radius - age * 0.42;
  float ring = sin(delta * 165.0) * (1.0 - smoothstep(0.01, 0.065, abs(delta)));
  return ring * (1.0 - age) * d / (0.01 + radius);
}

void main() {
  vec3 view = vPosition - cameraPosition;
  float dist = length(view);
  view /= dist;
  vec2 p = vPosition.xz;
  float t = uTime;
  vec2 current = vec2(0.012, 0.018) * t;
  vec2 swells = wave(p * vec2(0.016, 0.046) + current * 0.4);
  vec2 normal = wave(p * vec2(0.049, 0.138) - current * 0.95) * 0.48;
  normal += wave(p * vec2(0.104, 0.30) + current * 1.63) * 0.28;
  normal += wave(p.yx * vec2(0.46, 0.073) - current * 1.16).yx * 0.22;
  normal += swells * 0.48;
  normal.y += (1.0 - smoothstep(7.0, 23.0, dist)) * 0.12 * sin(p.y * 5.1 - t * 1.4 + sin(p.x * 1.8 + t * 0.73) + swells.x);
  // Keep a band of fine cross-waves visible at glancing angles, where the
  // enormous vertical derivative of the world grid otherwise blurs entire rows.
  vec2 far = vec2(view.x * 1.52 + view.z * 0.39, log(1.0 + dist) * 0.44);
  float lod = smoothstep(12.0, 90.0, dist) * 1.14;
  vec2 breeze = textureLod(uNoise, far + current * 0.56, lod).rg * 2.0 - 1.0;
  vec2 capillary = textureLod(uNoise, far * vec2(2.17, 1.22) - current, lod + 0.3).rg * 2.0 - 1.0;
  normal += smoothstep(6.0, 26.0, dist) * (breeze * 0.43 + capillary * 0.25);
  if (uSeason.y > 0.0 && dist < 45.0)
    normal += rain(p * 1.35) * uSeason.y * (1.0 - smoothstep(14.0, 45.0, dist)) * 0.75;
  normal *= vec2(0.054, 0.119) * (1.0 + uEnergy * 0.17 + 0.24 * uSeason.y - 0.22 * uSeason.w);
  vec3 n = normalize(vec3(normal.x, 1.0, normal.y));

  vec3 reflected = reflect(view, n);
  vec3 delta = reflected - view * vec3(1.0, -1.0, 1.0);
  float ripple = (1.0 - smoothstep(10.0, 108.0, dist)) * 0.87;
  vec4 point = vMirror + uMatrix * vec4(delta * ripple * dist, 0.0);
  vec2 uv = 0.5 + 0.5 * point.xy / point.w;
  vec2 edge = smoothstep(vec2(0.0), vec2(0.035), min(uv, 1.0 - uv));
  vec3 reflection = texture2D(uMirror, uv).rgb;
  reflection = mix(uWater, reflection, edge.x * edge.y * step(0.0, point.w));
  float fresnel = pow(1.0 - clamp(dot(-view, n), 0.0, 1.0), 3.4);
  float visibility = 0.31 + 0.60 * fresnel;
  vec3 color = mix(uWater * (0.67 + normal.y), reflection * vec3(0.99, 0.95, 1.0), visibility);
  float sun = max(0.0, dot(reflected, normalize(vec3(0.0, 0.126, -1.0))));
  float glitter = pow(sun, 1760.0) + 0.34 * pow(sun, 175.0);
  color += uSeason.x * vec3(1.0, 0.75, 0.31) * glitter * (0.72 + uEnergy * 0.25);
  color *= 1.0 - 0.27 * smoothstep(6.8, 8.7, abs(p.x)) * (1.0 - smoothstep(10.8, 13.3, abs(p.y)));
  color += max(reflection - 0.76, vec3(0.0)) * 0.52;
  gl_FragColor = vec4(color, 1.0);
}
