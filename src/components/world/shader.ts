/**
 * The section, painted for whatever part of the page is on screen.
 *
 * Lengths are in screen heights. `sy` runs down the screen; the four boundaries arrive already
 * converted to screen space, so a layer always meets the next one exactly where the page does.
 *
 * Three programs: the backdrop, the pass that enlarges it when a slow device draws it small, and
 * the orange line, which is always drawn at the screen's own resolution.
 */

export const vertex = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }
`;

export const fragment = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;        // drawing buffer, px
uniform float uTime;
uniform float uIntro;     // 0..1, the shutter opening on the star trails
uniform float uSurface;   // screen y of the snow surface
uniform float uSea;       // screen y of the underside of the ice
uniform float uBed;       // screen y of the sea bed
uniform float uIceSpan;   // thickness of the ice
uniform float uSeaSpan;
uniform float uBedSpan;
uniform float uAlt0;      // altitude (0 dawn .. 1 night) at the surface
uniform float uAltK;      // altitude gained per screen height
uniform vec2 uStar;       // pole star, screen space
uniform float uLineX;
uniform float uLineTop;
uniform float uPayload;   // screen y where the line meets the instrument
uniform float uSway;
uniform vec2 uPointer;    // -1..1
uniform float uSunX;
uniform float uCopy;     // 1 where text sits to the left of the line
uniform float uAuroraY;  // screen y of the aurora's foot
uniform float uDetail;    // 0 on slow devices
uniform float uGrain;     // hides banding; left to the enlarging pass when there is one

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }

// ───────────── sky ─────────────

vec3 skyRamp(float a) {
  vec3 c = vec3(1., .83, .62);
  c = mix(c, vec3(1., .72, .50), smoothstep(.0, .045, a));
  c = mix(c, vec3(.93, .83, .74), smoothstep(.03, .10, a));
  c = mix(c, vec3(.62, .83, .88), smoothstep(.07, .15, a));
  c = mix(c, vec3(.30, .65, .85), smoothstep(.13, .21, a));
  c = mix(c, vec3(.055, .335, .665), smoothstep(.20, .30, a));
  c = mix(c, vec3(.030, .205, .520), smoothstep(.34, .58, a));
  c = mix(c, vec3(.020, .095, .33), smoothstep(.64, .84, a));
  c = mix(c, vec3(.012, .050, .20), smoothstep(.82, 1.02, a));
  return c;
}

/** A long exposure: every star draws an arc around the pole star. */
vec3 starTrails(vec2 q, float px) {
  float r = length(q);
  float th = atan(q.y, q.x);
  vec3 sum = vec3(0.);
  float rings = 64.;
  float id0 = floor(r * rings);
  for (float k = -1.; k <= 1.; k++) {
    float id = id0 + k;
    if (id < 2.) continue;
    float h = hash(id + 3.);
    float rc = (id + .15 + .7 * h) / rings;
    float d = abs(r - rc);
    float w = px * mix(.55, 1.25, hash(id + 9.));
    float line = smoothstep(w + px * .9, w * .2, d);
    if (line <= 0.) continue;
    for (float j = 0.; j < 3.; j++) {
      float s = hash(id * 7.3 + j * 31.7);
      float start = s * 6.2831 + uTime * .010;
      float len = (.18 + 1.15 * hash(id * 3.1 + j * 11.)) * uIntro + .006;
      float a = mod(th - start, 6.2831);
      float on = smoothstep(0., .03 * uIntro + .002, a) * smoothstep(len, len * .45, a);
      float b = pow(hash(id * 5.7 + j * 17.), 2.5);
      vec3 tint = mix(vec3(.62, .82, 1.), vec3(1., .86, .66), hash(id + j * 5.));
      sum += tint * line * on * (.12 + .88 * b);
    }
  }
  return sum;
}

vec3 poleStar(vec2 q, float px) {
  float r = length(q);
  float core = exp(-r * r / (px * px * 9.));
  float glow = .0022 / (r + .004);
  float flare = exp(-abs(q.x) / (px * .9)) * exp(-abs(q.y) * 26.) + exp(-abs(q.y) / (px * .9)) * exp(-abs(q.x) * 26.);
  return vec3(1., .97, .9) * (core * 1.6 + glow * .7 + flare * .8);
}

vec3 aurora(vec2 p) {
  vec3 sum = vec3(0.);
  int n = uDetail > .5 ? 4 : 2;
  for (int i = 0; i < n; i++) {
    float fi = float(i);
    float t = uTime * (.026 + .007 * fi);
    // the curtain's foot is a slow ribbon; folding the x axis bunches its rays together
    float fold = noise(vec2(p.x * 1.25 + t * 1.9 + fi * 7., fi * 3. + t)) * 2. - 1.;
    float x = p.x + fold * .34;
    float foot = -.05 + fi * .10 + .13 * sin(p.x * 1.35 + fi * 1.9 + t * 1.3) + .09 * fold;
    float h = p.y - foot;
    float fine = noise(vec2(x * 26. + fi * 13., t * 2.)) * .55 + noise(vec2(x * 74., t * 3. + fi)) * .45;
    float broad = smoothstep(.16, .80, noise(vec2(x * 1.9 + fi * 5., t * 1.5 + fi)));
    float tall = mix(1.5, 4.6, 1. - broad) + (1. - fine) * 2.2;
    float body = smoothstep(-.016, .028, h) * exp(-max(h, 0.) * tall);
    float edge = exp(-pow((h - .020) / .022, 2.));
    vec3 c = mix(vec3(.36, 1., .56), vec3(.08, .86, .74), smoothstep(.02, .34, h));
    c = mix(c, vec3(.10, .42, .92), smoothstep(.24, .75, h));
    sum += c * (body * (.34 + .85 * fine) + edge * (.25 + fine) * .75) * broad * (.78 - fi * .13);
  }
  return sum;
}

float ridge(float x, float f, float seed) {
  float s = 0., a = .55;
  for (int i = 0; i < 5; i++) { float n = 1. - abs(noise(x * f + seed) * 2. - 1.); s += a * n * n; f *= 2.07; a *= .46; seed += 5.3; }
  return s;
}

/** 1 behind the text, 0 around the line. Narrow screens have text almost everywhere. */
float copyShade(float x) {
  float wide = uRes.x / uRes.y;
  return uCopy * mix(smoothstep(.74, .46, x / wide), .92, step(wide, .85));
}

vec3 sky(vec2 p, float d, float px) {
  float a = uAlt0 + d * uAltK;
  vec3 col = skyRamp(a);

  // sun on the horizon, with the 22 degree halo and sun dogs that ice crystals make
  float dawn = smoothstep(.42, .0, uAlt0);
  vec2 s = vec2(p.x - uSunX, d - .205);
  float r = length(s);
  col += vec3(1., .58, .26) * exp(-r * 5.5) * .26 * dawn;
  col = mix(col, vec3(1., .985, .93), clamp(smoothstep(.027 + px, .027 - px, r) + exp(-r * r * 620.) * .75, 0., 1.) * dawn);
  float ring = r - .30;
  float halo = smoothstep(-.007, .002, ring) * exp(-max(ring, 0.) * 46.);
  vec3 prism = mix(vec3(1., .62, .42), vec3(1., .97, .90), smoothstep(-.004, .012, ring));
  col = mix(col, prism, halo * .42 * dawn);
  for (float k = -1.; k <= 1.; k += 2.) {
    vec2 g = s - vec2(k * .304, 0.);
    float out_ = max(k * g.x, 0.);
    float dog = exp(-abs(g.y) * (46. + out_ * 160.)) * smoothstep(-.016, .0, k * g.x) * exp(-out_ * 19.);
    col = mix(col, vec3(1., .96, .88), dog * .85 * dawn);
  }

  // thin ice cloud
  float cl = fbm(vec2(p.x * 1.1 + uTime * .006, d * 7. + 3.));
  col = mix(col, vec3(1., .96, .92), smoothstep(.52, .82, cl) * .42 * smoothstep(.04, .14, a) * smoothstep(.42, .22, a));

  // night
  float night = smoothstep(.44, .78, a);
  if (night > 0.) {
    vec2 q = vec2(p.x, -p.y) - vec2(uStar.x, -uStar.y);
    col += starTrails(q, px) * night * mix(.95, .24, copyShade(p.x));
    col += poleStar(q, px) * (.35 + .65 * uIntro);
    // dust of faint fixed stars
    vec2 g = vec2(p.x, d) * 62.; vec2 id = floor(g); float st = hash(id);
    if (st > .962) {
      vec2 o = fract(g) - .5 - (vec2(hash(id + 3.), hash(id + 8.)) - .5) * .7;
      col += vec3(.8, .9, 1.) * smoothstep(px * 62. * 1.15, 0., length(o)) * (.25 + .5 * hash(id + 5.)) * night * (.65 + .35 * sin(uTime * (1. + 2. * hash(id + 1.)) + st * 90.));
    }
  }
  float up = uAuroraY - p.y;                         // height above the curtain's foot
  float band = smoothstep(.36, .50, a) * smoothstep(-.75, -.45, up) * smoothstep(1.25, .55, up);
  if (band > 0.) col += aurora(vec2(p.x + uPointer.x * .03, up)) * band * uIntro * mix(1., .30, copyShade(p.x));

  // mountains, far to near
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float shift = uPointer.x * (.006 + fi * .006);
    float x = p.x + shift + fi * 4.7;
    float hgt = (.165 - fi * .045) * ridge(x, .85 + fi * .55, 11. + fi * 17.) + .012;
    float q = hgt - d;
    float m = smoothstep(-px, px, q);
    if (m <= 0.) continue;
    float slant = noise(vec2(x * (13. + fi * 5.) + q * 46., q * 16. + fi * 9.)) * .6 + noise(vec2(x * 41. - q * 70., q * 50.)) * .4;
    float lit = smoothstep(.40, .60, slant);
    vec3 shade = mix(vec3(.45, .64, .80), vec3(.36, .55, .75), fi * .5);
    vec3 light = mix(vec3(1., .90, .80), vec3(1., .975, .95), fi * .5);
    shade = mix(shade, skyRamp(uAlt0) * vec3(.32, .42, .62), smoothstep(.25, .6, uAlt0));
    light = mix(light, skyRamp(uAlt0) * vec3(.9, 1.05, 1.25), smoothstep(.25, .6, uAlt0));
    vec3 face = mix(shade, light, lit);
    face = mix(face, skyRamp(uAlt0 + .03), .52 - fi * .22);                       // air between us and them
    face = mix(face, mix(vec3(.93, .96, .97), skyRamp(uAlt0) * 1.15, smoothstep(.25, .6, uAlt0)), smoothstep(.045, 0., d) * .75);  // drift at the foot
    col = mix(col, face, m);
  }
  return col;
}

// ───────────── ice ─────────────

vec3 iceRamp(float t) {
  vec3 c = vec3(.965, .985, .99);
  c = mix(c, vec3(.88, .95, .975), smoothstep(.03, .18, t));
  c = mix(c, vec3(.68, .87, .94), smoothstep(.16, .36, t));
  c = mix(c, vec3(.42, .74, .89), smoothstep(.34, .50, t));
  c = mix(c, vec3(.050, .315, .615), smoothstep(.515, .585, t));
  c = mix(c, vec3(.035, .24, .54), smoothstep(.62, .82, t));
  c = mix(c, vec3(.022, .155, .40), smoothstep(.80, 1., t));
  return c;
}

vec3 voronoi(vec2 p) {
  vec2 i = floor(p), f = fract(p), best = vec2(0.); float d1 = 8., d2 = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = g + vec2(hash(i + g), hash(i + g + 17.3)) - f;
    float d = dot(o, o);
    if (d < d1) { d2 = d1; d1 = d; best = i + g; } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2), hash(best + 5.));
}

float bubbles(vec2 p, float scale, float keep, float px) {
  vec2 g = p * scale; vec2 id = floor(g); float h = hash(id);
  if (h > keep) return 0.;
  vec2 o = fract(g) - .5 - (vec2(hash(id + 2.), hash(id + 6.)) - .5) * .6;
  o.y *= .82;
  float rad = .07 + .17 * hash(id + 4.), r = length(o), w = px * scale;
  return smoothstep(w, 0., abs(r - rad)) * .55 + smoothstep(rad, 0., length(o + rad * .38)) * .5 * step(r, rad);
}

vec3 ice(vec2 p, float depth, float px) {
  float t = depth / uIceSpan;
  vec3 col = iceRamp(t);
  float deep = smoothstep(.30, .7, t);
  float x = p.x + uPointer.x * .004;

  // crystal grains and the odd fracture, seen at two depths inside the block
  if (uDetail > .5) {
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      vec2 q = vec2((x + uPointer.x * .012 * fi) * (1.9 + fi * 2.1) + fi * 5., depth * (1.1 + fi * 1.2) + fbm(vec2(x * 2., depth * 1.5)) * .35);
      vec3 v = voronoi(q);
      float e = v.y - v.x, in_ = smoothstep(.12, .5, t);
      col += (v.z - .5) * mix(.030, .042, deep) * in_ * (1. - fi * .4);
      float some = smoothstep(.56, .78, noise(q * .55 + 20. + fi * 9.));
      col += vec3(.75, .93, 1.) * (smoothstep(.05, .0, e) * .05 + smoothstep(.009, .0, e) * .13) * some * in_;
    }
  }

  // years of snow, bunched and stretched by the weather they fell in
  float bend = (fbm(vec2(x * .7, depth * 1.7)) - .5) * 2.4 + (noise(vec2(x * 3.1, depth * 6.)) - .5) * .30;
  float w = pow(depth + .02, 1.1) * 15. + bend + sin(depth * 5.3) * 1.1;
  float id = floor(w), f = fract(w), h = hash(id * 1.7 + 2.);
  float aa = fwidth(w) + .0005;
  float line = smoothstep(aa * 1.5, 0., abs(f - .5));
  float quiet = uIceSpan > 40. ? exp(-depth * 2.6) * .7 : 1.;
  float start = smoothstep(.03, .5, depth);
  col = mix(col, mix(vec3(.22, .47, .68), vec3(.74, .92, 1.), deep), line * (.04 + .22 * h * h) * start * quiet);
  col += (hash(id + 40.) - .5) * mix(.016, .030, deep) * start * smoothstep(.0, .25, min(f, 1. - f) * 2.) * quiet;
  // volcanic ash, a few times in the record: a thin smudge with a hard lower edge
  if (h > .91 && uIceSpan < 40.) col = mix(col, vec3(.16, .25, .37), smoothstep(.62, .5, f) * smoothstep(.12, .5, f) * .20 * smoothstep(1.5, 2.3, depth));

  // trapped air, in drifts rather than everywhere
  float drift = smoothstep(.42, .74, noise(vec2(x * 1.7 + 8., depth * 1.3)));
  float keep = .26 * drift * smoothstep(.06, .24, t) * smoothstep(.95, .45, t);
  float b = bubbles(vec2(x, depth), 34., keep, px) + bubbles(vec2(x + 3., depth + uPointer.y * .004), 62., keep * 1.2, px) * .65;
  col += vec3(.85, .97, 1.) * b * mix(-.10, .28, smoothstep(.18, .42, t));

  // wind-packed crust just under the surface, in the shade of the lip
  float crust = noise(vec2(x * 5., depth * 60.)) * smoothstep(.12, .0, depth);
  col = mix(col, vec3(.72, .86, .94), crust * .55);
  col += vec3(1., .97, .92) * smoothstep(.012, .0, depth) * .5;
  // light carried down the bore hole
  float lx = abs(p.x - uLineX);
  col += vec3(.55, .82, 1.) * exp(-lx * 5.5) * .15 * smoothstep(.15, .6, t);
  return col;
}

// ───────────── sea ─────────────

vec3 seaRamp(float t) {
  vec3 c = vec3(.045, .43, .60);
  c = mix(c, vec3(.022, .285, .47), smoothstep(.0, .14, t));
  c = mix(c, vec3(.014, .175, .345), smoothstep(.12, .42, t));
  c = mix(c, vec3(.010, .095, .215), smoothstep(.40, .78, t));
  c = mix(c, vec3(.010, .060, .140), smoothstep(.76, 1., t));
  return c;
}

float snowfall(vec2 p, float scale, float speed, float px) {
  vec2 g = vec2(p.x + sin(p.y * 2. + uTime * .12) * .03, p.y - uTime * speed) * scale; vec2 id = floor(g); float h = hash(id);
  if (h < .80) return 0.;
  vec2 o = fract(g) - .5 - (vec2(hash(id + 2.), hash(id + 6.)) - .5) * .7;
  return smoothstep(.05 + px * scale, .0, length(o)) * (h - .80) * 5.;
}

vec3 sea(vec2 p, float depth, float px) {
  float t = depth / uSeaSpan;
  vec3 col = seaRamp(t);
  // daylight let in by cracks in the ice above
  float ang = (p.x - uLineX + .15) / (depth + .75);
  float shafts = pow(noise(vec2(ang * 7. + uTime * .035, uTime * .05)), 2.2) + .6 * pow(noise(vec2(ang * 17. - uTime * .05, 4.)), 3.);
  col += vec3(.16, .62, .70) * shafts * exp(-depth * 1.15) * .55;
  // slow murk so the deep is never a flat colour
  col *= .90 + .22 * fbm(vec2(p.x * 1.3 + uTime * .010, depth * 1.6 - uTime * .012));
  // marine snow at three distances
  float sn = snowfall(vec2(p.x + uPointer.x * .008, depth), 13., .012, px) + .6 * snowfall(vec2(p.x + uPointer.x * .004 + 5., depth), 25., .008, px) + .4 * snowfall(vec2(p.x + 9., depth), 48., .005, px);
  col += vec3(.66, .88, .95) * sn * .42;
  // the lamp on the instrument
  vec2 l = p - vec2(uLineX + uSway, uPayload + .16);
  col += vec3(.95, .74, .46) * exp(-length(l * vec2(1., .8)) * 5.) * .22 * smoothstep(.12, .7, t);
  return col;
}

// ───────────── bed ─────────────

vec3 bed(vec2 p, float depth, float px) {
  float t = depth / uBedSpan;
  float warp = (fbm(vec2(p.x * .8, depth * 1.4)) - .5) * .20 + sin(p.x * 1.3 + 1.) * .022;
  float w = (depth + warp) * 9.;
  float id = floor(w), f = fract(w), h = hash(id * 2.3 + 7.);
  vec3 c = mix(vec3(.50, .265, .165), vec3(.345, .165, .115), h);
  c = mix(c, vec3(.470, .270, .135), step(.76, h));
  c = mix(c, vec3(.27, .20, .185), step(h, .16));
  c = mix(c, c * .42, smoothstep(.05, .95, t));
  float aa = fwidth(w);
  c *= 1. - .30 * smoothstep(aa * 1.6 + .03, 0., f);
  c += (noise(vec2(p.x * 260., depth * 260.)) - .5) * .045 + (noise(vec2(p.x * 30., depth * 90.)) - .5) * .035;
  // stones dropped by melting icebergs
  for (float s = 0.; s < 2.; s++) {
    float sc = 7. + s * 9.;
    vec2 g = vec2(p.x + s * 3., depth) * vec2(sc, sc * 1.5); vec2 cid = floor(g); float hh = hash(cid + 31. + s);
    if (hh > .925) {
      vec2 o = fract(g) - .5 - (vec2(hash(cid), hash(cid + 9.)) - .5) * .4;
      float an = atan(o.y, o.x);
      float rad = .16 + .13 * hash(cid + 4.) + .035 * noise(an * 1.6 + hh * 40.);
      float r = length(o * vec2(1., 1.25)), e = px * sc * 1.5;
      vec3 stone = mix(vec3(.62, .60, .58), vec3(.33, .36, .42), hash(cid + 6.)) * (1. - .55 * smoothstep(-.2, .3, o.y)) * (1. - .55 * t);
      c = mix(c, c * .55, smoothstep(rad + .06, rad, r) * .7);
      c = mix(c, stone, smoothstep(rad + e, rad - e, r));
    }
  }
  c = mix(c, vec3(.60, .52, .44), smoothstep(.018, .0, depth) * .8);
  vec2 l = p - vec2(uLineX, uPayload + .1);
  c *= 1. + exp(-length(l) * 3.2) * .55;
  return c;
}

void main() {
  float px = 1. / uRes.y;
  vec2 p = vec2(vUv.x * uRes.x / uRes.y, 1. - vUv.y);

  // each boundary has its own profile
  float drift = (noise(p.x * 1.7 + 4.) - .5) * .014 + (noise(p.x * 9.) - .5) * .0035;
  float surface = uSurface + drift;
  float under = uSea + (fbm(vec2(p.x * 2.3, 1.)) - .5) * .11 + (noise(p.x * 21.) - .5) * .012;
  float floorY = uBed + (noise(p.x * 1.1 + 2.) - .5) * .06 + (noise(p.x * 6.) - .5) * .010;

  vec3 col;
  float lowEdge = min(under, floorY);
  if (p.y < surface + px) col = sky(p, max(surface - p.y, 0.), px);
  if (p.y > surface - px && p.y < lowEdge + px) {
    vec3 c = ice(p, max(p.y - surface, 0.), px);
    c += vec3(.25, .75, .85) * exp(-max(min(under, 1e2) - p.y, 0.) * 24.) * .38;     // the last ice glows from the water below
    col = p.y < surface + px ? mix(col, c, smoothstep(-px, px, p.y - surface)) : c;
  }
  if (p.y > under - px && p.y < floorY + px) {
    float d = max(p.y - under, 0.);
    vec3 c = sea(p, d, px) + vec3(.45, .95, .95) * exp(-d * 34.) * .40;
    c = mix(c, vec3(.20, .16, .15), exp(-max(floorY - p.y, 0.) * 26.) * .45);          // silt hanging over the bed
    col = p.y < under + px ? mix(col, c, smoothstep(-px, px, p.y - under)) : c;
  }
  if (p.y > floorY - px) {
    vec3 c = bed(p, max(p.y - floorY, 0.), px);
    col = p.y < floorY + px ? mix(col, c, smoothstep(-px, px, p.y - floorY)) : c;
  }

  // the bore hole the line hangs in; the line itself is drawn over the top, at full resolution
  if (p.y > uLineTop && p.y < uPayload && p.y > surface && p.y < under) {
    float hole = smoothstep(.0085 + px, .0085, abs(p.x - uLineX));
    col = mix(col, col * vec3(.80, .92, 1.0) + .05, hole * .8);
  }

  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * uGrain;
  outColor = vec4(col, 1.);
}
`;

/** Enlarges a backdrop drawn below the screen's resolution. Catmull-Rom, in five taps, keeps edges that a plain stretch would smear. */
export const enlarge = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uMap;
uniform vec2 uFrom;       // size of the small picture, px
uniform float uTime;
uniform float uGrain;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 at = vUv * uFrom, c = floor(at - .5) + .5, f = at - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2, t0 = (c - 1.) / uFrom, t3 = (c + 2.) / uFrom, t12 = (c + w2 / w12) / uFrom;
  vec4 sum = vec4(texture(uMap, vec2(t12.x, t0.y)).rgb, 1.) * (w12.x * w0.y)
           + vec4(texture(uMap, vec2(t0.x, t12.y)).rgb, 1.) * (w0.x * w12.y)
           + vec4(texture(uMap, t12).rgb, 1.) * (w12.x * w12.y)
           + vec4(texture(uMap, vec2(t3.x, t12.y)).rgb, 1.) * (w3.x * w12.y)
           + vec4(texture(uMap, vec2(t12.x, t3.y)).rgb, 1.) * (w12.x * w3.y);
  outColor = vec4(max(sum.rgb / sum.w, 0.) + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * uGrain, 1.);
}
`;

/** The line, slack under its own swing: a ribbon two pixels wider than what is seen, so its edge can fade. */
export const lineVertex = /* glsl */ `
uniform vec2 uScreen;     // canvas, px
uniform float uLineX;
uniform float uLineTop;
uniform float uPayload;
uniform float uSway;
out float vAcross;        // px from the middle
out float vHalf;
void main() {
  float px = 1. / uScreen.y, k = 1. - position.y;
  vHalf = max(1.1, .00115 * uScreen.y) + .5;
  vAcross = position.x * (vHalf + 1.5);
  vec2 p = vec2(uLineX + uSway * k * k + vAcross * px, mix(uLineTop, uPayload, k));
  gl_Position = vec4(p.x * uScreen.y / uScreen.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}
`;
export const lineFragment = /* glsl */ `
precision highp float;
in float vAcross;
in float vHalf;
out vec4 outColor;
void main() { outColor = vec4(1., .36, .10, clamp(vHalf + .5 - abs(vAcross), 0., 1.)); }
`;
