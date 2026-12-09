"use client";

/*
 * Polar night hero: a moonlit ocean that reflects the aurora, a faceted iceberg
 * whose submerged body glows turquoise, and a scroll-driven dive under the surface.
 *
 * Shading follows the stylized above/below ocean model from
 * scottstts/Threejs-Awesome-Graphics-Agent-Skills (threejs-spectral-ocean):
 * height-gradient water colour, crest scatter toward the light, fresnel-weighted
 * sky reflection that shares one sky function with the visible dome, a sharp
 * light path that roughens with distance, and Beer-Lambert falloff underwater.
 * From below, the surface shows a Snell window with total internal reflection.
 */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MotionValue } from "motion/react";

/* ───────────── deterministic noise for geometry ───────────── */

function hash3(x: number, y: number, z: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
function fbm(x: number, y: number, z: number) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < 4; i++) {
    s += a * noise3(x * f, y * f, z * f);
    f *= 2;
    a *= 0.5;
  }
  return s;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────── geometry ───────────── */

/** Narrow, peaked tip above the waterline; a deep, bulbous body below it. */
function makeIceberg(seed = 0) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 13);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const s = seed * 13.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = 0.74 + fbm(v.x * 1.5 + 3.1 + s, v.y * 1.5 + 1.3, v.z * 1.5 + 7.7 - s) * 0.62;
    const px = v.x * r, py = v.y * r, pz = v.z * r;
    const a = smooth(-0.42, 0.14, v.y);
    const ridge = 1 - Math.abs(noise3(px * 1.7 + 5 + s, 0.37, pz * 1.7 + 2) * 2 - 1);
    const peaks = Math.pow(ridge, 3.0);
    const aboveY = py * (0.9 + peaks * 1.05) + Math.max(0, py) * fbm(px * 4 + s, py * 4, pz * 4) * 0.22;
    const aboveS = 0.74 - 0.14 * Math.max(0, v.y);
    // ridged noise gives sharp spurs and keels instead of rounded cheeks
    const sp = 1 - Math.abs(noise3(px * 2.2 + 11 + s, py * 1.1, pz * 2.2 + 4) * 2 - 1);
    const sp2 = 1 - Math.abs(noise3(px * 4.6 - 3, py * 2.4 + s, pz * 4.6 + 9) * 2 - 1);
    const t = Math.max(0, -v.y);
    const belowY = py * (3.05 + sp * 0.65) - Math.pow(sp, 3.8) * t * 0.8;
    // broad, heavy underwater hull that flares out below the waterline and holds its mass deep down
    const belly = 1.32 + 0.48 * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.88) - 0.18 * Math.pow(t, 3.2);
    const belowS = belly * (0.82 + sp * 0.34 + sp2 * 0.14);
    const y = belowY + (aboveY - belowY) * a;
    const sc = belowS + (aboveS - belowS) * a;
    pos.setXYZ(i, px * sc + 0.08 * a, y, pz * sc * (0.98 - 0.06 * a));
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Dense near the berg and camera, sparse toward the horizon. */
function makeOcean() {
  const seg = 448;
  const g = new THREE.PlaneGeometry(2, 2, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 1.7) * 170, 0, Math.sign(z) * Math.pow(Math.abs(z), 1.7) * 170);
  }
  g.computeBoundingSphere();
  return g;
}

/* ───────────── shared GLSL ───────────── */

const COMMON = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uMoonColor;
uniform float uAurora;
uniform float uUnder;
uniform vec3 uFogColor;
uniform vec3 uHorizon;
uniform float uClarity;

float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm4(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }

// Underwater the fog brightens toward the surface and sinks to near-black below.
vec3 underFog(vec3 dir){ return mix(uFogColor * 0.18, uFogColor * 1.25, smoothstep(-0.75, 0.65, dir.y)); }
// Water absorbs red first, then green: distant things go blue-green, then dark.
vec3 absorb(vec3 c, float dist){ return c * exp(-dist * vec3(0.16, 0.045, 0.035)); }
vec2 vor(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(hash21(i + g), hash21(i + g + 17.3));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}

vec3 aurora(vec3 d){
  if (d.y < 0.01) return vec3(0.0);
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, 0.0, 1.0));
  vec3 acc = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float t = uTime * 0.03 + fk * 1.7;
    float x = az * (1.4 + fk * 0.6) + fk * 2.3;
    float w = fbm4(vec2(x * 1.3 + t, t * 0.5 + fk * 4.0));
    float base = 0.2 + fk * 0.09 + (w - 0.5) * 0.24;
    float h = el - base;
    float body = smoothstep(-0.005, 0.03, h) * exp(-max(h, 0.0) * (4.5 + fk * 3.0));
    float rays = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(x * 95.0 + w * 26.0 + uTime * 0.3), 3.0);
    rays *= 0.7 + 0.3 * sin(x * 31.0 - uTime * 0.2 + fk);
    vec3 col = mix(vec3(0.1, 1.0, 0.5), vec3(0.04, 0.7, 0.85), fk * 0.7);
    col = mix(col, vec3(0.7, 0.18, 0.75), smoothstep(0.08, 0.34, h) * 0.65);
    acc += col * body * rays * (1.0 - fk * 0.3);
  }
  float azMask = smoothstep(2.4, 0.4, abs(az + 0.45));
  return acc * azMask * uAurora * 1.3;
}

vec3 skyAbove(vec3 d){
  d = normalize(d);
  float y = max(d.y, 0.0);
  vec3 col = mix(vec3(0.006, 0.02, 0.05), vec3(0.0015, 0.005, 0.016), smoothstep(0.0, 0.7, y));
  vec2 dh = normalize(d.xz + 1e-5);
  vec2 sh = normalize(uSunDir.xz);
  float az = max(dot(dh, sh), 0.0);
  vec3 horizon = uHorizon + uMoonColor * pow(az, 12.0) * 0.02;
  col = mix(col, horizon, exp(-y * 9.0));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uMoonColor * (pow(sd, 400.0) * 0.7 + pow(sd, 24.0) * 0.012);
  col += uMoonColor * smoothstep(0.9996, 0.99985, sd) * 16.0;
  col += aurora(d);
  return col;
}

float stars(vec3 d){
  vec2 suv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * 140.0;
  vec2 id = floor(suv); vec2 f = fract(suv) - 0.5;
  float h = hash21(id);
  vec2 off = vec2(hash21(id + 3.1), hash21(id + 7.7)) - 0.5;
  float s = smoothstep(0.13, 0.0, length(f - off * 0.6)) * step(0.972, h);
  s *= 0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 60.0);
  return s * smoothstep(0.04, 0.3, d.y);
}
`;

const WAVES = /* glsl */ `
const vec4 GW[4] = vec4[4](
  vec4(0.8, 0.6, 7.5, 0.085),
  vec4(-0.45, 0.9, 4.3, 0.05),
  vec4(0.95, -0.3, 2.9, 0.028),
  vec4(-0.7, -0.7, 2.1, 0.016)
);
vec3 gerstner(vec2 p, float t, out vec3 nrm){
  vec3 disp = vec3(0.0); vec3 a = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 d = normalize(GW[i].xy);
    float k = 6.2831853 / GW[i].z;
    float A = GW[i].w;
    float f = k * dot(d, p) - sqrt(9.8 * k) * t * 0.55 + float(i) * 1.3;
    float c = cos(f), s = sin(f);
    disp += vec3(0.6 * A * d.x * c, A * s, 0.6 * A * d.y * c);
    float WA = k * A;
    a += vec3(d.x * WA * c, 0.6 * WA * s, d.y * WA * c);
  }
  nrm = normalize(vec3(-a.x, 1.0 - a.y, -a.z));
  return disp;
}
float waveH(vec2 p, float t){
  float h = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 d = normalize(GW[i].xy);
    float k = 6.2831853 / GW[i].z;
    h += GW[i].w * sin(k * dot(d, p) - sqrt(9.8 * k) * t * 0.55 + float(i) * 1.3);
  }
  return h;
}
`;

const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/* ───────────── sky dome ───────────── */

const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const skyFrag = /* glsl */ `
${COMMON}
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec3 col;
  if (uUnder > 0.5) {
    col = underFog(d);
  } else if (d.y < 0.0) {
    col = uHorizon;
  } else {
    col = skyAbove(d) + vec3(0.8, 0.88, 1.0) * stars(d);
  }
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

/* ───────────── ocean ───────────── */

const oceanVert = /* glsl */ `
${COMMON}
${WAVES}
varying vec3 vWorld; varying vec3 vNrm; varying float vH;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 n;
  vec3 d = gerstner(wp.xz, uTime, n);
  float far = 1.0 - smoothstep(45.0, 110.0, length(wp.xz));
  wp.xyz += d * far;
  vNrm = normalize(mix(vec3(0.0, 1.0, 0.0), n, far));
  vH = d.y * far;
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const oceanFrag = /* glsl */ `
${COMMON}
uniform vec2 uBergR;
varying vec3 vWorld; varying vec3 vNrm; varying float vH;
const vec4 DW[6] = vec4[6](
  vec4(0.3, 1.0, 1.1, 0.012), vec4(-0.9, 0.4, 0.83, 0.009), vec4(0.7, -0.7, 0.61, 0.006),
  vec4(-0.2, -1.0, 0.47, 0.005), vec4(1.0, 0.15, 0.33, 0.0035), vec4(-0.6, 0.8, 0.23, 0.0025)
);
vec3 detail(vec2 p, float t){
  vec2 g = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    vec2 d = normalize(DW[i].xy);
    float k = 6.2831853 / DW[i].z;
    float f = k * dot(d, p) - sqrt(9.8 * k) * t * 0.55 + float(i) * 2.1;
    g += d * DW[i].w * k * cos(f);
  }
  return vec3(-g.x, 0.0, -g.y);
}
void main(){
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float fade = 1.0 - smoothstep(4.0, 40.0, dist);
  vec3 n = normalize(vNrm + detail(vWorld.xz, uTime) * fade * 0.6);
  float r = length(vWorld.xz / uBergR);
  float glow = exp(-max(r - 0.8, 0.0) * 1.7);
  vec3 col;
  if (gl_FrontFacing) {
    vec3 nf = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(8.0, 90.0, dist) * 0.7));
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, nf), 0.0, 1.0), 5.0);
    vec3 R = reflect(-V, nf); R.y = abs(R.y) + 0.002;
    vec3 refl = (skyAbove(R) + vec3(stars(normalize(R))) * 0.6) * 0.62;
    float hm = smoothstep(-0.12, 0.12, vH);
    vec3 body = mix(vec3(0.0015, 0.008, 0.014), vec3(0.004, 0.03, 0.04), hm);
    float sss = pow(clamp(dot(V, normalize(-uSunDir + n * 0.6)), 0.0, 1.0), 4.0) * smoothstep(-0.04, 0.14, vH);
    body += vec3(0.01, 0.12, 0.12) * sss;
    body += vec3(0.01, 0.2, 0.22) * glow * (0.6 + 0.4 * hm);
    body += vec3(0.0, 0.02, 0.012) * uAurora;
    vec3 H = normalize(uSunDir + V);
    float rough = smoothstep(4.0, 70.0, dist);
    float nh = max(dot(n, H), 0.0);
    float spec = pow(nh, mix(900.0, 120.0, rough)) * mix(42.0, 5.0, rough) + pow(nh, 30.0) * 0.08;
    col = mix(body, refl, F) + uMoonColor * spec;
    float foam = smoothstep(0.1, 0.17, vH) * smoothstep(0.55, 0.8, vnoise(vWorld.xz * 3.0 + uTime * 0.2));
    col = mix(col, vec3(0.22, 0.26, 0.3), foam * 0.5);
    col = mix(col, uHorizon, smoothstep(18.0, 85.0, dist));
  } else {
    vec3 nb = -n;
    float cosi = clamp(dot(V, nb), 0.0, 1.0);
    float win = smoothstep(0.64, 0.7, cosi);
    vec3 T = refract(-V, nb, 1.333);
    vec3 Td = dot(T, T) > 1e-4 ? normalize(T) : vec3(0.0, 1.0, 0.0);
    vec3 through = skyAbove(Td) * 2.2 + vec3(0.03, 0.12, 0.13) + uMoonColor * pow(max(dot(Td, uSunDir), 0.0), 60.0) * 3.0;
    vec3 tir = uFogColor * 1.1 + vec3(0.0, 0.03, 0.035) * (0.5 + 0.5 * n.x);
    col = mix(tir, through, win);
    col += vec3(0.05, 0.3, 0.3) * glow * 0.4;
    col = mix(uFogColor, col, exp(-dist / uClarity));
  }
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

/* ───────────── ice ───────────── */

const iceVert = /* glsl */ `
varying vec3 vWorld; varying vec3 vNrm; varying vec3 vObj;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vObj = position;
  vNrm = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const iceFrag = /* glsl */ `
${COMMON}
${WAVES}
varying vec3 vWorld; varying vec3 vNrm; varying vec3 vObj;
float caustic(vec2 p, float t){
  float c = 0.0; vec2 q = p;
  for (int i = 0; i < 3; i++) {
    q = mat2(0.8, -0.6, 0.6, 0.8) * q * 1.6 + vec2(0.37, 0.21) * t;
    c += sin(q.x + 1.6 * sin(q.y * 0.9 + t * 0.6)) * cos(q.y + 1.2 * sin(q.x * 1.1 - t * 0.5));
  }
  c = 1.0 - abs(c) / 1.2;
  return pow(clamp(c, 0.0, 1.0), 7.0);
}
void main(){
  vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 sn = normalize(vNrm);
  if (dot(fn, sn) < 0.0) fn = -fn;
  float dy = vWorld.y - waveH(vWorld.xz, uTime);
  float above = smoothstep(-0.08, 0.1, dy);
  vec3 n = normalize(mix(sn, fn, 0.82));
  vec3 toCam = cameraPosition - vWorld; float dist = length(toCam); vec3 V = toCam / dist;
  vec3 L = uSunDir;
  float wrap = clamp((dot(n, L) + 0.4) / 1.4, 0.0, 1.0);
  float back = pow(clamp(dot(V, normalize(-L + n * 0.4)), 0.0, 1.0), 3.0);
  float rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
  vec3 col;
  if (dy > 0.0 || uUnder < 0.5) {
    float up = smoothstep(0.45, 0.85, n.y);
    float strata = 0.5 + 0.5 * sin(vObj.y * 26.0 + fbm4(vObj.xz * 3.0) * 6.0);
    vec3 glacier = mix(vec3(0.2, 0.42, 0.56), vec3(0.42, 0.64, 0.76), strata);
    float crev = smoothstep(0.55, 0.75, fbm4(vObj.xy * 5.0 + vObj.z * 2.0));
    glacier = mix(glacier, vec3(0.04, 0.2, 0.4), crev * 0.6);
    vec3 albedo = mix(glacier, vec3(0.86, 0.91, 0.96), up);
    vec3 amb = mix(vec3(0.015, 0.035, 0.06), vec3(0.05, 0.11, 0.14) + vec3(0.0, 0.07, 0.04) * uAurora, n.y * 0.5 + 0.5);
    col = albedo * (amb * 2.4 + uMoonColor * wrap * 0.95);
    col += vec3(0.1, 0.55, 0.7) * back * rim * 0.9 + vec3(0.04, 0.2, 0.26) * back * 0.25;
    col += vec3(0.06, 0.25, 0.22) * rim * uAurora * 0.6;
    vec3 H = normalize(L + V);
    col += uMoonColor * pow(max(dot(n, H), 0.0), 140.0) * 3.0;
    col *= mix(0.55, 1.0, smoothstep(0.0, 0.14, dy));
    float foam = smoothstep(0.07, 0.0, abs(dy)) * (0.55 + 0.45 * vnoise(vWorld.xz * 14.0 + uTime * 0.8));
    col = mix(col, vec3(0.55, 0.65, 0.72), foam * 0.85);
    col = mix(col, uHorizon, smoothstep(25.0, 95.0, dist) * 0.85);
  } else {
    float depth = max(-vWorld.y, 0.0);
    // melt scallops: shallow dimples that cover submerged ice, sampled on the two dominant planes
    vec3 an = abs(sn);
    vec2 sc1 = vor(vObj.xy * vec2(7.0, 4.2) + 3.0), sc2 = vor(vObj.zy * vec2(7.0, 4.2) - 7.0);
    vec2 sc = mix(sc1, sc2, smoothstep(0.35, 0.65, an.x / (an.x + an.z + 1e-4)));
    float rimS = smoothstep(0.0, 0.35, sc.y - sc.x);            // 0 on the ridge between dimples
    float bowl = smoothstep(0.0, 0.55, sc.x);                     // 0 in the dimple centre
    vec3 deep = vec3(0.012, 0.09, 0.15), shallow = vec3(0.1, 0.62, 0.68);
    vec3 aqua = mix(shallow, deep, smoothstep(0.0, 8.5, depth));
    float lit = (0.32 + 0.78 * wrap) * (0.75 + 0.35 * abs(dot(n, normalize(vec3(0.3, 0.8, 0.5)))));
    col = aqua * lit * (0.86 + 0.14 * bowl) + vec3(0.04, 0.22, 0.25) * (1.0 - rimS) * exp(-depth * 0.2) * 0.08;
    // light scattered inside the ice: it glows most just under the surface
    col += vec3(0.04, 0.42, 0.48) * exp(-depth * 0.32) * (0.45 + 0.55 * wrap) * 0.55;
    float up = smoothstep(-0.4, 0.8, n.y);
    float c1 = caustic(vWorld.xz * 1.1 + n.xz * 0.6, uTime);
    float c2 = caustic(vWorld.xz * 2.6 - 3.0, uTime * 1.3);
    float cst = (c1 * 0.7 + c2 * 0.45) * up * exp(-depth * 0.26);
    col += vec3(0.22, 0.8, 0.82) * cst * 0.7 + vec3(0.0, 0.08, 0.12) * cst;
    col += vec3(0.05, 0.45, 0.55) * back * 0.5 * exp(-depth * 0.15);
    col += vec3(0.02, 0.22, 0.26) * rim * 0.75;
    col *= 0.88 + 0.24 * (0.5 + 0.5 * sin(vObj.y * 9.0 + fbm4(vObj.xz * 2.0) * 5.0));
    col = absorb(col, dist);
    col = mix(underFog(-V), col, exp(-dist / uClarity));
  }
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

/* ───────────── data network on the submerged ice ───────────── */

const nodeVert = /* glsl */ `
${COMMON}
attribute float aSeed; attribute float aOrder;
uniform float uReveal; uniform float uRise; uniform float uPx;
varying float vA; varying float vSeed;
void main(){
  vec3 p = position;
  float on = smoothstep(aOrder - 0.08, aOrder + 0.02, uReveal * 1.1);
  float r = clamp((uRise - aSeed * 0.35) / 0.65, 0.0, 1.0);
  float re = r * r;
  p.y += re * (12.0 + aSeed * 7.0);
  p.x += sin(aSeed * 40.0 + re * 3.0) * re * 2.2;
  p.z += cos(aSeed * 33.0 + re * 3.0) * re * 2.2;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + aSeed * 30.0);
  gl_PointSize = uPx * (0.6 + aSeed * 0.8) * pulse * (1.0 + on * 0.6) / -mv.z;
  vA = on * max(uUnder, smoothstep(0.05, 0.25, r));
  vSeed = aSeed;
}
`;
const nodeFrag = /* glsl */ `
varying float vA; varying float vSeed;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 2.5) * vA;
  vec3 col = mix(vec3(0.3, 1.0, 0.72), vec3(0.45, 0.9, 1.0), vSeed) * 3.0;
  gl_FragColor = vec4(col * a, a);
}
`;
const linkVert = /* glsl */ `
attribute float aOrder;
uniform float uReveal; uniform float uRise; uniform float uUnder;
varying float vA;
void main(){
  vA = smoothstep(aOrder, aOrder + 0.1, uReveal * 1.1) * (1.0 - smoothstep(0.0, 0.3, uRise)) * uUnder;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const linkFrag = /* glsl */ `
varying float vA;
void main(){ gl_FragColor = vec4(vec3(0.2, 0.85, 0.7) * vA * 0.6, 1.0); }
`;

/* ───────────── particles: marine snow + bubbles ───────────── */

const snowVert = /* glsl */ `
${COMMON}
attribute float aSeed;
uniform float uPx;
varying float vA;
void main(){
  vec3 p = position;
  p.x += mod(uTime * 0.05 * (0.5 + aSeed), 1.0) * 0.6 + sin(uTime * 0.2 + aSeed * 20.0) * 0.15;
  p.y += sin(uTime * 0.15 + aSeed * 12.0) * 0.25 - mod(uTime * 0.03 * aSeed, 1.0) * 0.4;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float z = -mv.z;
  gl_PointSize = uPx * (0.22 + aSeed * 0.45) / z * (1.0 + 2.2 * smoothstep(2.2, 0.4, z));
  vA = uUnder * smoothstep(26.0, 3.0, z) * (0.3 + 0.7 * aSeed) * mix(0.35, 1.0, exp(-max(-p.y, 0.0) * 0.18))
     * mix(1.0, 0.25, smoothstep(2.2, 0.4, z));
}
`;
const snowFrag = /* glsl */ `
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vA;
  gl_FragColor = vec4(vec3(0.55, 0.78, 0.8) * a * 0.55, a);
}
`;
// One bubble per point. Streams leave the submerged ice and climb to the surface,
// speeding up, swelling as the pressure drops, and spiralling more as they grow.
const bubbleVert = /* glsl */ `
${COMMON}
attribute float aSeed; attribute float aSize;
uniform float uPx;
varying float vA; varying float vR;
void main(){
  vec3 o = position;
  float speed = 0.05 + aSeed * 0.05;
  float cyc = fract(uTime * speed + aSeed * 13.7);
  float h = -o.y + 0.1;
  vec3 p = o;
  p.y = o.y + h * pow(cyc, 1.35);
  float sway = 0.025 + 0.11 * cyc;
  float w = uTime * (2.2 + aSeed * 2.4) + aSeed * 40.0;
  p.x += sin(w) * sway; p.z += cos(w * 0.9) * sway;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float r = aSize * (0.55 + 0.75 * cyc);
  gl_PointSize = clamp(uPx * r / -mv.z, 1.0, 64.0);
  vR = gl_PointSize;
  float dist = length(cameraPosition - p);
  vA = uUnder * smoothstep(0.0, 0.06, cyc) * smoothstep(1.0, 0.94, cyc) * exp(-dist / uClarity) * smoothstep(0.25, 1.0, dist);
}
`;
// The burst is placed in view space so it always fills the lens as the camera dives or surfaces.
const burstVert = /* glsl */ `
${COMMON}
attribute float aSeed; attribute float aSize;
uniform float uPx; uniform float uBurst; uniform float uBurstT;
varying float vA; varying float vR;
void main(){
  vec3 o = position;
  float t = uBurstT * (0.7 + aSeed * 0.8);
  vec3 p = o + vec3(sin(uTime * 3.0 + aSeed * 50.0) * 0.06, t * (1.6 + aSeed * 2.4), 0.0);
  vec4 mv = vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPx * aSize * 1.4 / -mv.z, 1.0, 90.0);
  vR = gl_PointSize;
  vA = uBurst * uUnder * smoothstep(0.0, 0.25, -mv.z) * (0.5 + 0.5 * aSeed);
}
`;
// Lit from above: a bright rim on the top edge, a tight highlight, a dim focused spot underneath.
const bubbleFrag = /* glsl */ `
varying float vA; varying float vR;
void main(){
  vec2 q = gl_PointCoord - 0.5; q.y = -q.y;
  float d = length(q) * 2.0;
  if (d > 1.0) discard;
  float aa = 2.0 / max(vR, 2.0);
  float edge = smoothstep(1.0, 1.0 - aa * 1.5, d) * smoothstep(0.62, 0.95, d);
  float topLit = 0.35 + 0.65 * smoothstep(-0.6, 0.8, q.y * 2.0);
  float spec = smoothstep(0.22, 0.0, length(q - vec2(-0.14, 0.2)));
  float focus = smoothstep(0.28, 0.0, length(q - vec2(0.05, -0.26))) * 0.35;
  float fill = (1.0 - d) * 0.06;
  float a = (edge * topLit * 0.85 + spec * 0.9 + focus + fill) * vA;
  if (vR < 3.0) a = smoothstep(1.0, 0.0, d) * vA * 0.55;
  gl_FragColor = vec4(vec3(0.72, 0.94, 0.98) * a, a);
}
`;

/* ───────────── fish: a few small schools circling the berg, kept faint by the water ───────────── */

// Each fish is a flat silhouette. Its school's orbit (radius, depth, phase, speed) rides in aSwim,
// its own offset inside the school in aOff; the shader moves it and bends the tail.
const fishVert = /* glsl */ `
${COMMON}
attribute vec4 aSwim; attribute vec4 aOff;
varying vec3 vW; varying float vSide; varying float vU;
void main(){
  if (uUnder < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // orbits wander in and out and up and down, so fish turn up in different places over time
  float wob = aSwim.z * 3.7;
  float R = aSwim.x + aOff.x + sin(uTime * 0.045 + wob) * 2.2, sp = aSwim.w;
  float a = aSwim.z + aOff.z + uTime * sp / max(R, 3.5);
  float y = aSwim.y + aOff.y + sin(uTime * 0.06 + wob * 1.3) * 1.1 + sin(uTime * 0.35 + aOff.w * 20.0) * 0.12;
  vec3 c = vec3(cos(a) * R, y, sin(a) * R);
  vec3 fwd = normalize(vec3(-sin(a), 0.0, cos(a)) * sign(sp));
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 side = normalize(cross(fwd, up));
  float size = 0.24 + aOff.w * 0.16;
  vec3 l = position;
  float bend = sin(uTime * (7.0 + aOff.w * 4.0) + aOff.w * 30.0 + l.x * 5.0) * 0.18 * smoothstep(0.25, -0.5, l.x);
  vec3 w = c + (fwd * l.x + up * l.y + side * bend) * size;
  vW = w; vU = l.y; vSide = l.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;
const fishFrag = /* glsl */ `
${COMMON}
varying vec3 vW; varying float vSide; varying float vU;
void main(){
  vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 V = toCam / dist;
  if (dist < 5.0) discard; // only ever seen at a distance
  float depth = max(-vW.y, 0.0);
  // dark back, a faint silver flank lit from above
  vec3 col = mix(vec3(0.02, 0.06, 0.08), vec3(0.32, 0.55, 0.58), smoothstep(-0.12, 0.1, vU)) * mix(0.45, 1.0, exp(-depth * 0.12));
  col += vec3(0.18, 0.4, 0.42) * smoothstep(0.03, 0.1, vU) * 0.35;
  col = absorb(col, dist * 0.6);
  col = mix(underFog(-V), col, exp(-dist / (uClarity * 1.1)) * 0.85 * smoothstep(5.0, 8.0, dist));
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}
`;

function makeFish() {
  // side profile, nose at +x: body, then a forked tail
  const outline: [number, number][] = [
    [0.5, 0], [0.32, 0.09], [0.08, 0.12], [-0.2, 0.06], [-0.3, 0.02],
    [-0.5, 0.13], [-0.42, 0], [-0.5, -0.13], [-0.3, -0.02], [-0.2, -0.05], [0.08, -0.1], [0.32, -0.07],
  ];
  const rand = rng(91);
  const schools: { n: number; swim: [number, number, number, number] }[] = [];
  // a few loose schools of 3-5, and many loners scattered all round the berg at every depth
  for (let k = 0; k < 6; k++) {
    const R = 5.5 + rand() * 8;
    schools.push({ n: 3 + Math.floor(rand() * 3), swim: [R, -1.4 - rand() * 6.5, (k / 6) * Math.PI * 2 + rand(), (rand() < 0.5 ? -1 : 1) * (0.6 + rand() * 0.5)] });
  }
  for (let k = 0; k < 22; k++) {
    const R = 4.5 + rand() * 10;
    schools.push({ n: 1, swim: [R, -0.8 - rand() * 8.5, (k / 22) * Math.PI * 2 + rand() * 0.5, (rand() < 0.5 ? -1 : 1) * (0.55 + rand() * 0.6)] });
  }
  const pos: number[] = [], swim: number[] = [], off: number[] = [];
  for (const sc of schools) {
    for (let f = 0; f < sc.n; f++) {
      const o = sc.n > 1 ? [(rand() - 0.5) * 1.8, (rand() - 0.5) * 1.2, (rand() - 0.5) * 0.35, rand()] : [0, 0, 0, rand()];
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length];
        for (const q of [[0.05, 0], a, b]) {
          pos.push(q[0], q[1], 0);
          swim.push(...sc.swim);
          off.push(...o);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aSwim", new THREE.BufferAttribute(new Float32Array(swim), 4));
  g.setAttribute("aOff", new THREE.BufferAttribute(new Float32Array(off), 4));
  return g;
}

/* ───────────── light shafts (screen-aligned, underwater only) ───────────── */

const shaftVert = /* glsl */ `
varying vec2 vNdc;
void main(){ vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const shaftFrag = /* glsl */ `
${COMMON}
uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform float uCamDepth;
varying vec2 vNdc;
void main(){
  if (uUnder < 0.5) discard;
  vec4 v = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 d = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
  vec3 s = normalize(vec3(uSunDir.x * 0.35, 1.0, uSunDir.z * 0.35));
  vec3 u = normalize(cross(s, vec3(0.0, 0.0, 1.0)));
  vec3 w = cross(s, u);
  float phi = atan(dot(d, w), dot(d, u));
  float r = 0.5 + 0.5 * sin(phi * 7.0 + 1.4 * sin(phi * 3.0 + uTime * 0.2));
  r *= 0.5 + 0.5 * sin(phi * 13.0 - uTime * 0.15 + 2.0 * sin(phi * 2.0 + 1.0));
  r *= r;
  float fall = smoothstep(-0.2, 0.95, dot(d, s));
  vec3 col = vec3(0.1, 0.48, 0.5) * r * fall * exp(-uCamDepth * 0.12) * 0.55;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ───────────── camera path ───────────── */

type Key = { p: number; pos: [number, number, number]; look: [number, number, number] };
// Distance to the berg only ever shrinks on the way down (+12 m to -36 m),
// then grows while the camera rises, so the path reads as one approach and one retreat.
const KEYS: Key[] = [
  { p: 0.0, pos: [0.0, 2.4, 14.5], look: [0, 0.9, 0] }, // +12 m
  { p: 0.14, pos: [0.8, 1.5, 12.0], look: [0, 0.6, 0] },
  { p: 0.28, pos: [1.2, 0.1, 9.8], look: [0, -0.1, 0] }, // 0 m
  { p: 0.32, pos: [1.2, -0.7, 9.6], look: [0, -1.2, 0] },
  { p: 0.49, pos: [-0.4, -3.4, 8.8], look: [0, -2.8, 0] },
  { p: 0.66, pos: [-1.4, -5.8, 7.8], look: [0, -4.2, 0] }, // -36 m, closest
  { p: 0.78, pos: [-1.0, -3.6, 10.0], look: [0, -2.4, 0] },
  { p: 0.89, pos: [-0.6, 0.15, 13.6], look: [0, 0.6, 0] }, // back through the surface
  { p: 1.0, pos: [-0.4, 2.9, 18.5], look: [0, 2.6, 0] }, // +12 m, wide
];
const INTRO_POS = new THREE.Vector3(0, 7, 27);
const INTRO_LOOK = new THREE.Vector3(0, 2.2, 0);

/* ───────────── scene ───────────── */

function makeUniforms() {
  return {
    uTime: { value: 12 },
    uSunDir: { value: new THREE.Vector3(0.16, 0.2, -0.97).normalize() },
    uMoonColor: { value: new THREE.Color("#dfe9ff") },
    uAurora: { value: 1 },
    uUnder: { value: 0 },
    uFogColor: { value: new THREE.Color("#06506a") },
    uHorizon: { value: new THREE.Color("#1d4a5e") },
    uClarity: { value: 16 },
  };
}

const FOG_TOP = new THREE.Color("#06506a");
const FOG_DEEP = new THREE.Color("#021a26");
const BERG_POS = new THREE.Vector3(0, 0, 0);
const BERG_SCALE = 1.15;
const BERG_SCALE_V = new THREE.Vector3().setScalar(BERG_SCALE);

function Scene({ progress, still, intro }: { progress: MotionValue<number>; still: boolean; intro: boolean }) {
  const { camera, size, gl } = useThree();
  const U = useMemo(makeUniforms, []);
  const dome = useRef<THREE.Mesh>(null);
  const smoothP = useRef(progress.get());
  const introT = useRef(still ? 1 : 0);
  const pointer = useRef(new THREE.Vector2());

  const berg = useMemo(() => makeIceberg(0), []);
  const ocean = useMemo(() => makeOcean(), []);

  const bergR = useMemo(() => {
    const p = berg.attributes.position;
    let mx = 0, mz = 0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0 && y > -1.6) {
        mx = Math.max(mx, Math.abs(p.getX(i)));
        mz = Math.max(mz, Math.abs(p.getZ(i)));
      }
    }
    return new THREE.Vector2(mx * BERG_SCALE, mz * BERG_SCALE);
  }, [berg]);

  const path = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)), false, "centripetal"),
      look: new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.look)), false, "centripetal"),
    }),
    [],
  );

  const mats = useMemo(() => {
    const sky = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false });
    const water = new THREE.ShaderMaterial({
      uniforms: { ...U, uBergR: { value: bergR } },
      vertexShader: oceanVert,
      fragmentShader: oceanFrag,
      side: THREE.DoubleSide,
    });
    const ice = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: iceVert, fragmentShader: iceFrag });
    const extra = { uReveal: { value: 0 }, uRise: { value: 0 }, uPx: { value: 300 }, uBurst: { value: 0 }, uBurstT: { value: 0 } };
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
    const nodes = new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: nodeVert, fragmentShader: nodeFrag, ...add });
    const links = new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: linkVert, fragmentShader: linkFrag, ...add });
    const snow = new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: snowVert, fragmentShader: snowFrag, ...add });
    const bubbles = new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: bubbleVert, fragmentShader: bubbleFrag, ...add });
    const burst = new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: burstVert, fragmentShader: bubbleFrag, ...add });
    const shafts = new THREE.ShaderMaterial({
      uniforms: { ...U, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamDepth: { value: 0 } },
      vertexShader: shaftVert,
      fragmentShader: shaftFrag,
      ...add,
      depthTest: false,
    });
    const fish = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: fishVert, fragmentShader: fishFrag, side: THREE.DoubleSide });
    return { sky, water, ice, nodes, links, snow, bubbles, burst, fish, shafts, extra };
  }, [U, bergR]);

  /* nodes sampled from the submerged surface, linked to their nearest neighbours */
  const network = useMemo(() => {
    const rand = rng(7);
    const p = berg.attributes.position;
    const nrm = berg.attributes.normal;
    const m = new THREE.Matrix4().compose(BERG_POS, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, 0)), BERG_SCALE_V);
    const pts: THREE.Vector3[] = [];
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < p.count && pts.length < 220; i++) {
      const j = Math.floor(rand() * p.count);
      v.fromBufferAttribute(p, j);
      if (v.y > -0.6) continue;
      n.fromBufferAttribute(nrm, j);
      pts.push(v.clone().addScaledVector(n, 0.05).applyMatrix4(m));
    }
    const origin = new THREE.Vector3(1.4, -2.2, 1.6);
    const maxD = Math.max(...pts.map((q) => q.distanceTo(origin)));
    const order = pts.map((q) => q.distanceTo(origin) / maxD);
    const seeds = pts.map(() => rand());
    const pos = new Float32Array(pts.flatMap((q) => [q.x, q.y, q.z]));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(seeds), 1));
    g.setAttribute("aOrder", new THREE.BufferAttribute(new Float32Array(order), 1));
    const seg: number[] = [], segOrder: number[] = [];
    const seen = new Set<string>();
    pts.forEach((a, i) => {
      const near = pts
        .map((b, j) => ({ j, d: a.distanceTo(b) }))
        .filter((o) => o.j !== i)
        .sort((x, y) => x.d - y.d)
        .slice(0, 2);
      for (const { j, d } of near) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key) || d > 1.85) continue;
        seen.add(key);
        const b = pts[j];
        seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
        const o = Math.max(order[i], order[j]);
        segOrder.push(o, o);
      }
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
    lg.setAttribute("aOrder", new THREE.BufferAttribute(new Float32Array(segOrder), 1));
    return { g, lg };
  }, [berg]);

  const particles = useMemo(() => {
    const rand = rng(21);
    const make = (count: number, fill: (i: number) => [number, number, number]) => {
      const pos = new Float32Array(count * 3);
      const seed = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos.set(fill(i), i * 3);
        seed[i] = rand();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      return g;
    };
    // bubble streams start on the submerged ice, pushed just off the surface
    const bp = berg.attributes.position, bn = berg.attributes.normal;
    const m = new THREE.Matrix4().compose(BERG_POS, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, 0)), BERG_SCALE_V);
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const vents: THREE.Vector3[] = [];
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    while (vents.length < 34) {
      const j = Math.floor(rand() * bp.count);
      v.fromBufferAttribute(bp, j);
      n.fromBufferAttribute(bn, j);
      if (v.y > -0.25 || v.y < -1.9 || n.y > 0.5) continue;
      const w = v.clone().applyMatrix4(m);
      vents.push(w.addScaledVector(n.applyMatrix3(nm).normalize(), 0.12));
    }
    const sized = (g: THREE.BufferGeometry, f: () => number) => {
      const c = g.attributes.position.count;
      g.setAttribute("aSize", new THREE.BufferAttribute(Float32Array.from({ length: c }, f), 1));
      return g;
    };
    // mostly fine fizz, a few big wobbling bubbles
    const bubbleSize = () => 0.35 + Math.pow(rand(), 4) * 1.6;
    return {
      snow: make(1400, () => [(rand() - 0.5) * 22, -0.3 - rand() * 11, -6 + rand() * 22]),
      bubbles: sized(
        make(520, (i) => {
          const o = vents[i % vents.length];
          return [o.x + (rand() - 0.5) * 0.05, o.y, o.z + (rand() - 0.5) * 0.05];
        }),
        bubbleSize,
      ),
      burst: sized(make(260, () => [(rand() - 0.5) * 3.2, -1.6 - rand() * 1.4, -0.35 - Math.pow(rand(), 1.6) * 3.2]), () => 0.12 + Math.pow(rand(), 3) * 0.7),
    };
  }, [berg]);

  const shaftGeo = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  const fishGeo = useMemo(() => makeFish(), []);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), c: new THREE.Color() }), []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const parallax = useRef(new THREE.Vector2());

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const cam = camera as THREE.PerspectiveCamera;
    if (!still) U.uTime.value += dt;

    // lens shift: iceberg sits right of the text on wide screens, above it on narrow ones
    const w = size.width, h = size.height;
    if (w >= 1024) {
      cam.fov = 36;
      cam.setViewOffset(w * 1.32, h, 0, 0, w, h);
    } else if (w / h < 0.85) {
      cam.fov = 56;
      cam.setViewOffset(w, h * 1.25, 0, h * 0.265, w, h);
    } else {
      cam.fov = 44;
      cam.setViewOffset(w, h * 1.2, 0, h * 0.2, w, h);
    }

    // scroll position with a little inertia, so the camera feels heavy
    smoothP.current += (progress.get() - smoothP.current) * Math.min(1, dt * 5);
    const p = Math.min(1, Math.max(0, smoothP.current));

    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    const local = (p - KEYS[i].p) / (KEYS[i + 1].p - KEYS[i].p);
    const u = (i + Math.min(1, Math.max(0, local))) / (KEYS.length - 1);
    path.pos.getPoint(u, tmp.pos);
    path.look.getPoint(u, tmp.look);

    if (intro && introT.current < 1) introT.current = Math.min(1, introT.current + dt / 3.4);
    const e = 1 - Math.pow(1 - introT.current, 3);
    tmp.pos.lerpVectors(INTRO_POS, tmp.pos, e);
    tmp.look.lerpVectors(INTRO_LOOK, tmp.look, e);

    parallax.current.lerp(pointer.current, Math.min(1, dt * 2.5));
    tmp.pos.x += parallax.current.x * 0.35;
    tmp.pos.y -= parallax.current.y * 0.18;

    cam.position.copy(tmp.pos);
    cam.lookAt(tmp.look);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const camDepth = Math.max(0, -cam.position.y);
    U.uUnder.value = cam.position.y < 0 ? 1 : 0;
    tmp.c.copy(FOG_TOP).lerp(FOG_DEEP, smooth(0, 7, camDepth));
    U.uFogColor.value.copy(tmp.c);
    U.uAurora.value = 1 + smooth(0.9, 1, p) * 0.5;

    mats.extra.uReveal.value = smooth(0.5, 0.74, p);
    mats.extra.uRise.value = smooth(0.76, 1.0, p);
    const down = smooth(0.282, 0.295, p) * (1 - smooth(0.32, 0.38, p));
    const upB = smooth(0.84, 0.855, p) * (1 - smooth(0.875, 0.888, p));
    mats.extra.uBurst.value = Math.max(down, upB);
    mats.extra.uBurstT.value = p < 0.6 ? smooth(0.282, 0.38, p) : smooth(0.84, 0.888, p);
    mats.extra.uPx.value = h * gl.getPixelRatio() * 0.09;
    mats.shafts.uniforms.uInvProj.value.copy(cam.projectionMatrixInverse);
    mats.shafts.uniforms.uCamWorld.value.copy(cam.matrixWorld);
    mats.shafts.uniforms.uCamDepth.value = camDepth;

    dome.current?.position.copy(cam.position);
  });

  return (
    <>
      <mesh ref={dome} material={mats.sky} renderOrder={1} frustumCulled={false}>
        <sphereGeometry args={[150, 48, 24]} />
      </mesh>
      <mesh geometry={ocean} material={mats.water} position={[0, 0, 4]} frustumCulled={false} />
      <mesh geometry={berg} material={mats.ice} position={BERG_POS} rotation={[0, 0.4, 0]} scale={BERG_SCALE_V} />
      {/* distant bergs: one pinnacle, one tabular, one small */}
      <mesh geometry={berg} material={mats.ice} position={[-16, 0, -34]} rotation={[0, 2.1, 0]} scale={[1.1, 0.9, 1.1]} />
      <mesh geometry={berg} material={mats.ice} position={[26, 0, -52]} rotation={[0, -1.2, 0]} scale={[2.4, 0.55, 1.8]} />
      <mesh geometry={berg} material={mats.ice} position={[-38, 0, -66]} rotation={[0, 0.9, 0]} scale={0.8} />
      <points geometry={network.g} material={mats.nodes} frustumCulled={false} />
      <lineSegments geometry={network.lg} material={mats.links} frustumCulled={false} />
      <points geometry={particles.snow} material={mats.snow} frustumCulled={false} />
      <points geometry={particles.bubbles} material={mats.bubbles} frustumCulled={false} />
      <points geometry={particles.burst} material={mats.burst} frustumCulled={false} />
      <mesh geometry={fishGeo} material={mats.fish} frustumCulled={false} />
      <mesh geometry={shaftGeo} material={mats.shafts} renderOrder={10} frustumCulled={false} />
    </>
  );
}

function Effects() {
  const { size } = useThree();
  const small = size.width < 768;
  return (
    <EffectComposer multisampling={small ? 0 : 4}>
      <Bloom mipmapBlur intensity={0.95} luminanceThreshold={0.7} luminanceSmoothing={0.25} radius={0.78} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.28} darkness={0.72} />
      <Noise premultiply opacity={0.32} />
    </EffectComposer>
  );
}

export default function IcebergScene({
  progress,
  still,
  intro,
  fallback,
}: {
  progress: MotionValue<number>;
  still: boolean;
  intro: boolean;
  fallback: React.ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: 36, position: INTRO_POS.toArray(), near: 0.1, far: 400 }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        fallback={fallback}
        aria-hidden
      >
        <Scene progress={progress} still={still} intro={intro} />
        <Effects />
      </Canvas>
    </div>
  );
}
