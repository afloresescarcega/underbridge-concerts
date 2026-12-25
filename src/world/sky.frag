uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform sampler2D uBackFrom;
uniform sampler2D uBackTo;
uniform sampler2D uNoise;
uniform vec3 uStart;
uniform vec3 uEnd;
uniform vec4 uSeason;
uniform float uTime;
uniform float uEnergy;
uniform float uMix;
uniform vec3 uSky;
varying vec3 vDirection;

// Two different shorelines meet behind the piers at ±51 degrees. The narrower
// forward panorama keeps its natural scale across the mouth of the bridge.
vec3 shore(sampler2D front, sampler2D rear, vec3 scale, vec2 angles, float altitude) {
  float width = min(0.62, 0.365 / scale.y);
  float cut = 0.595;
  float d = max(0.0, abs(angles.x) - cut);
  float ease = 1.0 + d * (width / (0.5 - cut * width) - 1.0 / 0.44);
  float u = 0.5 + sign(angles.x) * width * (min(cut, abs(angles.x)) + d / ease);
  float v = scale.x + altitude / scale.y;
  float blend = smoothstep(0.83, 0.965, abs(angles.x));
  vec3 view = vec3(0.0);
  if (blend < 1.0) view = texture2D(front, vec2(u, clamp(v, 0.001, 0.999))).rgb;
  if (blend > 0.0) {
    vec2 east = vec2(0.5 + angles.y * 0.216, scale.z + altitude / 0.87);
    vec3 village = texture2D(rear, east).rgb;
    village *= vec3(0.73, 0.70, 0.8);
    view = mix(view, village, blend);
    v = mix(v, east.y, blend);
  }
  return mix(view, uSky, smoothstep(0.87, 1.06, v));
}

void main() {
  vec3 ray = normalize(vDirection);
  vec2 angles = vec2(atan(ray.x, -ray.z), atan(-ray.x, ray.z));
  float height = asin(ray.y);
  float skyHeight = max(height, 0.0);
  vec3 sky = shore(uFrom, uBackFrom, uStart, angles, skyHeight);
  if (uMix > 0.0) sky = mix(sky, shore(uTo, uBackTo, uEnd, angles, skyHeight), uMix);
  float back = smoothstep(-0.68, 0.87, ray.z);
  sky = mix(sky, uSky * 0.64 + vec3(0.09, 0.04, 0.03), back * 0.28);

  vec2 wind = vec2(uTime * 0.003, uTime * 0.0004);
  vec2 cloud = ray.xz / (skyHeight + 0.23) * 0.11;
  float haze = texture2D(uNoise, cloud + wind).b * 0.72
             + texture2D(uNoise, cloud * 2.2 - 0.45 * wind).b * 0.28;
  float light = smoothstep(0.26, 0.81, haze);
  float glow = exp(-6.0 * length(ray.xy - vec2(0.0, 0.124))) * (1.0 - back);
  sky += (light - 0.5) * vec3(0.11, 0.09, 0.088) * smoothstep(0.0, 0.28, height);
  sky += uSeason.x * vec3(0.30, 0.137, 0.065) * glow * (0.55 + 0.35 * light + 0.22 * uEnergy);

  if (uSeason.z > 0.0) {
    float curtain = 0.23 + 0.052 * sin(7.0 * ray.x + uTime * 0.12)
                   + 0.04 * cos(10.0 * angles.x - uTime * 0.086);
    float h = height - curtain;
    float fold = texture2D(uNoise, vec2(ray.x * 1.08 + wind.x, 0.16 * height + wind.y)).b;
    float aurora = smoothstep(-0.034, 0.01, h) * exp(-5.0 * max(0.0,h));
    sky += uSeason.z * vec3(0.1, 1.0, 0.72) * aurora
           * pow(fold, 2.0) * (0.66 + 0.45 * uEnergy);
  }
  sky = mix(uSky * 0.35, sky, smoothstep(-0.028, 0.0, height));
  gl_FragColor = vec4(sky, 1.0);
}
