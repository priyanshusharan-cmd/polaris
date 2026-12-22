import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * What hangs on the line in each layer. All four are built from primitives, about 3 units tall,
 * with the point where the line attaches at the origin.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Instrument {
  group: THREE.Group;
  /** Clipped against the layer it belongs to, so one becomes the next as a boundary passes. */
  planes: [THREE.Plane, THREE.Plane];
  /** Turns with the descent */
  spin?: THREE.Object3D;
}

export function buildInstruments(): Instrument[] {
  const make = (fill: (g: THREE.Group, mat: Mat) => THREE.Object3D | void): Instrument => {
    const planes: [THREE.Plane, THREE.Plane] = [new THREE.Plane(V(0, -1, 0), 1e4), new THREE.Plane(V(0, 1, 0), 1e4)];
    const group = new THREE.Group();
    const mat: Mat = (o) => new THREE.MeshPhysicalMaterial({ clippingPlanes: planes, ...o });
    const spin = fill(group, mat) ?? undefined;
    return { group, planes, spin };
  };
  return [make(sonde), make(drill), make(rosette), make(corer)];
}

type Mat = (o: THREE.MeshPhysicalMaterialParameters) => THREE.MeshPhysicalMaterial;

const ORANGE = 0xff4a10;
const put = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
};
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8) => {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
};
const ring = (r: number, tube: number, y: number) => new THREE.TorusGeometry(r, tube, 10, 56).rotateX(Math.PI / 2).translate(0, y, 0);

/** Weather balloon with its parachute and radiosonde */
function sonde(g: THREE.Group, mat: Mat) {
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI;
    const y = Math.cos(a);
    const pinch = y < 0 ? 1 - 0.34 * Math.pow(-y, 2.4) : 1;
    profile.push(new THREE.Vector2(Math.max(0.001, Math.sin(a) * pinch), y * (y < 0 ? 1.28 : 1.0)));
  }
  const skin = mat({ color: 0xf6fbff, roughness: 0.22, transparent: true, opacity: 0.9, side: THREE.FrontSide, sheen: 1, sheenColor: new THREE.Color(0xbfe6ff), sheenRoughness: 0.4 });
  // Latex is clear face-on and white at the rim.
  skin.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 1.7);
       diffuseColor.a *= mix(0.30, 0.97, rim);
       outgoingLight += vec3(1.0, 0.72, 0.45) * smoothstep(0.1, 1.0, -normal.y) * 0.18;
       #include <opaque_fragment>`,
    );
  };
  put(g, new THREE.LatheGeometry(profile, 72).scale(0.92, 0.92, 0.92), skin, 0, -0.92, 0);
  const cord = mat({ color: 0xffffff, roughness: 0.8 });
  const orange = mat({ color: ORANGE, roughness: 0.6, side: THREE.DoubleSide });
  put(g, new THREE.CylinderGeometry(0.05, 0.075, 0.16, 20), orange, 0, -2.14, 0);
  put(g, new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6), cord, 0, -2.36, 0);
  // parachute, half furled: a fluted cone
  const chute = new THREE.ConeGeometry(0.34, 0.5, 64, 12, true);
  const p = chute.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = (0.25 - p.getY(i)) / 0.5;
    const k = 1 + 0.16 * Math.cos(a * 10) * f;
    p.setXYZ(i, x * k, p.getY(i) + 0.03 * Math.cos(a * 10) * f, z * k);
  }
  chute.computeVertexNormals();
  put(g, chute, orange, 0, -2.74, 0);
  put(g, mergeGeometries([0, 1, 2, 3, 4].map((i) => rod(V(Math.cos(i * 1.257) * 0.33, -2.98, Math.sin(i * 1.257) * 0.33), V(0, -3.36, 0), 0.004, 5))), cord);
  const box = new THREE.Group();
  box.position.y = -3.52;
  put(box, new THREE.BoxGeometry(0.22, 0.3, 0.16, 1, 1, 1), mat({ color: 0xffffff, roughness: 0.5, clearcoat: 0.4 }));
  put(box, new THREE.BoxGeometry(0.226, 0.05, 0.166), orange, 0, 0.06, 0);
  put(box, rod(V(0.1, 0.1, 0), V(0.3, 0.26, 0.02), 0.008), mat({ color: 0xcfd8de, metalness: 0.9, roughness: 0.25 }));
  put(box, rod(V(0, -0.15, 0), V(0, -0.52, 0), 0.004), cord);
  g.add(box);
}

/** Electromechanical ice drill */
function drill(g: THREE.Group, mat: Mat) {
  const steel = mat({ color: 0xc9d6de, metalness: 1, roughness: 0.26 });
  const dark = mat({ color: 0x24384f, metalness: 0.8, roughness: 0.38 });
  const orange = mat({ color: ORANGE, roughness: 0.38, clearcoat: 0.7 });
  put(g, new THREE.CylinderGeometry(0.05, 0.1, 0.3, 28), dark, 0, -0.15, 0);
  put(g, new THREE.CylinderGeometry(0.12, 0.12, 0.72, 32), steel, 0, -0.66, 0);
  // springs that grip the wall so the drill turns and the cable does not
  const springs = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * Math.PI * 2;
    const c = new THREE.CatmullRomCurve3([V(0.12, -0.32, 0), V(0.27, -0.5, 0), V(0.31, -0.66, 0), V(0.27, -0.82, 0), V(0.12, -1.0, 0)]);
    return new THREE.TubeGeometry(c, 30, 0.017, 8).rotateY(a);
  });
  put(g, mergeGeometries(springs), steel);
  put(g, new THREE.CylinderGeometry(0.185, 0.185, 0.46, 40), orange, 0, -1.26, 0);
  put(g, new THREE.CylinderGeometry(0.19, 0.19, 0.035, 40), dark, 0, -1.5, 0);

  const barrel = new THREE.Group();
  put(barrel, new THREE.CylinderGeometry(0.15, 0.15, 1.75, 40), steel, 0, -2.4, 0);
  // two flights carry the chips up
  const turns = 7.5, n = 260, pos: number[] = [], idx: number[] = [];
  for (let f = 0; f < 2; f++) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * turns * Math.PI * 2 + f * Math.PI, y = -1.56 - u * 1.7;
      pos.push(Math.cos(a) * 0.14, y, Math.sin(a) * 0.14, Math.cos(a) * 0.245, y - 0.012, Math.sin(a) * 0.245);
      if (i < n) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
    }
  }
  const flights = new THREE.BufferGeometry();
  flights.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  flights.setIndex(idx);
  flights.computeVertexNormals();
  put(barrel, flights, mat({ color: 0xe8f1f5, metalness: 0.95, roughness: 0.2, side: THREE.DoubleSide }));
  put(barrel, new THREE.CylinderGeometry(0.21, 0.225, 0.14, 40), dark, 0, -3.32, 0);
  for (let i = 0; i < 3; i++) {
    const tooth = put(barrel, new THREE.ConeGeometry(0.06, 0.2, 4), orange);
    const a = (i / 3) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * 0.17, -3.46, Math.sin(a) * 0.17);
    tooth.rotation.set(Math.PI, a, 0);
  }
  g.add(barrel);
  return barrel;
}

/** CTD rosette: a ring of water bottles around the sensors */
function rosette(g: THREE.Group, mat: Mat) {
  const steel = mat({ color: 0xd5e0e6, metalness: 1, roughness: 0.24 });
  const bottle = mat({ color: 0x9fb1bb, roughness: 0.42, clearcoat: 0.5 });
  const cap = mat({ color: ORANGE, roughness: 0.4, clearcoat: 0.5 });
  const black = mat({ color: 0x14202c, roughness: 0.5, metalness: 0.4 });
  const body = new THREE.Group();
  const n = 12, R = 0.62;
  put(g, new THREE.TorusGeometry(0.07, 0.018, 10, 28), steel, 0, -0.06, 0);
  const frame: THREE.BufferGeometry[] = [ring(0.82, 0.026, -0.78), ring(0.82, 0.026, -2.72), ring(0.36, 0.02, -0.5), ring(0.82, 0.02, -2.3)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    frame.push(rod(V(c * 0.82, -0.78, s * 0.82), V(c * 0.82, -2.72, s * 0.82), 0.019), rod(V(c * 0.06, -0.14, s * 0.06), V(c * 0.82, -0.78, s * 0.82), 0.014), rod(V(c * 0.1, -2.72, s * 0.1), V(c * 0.82, -2.72, s * 0.82), 0.014));
  }
  put(body, mergeGeometries(frame), steel);
  put(body, new THREE.CylinderGeometry(0.12, 0.12, 1.5, 32), black, 0, -1.4, 0);
  put(body, new THREE.CylinderGeometry(0.125, 0.125, 0.1, 32), cap, 0, -0.72, 0);
  const at = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, r = R) => {
    const mesh = new THREE.InstancedMesh(geo, m, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      o.rotation.y = -a;
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.computeBoundingSphere();
    body.add(mesh);
  };
  at(new THREE.CylinderGeometry(0.125, 0.125, 1.16, 26), bottle, -1.52);
  at(new THREE.SphereGeometry(0.128, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), cap, -0.93);
  at(new THREE.SphereGeometry(0.128, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), cap, -2.11);
  at(new THREE.BoxGeometry(0.02, 0.9, 0.03), black, -1.52, R + 0.13);
  put(body, new THREE.CylinderGeometry(0.09, 0.09, 0.9, 24).rotateZ(Math.PI / 2), black, 0, -2.5, 0.16);
  put(body, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 20).rotateZ(Math.PI / 2), steel, 0, -2.52, -0.18);
  const lamp = put(body, new THREE.SphereGeometry(0.055, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), 0.3, -2.6, 0.4);
  lamp.material.clippingPlanes = steel.clippingPlanes;
  g.add(body);
  return body;
}

/** Gravity corer: a finned weight on a long barrel */
function corer(g: THREE.Group, mat: Mat) {
  const steel = mat({ color: 0xbfcad1, metalness: 1, roughness: 0.32 });
  const orange = mat({ color: ORANGE, roughness: 0.42, clearcoat: 0.5 });
  const dark = mat({ color: 0x1c2b3a, metalness: 0.7, roughness: 0.45 });
  put(g, new THREE.TorusGeometry(0.07, 0.02, 10, 28), steel, 0, -0.06, 0);
  put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 20), steel, 0, -0.42, 0);
  const fin = new THREE.Shape();
  fin.moveTo(0.05, 0);
  fin.lineTo(0.42, -0.1);
  fin.lineTo(0.42, -0.42);
  fin.lineTo(0.05, -0.62);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.022, bevelEnabled: false }).translate(0, 0, -0.011);
  put(g, mergeGeometries([0, 1, 2, 3].map((i) => fg.clone().rotateY((i / 4) * Math.PI * 2))), orange, 0, -0.16, 0);
  for (let i = 0; i < 5; i++) put(g, new THREE.CylinderGeometry(0.3, 0.3, 0.15, 44), i % 2 ? dark : steel, 0, -1.0 - i * 0.17, 0);
  put(g, new THREE.CylinderGeometry(0.3, 0.12, 0.22, 44), dark, 0, -1.86, 0);
  put(g, new THREE.CylinderGeometry(0.085, 0.085, 1.75, 30), steel, 0, -2.75, 0);
  put(g, mergeGeometries([0, 1, 2].map((i) => new THREE.CylinderGeometry(0.1, 0.1, 0.05, 30).translate(0, -2.3 - i * 0.5, 0))), orange);
  put(g, new THREE.CylinderGeometry(0.09, 0.045, 0.2, 30), dark, 0, -3.7, 0);
}
