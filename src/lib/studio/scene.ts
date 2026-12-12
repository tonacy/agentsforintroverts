import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  Mesh,
  Points,
  BufferGeometry,
  Float32BufferAttribute,
  PointsMaterial,
  Texture,
  PCFShadowMap,
} from "three";
import { makeRoom } from "./room";
import { makeCity } from "./city";
import { randomSequence } from "./model";
import { ease, lightingAt, mix } from "./timeline";
import { makeCompany } from "./company";

export type Studio = {
  render(p: number, time: number, ink: number): void;
  resize(): void;
  dispose(): void;
};

export async function createStudio(canvas: HTMLCanvasElement): Promise<Studio> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!gl) throw new Error("WebGL unavailable");
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.08, 180);
  const fog = new FogExp2("#ffdfac", 0.022);
  scene.fog = fog;

  // The casement casts long late-afternoon shadows. Bake the fixed architecture
  // once; the moving pages and birds have their own height-dependent shadows.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const sun = new DirectionalLight("#ffdfac", 2.35);
  sun.position.set(8, 10, -9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.018;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -8, near: 0.1, far: 38 });
  sun.shadow.camera.updateProjectionMatrix();
  const ambient = new HemisphereLight("#fff2df", "#ffbb94", 1.86);
  const bounce = new DirectionalLight("#ffe0b0", 0.64);
  bounce.position.set(-4, 4, 6);
  scene.add(ambient, bounce, sun, sun.target);

  const room = makeRoom(scene);
  const city = makeCity(scene);
  const company = await makeCompany(scene);
  const rand = randomSequence(61);
  const dust = new Points(
    new BufferGeometry(),
    new PointsMaterial({
      color: 0xffebbf,
      size: 0.024,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
  );
  dust.geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      Array.from({ length: 145 }, () => [rand() * 9 - 3, rand() * 6 + 0.1, rand() * 7 - 3.6]).flat(),
      3,
    ),
  );
  scene.add(dust);

  const late = new Color("#ffdfac"),
    twilight = new Color("#77667b");
  const cream = new Color("#fff2df"),
    blue = new Color("#a5bcff");
  const peach = new Color("#ffbb94"),
    shade = new Color("#917391");
  // A sustained frame deficit reduces the 3D surface only. The captions and
  // controls stay at the display's resolution. Ignore initial shader compilation.
  let quality = 1;
  let frames = 0;
  let slow = 0;
  let lastTime = 0;
  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    camera.aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w * h))) * quality);
    renderer.setSize(w, h, false);
  }
  resize();

  return {
    resize,
    render(p, time, ink) {
      if (quality === 1 && frames++ > 5) {
        if (time - lastTime > 0.025) slow++;
        if (frames >= 28) {
          if (slow >= 15) {
            quality = 0.72;
            resize();
          }
          frames = slow = 0;
        }
      }
      lastTime = time;
      const { evening, open, overhead, outside } = lightingAt(p);
      const portrait = 1 - ease(0.97, 1.16, camera.aspect);
      const signing = ease(0.36, 0.48, p) * (1 - ease(0.55, 0.62, p));
      const flight = ease(0.55, 0.652, p) * (1 - ease(0.9, 0.985, p));
      const home = ease(0.9, 1, p);
      const deskSpan = mix(7.7, 6.28, signing) + 3.48 * portrait;
      const deskWidth = mix(5.78, 5.08, signing);
      const span = mix(
        mix(
          Math.max(7.55 + home * 0.45, (5.3 + home * 1.06) / camera.aspect),
          Math.max(deskSpan, deskWidth / camera.aspect),
          overhead,
        ),
        mix(Math.max(5.1, 4.4 / camera.aspect), Math.max(9.4, 13.84 / camera.aspect), outside),
        flight,
      );
      const pitch = mix(
        mix(0.176 + home * 0.39, 1.41 + 0.146 * signing, overhead),
        mix(0.035, 0.072, outside),
        flight,
      );
      const distance = span / (2 * Math.tan(Math.PI / 9));
      const x = mix(1.16 + 0.26 * home, mix(1.48, 2.37, outside), flight);
      const y = mix(
        mix(1.95 - home * 0.89 + portrait * home * 0.94, 0.07, overhead),
        mix(2.77, 1.63, outside),
        flight,
      );
      // In portrait, widen the lens during the flight rather than backing into
      // the window frame to fit the three neighbouring workspaces.
      const reach = mix(distance, Math.min(distance, 14), outside);
      camera.fov = (2 * Math.atan(span / (2 * reach)) * 180) / Math.PI;
      const z = mix(0.66, mix(-3.5, -26, outside), flight);
      const offsetX = ease(1, 1.13, camera.aspect) * mix(0.18, 0, outside);
      const offsetY = mix(portrait * mix(0.045, 0.14, overhead), 0.12, outside);
      camera.position.set(
        x - 0.55 * (1 - overhead) * (1 - flight),
        y + Math.sin(pitch) * reach,
        z + Math.cos(pitch) * reach,
      );
      camera.lookAt(x, y, z);
      camera.setViewOffset(camera.aspect, 1, -offsetX * camera.aspect, -offsetY, camera.aspect, 1);

      ambient.color.lerpColors(cream, blue, evening);
      ambient.groundColor.lerpColors(peach, shade, evening);
      ambient.intensity = mix(1.95, 0.67, evening);
      bounce.intensity = mix(0.63, 0.12, evening);
      sun.intensity = mix(2.55, 0.26, evening);
      fog.color.lerpColors(late, twilight, evening);
      fog.density = mix(0.022, 0.012, outside);
      dust.rotation.y = time * 0.027;
      dust.position.y = Math.sin(time * 0.38) * 0.14;
      room(time, open, evening);
      city(time, evening);
      company(p, time, ink);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((obj) => {
        if (!(obj instanceof Mesh || obj instanceof Points)) return;
        obj.geometry.dispose();
        for (const mat of [obj.material].flat()) {
          for (const value of Object.values(mat)) if (value instanceof Texture) value.dispose();
          mat.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
