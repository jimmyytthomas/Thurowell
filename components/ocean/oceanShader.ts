export const OCEAN_VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

/**
 * Looking up from deep water. Every moving part reads from noise that evolves with time,
 * so the picture never loops.
 *
 * size   canvas size in pixels
 * px     canvas pixels per CSS pixel
 * time   seconds
 * depth  0 at the surface, 1 in the dark
 * under  0 on the home page, 1 on every page below it: how far the water has slid upward
 * school x: progress across the screen, y: height, z: direction, w: strength (0 hides it)
 */
export const OCEAN_FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float px;
uniform float time;
uniform float depth;
uniform float under;
uniform vec4 school;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float swirl(vec2 p) {
  return noise(p) * 0.65 + noise(mat2(1.6, 1.2, -1.2, 1.6) * p + 5.2) * 0.35;
}

// Thin bright lines where two sheets of ripples cross, like the underside of the surface.
float ripples(vec2 s, float t) {
  float a = 1.0 - abs(2.0 * swirl(s + vec2(t * 0.05, t * 0.08)) - 1.0);
  float b = 1.0 - abs(2.0 * swirl(s * 1.3 + vec2(-t * 0.07, t * 0.04) + 17.0) - 1.0);
  return pow(a * b, 3.0);
}

vec3 specks(vec2 p, vec2 flow, float light, float t) {
  float sum = 0.0;
  for (int i = 0; i < 2; i++) {
    float layer = float(i);
    float cells = 6.0 + layer * 4.5;
    vec2 g = vec2(p.x, p.y + depth * (0.55 - layer * 0.25) + under * (0.75 - layer * 0.3)) * cells;
    g += flow * 0.9 + vec2(t * 0.022, -t * 0.03) * (1.0 + layer * 0.4) + layer * 31.7;
    vec2 id = floor(g);
    float r = hash(id);
    if (r < 0.62) continue;
    vec2 spot = 0.5 + 0.3 * vec2(sin(t * 0.13 + r * 41.0), cos(t * 0.11 + r * 67.0));
    float away = length(fract(g) - spot) / cells * size.y / px;
    float radius = 0.7 + fract(r * 57.0) * 1.1 - layer * 0.25;
    float glint = 0.55 + 0.45 * sin(t * 0.35 + r * 90.0);
    sum += (1.0 - smoothstep(radius * 0.2, radius + 1.0, away)) * glint * (1.0 - layer * 0.35);
  }
  return vec3(0.42, 0.60, 0.64) * sum * (0.14 + light * 0.75);
}

// Soft silhouettes, far away. Returns how much light the school blocks.
float fishShadow(vec2 p, float aspect, float t) {
  float heading = school.z;
  vec2 centre = vec2(heading * (school.x * 2.0 - 1.0) * (aspect * 0.5 + 0.26),
                     school.y + sin(school.x * 5.0) * 0.018);
  vec2 l = p - centre;
  l.x *= heading;
  if (abs(l.x) > 0.27 || abs(l.y) > 0.14) return 0.0;
  float block = 0.0;
  for (int i = 0; i < 11; i++) {
    float n = float(i);
    vec2 seat = vec2(hash(vec2(n, 3.1)) - 0.5, hash(vec2(n, 8.7)) - 0.5) * vec2(0.32, 0.10);
    seat += vec2(sin(t * 0.31 + n * 2.1), cos(t * 0.27 + n * 1.7)) * 0.006;
    float scale = 0.0135 + hash(vec2(n, 5.3)) * 0.0065;
    vec2 f = (l - seat) / scale;
    if (abs(f.x) > 2.4 || abs(f.y) > 1.5) continue;
    f.y += sin(f.x * 1.7 + t * 2.4 + n * 1.9) * 0.10 * (1.0 - f.x);
    float body = 1.0 - smoothstep(0.45, 1.25, length(vec2(f.x, f.y * (2.7 + f.x * 0.5))));
    float back = -f.x - 0.75;
    float tail = smoothstep(0.0, 0.25, back) * (1.0 - smoothstep(0.55, 1.0, back))
               * (1.0 - smoothstep(back * 0.35, back * 0.35 + 0.35, abs(f.y)));
    block = max(block, max(body, tail * 0.75));
  }
  return block;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  float aspect = size.x / size.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);
  float t = time;

  // Slow currents bend everything that follows, more so further from the surface.
  vec2 flow = vec2(swirl(p * 1.5 + vec2(t * 0.034, -t * 0.026)),
                   swirl(p * 1.5 + vec2(9.3 - t * 0.029, t * 0.037))) - 0.5;
  vec2 q = p + flow * 0.26 * (0.3 + uv.y);
  float sink = uv.y + depth * 0.32;

  // Rays fan out from a sun that wanders a little above the water.
  float wander = noise(vec2(t * 0.045, 2.0)) - 0.5;
  vec2 d = vec2(q.x * min(1.0, 1.5 / aspect) - 0.06 - wander * 0.18, sink + 0.40);
  float angle = atan(d.x, d.y);
  float rays = noise(vec2(angle * 6.5 + 20.0, t * 0.10)) * 0.62
             + noise(vec2(angle * 17.0 + 60.0, t * 0.17)) * 0.38;
  rays = smoothstep(0.26, 0.88, rays);

  float spread = exp(-d.x * d.x * 0.9);
  float reach = exp(-sink * 2.0) * spread;
  float ambient = exp(-sink * 1.7) * exp(-d.x * d.x * 0.35);
  float dim = 1.0 - depth * 0.82;

  // The surface overhead, in perspective, lost to the murk before it reaches the horizon.
  float below = max(0.52 - uv.y - under * 0.2, 0.06);
  vec2 surface = vec2(p.x + flow.x * 0.12, 0.6) / below;
  float ceiling = 1.0 - smoothstep(0.02, 0.34, sink);
  float shimmer = ceiling > 0.0 ? ripples(surface * 1.9, t) * ceiling * spread : 0.0;

  float light = (rays * reach + shimmer * 0.5) * dim;
  vec3 color = mix(vec3(0.010, 0.030, 0.056), vec3(0.026, 0.175, 0.275), ambient * dim);
  color += vec3(0.270, 0.500, 0.560) * rays * reach * dim;
  color += vec3(0.230, 0.420, 0.460) * shimmer * dim;

  if (school.w > 0.001) {
    float block = fishShadow(p, aspect, t) * school.w * (1.0 - depth);
    color = mix(color, color * 0.30 + vec3(0.004, 0.014, 0.024), block * 0.5);
  }
  color += specks(p, flow, light, t);

  // Hard ceiling on brightness: light text on top always keeps its contrast.
  vec3 limit = vec3(0.17, 0.40, 0.50);
  color = limit * (1.0 - exp(-color / limit));

  float grain = hash(gl_FragCoord.xy + fract(t) * 61.0) - 0.5;
  gl_FragColor = vec4(color + grain / 200.0, 1.0);
}`;
