import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type XYZ = [number, number, number];
export const PI = Math.PI;
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d")!;
}

export function texture(el: HTMLCanvasElement) {
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function group(parent: Object3D, x = 0, y = 0, z = 0) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function mesh<M extends Material>(parent: Object3D, geo: BufferGeometry, mat: M, x = 0, y = 0, z = 0) {
  const obj = new Mesh(geo, mat);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

export function triangles(vertices: XYZ[]) {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices.flat(), 3));
  geo.computeVertexNormals();
  return geo;
}

// Paint static pieces before merging them. A whole city block or a bookshelf
// can share one draw call without giving up the individual colours of its parts.
export class Model {
  private pieces: BufferGeometry[] = [];

  add(geo: BufferGeometry, paint: string, x = 0, y = 0, z = 0) {
    const shape = geo.index ? geo.toNonIndexed() : geo;
    if (shape !== geo) geo.dispose();
    shape.deleteAttribute("uv");
    const color = new Color(paint);
    const colors = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
    this.pieces.push(shape.translate(x, y, z));
  }
  box(paint: string, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    this.add(new BoxGeometry(w, h, d).rotateY(tilt), paint, x, y, z);
  }
  lathe(paint: string, x: number, y: number, z: number, top: number, base: number, h: number, n = 32) {
    this.add(new CylinderGeometry(top, base, h, n), paint, x, y, z);
  }
  oval(paint: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.add(new SphereGeometry(1, 16, 12).scale(w, h, d), paint, x, y, z);
  }
  stem(paint: string, start: XYZ, end: XYZ, r: number, tip = r) {
    const a = new Vector3(...start),
      b = new Vector3(...end);
    const direction = b.clone().sub(a);
    const g = new CylinderGeometry(tip, r, direction.length(), 8);
    g.rotateX(PI / 2).lookAt(direction);
    this.add(g, paint, ...a.lerp(b, 0.5).toArray());
  }
  build(parent: Object3D, shadows = true, luminous = false) {
    const geo = mergeGeometries(this.pieces);
    for (const piece of this.pieces) piece.dispose();
    this.pieces = [];
    const options = { vertexColors: true, side: DoubleSide };
    const obj = mesh(parent, geo, luminous ? new MeshBasicMaterial(options) : new MeshLambertMaterial(options));
    obj.castShadow = obj.receiveShadow = shadows;
    return obj;
  }
}

export function softSpot(parent: Object3D, color: string, size: number, opacity: number) {
  const ctx = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, alpha] of [
    [0, 1],
    [0.28, 0.72],
    [0.62, 0.22],
    [1, 0],
  ]) {
    g.addColorStop(stop, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const material = new MeshBasicMaterial({
    color,
    map: texture(ctx.canvas),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return mesh(parent, new PlaneGeometry(size, size), material);
}
