"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { onTick } from "@/lib/ticker";
import { buildInstruments } from "./instruments";
import { governor } from "./governor";
import { enlarge, fragment, lineFragment, lineVertex, vertex } from "./shader";
import { FAR, heightAt, MEASURED, noMarks as none, world, type Marks } from "./state";

/** World units per screen height */
const UNITS = 10;
/** The most pixels the canvas will hold: a 5K display at full resolution */
const MOST_PIXELS = 5120 * 2880;
/** How much of the screen's resolution the backdrop is drawn at. It only steps down while frames are late. */
const SHARES = [1, 0.78, 0.6];
const GRAIN = 0.018;

/** Read the page: which layers it has, and where each record sits. */
function readMarks(): Marks {
  const top = (el: Element | null) => (el ? el.getBoundingClientRect().top + window.scrollY : FAR);
  const scene = document.querySelector<HTMLElement>("[data-scene]");
  if (!scene) return none;
  const m: Marks = {
    surface: top(document.querySelector('[data-edge="surface"]')),
    sea: top(document.querySelector('[data-edge="sea"]')),
    bed: top(document.querySelector('[data-edge="bed"]')),
    end: document.documentElement.scrollHeight,
    heights: [],
    scene: scene.dataset.scene as Marks["scene"],
  };
  m.heights = Array.from(document.querySelectorAll<HTMLElement>("[data-height]"), (el) => {
    const r = el.getBoundingClientRect();
    const y = r.top + window.scrollY + Math.min(r.height / 2, 120);
    return { y, m: Number(el.dataset.height), zone: y < m.surface ? 0 : y < m.sea ? 1 : y < m.bed ? 2 : 3 };
  }).sort((a, b) => a.y - b.y);
  return m;
}

/** Elements that open as the instrument reaches them. Their progress is one CSS variable. */
interface Follower {
  el: HTMLElement;
  y: number;
  lead: number;
  last: number;
}

export function World() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const remeasure = useRef<() => void>(() => {});

  useEffect(() => {
    // The new page has rendered by now; read it again once its fonts and images have settled.
    remeasure.current();
    const t = [60, 400, 1200].map((ms) => setTimeout(() => remeasure.current(), ms));
    return () => t.forEach(clearTimeout);
  }, [pathname]);

  useEffect(() => {
    const el = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let marks = none;
    let followers: Follower[] = [];

    /* ── scene ── */
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: "high-performance" });
    } catch {
      renderer = null; // the page keeps the layers it painted itself, see globals.css
    }

    const u = {
      uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uIntro: { value: 0 },
      uSurface: { value: 9 }, uSea: { value: 99 }, uBed: { value: 99 },
      uIceSpan: { value: 1 }, uSeaSpan: { value: 1 }, uBedSpan: { value: 1 },
      uAlt0: { value: 0 }, uAltK: { value: 0.3 },
      uStar: { value: new THREE.Vector2(1, 0.15) }, uLineX: { value: 1 }, uLineTop: { value: 0 }, uPayload: { value: 0.3 }, uSway: { value: 0 },
      uPointer: { value: new THREE.Vector2() }, uCopy: { value: 1 }, uAuroraY: { value: 0.8 }, uSunX: { value: 0.4 }, uDetail: { value: 1 }, uGrain: { value: GRAIN },
    };
    const back = new THREE.Scene();
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false }),
    );
    quad.frustumCulled = false;
    back.add(quad);
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // where the backdrop is drawn when it is smaller than the screen, and the pass that enlarges it
    const small = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: renderer?.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType });
    const blit = new THREE.Scene();
    const blitQuad = new THREE.Mesh(
      quad.geometry,
      new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: enlarge, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uMap: { value: small.texture }, uFrom: { value: new THREE.Vector2(1, 1) }, uTime: u.uTime, uGrain: { value: GRAIN } } }),
    );
    blitQuad.frustumCulled = false;
    blit.add(blitQuad);

    const uScreen = { value: new THREE.Vector2(1, 1) };
    const lines = new THREE.Scene();
    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1, 1, 48).translate(0, 0.5, 0),
      new THREE.ShaderMaterial({ vertexShader: lineVertex, fragmentShader: lineFragment, glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uScreen, uLineX: u.uLineX, uLineTop: u.uLineTop, uPayload: u.uPayload, uSway: u.uSway } }),
    );
    ribbon.frustumCulled = false;
    lines.add(ribbon);

    const front = new THREE.Scene();
    const fov = 24;
    const camera = new THREE.PerspectiveCamera(fov, 1, 1, 100);
    camera.position.z = UNITS / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    const fill = new THREE.HemisphereLight(0xcfe9ff, 0x24507a, 0.8);
    const lamp = new THREE.PointLight(0xffc27a, 0, 9, 1.6);
    front.add(key, fill, lamp);
    let tools: ReturnType<typeof buildInstruments> = [];
    if (renderer) {
      renderer.autoClear = false;
      renderer.localClippingEnabled = true;
      renderer.toneMapping = THREE.NeutralToneMapping;
      front.environmentIntensity = 0.55;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      front.environment = env;
      tools = buildInstruments();
      tools.forEach((t) => front.add(t.group));
    }

    /* ── size and quality ──
       The canvas always matches the screen, so the line, the instruments and every edge on them are
       sharp. Only the backdrop may be drawn smaller, and it goes back up when the device keeps pace. */
    const pace = governor(SHARES.length, innerWidth < 700 ? 1 : 0);
    const share = () => {
      const k = SHARES[pace.step];
      u.uDetail.value = pace.step < 2 ? 1 : 0;
      u.uGrain.value = k < 1 ? 0 : GRAIN;
      if (k < 1) small.setSize(Math.round(uScreen.value.x * k), Math.round(uScreen.value.y * k));
      u.uRes.value.set(k < 1 ? small.width : uScreen.value.x, k < 1 ? small.height : uScreen.value.y);
      blitQuad.material.uniforms.uFrom.value.copy(u.uRes.value);
      dirty = true;
    };
    const resize = () => {
      world.W = document.documentElement.clientWidth;
      // the canvas is as tall as the screen with the browser's bars tucked away, so it never stretches when they move
      world.H = el.clientHeight || innerHeight;
      if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (world.W * world.H))));
        renderer.setSize(world.W, world.H, false);
        renderer.getDrawingBufferSize(uScreen.value);
      }
      camera.aspect = world.W / world.H;
      camera.updateProjectionMatrix();
      pace.restart();
      share();
      measure();
    };
    const measure = () => {
      marks = world.marks = readMarks();
      // ink over the ice turns light where the ice turns dark
      for (const e of document.querySelectorAll<HTMLElement>("[data-ice-ink]")) {
        const r = e.getBoundingClientRect();
        const t = (r.top + r.height / 2 + scrollY - marks.surface) / (marks.sea - marks.surface);
        e.classList.toggle("on-dark", t > 0.558);
      }
      followers = Array.from(document.querySelectorAll<HTMLElement>("[data-follow]"), (f) => {
        const r = f.getBoundingClientRect();
        return { el: f, y: r.top + scrollY, lead: Number(f.dataset.follow) || 0.3, last: -1 };
      });
      dirty = true;
      dispatchEvent(new Event(MEASURED));
    };
    remeasure.current = measure;

    /* ── frame ── */
    let dirty = true;
    let intro = 0;
    let lineX = -1;
    let sway = 0, swing = 0;
    let wasScroll = scrollY;
    const pointer = new THREE.Vector2(), eased = new THREE.Vector2();
    let pluck = 0;
    let spin = 0;
    let shown = true, ready = false;
    let navInk = "", navVeil = "";

    const tick = (time: number, dt: number) => {
      const { W, H } = world;
      const still = calm.matches;
      const y = scrollY;
      const v = (y - wasScroll) / H;
      wasScroll = y;
      world.scroll = y;
      world.velocity += (v / Math.max(dt, 0.001) - world.velocity) * Math.min(1, dt * 8);

      const wide = W >= 1024;
      const section = marks.scene === "section";
      const target = W * (section ? (wide ? 0.665 : 0.87) : wide ? 0.79 : 0.85);
      if (lineX < 0 || still) lineX = target;
      lineX += (target - lineX) * Math.min(1, dt * 3.2);
      world.lineX = lineX;

      // the pendulum: the line is pushed by the descent, a little wind, and the pointer brushing past
      if (!still) {
        const push = Math.sin(time / 2300) * 0.010 + pluck + world.velocity * 0.012 * Math.sin(time / 260);
        pluck *= Math.exp(-dt * 6);
        swing += (push * 26 - sway * 26) * dt;
        swing *= Math.exp(-dt * 1.5);
        sway += swing * dt;
      } else sway = 0;

      const roof = Math.min(marks.surface, H) / H; // height of an inner page's sky
      const scale = section ? (wide ? 1 : 0.62) : Math.min(wide ? 0.95 : 0.55, roof * 1.12);
      const attach = section ? (wide ? 0.27 : 0.24) : roof * 0.27 - y / H;
      const middle = attach + (1.9 * scale) / UNITS;
      world.payload = middle * H;
      const at = y + world.payload;
      if (section) {
        world.height = heightAt(at, marks);
        world.layer = at < marks.surface - H * 0.12 ? "air" : at < marks.surface + H * 0.12 ? "surface" : at < marks.sea ? "ice" : at < marks.bed ? "sea" : "bed";
      }

      for (const f of followers) {
        const p = still ? 1 : Math.min(1, Math.max(0, (at - (f.y - H * f.lead)) / (H * f.lead)));
        if (Math.abs(p - f.last) > 0.002 || (p !== f.last && (p === 0 || p === 1))) {
          f.last = p;
          f.el.style.setProperty("--p", p.toFixed(3));
          f.el.toggleAttribute("data-on", p > 0.6);
        }
      }

      // the navigation takes its ink from whatever is behind it
      const n = y + 36;
      const alt = section ? 1 - n / marks.surface : marks.scene === "night" ? 1 : 0.19 * (1 - n / marks.surface);
      const iceT = marks.sea < FAR ? (n - marks.surface) / (marks.sea - marks.surface) : 0;
      const ink = n > marks.bed || (n < marks.surface ? alt > 0.24 : n > marks.sea || iceT > 0.558) ? "light" : "dark";
      if (ink !== navInk) document.documentElement.dataset.navInk = navInk = ink;
      const veil = y > 24 ? "1" : "0";
      if (veil !== navVeil) document.documentElement.style.setProperty("--veil", (navVeil = veil));

      if (!renderer) return;
      const visible = section || (marks.scene !== "none" && (marks.surface - y > -0.5 * H || marks.bed - y < 1.15 * H));
      if (visible !== shown) {
        shown = visible;
        el.style.visibility = visible ? "visible" : "hidden";
      }
      if (!visible) return;
      if (still && Math.abs(v) < 1e-6 && !dirty && intro === 1) return;
      dirty = false;

      if (intro < 1) intro = still ? 1 : Math.min(1, intro + dt / 2.6);
      eased.lerp(pointer, Math.min(1, dt * 2.5));

      const toS = (page: number) => (page >= FAR ? 1e3 : (page - y) / H);
      const aspect = W / H;
      u.uTime.value = still ? 40 : time / 1000;
      u.uIntro.value = 1 - Math.pow(1 - intro, 3);
      u.uSurface.value = toS(marks.surface);
      u.uSea.value = toS(marks.sea);
      u.uBed.value = toS(marks.bed);
      u.uIceSpan.value = marks.sea < FAR ? (marks.sea - marks.surface) / H : 60;
      u.uSeaSpan.value = marks.bed < FAR ? (marks.bed - marks.sea) / H : 1;
      u.uBedSpan.value = Math.max(0.5, (marks.end - marks.bed) / H);
      if (section) {
        u.uAlt0.value = 0;
        u.uAltK.value = H / marks.surface;
      } else {
        const night = marks.scene === "night";
        u.uAlt0.value = night ? 0.56 : 0;
        u.uAltK.value = ((night ? 0.44 : 0.19) * H) / marks.surface;
      }
      u.uLineX.value = lineX / H;
      u.uStar.value.set(lineX / H, section ? 0.155 - y / H : 0.17 * (marks.surface / H) - y / H);
      u.uLineTop.value = section || marks.scene === "night" ? Math.max(-0.02, u.uStar.value.y) : -0.02;
      u.uPayload.value = attach;
      u.uSway.value = sway * 0.16;
      u.uPointer.value.copy(eased);
      u.uSunX.value = aspect * (section ? (wide ? 0.605 : 0.5) : 0.6);
      u.uCopy.value = 1;
      u.uAuroraY.value = section ? 0.8 - (y / H) * 0.92 : (marks.surface / H) * 0.66 - y / H;

      /* instruments */
      spin += (Math.abs(world.velocity) * 2.2 + 0.25) * dt;
      const wy = (s: number) => (0.5 - s) * UNITS;
      const bounds = [-1e3, u.uSurface.value, u.uSea.value, u.uBed.value, 1e3];
      const x = (lineX / H + u.uSway.value - aspect / 2) * UNITS;
      tools.forEach((t, i) => {
        const top = i === 0 ? 1e4 : wy(bounds[i]);
        const bottom = i === 3 ? -1e4 : wy(bounds[i + 1]);
        t.planes[0].constant = top;
        t.planes[1].constant = -bottom;
        const reach = 4.2 * scale;
        t.group.visible = wy(attach) - reach < top && wy(attach) > bottom;
        t.group.position.set(x, wy(attach), 0);
        t.group.scale.setScalar(scale);
        t.group.rotation.set(eased.y * 0.05, 0, Math.atan2(sway * 0.32 * UNITS, 9));
        if (t.spin) t.spin.rotation.y = i === 1 ? -spin * 2.6 : spin * 0.5;
        else t.group.rotation.y = spin * 0.3;
      });
      // light belongs to the layer the instrument is in
      const p = attach + 0.18;
      const inIce = p > u.uSurface.value ? 1 : 0;
      const deep = THREE.MathUtils.clamp((p - u.uSea.value) / Math.max(0.6, u.uSeaSpan.value * 0.5), 0, 1);
      const low = THREE.MathUtils.clamp(1 - (u.uSurface.value - p) / Math.max(1, marks.surface / H), 0, 1);
      key.color.setRGB(1, 0.80 + 0.16 * inIce + 0.12 * (1 - low), 0.62 + 0.34 * inIce + 0.34 * (1 - low));
      key.intensity = 1.9 - 1.3 * deep;
      key.position.set(-5 + 3 * inIce, 2 + 5 * inIce + 3 * (1 - low), 6);
      fill.intensity = 0.7 - 0.35 * deep;
      lamp.intensity = 20 * deep;
      lamp.position.set(x - 1.4, wy(attach) - 2.6 * scale, 2.6);
      front.environmentIntensity = 0.55 - 0.3 * deep;

      if (SHARES[pace.step] < 1) {
        renderer.setRenderTarget(small);
        renderer.render(back, flat);
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(blit, flat);
      } else {
        renderer.clear();
        renderer.render(back, flat);
      }
      if (u.uPayload.value > u.uLineTop.value) renderer.render(lines, flat);
      renderer.clearDepth();
      renderer.render(front, camera);
      if (!ready) {
        ready = true;
        document.documentElement.dataset.world = "on";
      }

      if (intro === 1 && pace.frame(dt)) share();
    };

    const onPointer = (e: PointerEvent) => {
      const nx = (e.clientX / world.W) * 2 - 1;
      const dist = Math.abs(e.clientX - lineX);
      if (dist < 26 && e.pointerType === "mouse") pluck = THREE.MathUtils.clamp((e.movementX || 0) * 0.02, -0.6, 0.6);
      pointer.set(nx, (e.clientY / world.H) * 2 - 1);
    };

    resize();
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);
    addEventListener("resize", resize);
    // moving the window to a sharper display changes the pixel ratio without a resize
    let density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    const onDensity = () => {
      density.removeEventListener("change", onDensity);
      density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
      density.addEventListener("change", onDensity);
      resize();
    };
    density.addEventListener("change", onDensity);
    const onShow = () => pace.restart();
    document.addEventListener("visibilitychange", onShow);
    addEventListener("pointermove", onPointer, { passive: true });
    document.fonts?.ready.then(measure);
    const off = onTick(1, tick);
    return () => {
      off();
      ro.disconnect();
      removeEventListener("resize", resize);
      density.removeEventListener("change", onDensity);
      document.removeEventListener("visibilitychange", onShow);
      removeEventListener("pointermove", onPointer);
      delete document.documentElement.dataset.world;
      small.dispose();
      renderer?.dispose();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className="world" />;
}
