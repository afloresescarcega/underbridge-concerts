uniform float uTime;
uniform float uSeed;
uniform vec4 uSeason;
varying float vAlpha;

void main() {
  float i = float(gl_InstanceID);
  float t = uTime + 15.5 + 6.0 * uSeed;
  float flock = floor(t / 58.0);
  float phase = fract((flock + 0.5) * 0.618 + uSeed);
  float signX = mod(flock, 2.0) == 0.0 ? 1.0 : -1.0;
  float progress = mod(t, 58.0);
  float behind = i * 2.47 + 0.71 * sin(i * 41.87);
  float lane = mod(i,2.0) == 0.0 ? -1.0 : 1.0;
  float time = progress - 16.0 - behind / 6.8;
  float x = signX * time * (6.0 + phase * 1.6);
  float z = -72.0 + 21.0 * sin(time * 0.129 + phase * 3.14) + behind * lane * 0.67;
  float y = 11.2 + phase * 3.5 + 2.6 * sin(time * 0.39 + phase * 12.0)
           + 0.47 * i * lane + sin(0.91*t + 19.3*i) * 0.69;
  float turn = signX * 1.57 - 0.48 * cos(time * 0.129 + phase * 3.14);
  float bank = 0.22 + 0.41 * sin(time * 0.39 + i * 0.23);
  float beating = smoothstep(-0.38,0.45, sin(1.32*t + i * 2.1));
  float wing = 0.07 + 0.72 * sin(t * (14.3 + 0.17*i) + 3.3*i) * beating;
  vec3 p = position;
  p.y += abs(p.x) * sin(wing) + p.x * bank;
  p.x *= cos(wing);
  p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
  p += vec3(x, y, z);
  vAlpha = (uSeason.x + uSeason.w) * 0.83 * (1.0 - smoothstep(78.0, 92.0, abs(x)));
  if (cameraPosition.y < 0.0) vAlpha *= 0.1;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
