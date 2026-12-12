import type { Object3D } from "three";
import { group, Model, triangles, type XYZ } from "./model";
import { mix } from "./timeline";

// A wren folded along its spine. Both wings hinge at the shoulder, so the
// creases and the coloured underside remain visible even on the upstroke.
export function paperBird(parent: Object3D, index: number) {
  const root = group(parent);
  const body = group(root, 0, 0.14, 0);
  const head = group(body, -0.49, 0.66, 0);
  const accent = ["#1c6049", "#ba5035", "#447185"][index];
  const bone = "#fff4d6",
    light = "#fffdf5",
    warm = "#eee0bf";
  const paper = new Model(),
    face = new Model();
  const chest: XYZ = [-0.68, 0.51, 0],
    back: XYZ = [0.42, 0.62, 0],
    belly: XYZ = [-0.13, 0.02, 0];
  const wings = [-1, 1].map((side) => {
    const ridge: XYZ = [-0.08, 0.4, side * 0.33];
    const tail: XYZ = [1.13, 0.84, side * 0.18];
    paper.add(triangles([chest, ridge, back, belly, back, ridge]), bone);
    paper.add(triangles([belly, ridge, chest]), light);
    paper.add(triangles([ridge, tail, back]), accent);
    paper.add(triangles([belly, tail, ridge]), warm);
    paper.stem("#653b20", [-0.09, 0.17, side * 0.13], [-0.13, -0.1, side * 0.15], 0.018);
    paper.stem("#653b20", [-0.13, -0.1, side * 0.15], [-0.29, -0.1, side * 0.15], 0.018, 0.007);

    const temple: XYZ = [-0.02, 0.085, 0.202 * side];
    const crown: XYZ = [-0.033, 0.283, 0];
    const throat: XYZ = [-0.083, -0.245, 0];
    const nose: XYZ = [-0.282, 0.025, 0];
    const neck: XYZ = [0.285, -0.117, 0];
    face.add(triangles([temple, crown, nose, temple, nose, throat]), light);
    face.add(triangles([temple, neck, crown]), bone);
    face.add(triangles([temple, throat, neck]), warm);
    face.add(triangles([[-0.485, -0.036, 0], nose, [-0.198, -0.075, side * 0.089]]), "#d26a30");
    face.oval("#1c2825", -0.114, 0.073, side * 0.151, 0.041, 0.047, 0.038);
    face.oval("#fffceb", -0.124, 0.086, side * 0.184, 0.012, 0.012, 0.012);

    const hinge = group(body, -0.185, 0.48, side * 0.208);
    const fold = new Model();
    const tip: XYZ = [0.83, 0, side * 1.18];
    const peak: XYZ = [0.28, 0.13, side * 0.45];
    const leading: XYZ = [-0.15, 0, side * 0.43];
    const end: XYZ = [0.76, 0, side * 0.23];
    const base: XYZ = [0, 0, 0];
    fold.add(triangles([base, peak, leading, leading, peak, tip]), light);
    fold.add(triangles([base, end, peak]), bone);
    fold.add(triangles([peak, end, tip]), accent);
    fold.build(hinge, false);
    return hinge;
  });
  paper.build(body, false);
  face.build(head, false);
  return {
    root,
    pose(time: number, fly: number, peck: number) {
      const beat = time * (10.1 + 0.47 * index) + index * 2;
      const tilt = Math.sin(time * 1.85 + index * 2.45);
      head.rotation.z = tilt * 0.087 + peck * 0.49 - fly * 0.16;
      head.rotation.y = Math.sin(time * 1.35 + index) * 0.23;
      body.rotation.z = 0.02 * tilt + peck * 0.21 + 0.17 * fly;
      for (const [i, wing] of wings.entries()) {
        const side = i * 2 - 1;
        wing.rotation.order = "YXZ";
        wing.rotation.y = side * mix(0.48, 0, fly);
        wing.rotation.x = -side * mix(0.13 + 0.062 * tilt, 0.28 + Math.sin(beat) * 0.74, fly);
        wing.scale.z = mix(0.43, 1, fly);
      }
    },
  };
}
