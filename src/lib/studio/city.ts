import { BackSide, Color, MeshBasicMaterial, ShaderMaterial, SphereGeometry, type Object3D } from "three";
import { group, mesh, Model, randomSequence, triangles, type XYZ } from "./model";

const roofs = ["#b66443", "#79463d", "#be724c", "#6b6662", "#895241"];
const walls = ["#edc799", "#e2a775", "#f0d8b3", "#bd8370", "#d9b799", "#b2b8a6"];
export const readers: XYZ[] = [
  [-1.5, 1.3, -26],
  [2.4, 2.34, -26],
  [6.3, 0.86, -26],
];

function sky(parent: Object3D) {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: 0 } },
    vertexShader: `varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      uniform float dusk;
      varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        float h=smoothstep(-.05,.45,d.y);
        vec3 day=mix(vec3(1.,.80,.48),vec3(.35,.64,.74),h);
        vec3 night=mix(vec3(.59,.24,.17),vec3(.025,.052,.14),smoothstep(-.13,.33,d.y));
        float radius=distance(d,normalize(vec3(.32,.14-dusk*.24,-1.)));
        vec3 glow=vec3(1.,.58,.26)*exp(-radius*7.)*(1.-dusk*.84);
        vec3 sun=vec3(1.,.94,.65)*(1.-smoothstep(.032,.034,radius));
        gl_FragColor=vec4(mix(day,night,dusk)+glow+sun,1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = mesh(parent, new SphereGeometry(130, 48, 32), material);
  dome.renderOrder = -1;
  return material.uniforms.dusk;
}

function recipient(model: Model, i: number, x: number, y: number, z: number) {
  // A reader in profile, each with a different hairstyle, posture and workspace.
  const ink = ["#573931", "#44363a", "#233f41"][i];
  const side = i === 1 ? -1 : 1;
  const cx = x - 0.3 * side;
  model.oval(ink, cx, y + 0.22, z, 0.215, 0.275, 0.18);
  model.oval(ink, cx + 0.18 * side, y + 0.18, z, 0.074, 0.068, 0.12);
  model.oval(ink, cx - 0.16 * side, y + 0.26, z, 0.13, i === 2 ? 0.4 : 0.19, 0.17);
  if (i === 0) model.oval(ink, cx - 0.22, y + 0.46, z, 0.16, 0.14, 0.16);
  model.lathe(ink, cx, y - 0.31, z, 0.2, 0.4, 0.75);
  model.stem(ink, [cx, y - 0.1, z], [cx + 0.51 * side, y - 0.37, z], 0.085);
  model.box(ink, x, y - 0.57, z, 2.2, 0.18, 0.4);
  model.stem(ink, [x + side * 0.36, y - 0.49, z], [x + side * 0.55, y - 0.02, z], 0.045);
  model.box(ink, x + side * 0.83, y - 0.27, z, 0.06, 0.6, 0.1);
  model.lathe(ink, x + side * 0.83, y + 0.03, z, 0.1, 0.21, 0.23);
}

export function makeCity(parent: Object3D) {
  const horizon = sky(parent);
  const rand = randomSequence(933);
  const buildings = new Model(),
    lights = new Model(),
    features = new Model();
  // Distant window panes and their thin mullions only ever face the
  // camera. Two triangles per pane leave the budget for the near silhouettes.
  function pane(model: Model, color: string, x: number, y: number, z: number, w: number, h: number) {
    const a: XYZ = [x - w / 2, y - h / 2, z],
      b: XYZ = [x + w / 2, y - h / 2, z];
    const c: XYZ = [x + w / 2, y + h / 2, z],
      d: XYZ = [x - w / 2, y + h / 2, z];
    model.add(triangles([a, b, c, a, c, d]), color);
  }
  const row = (x: number, y: number, z: number, w: number, near = false) => {
    const trim = "#ebcea6";
    const tile = roofs[Math.floor(rand() * roofs.length)];
    buildings.box(walls[Math.floor(rand() * walls.length)], x, y - 8, z - 2.5, w, 16, 5);
    buildings.box(trim, x, y - 0.12, z - 2.5, w + 0.08, 0.24, 5.16);
    const a: XYZ = [x - w / 2 - 0.08, y, z + 0.2],
      b: XYZ = [x + w / 2 + 0.08, y, z + 0.2];
    const c: XYZ = [a[0], y, z - 5.2],
      d: XYZ = [b[0], y, z - 5.2];
    const e: XYZ = [a[0] + 0.55, y + 1.3, z - 2.5],
      f: XYZ = [b[0] - 0.55, y + 1.3, z - 2.5];
    buildings.add(triangles([a, b, e, e, b, f, c, e, d, e, f, d, a, e, c, b, d, f]), tile);
    buildings.box(tile, x, y + 1.29, z - 2.5, w - 1, 0.12, 0.22);
    buildings.box(tile, x, y, z + 0.1, w + 0.22, 0.12, 0.28);
    const chimney = x + w * 0.29;
    buildings.box("#b57755", chimney, y + 1.25, z - 1.9, 0.52, 1.5, 0.5);
    buildings.box(trim, chimney, y + 2, z - 1.9, 0.64, 0.16, 0.6);
    const count = Math.floor(w / 1.25);
    const levels = z < -44 ? 3 : 6;
    for (let j = near ? 1 : 0; j < levels; j++) {
      for (let col = 0; col < count; col++) {
        const u = x + ((col + 0.5) / count - 0.5) * w;
        const v = y - 1.16 - j * 1.75;
        const lit = rand() < 0.42;
        pane(lit ? lights : buildings, lit ? "#ffc374" : "#49545a", u, v, z + 0.057, 0.62, 1.05);
        if (z < -44) continue;
        pane(buildings, trim, u, v - 0.56, z + 0.1, 0.82, 0.09);
        pane(buildings, "#735950", u, v + 0.14, z + 0.093, 0.64, 0.06);
        if (z > -32) pane(buildings, "#735950", u, v, z + 0.098, 0.053, 1.08);
      }
    }
  };

  for (const [z, count, base] of [
    [-64, 16, 4],
    [-49, 12, 2],
    [-36, 10, 0.1],
    [-25, 8, -1.9],
    [-15, 6, -4.3],
  ]) {
    for (let i = -count; i < count; i++) {
      if (z === -25 && i >= -1 && i <= 1) continue;
      row(i * 5.2 + 2, base + rand() * 4, z + rand() * 2, 5.2);
    }
  }
  // A bell tower and a copper cupola break the roofline.
  for (const [x, y, z] of [
    [10.7, 8.2, -33],
    [-8, 6.4, -38],
    [23, 9, -49],
  ]) {
    buildings.box("#e7b581", x, y - 5.7, z, 2.45, 11.4, 2.5);
    for (const h of [-2.8, -2.56, 0, 0.26]) buildings.box("#f3d7a3", x, y + h, z, 2.8, 0.15, 2.8);
    for (const dx of [-0.55, 0.55]) {
      buildings.box("#6a4a39", x + dx, y - 1.4, z + 1.28, 0.6, 1.46, 0.08);
      buildings.oval("#6a4a39", x + dx, y - 0.68, z + 1.28, 0.3, 0.31, 0.05);
    }
    buildings.oval("#63837a", x, y + 0.2, z, 1.32, 1.72, 1.32);
    buildings.lathe("#a0693c", x, y + 2.14, z, 0.038, 0.14, 1.06, 8);
    buildings.oval("#c99343", x, y + 2.7, z, 0.1, 0.1, 0.1);
  }
  readers.forEach(([x, y, z], i) => {
    row(x, y + 1.65, z, 3.92, true);
    buildings.box("#533b32", x, y, z + 0.06, 2.64, 2.38, 0.18);
    features.box("#ffbf68", x, y, z + 0.17, 2.35, 2.12, 0.08);
    recipient(buildings, i, x, y, z + 0.37);
    buildings.box("#f9d7a7", x, y - 1.15, z + 0.38, 2.95, 0.21, 0.82);
    for (const side of [-1, 1]) {
      buildings.box("#344939", x + side * 1.57, y, z + 0.12, 0.48, 2.34, 0.14);
      for (let k = 0; k < 10; k++)
        buildings.box("#4d6453", x + side * 1.57, y - 0.95 + k * 0.21, z + 0.204, 0.4, 0.085, 0.06);
    }
    buildings.box("#47322c", x, y + 0.65, z + 0.3, 2.58, 0.08, 0.1);
    buildings.box("#47322c", x, y - 0.85, z + 0.32, 2.58, 0.36, 0.14);
  });
  buildings.build(parent, false);
  features.build(parent, false, true);
  const lanterns = lights.build(parent, false, true);
  const day = new Color("#7b6a56"),
    night = new Color("#ffe698");
  const flock = group(parent);
  const gulls = new Model();
  for (let i = 0; i < 13; i++) {
    const x = rand() * 13 - 6,
      y = rand() * 2.5,
      z = rand() * 5;
    gulls.add(
      triangles([
        [x - 0.26, y + 0.13, z],
        [x, y, z],
        [x - 0.15, y + 0.13, z],
        [x + 0.26, y + 0.13, z],
        [x, y, z],
        [x + 0.15, y + 0.13, z],
      ]),
      "#684739",
    );
  }
  gulls.build(flock, false);
  return (time: number, dusk: number) => {
    horizon.value = dusk;
    (lanterns.material as MeshBasicMaterial).color.lerpColors(day, night, dusk);
    flock.position.set(6 + Math.sin(time * 0.097) * 13, 5.5 + 0.52 * Math.sin(time * 0.34), -20);
  };
}
