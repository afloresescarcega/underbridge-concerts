attribute vec4 seed;
uniform float uTime;
uniform vec4 uSeason;
varying vec4 vTint;
varying vec2 vUv;
varying float vPetal;

void main() {
  float t = uTime;
  bool rain = gl_InstanceID < 3900;
  bool snow = gl_InstanceID < 4990 && !rain;
  vPetal = (rain || snow) ? 0.0 : 1.0;
  float intensity = rain ? uSeason.y : (snow ? uSeason.z : uSeason.w);
  float speed = rain ? 0.91 : 0.041;
  float fall = fract(seed.y - t * (0.45 + seed.w) * speed);
  vec3 p = vec3((seed.x-0.5)*32.0, 0.04 + fall * 10.0, -12.6 - 16.0*seed.z);
  vec2 quad = position.xy;
  float alpha = intensity * smoothstep(0.0,0.12,1.0-fall) * smoothstep(0.0,0.025,fall);
  if (rain) {
    p.x += fall * 0.78;
    quad *= vec2(0.017, 0.19 + seed.w * 0.22);
    quad.x += quad.y * 0.078;
    vTint = vec4(0.71,0.84,1.0,alpha*(0.06+0.17*seed.w));
  } else {
    float angle = seed.x * 57.1 + t * (0.47 + 0.57 * seed.z);
    p.x += sin(angle * 0.6) * 0.95 + (1.0 - fall) * 3.6;
    p.z += cos(angle * 0.75 + 3.0) * 1.34 + (1.0-seed.z) * (1.0 - fall) * 10.0;
    quad *= (snow ? 0.066 : 0.11) * (0.48 + seed.w);
    quad.x *= mix(1.0,0.66 * (0.2 + 0.8 * abs(sin(angle * 2.4))),vPetal);
    quad = mat2(cos(angle),sin(angle),-sin(angle),cos(angle)) * quad;
    vec3 color = snow ? vec3(0.88,0.96,1.0) : vec3(1.0,0.86,0.9);
    vTint = vec4(color,alpha*(0.18 + seed.w * 0.72 + 0.18 * vPetal));
  }
  vec4 eye = modelViewMatrix * vec4(p,1.0);
  eye.xy += quad;
  vUv = uv;
  gl_Position = alpha > 0.001 ? projectionMatrix * eye : vec4(2.0,2.0,2.0,1.0);
}
