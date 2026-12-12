import { DoubleSide, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Object3D } from "three";
import { drawPage, drawPrint, drawShadow, loadFonts, loadImage, readFonts } from "../hero3d/textures";
import { paperBird } from "./bird";
import { readers } from "./city";
import { canvas, group, mesh, PI, softSpot, texture, type XYZ } from "./model";
import { ease, mix } from "./timeline";

function sheet(parent: Object3D, art: HTMLCanvasElement, width: number) {
  const height = (width * art.height) / art.width;
  const root = group(parent);
  const page = mesh(
    root,
    new PlaneGeometry(width, height, 4, 1),
    new MeshLambertMaterial({ map: texture(art), side: DoubleSide }),
  );
  page.rotation.x = -PI / 2;
  const shade = mesh(
    parent,
    new PlaneGeometry(width * 1.47, height * 1.47),
    new MeshBasicMaterial({
      map: texture(drawShadow()),
      transparent: true,
      depthWrite: false,
      color: "#582c16",
    }),
  );
  shade.rotation.x = -PI / 2;
  return {
    root,
    page,
    place(x: number, y: number, z: number, turn: number, scale: number, tilt = 0) {
      root.visible = shade.visible = scale > 0.005;
      root.position.set(x, y, z);
      root.rotation.set(tilt, turn, 0, "YXZ");
      root.scale.setScalar(scale);
      shade.position.set(x - y * 0.23, 0.009, z + y * 0.24);
      shade.scale.setScalar(scale);
      shade.rotation.z = turn;
      shade.material.opacity = 0.48 / (1 + 2 * y);
    },
  };
}

function reply(index: number, font: string) {
  const ctx = canvas(630, 386);
  ctx.fillStyle = ["#fff4da", "#fceed2", "#e2e9da"][index];
  ctx.fillRect(0, 0, 630, 386);
  ctx.fillStyle = "#973f24";
  ctx.font = "22px monospace";
  ctx.fillText(["A QUESTION", "A REPLY", "AN INVITATION"][index], 45, 64);
  ctx.fillStyle = "#163d30";
  ctx.font = `italic 54px ${font}`;
  const lines = [
    ["How did you know", "where to slow down?"],
    ["I’m building", "something like this."],
    ["Could we talk", "it through?"],
  ][index];
  lines.forEach((line, i) => ctx.fillText(line, 44, 154 + i * 60));
  ctx.textAlign = "right";
  ctx.font = `italic 34px ${font}`;
  ctx.fillText(["— Alma", "— Leon", "— Tess"][index], 578, 325);
  return ctx.canvas;
}

export async function makeCompany(parent: Object3D) {
  const fonts = readFonts();
  const [figure, mark] = await Promise.all([
    loadImage("/illustrations/specimen-figure.svg"),
    loadImage("/brand/drifting-page-mark.png"),
    loadFonts(fonts),
  ]);
  const art = drawPrint(fonts, figure);
  const print = sheet(parent, art, 3.34);
  const signature = canvas(450, 130);
  const inkMaterial = new MeshBasicMaterial({
    map: texture(signature.canvas),
    transparent: true,
    depthWrite: false,
  });
  const ink = mesh(print.root, new PlaneGeometry(1.25, 0.36), inkMaterial, 0.79, 0.009, 2.0);
  ink.rotation.x = -PI / 2;

  const thought = sheet(parent, drawPage("note", fonts), 1.72);
  const positions: XYZ[] = [
    [0.62, -1.07, 0.1],
    [2.31, 0.74, -0.09],
    [0.78, 2.51, 0.08],
  ];
  const parts = (["voice", "sketch", "commit"] as const).map((name, i) => {
    const note = sheet(parent, drawPage(name, fonts), [2.86, 2.35, 3.4][i]);
    const answer = sheet(parent, reply(i, fonts.serif), 2.09);
    const bird = paperBird(parent, i);
    const shadow = softSpot(parent, "#3b2116", 2.3, 0.4);
    shadow.rotation.x = -PI / 2;
    return { note, answer, bird, shadow };
  });
  // Four hinged panels meet along the spine of the print.
  const folds = print.page.geometry.attributes.position;
  const flat = folds.array.slice();
  let lastFold = -1;
  let lastInk = -1;
  return (p: number, time: number, sign: number) => {
    const assemble = ease(0.273, 0.4, p);
    const leave = ease(0.55, 0.616, p);
    const arrive = ease(0.922, 1, p);
    if (leave !== lastFold) {
      const angle = leave * 1.43;
      for (let i = 0; i < folds.count; i++) {
        const offset = flat[i * 3];
        const ridge = Math.min(0.835, Math.abs(offset));
        const fold = angle * (Math.abs(offset) > 1 ? 0.45 : 1);
        folds.setX(i, offset * Math.cos(fold));
        folds.setZ(i, ridge * Math.sin(angle));
      }
      folds.needsUpdate = true;
      print.page.geometry.computeVertexNormals();
      lastFold = leave;
    }
    print.place(
      1.15,
      0.03 + 0.21 * Math.sin(PI * assemble) + leave * 1.4,
      0.65,
      0.14 * (1 - assemble) - 0.075 * Math.sin(assemble * PI * 2),
      assemble * (1 - leave),
      -leave * 1.24,
    );
    // Reveal the typeset portions in order, using the same print as the desk specimen.
    const map = print.page.material.map!;
    map.repeat.y = Math.max(0.001, assemble);
    map.offset.y = 1 - assemble;
    print.page.scale.y = assemble;
    print.page.position.z = -2.25 * (1 - assemble);
    if (sign !== lastInk) {
      lastInk = sign;
      signature.clearRect(0, 0, 450, 130);
      signature.save();
      signature.beginPath();
      signature.rect(0, 0, 330 * ease(0, 0.76, sign), 130);
      signature.clip();
      signature.strokeStyle = "#174436";
      signature.lineCap = "round";
      signature.lineWidth = 5;
      signature.stroke(
        new Path2D(
          "M10 87Q78 -49 55 72Q51 105 93 49Q99 43 90 78Q89 96 123 59Q140 44 135 74Q133 86 168 51Q181 44 170 81Q221 46 312 39",
        ),
      );
      signature.restore();
      const stamp = ease(0.76, 1, sign);
      if (mark && stamp) {
        signature.save();
        signature.translate(396, 68);
        signature.rotate(-0.16);
        signature.scale(stamp, stamp);
        signature.strokeStyle = "#ae3825";
        signature.strokeRect(-44, -44, 88, 88);
        signature.drawImage(mark, -38, -38, 76, 76);
        signature.restore();
      }
      inkMaterial.map!.needsUpdate = true;
    }
    ink.visible = sign > 0 && assemble === 1 && leave < 0.01;

    const spread = ease(0.105, 0.222, p);
    const tuck = ease(0.27, 0.356, p);
    const lift = Math.sin(tuck * PI);
    thought.place(
      1.1 - 1.1 * spread * (1 - tuck),
      0.046 + 0.51 * lift,
      1.32 - 0.5 * spread,
      -0.18 + 0.34 * spread,
      1 - tuck,
      -0.46 * lift,
    );
    parts.forEach(({ note, answer, bird, shadow }, i) => {
      const [nx, nz, angle] = positions[i];
      const unfold = ease(0.079 + i * 0.017, 0.199 + i * 0.018, p);
      const gather = ease(0.258 + i * 0.029, 0.353 + i * 0.026, p);
      const arc = Math.sin(PI * gather);
      const side = i === 1 ? 1 : -1;
      const x = mix(mix(1.02 + i * 0.17, nx, unfold), 1.16, gather);
      const z = mix(mix(1.38 - i * 0.28, nz, unfold), 0.12 + i * 0.79, gather);
      const height = 0.055 + i * 0.034 + 0.5 * Math.sin(PI * unfold) + arc * 0.58;
      note.place(
        x,
        height,
        z,
        mix(-0.23 + i * 0.28, angle, unfold) + side * arc * 0.26,
        1 - ease(0.48, 1, gather),
        0.3 * arc,
      );
      const returned = ease(0.92 + i * 0.012, 0.962 + i * 0.014, p);
      answer.place(
        -0.08 + i * 1.51,
        0.26 + (1 - returned) * 1.9,
        mix(-2.1, 2.38 - i * 1.47, returned),
        mix(side * 0.7, 0.15 - i * 0.18, returned),
        returned,
        0.33 + 0.55 * (1 - returned),
      );

      const emerge = i === 0 ? 1 : ease(0.108 + i * 0.022, 0.187 + i * 0.021, p);
      // The blue bird nudges the last corner square, the other two step back first.
      const rest = ease(0.34 + i * 0.014, 0.414 + i * 0.013, p);
      const hop = Math.sin(PI * unfold);
      const walkX = mix(mix(1.34, x + side * 0.9, unfold), [-1.02, 3.28, 3.11][i], rest);
      const walkZ = mix(mix(1.5, z - 0.44, unfold), [0.24, -0.32, 2.65][i], rest);
      const launch = ease(0.55 + i * 0.005, 0.645 + i * 0.006, p);
      const sail = ease(0.63 + i * 0.002, 0.766 + i * 0.007, p);
      const [rx, ry, rz] = readers[i];
      const glide = Math.sin(PI * sail);
      const flutter = Math.sin(time * 3.5 + i * 2);
      const turnBack = ease(0.831, 0.9, p);
      const away = 1 - turnBack;
      const fly = mix(Math.min(1, hop + arc), 1, ease(0.55, 0.592, p)) * (1 - ease(0.776, 0.808, p));
      const bx =
        mix(mix(walkX, 1.56 + (i - 1) * 0.77, launch), rx + 0.1, sail) + glide * 0.5 * Math.sin(i + 5 * sail);
      const by =
        mix(mix(height + 0.03 + hop * 0.32 + arc * 0.29, 2.12 + i * 0.39, launch), ry - 0.91, sail) +
        glide * (0.74 + i * 0.19) +
        fly * 0.088 * flutter;
      const bz = mix(mix(walkZ, -3.9, launch), rz + 0.96, sail);

      const size = mix(mix(1.18, 0.54, unfold), 0.69, launch) * emerge;
      bird.root.visible = size * away + arrive * (i === 0 ? 1 : 0) > 0.005;
      bird.root.scale.setScalar(size * away + (i === 0 ? 0.83 * arrive : 0));
      bird.root.position.set(mix(bx, -0.57, arrive), mix(by, 0.031, arrive), mix(bz, -0.22, arrive));
      bird.root.rotation.y =
        mix(mix(mix(0.18, i === 1 ? 0 : PI, unfold), -PI / 2, launch), i === 1 ? PI : 0, ease(0.74, 0.8, p)) +
        arrive * PI;
      const peck = ease(0.19, 0.225, p) * (1 - ease(0.24, 0.275, p));
      const nudge = i === 2 ? Math.sin(PI * ease(0.37, 0.401, p)) : 0;
      bird.pose(time, fly + Math.sin(PI * arrive), peck + nudge);

      // Match the folding page to the middle bird as the crease closes.
      if (i === 1 && leave > 0 && leave < 1) {
        const catchPage = ease(0.1, 0.93, leave);
        print.root.position.lerp(bird.root.position, catchPage);
        print.root.rotation.y += launch * 0.42;
      }
      shadow.visible = bird.root.visible && (p < 0.64 || p > 0.935);
      shadow.position.set(bird.root.position.x - 0.08, 0.17, bird.root.position.z);
      shadow.material.opacity = (1 - ease(0.2, 1.36, bird.root.position.y)) * 0.55;
      shadow.scale.setScalar(bird.root.scale.x);
    });
  };
}
