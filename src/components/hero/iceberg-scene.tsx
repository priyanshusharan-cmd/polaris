"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { MotionValue } from "motion/react";

/* ───────────── deterministic noise (same input → same displacement, so no cracks) ───────────── */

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

/* ───────────── iceberg geometry: small faceted tip, massive submerged body ───────────── */

function makeIceberg() {
  const g = new THREE.IcosahedronGeometry(1, 6);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 1.7 + 3.1, v.y * 1.7 + 1.3, v.z * 1.7 + 7.7);
    v.multiplyScalar(0.72 + n * 0.75);
    if (v.y > 0) {
      const ridge = Math.max(0, fbm(v.x * 2.2 + 10, 0.5, v.z * 2.2) - 0.42);
      v.y *= 1.05 + ridge * 2.6;
      v.x = v.x * 0.6 + 0.12;
      v.z *= 0.58;
    } else {
      v.y *= 3.3;
      v.x *= 1.28;
      v.z *= 1.22;
    }
    pos.setXYZ(i, v.x, v.y + 0.12, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ───────────── shaders ───────────── */

const auroraFrag = /* glsl */ `
  uniform float uTime; uniform float uOpacity; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
  void main(){
    vec2 uv = vUv;
    float t = uTime * 0.04;
    float curtain = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float w = fbm(vec2(uv.x * (2.2 + fk) + t * (1.0 + fk * .4) + fk * 3.1, t * .7 + fk));
      float base = .38 + fk * .07 + (w - .5) * .45;
      float body = smoothstep(base - .02, base + .06, uv.y) * smoothstep(base + .55, base + .08, uv.y);
      float rays = .55 + .45 * sin(uv.x * (160. + fk * 40.) + w * 18. + uTime * .25);
      curtain += body * rays * (0.75 - fk * .18);
    }
    vec3 green = vec3(.36, .95, .69);
    vec3 cyan = vec3(.50, .85, .92);
    vec3 col = mix(green, cyan, smoothstep(.35, .9, uv.y));
    float edge = smoothstep(0., .18, uv.x) * smoothstep(1., .82, uv.x);
    float stars = step(.9975, h(floor(uv * vec2(900., 260.)))) * smoothstep(.25, .9, uv.y) * (0.6 + 0.4 * sin(uTime * 3. + uv.x * 50.));
    gl_FragColor = vec4(col * curtain + vec3(stars), (curtain * .75 + stars) * edge * uOpacity);
  }
`;

const waterFrag = /* glsl */ `
  uniform float uTime; varying vec3 vWorld;
  void main(){
    float d = length(vWorld.xz) / 70.;
    float rip = sin(vWorld.x * 1.1 + uTime * .5) * sin(vWorld.z * .9 - uTime * .35);
    float lines = smoothstep(.93, 1., sin((vWorld.z + rip * .7) * 5.) * .5 + .5) * .16;
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float fres = pow(1. - abs(viewDir.y), 3.);
    bool under = cameraPosition.y < 0.;
    vec3 col = vec3(.02, .10, .16) + vec3(.5, .85, .92) * (lines + fres * .28) + vec3(.36, .95, .69) * fres * .12;
    float a = mix(.80, .96, fres);
    if (under) { col = vec3(.18, .46, .56) + vec3(.6,.9,.95) * lines * 1.5; a = .42; }
    a *= 1. - smoothstep(.55, 1., d);
    gl_FragColor = vec4(col, a);
  }
`;

const worldVert = /* glsl */ `
  varying vec3 vWorld;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

const uvVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;

const glowVert = /* glsl */ `
  attribute float aDelay; uniform float uReveal; uniform float uTime; uniform float uSize; varying float vA;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1. + .35 * sin(uTime * 2.2 + aDelay * 40.)) / -mv.z;
    vA = clamp((uReveal - aDelay) * 5., 0., 1.);
  }
`;
const glowFrag = /* glsl */ `
  varying float vA; uniform vec3 uColor;
  void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a = a * a; gl_FragColor = vec4(uColor, a * vA); }
`;

const rayFrag = /* glsl */ `
  uniform float uTime; uniform float uOpacity; varying vec2 vUv;
  void main(){
    float fall = smoothstep(0., .85, vUv.y);
    float side = smoothstep(0., .5, vUv.x) * smoothstep(1., .5, vUv.x);
    float flicker = .7 + .3 * sin(uTime * .8 + vUv.x * 9.);
    gl_FragColor = vec4(vec3(.62, .9, .95), fall * side * flicker * uOpacity * .16);
  }
`;

const snowVert = /* glsl */ `
  uniform float uTime; uniform float uSize; attribute float aSeed;
  void main(){
    vec3 p = position;
    p.y = mod(p.y + uTime * (.05 + aSeed * .08) + 9., 9.) - 9.;
    p.x += sin(uTime * .3 + aSeed * 6.28) * .2;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (.5 + aSeed) / -mv.z;
  }
`;
const snowFrag = /* glsl */ `
  uniform float uOpacity;
  void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.75,.92,.96), smoothstep(.5,0.,d) * uOpacity * .7); }
`;

/* ───────────── helpers ───────────── */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Key = { p: number; pos: [number, number, number]; look: [number, number, number] };
const KEYS: Key[] = [
  { p: 0.0, pos: [0, 1.1, 8.6], look: [0, 0.55, 0] },
  { p: 0.3, pos: [0, 0.12, 7.6], look: [0, 0.05, 0] },
  { p: 0.56, pos: [0.5, -2.6, 11.4], look: [0, -1.9, 0] },
  { p: 1.0, pos: [-0.8, -2.0, 14.8], look: [0, -1.5, 0] },
];

function sampleKeys(p: number, pos: THREE.Vector3, look: THREE.Vector3) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (p <= b.p || i === KEYS.length - 2) {
      const t = smooth(a.p, b.p, p);
      pos.set(...a.pos).lerp(new THREE.Vector3(...b.pos), t);
      look.set(...a.look).lerp(new THREE.Vector3(...b.look), t);
      return;
    }
  }
}

/* ───────────── scene ───────────── */

function Scene({ progress, still, intro }: { progress: MotionValue<number>; still: boolean; intro: boolean }) {
  const introStart = useRef<number | null>(null);
  const { camera, scene, size } = useThree();
  const berg = useRef<THREE.Group>(null);
  const aurora = useRef<THREE.ShaderMaterial>(null);
  const auroraMesh = useRef<THREE.Mesh>(null);
  const water = useRef<THREE.ShaderMaterial>(null);
  const glow = useRef<THREE.ShaderMaterial>(null);
  const snow = useRef<THREE.ShaderMaterial>(null);
  const rays = useRef<THREE.ShaderMaterial>(null);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const curLook = useRef(new THREE.Vector3(0, 0.55, 0));

  const geometry = useMemo(makeIceberg, []);
  const rayUniforms = useMemo(() => ({ uTime: { value: 0 }, uOpacity: { value: 0 } }), []);

  const glowGeo = useMemo(() => {
    const src = geometry.attributes.position;
    const nrm = geometry.attributes.normal;
    const pts: number[] = [];
    const delays: number[] = [];
    for (let i = 0; i < src.count; i += 7) {
      const y = src.getY(i);
      if (y > -0.35 || hash3(i, 1, 2) > 0.55) continue;
      pts.push(src.getX(i) + nrm.getX(i) * 0.04, y + nrm.getY(i) * 0.04, src.getZ(i) + nrm.getZ(i) * 0.04);
      delays.push(Math.min(1, (-y / 5) * 0.75 + hash3(i, 3, 4) * 0.25));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("aDelay", new THREE.Float32BufferAttribute(delays, 1));
    return g;
  }, [geometry]);

  const snowGeo = useMemo(() => {
    const n = 700;
    const p = new Float32Array(n * 3);
    const s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (hash3(i, 0, 1) - 0.5) * 26;
      p[i * 3 + 1] = -hash3(i, 2, 3) * 9;
      p[i * 3 + 2] = (hash3(i, 4, 5) - 0.5) * 18;
      s[i] = hash3(i, 6, 7);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(s, 1));
    return g;
  }, []);

  const night = useMemo(() => new THREE.Color("#050d16"), []);
  const abyss = useMemo(() => new THREE.Color("#032636"), []);
  const fog = useMemo(() => new THREE.Fog("#050d16", 14, 60), []);
  const bg = useMemo(() => new THREE.Color("#050d16"), []);

  useMemo(() => {
    scene.fog = fog;
    scene.background = bg;
  }, [scene, fog, bg]);

  useFrame((state, dt) => {
    const t = still ? 0 : state.clock.elapsedTime;
    const p = progress.get();
    const narrow = size.width / size.height < 0.9;

    // intro: the iceberg rises out of the water while the camera dollies in
    if (intro && introStart.current === null) introStart.current = state.clock.elapsedTime;
    const ip = still ? 1 : introStart.current === null ? 0 : smooth(0, 2.6, state.clock.elapsedTime - introStart.current);

    sampleKeys(p, tmpPos, tmpLook);
    tmpPos.z += (1 - ip) * 4.5;
    tmpPos.y += (1 - ip) * 1.2;
    if (narrow) tmpPos.z *= 1.55;
    if (!still) {
      tmpPos.x += state.pointer.x * 0.35;
      tmpPos.y += state.pointer.y * 0.18;
    }
    const k = 1 - Math.pow(0.0015, dt);
    camera.position.lerp(tmpPos, k);
    curLook.current.lerp(tmpLook, k);
    camera.lookAt(curLook.current);

    const under = smooth(0.25, -0.6, camera.position.y);
    bg.copy(night).lerp(abyss, under);
    fog.color.copy(bg);
    fog.near = THREE.MathUtils.lerp(14, 2, under);
    fog.far = THREE.MathUtils.lerp(60, 20, under);
    if (auroraMesh.current) auroraMesh.current.visible = under < 0.98;

    if (berg.current) {
      berg.current.rotation.y = t * 0.06 + p * 1.4;
      berg.current.position.x = narrow ? 0 : THREE.MathUtils.lerp(1.9, 1.5, smooth(0.3, 0.6, p));
      berg.current.position.y = Math.sin(t * 0.6) * 0.04 - (1 - ip) * 2.4;
      berg.current.rotation.y += (1 - ip) * -1.2;
    }
    if (aurora.current) {
      aurora.current.uniforms.uTime.value = t;
      aurora.current.uniforms.uOpacity.value = 1 - under;
    }
    if (water.current) water.current.uniforms.uTime.value = t;
    if (glow.current) {
      glow.current.uniforms.uTime.value = t;
      glow.current.uniforms.uReveal.value = smooth(0.4, 0.7, p) * 1.3;
      glow.current.uniforms.uSize.value = size.height * 0.2;
    }
    if (rays.current) {
      rays.current.uniforms.uTime.value = t;
      rays.current.uniforms.uOpacity.value = under;
    }
    if (snow.current) {
      snow.current.uniforms.uTime.value = t;
      snow.current.uniforms.uOpacity.value = under;
      snow.current.uniforms.uSize.value = size.height * 0.022;
    }
  });

  return (
    <>
      <hemisphereLight args={["#bfefff", "#0b2233", 0.9]} />
      <directionalLight position={[-4, 6, 5]} intensity={2.2} color="#eaf8ff" />
      <directionalLight position={[5, 2, -6]} intensity={1.6} color="#5cf2b0" />
      <pointLight position={[0, -5, 4]} intensity={10} distance={16} color="#7fd8ea" />
      <pointLight position={[-4, -3, -2]} intensity={6} distance={12} color="#5cf2b0" />

      <mesh ref={auroraMesh} position={[0, 7, -42]}>
        <planeGeometry args={[150, 46]} />
        <shaderMaterial
          ref={aurora}
          vertexShader={uvVert}
          fragmentShader={auroraFrag}
          uniforms={{ uTime: { value: 0 }, uOpacity: { value: 1 } }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>

      <group ref={berg}>
        <mesh geometry={geometry}>
          <meshPhysicalMaterial
            color="#d9f2fa"
            roughness={0.32}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.25}
            sheen={0.6}
            sheenColor="#7fd8ea"
            emissive="#0b3346"
            emissiveIntensity={0.35}
            flatShading
          />
        </mesh>
        <points geometry={glowGeo} renderOrder={3}>
          <shaderMaterial
            ref={glow}
            vertexShader={glowVert}
            fragmentShader={glowFrag}
            uniforms={{ uTime: { value: 0 }, uReveal: { value: 0 }, uSize: { value: 40 }, uColor: { value: new THREE.Color("#5cf2b0") } }}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[160, 160, 1, 1]} />
        <shaderMaterial
          ref={water}
          vertexShader={worldVert}
          fragmentShader={waterFrag}
          uniforms={{ uTime: { value: 0 } }}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {[-5, -2.2, 0.6, 3.4, 6].map((x, i) => (
        <mesh key={x} position={[x, -5, -3 - i * 0.8]} rotation={[0, 0, 0.18 + i * 0.03]} renderOrder={1}>
          <planeGeometry args={[1.4 + (i % 2) * 0.9, 11]} />
          <shaderMaterial
            ref={i === 0 ? rays : undefined}
            vertexShader={uvVert}
            fragmentShader={rayFrag}
            uniforms={rayUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            fog={false}
          />
        </mesh>
      ))}

      <points geometry={snowGeo} renderOrder={4}>
        <shaderMaterial
          ref={snow}
          vertexShader={snowVert}
          fragmentShader={snowFrag}
          uniforms={{ uTime: { value: 0 }, uSize: { value: 18 }, uOpacity: { value: 0 } }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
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
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 38, position: [0, 1.1, 8.6], near: 0.1, far: 200 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      fallback={fallback}
      aria-hidden
    >
      <Scene progress={progress} still={still} intro={intro} />
    </Canvas>
  );
}
