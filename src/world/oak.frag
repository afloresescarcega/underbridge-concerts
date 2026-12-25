uniform sampler2D uWood;
uniform vec3 uSky;
uniform vec3 uLight;
uniform vec3 uStone;
uniform vec4 uSeason;
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vFinish;

void main() {
  vec3 p = vPosition;
  vec3 grain = texture2D(uWood, vUv).rgb;
  vec3 n = normalize(vNormal);
  vec3 incident = normalize(p - cameraPosition);
  vec3 reflected = reflect(incident, n);
  float radius = length(p.xz);
  float front = 1.0 - smoothstep(-1.56, -0.06, p.z);
  float warm = 0.18 + 0.58 * (uSeason.x + uSeason.w);
  float shine = max(0.0, dot(reflected, normalize(vec3(-0.17, 1.0, -0.7))));
  float gleam = pow(shine, 7.0) * warm;
  float edges = 1.0 - smoothstep(1.211,1.31,radius);
  vec3 indirect = uSky * 0.29 + uStone * 0.36;
  vec3 wood = grain * (indirect + uLight * (0.24 + 0.52 * front * warm));
  wood += (0.5 - grain.r) * gleam * uLight * 0.34 + uSky * 0.049;
  wood *= (0.52 + edges * 0.48) * vFinish.y;
  vec3 brass = vec3(0.37,0.25,0.13) + 0.35 * indirect;
  brass += (0.14 * radius + 0.57 * gleam + 0.17 * sin(9.0*p.x + p.z)) * uLight;
  brass *= (0.71 + grain.r) * (0.75 + front * 0.18);
  vec3 result = mix(wood, brass, vFinish.x);
  result *= 0.46 + 0.54 * max(0.0, n.y);
  gl_FragColor = vec4(result, 1.0);
}
