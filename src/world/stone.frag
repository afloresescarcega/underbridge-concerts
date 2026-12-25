uniform sampler2D uBlocks;
uniform sampler2D uNoise;
uniform vec3 uStone;
uniform vec3 uLight;
uniform vec3 uSky;
uniform vec4 uSeason;
uniform float uTime;
uniform float uEnergy;
varying vec2 vUv;
varying vec3 vWorld;
varying float vTone;

void main() {
  vec3 p = vWorld;
  float h = p.y;
  float end = smoothstep(7.0, 12.5, -p.z) + 0.33 * smoothstep(10.0, 18.0, p.z);
  vec3 block = texture2D(uBlocks, vUv).rgb;
  float damp = texture2D(uNoise, vUv * 0.26).b;
  float grain = texture2D(uBlocks, vUv * 2.73).r;
  vec3 rock = (0.48 + 0.56 * damp) * pow(block, vec3(1.32)) * (0.85 + grain * 0.32);
  float edge = pow(clamp(-p.z / 12.5, 0.0, 1.0), 16.0);
  float shadow = 0.3 + 0.7 * smoothstep(0.015, 0.83, h + damp * 0.26);
  float occlusion = 0.61 + 0.39 * smoothstep(0.44, 1.06, abs(mod(p.z, 4.75) - 2.375));

  vec3 lamp = vec3(6.62, 3.22, 10.7);
  vec3 delta = vec3(abs(p.x), h, abs(p.z)) - lamp;
  float fire = 0.91 + 0.025 * sin(uTime * 3.8) + 0.13 * uEnergy;
  float lantern = 1.0 / (0.72 + dot(delta, delta));
  vec3 side = vec3(abs(p.x) - 7.7, p.y - 2.84, mod(p.z + 3.55, 7.1) - 3.55);
  lantern += (1.0 - smoothstep(7.1, 11.0, abs(p.z))) / (0.62 + dot(side, side));
  vec2 wave = p.xz * 0.085 + p.y * 0.16;
  float caustics = texture2D(uNoise, wave + vec2(uTime * 0.012, 0.0)).b;
  caustics *= texture2D(uNoise, wave.yx * 0.59 - uTime * 0.013).b;
  float caustic = 0.48 * smoothstep(0.19, 0.79, caustics) * (0.45 + 0.7 * end);

  vec3 light = uStone * (0.31 + end * 0.17 + edge * 0.38 + caustic);
  light += uLight * (lantern * 2.9 * fire + uSeason.x * edge * 0.42);
  vec3 color = rock * light * shadow * vTone * occlusion;
  color += vec3(0.022, 0.019, 0.032) + uSky * 0.033;
  color += vec3(0.13,0.045,0.022) * end * uSeason.x * 0.34;
  float mist = (1.0 - exp(-max(0.0, p.z - 13.0) * 0.033));
  color = mix(color, uSky * 0.65 + uLight * 0.12, mist);
  gl_FragColor = vec4(color, 1.0);
}
