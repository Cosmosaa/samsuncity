// Poly Haven (CC0) modellerini indirir, sadeleştirir, dokuyu 512'ye indirir: public/varlik/<ad>.glb
import fs from "fs"; import { execFileSync } from "child_process"; import { NodeIO } from "@gltf-transform/core"; import { dedup, prune, weld, simplify, flatten, join } from "@gltf-transform/functions"; import { MeshoptSimplifier } from "meshoptimizer";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe", UA = { headers: { "User-Agent": "game-map-builder/1.0" } };
const L = [["outdoor_table_chair_set_01", "masa", 0.14, () => true], ["exterior_aircon_unit", "klima", 0.05, (n) => !/rust/i.test(n)]];
for (const [kod, ad, oran, sec] of L) {
  const d = `.indir/ph/${kod}/`; fs.mkdirSync(d + "textures", { recursive: true }); const j = (await (await fetch(`https://api.polyhaven.com/files/${kod}`, UA)).json()).gltf["1k"].gltf;
  await Promise.all([[`${kod}.gltf`, j.url], ...Object.entries(j.include).map(([k, v]) => [k, v.url])].map(async ([k, u]) => { if (!fs.existsSync(d + k)) fs.writeFileSync(d + k, Buffer.from(await (await fetch(u, UA)).arrayBuffer())); }));
  const doc = await new NodeIO().read(d + kod + ".gltf"), root = doc.getRoot();
  console.log(kod, root.listNodes().map((n) => { const m = n.getMesh(); return n.getName() + "@" + n.getTranslation().map((v) => v.toFixed(2)) + ":" + (m ? m.listPrimitives().map((p) => p.getIndices().getCount() / 3 + "/" + p.getMaterial()?.getName()).join("+") : "-"); }).join(" | "));
  if (process.argv[2] === "bak") continue;
  for (const n of root.listNodes()) if (n.getMesh() && !sec(n.getName() + n.getMesh().getName())) n.dispose();
  for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setOcclusionTexture(null); m.setAlphaMode("OPAQUE"); }
  await doc.transform(prune(), flatten(), join(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: oran, error: 0.01 }), dedup(), prune());
  for (const t of root.listTextures()) { fs.writeFileSync(d + "a.bin", t.getImage()); execFileSync(FF, ["-v", "error", "-y", "-i", d + "a.bin", "-vf", "scale=512:512", "-q:v", "4", d + "b.jpg"]); t.setImage(fs.readFileSync(d + "b.jpg")).setMimeType("image/jpeg"); }
  const b = await new NodeIO().writeBinary(doc); fs.writeFileSync(`public/varlik/${ad}.glb`, b); let u = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) u += p.getIndices().getCount() / 3; { let a = [9, 9, 9], c = [-9, -9, -9]; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const q = p.getAttribute("POSITION"); q.getMin([]).forEach((v, i) => (a[i] = Math.min(a[i], v))); q.getMax([]).forEach((v, i) => (c[i] = Math.max(c[i], v))); } console.log(a.map((v) => v.toFixed(2)), c.map((v) => v.toFixed(2)), root.listNodes().map((n) => n.getName() + n.getTranslation())); }
  console.log("  ->", ad, u, "üçgen", (b.length / 1e3) | 0, "KB", root.listTextures().length, "doku");
}
