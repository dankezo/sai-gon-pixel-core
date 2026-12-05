// Project the authored riverfront maquette through a Three.js orthographic camera.
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Vector3,
} from "three";
import { writeFileSync } from "node:fs";
const camera = new OrthographicCamera(-110, 110, 42, -42, 1, 600);
camera.position.set(34, 42, 200);
camera.lookAt(0, 29, 0);
camera.updateMatrixWorld();
const faces = [];
function block(x, y, z, w, h, d, shade) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial());
  mesh.position.set(x, y + h / 2, z);
  mesh.updateMatrixWorld();
  const g = mesh.geometry;
  const pos = g.attributes.position;
  for (let i = 0; i < g.index.count; i += 3) {
    const v = [0, 1, 2].map((n) =>
      new Vector3()
        .fromBufferAttribute(pos, g.index.getX(i + n))
        .applyMatrix4(mesh.matrixWorld)
        .project(camera),
    );
    const area =
      (v[1].x - v[0].x) * (v[2].y - v[0].y) -
      (v[1].y - v[0].y) * (v[2].x - v[0].x);
    if (area <= 0) continue;
    faces.push({
      z: v.reduce((a, p) => a + p.z, 0) / 3,
      color: shade[Math.floor(i / 6) % shade.length],
      points: v.flatMap((p) => [
        Math.round((p.x + 1) * 110),
        Math.round((1 - p.y) * 42),
      ]),
    });
  }
  g.dispose();
  mesh.material.dispose();
}
const blue = ["#5a7989", "#527784", "#9aafb0", "#587d89", "#758e99", "#587587"];
for (let i = 0; i < 23; i++)
  block(i * 9 - 99, 0, -5, 7, 8 + ((i * 17) % 20), 6, blue);
for (let i = 0; i < 5; i++)
  block(52 + i * 3, 0, 1, 3, 49 + [0, 9, 25, 15, 3][i], 5, blue);
block(-51, 0, 2, 9, 39, 6, blue);
block(-46, 26, 4, 11, 2, 7, blue);
writeFileSync(
  "src/skyline.json",
  JSON.stringify(
    faces.sort((a, b) => b.z - a.z).map(({ color, points }) => [color, points]),
  ),
);
