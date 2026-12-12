import {
  BoxGeometry,
  DoubleSide,
  MeshLambertMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  type Object3D,
} from "three";
import {
  canvas,
  group,
  mesh,
  Model,
  PI,
  randomSequence,
  softSpot,
  texture,
  triangles,
  type XYZ,
} from "./model";

const brass = "#b78446";
const dark = "#3a291c";
const wood = "#8e5538";
const trim = "#f0dab6";
const green = "#174a3b";

function walnut() {
  const ctx = canvas(2048, 1024);
  const rand = randomSequence(74);
  ctx.fillStyle = "#ae7149";
  ctx.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 3300; i++) {
    const y = rand() * 1050;
    const x = rand() * 2400 - 720;
    const length = 120 + rand() * 1200;
    ctx.strokeStyle = rand() > 0.45 ? "#512910" : "#ffd79f";
    ctx.globalAlpha = 0.015 + rand() * 0.14;
    ctx.lineWidth = rand() ** 3 * 4 + 0.5;
    ctx.beginPath();
    for (let t = x; t < x + length; t += 14) {
      ctx.lineTo(t, y + Math.sin(t * 0.006 + y * 0.02) * 6 + Math.sin(t * 0.016 - y * 0.01) * 1.8 + rand());
    }
    ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#512916";
    ctx.fillRect(0, i * 171, 2048, 2);
    ctx.fillStyle = "#ffd79f";
    ctx.fillRect(0, i * 171 + 2, 2048, 1);
  }
  return texture(ctx.canvas);
}

function plant(parent: Object3D, x: number, z: number, scale: number) {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(scale);
  const p = new Model();
  p.lathe("#ac4f2f", 0, 0.51, 0, 0.61, 0.41, 1);
  p.lathe("#c06341", 0, 0.96, 0, 0.67, 0.65, 0.21);
  p.lathe("#533222", 0, 1.07, 0, 0.58, 0.58, 0.02);
  p.lathe("#ce7856", 0, 0.065, 0, 0.61, 0.55, 0.12);
  const rand = randomSequence(47);
  const tones = ["#345d39", "#567238", "#869345", "#254f3d", "#718636"];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const h = 1.05 + rand() * 2.6;
    const r = rand() * 0.7 + 0.5;
    const point = (t: number): XYZ => [
      r * t * Math.cos(a),
      1 + h * (t * 1.45 - t * t * 0.5),
      r * t * Math.sin(a),
    ];
    for (let j = 0; j < 7; j++) {
      const start = point(j / 7);
      p.stem("#4e5c2c", start, point((j + 1) / 7), 0.018, 0.012);
      if (j < 2) continue;
      const [x, y, z] = start,
        angle = a + (j % 2 ? -1.1 : 1.1),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const span = 0.48 + rand() * 0.45;
      const tip: XYZ = [x + span * c, y + rand() * 0.9 - 0.33, z + span * s];
      const mid: XYZ = [x + c * 0.31, y + 0.19, z + s * 0.31];
      for (const side of [-1, 1]) {
        const edge: XYZ = [mid[0] - s * side * 0.16, y + 0.06 + side * 0.08, mid[2] + c * side * 0.16];
        p.add(triangles([start, mid, edge, edge, mid, tip]), tones[Math.floor(rand() * tones.length)]);
      }
    }
  }
  p.build(g);
}

function lamp(parent: Object3D) {
  const l = group(parent, 4.85, 0, -1.42);
  const p = new Model();
  p.lathe(dark, 0, 0.06, 0, 0.9, 0.96, 0.12);
  p.lathe(brass, 0, 0.16, 0, 0.68, 0.9, 0.14);
  p.lathe(green, 0, 0.27, 0, 0.26, 0.7, 0.18);
  p.lathe(brass, 0, 1.88, 0, 0.067, 0.09, 3.3);
  for (const y of [0.38, 0.46, 3.32, 3.48]) p.lathe(brass, 0, y, 0, 0.145, 0.15, 0.09);
  p.stem(brass, [0, 3.48, 0], [-1.25, 4.03, 0.22], 0.066);
  p.oval(brass, 0, 3.48, 0, 0.16, 0.16, 0.16);
  p.stem(brass, [-1.25, 4.03, 0.22], [-1.25, 3.64, 0.22], 0.075);
  p.add(new SphereGeometry(1, 48, 20, 0, 2 * PI, 0, PI / 2).scale(1.18, 0.92, 1.18), green, -1.25, 2.92, 0.22);
  p.lathe(brass, -1.25, 2.92, 0.22, 1.19, 1.19, 0.046);
  p.lathe(brass, -1.25, 3.84, 0.22, 0.16, 0.23, 0.12);
  p.stem(brass, [-0.53, 2.92, 0.38], [-0.53, 2.19, 0.38], 0.012);
  p.oval(brass, -0.53, 2.16, 0.38, 0.045, 0.08, 0.045);
  p.build(l);
  const bulb = new Model();
  bulb.oval("#ffedb5", -1.25, 2.87, 0.22, 0.34, 0.18, 0.34);
  const lit = bulb.build(l, false, true);
  const glow = softSpot(l, "#ffca72", 3.6, 0);
  glow.position.set(-1.25, 2.69, 0.45);
  const light = new PointLight("#ffb658", 0, 10, 1.6);
  light.position.set(-1.25, 2.54, 0.22);
  l.add(light);
  return (dusk: number) => {
    lit.visible = dusk > 0.35;
    glow.material.opacity = dusk * 0.45;
    light.intensity = dusk * 31;
  };
}

function stillLife(parent: Object3D) {
  const books = new Model();
  let y = 0;
  for (const [i, color] of [green, "#b56642", "#d5ae72", "#3d5854"].entries()) {
    const a = 0.24 - i * 0.12;
    const t = 0.28 + (i % 2) * 0.12;
    const w = 2.88 - 0.18 * i;
    books.box("#e9d6ad", -5.9, y + t / 2, 0.33, w, t, 1.85, a);
    for (const dy of [0, t]) books.box(color, -5.9, y + dy, 0.33, w + 0.09, 0.048, 1.94, a);
    books.box(color, -5.9 + Math.sin(a) * 0.93, y + t / 2, 0.33 + Math.cos(a) * 0.93, w + 0.08, t, 0.1, a);
    for (const dx of [-0.4, -0.37, 0.38, 0.41]) {
      books.box(
        brass,
        -5.9 + Math.sin(a) * 0.99 + w * dx * Math.cos(a),
        y + t / 2,
        0.33 + Math.cos(a) * 0.99 - w * dx * Math.sin(a),
        0.026,
        t,
        0.02,
        a,
      );
    }
    y += t + 0.045;
  }
  books.build(parent);
  const cup = new Model();
  cup.lathe("#f5dfb3", -1.76, 0.51, -0.89, 0.57, 0.41, 1.01);
  cup.lathe("#503121", -1.76, 1.019, -0.89, 0.51, 0.51, 0.015);
  cup.add(new TorusGeometry(0.54, 0.035, 8, 40).rotateX(PI / 2), "#f7e5bd", -1.76, 1.02, -0.89);
  cup.add(new TorusGeometry(0.28, 0.079, 10, 30), "#ecd6b0", -2.3, 0.6, -0.89);
  cup.lathe("#d6b586", -1.76, 0.04, -0.89, 0.79, 0.67, 0.075);
  cup.build(parent).position.set(-0.48, 0, 0.7);
  const pen = new Model();
  for (const [x, z, a, color] of [
    [-2.2, 2.5, 0.26, "#27473c"],
    [-2.15, 2.83, 0.14, "#e3a240"],
    [4.1, 2.12, -0.89, "#a2462b"],
  ] as const) {
    const point = (t: number): XYZ => [x + Math.cos(a) * t, 0.06, z - Math.sin(a) * t];
    pen.stem(color, point(-1), point(1), 0.062);
    pen.stem(brass, point(-1), point(-0.84), 0.065);
    pen.stem("#e4b77c", point(1), point(1.22), 0.062, 0.014);
    pen.stem(dark, point(1.22), point(1.27), 0.015, 0);
  }
  pen.build(parent).position.z = 0.6;
  plant(parent, -2.84, -2.45, 0.57);
  plant(parent, 7, 0.28, 1.46);
  for (const [x, z, w, d] of [
    [-2.84, -2.45, 2.1, 1.7],
    [4.85, -1.42, 2.8, 2.1],
    [-2.24, -0.19, 2.2, 1.8],
    [-5.9, 0.33, 5.5, 3.4],
    [7, 0.28, 3.5, 3.4],
  ]) {
    const spot = softSpot(parent, "#321907", 1, 0.68);
    spot.rotation.x = -PI / 2;
    spot.position.set(x, 0.012, z);
    spot.scale.set(w, d, 1);
  }
}

export function makeRoom(parent: Object3D) {
  const room = group(parent);
  const desk = mesh(
    room,
    new BoxGeometry(36, 0.36, 14.1),
    new MeshLambertMaterial({ map: walnut() }),
    0,
    -0.18,
    3.2,
  );
  desk.receiveShadow = true;
  const frame = new Model();
  frame.box("#fff9e9", -10.46, 3, -4.12, 19, 19, 0.48);
  frame.box("#f1d4a6", 13.5, 3, -4.12, 11, 19, 0.48);
  frame.box(wood, 3.52, 0.05, -4, 9, 0.9, 0.32);
  frame.box(trim, 3.52, 0.54, -3.78, 9.7, 0.17, 1.14);
  frame.box("#bb8159", 3.52, 0.41, -3.66, 9.6, 0.1, 0.92);
  for (const x of [-1, 8]) {
    frame.box(trim, x, 4.4, -3.88, 0.43, 8.6, 0.78);
    frame.box("#ce9767", x, 4.4, -3.44, 0.36, 8.5, 0.1);
    frame.box(trim, x, 4.4, -3.36, 0.27, 8.5, 0.09);
  }
  frame.box(trim, 3.5, 7.65, -4.08, 9, 0.16, 0.3);
  frame.box(trim, 3.5, 12.2, -4.12, 9.15, 9.05, 0.48);
  frame.build(room);
  const windows = [-1, 1].map((side) => {
    const panel = group(room, 3.5 + side * 4.39, 0.58, -4.12);
    const rails = new Model();
    for (const x of [0, 4.32]) rails.box(trim, -side * x, 3.55, 0, 0.13, 7.1, 0.21);
    for (const y of [0, 4.5, 7]) rails.box(trim, -side * 2.16, y, 0, 4.35, 0.12, 0.17);
    rails.box(brass, -side * 4.13, 1.35, 0.18, 0.38, 0.07, 0.11);
    rails.build(panel, false);
    return panel;
  });
  const curtainGeo = new PlaneGeometry(2.54, 8.6, 42, 16);
  mesh(room, curtainGeo, new MeshLambertMaterial({ color: "#fff1d4", side: DoubleSide }), -0.89, 5, -3.01);
  const pos = curtainGeo.attributes.position;
  const rest = pos.array.slice();
  const lightLamp = lamp(room);
  stillLife(room);
  return (time: number, open: number, dusk: number) => {
    lightLamp(dusk);
    windows[0].rotation.y = 1.38 * open;
    windows[1].rotation.y = -1.38 * open;
    for (let i = 0; i < pos.count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1],
        t = (4.3 - y) / 8.6;
      const ripple = x * 14 + t * Math.sin(y + time) * 0.8;
      pos.setXYZ(
        i,
        x - 0.49 * Math.sin(PI * t) - open * t + t * t * 0.22 * Math.sin(time * 1.2 + x),
        y + 0.07 * Math.cos(ripple) + t * t * open * 0.55,
        0.115 * Math.sin(ripple) + t * t * (0.3 + open * 0.54) * Math.sin(time * 1.3 + y * 0.7),
      );
    }
    pos.needsUpdate = true;
    curtainGeo.computeVertexNormals();
  };
}
