// Yükseklik karoları (Mapzen/AWS Terrain Tiles) ve uydu zemini (EOX Sentinel-2 cloudless 2016)
import fs from "fs";
import { BOX } from "./kutu.mjs";
const A = { headers: { "user-agent": "game-map-builder/1.0" } }, Z = 12, n = 2 ** Z;
const X = (l) => Math.floor(((l + 180) / 360) * n), Y = (l) => { const r = (l * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n); };
const is = [];
for (let x = X(BOX[1]); x <= X(BOX[3]); x++) for (let y = Y(BOX[2]); y <= Y(BOX[0]); y++) is.push([x, y]);
await Promise.all(is.map(async ([x, y]) => { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`, A); if (!r.ok) throw r.status; fs.writeFileSync(`.indir/k_${x}_${y}.png`, Buffer.from(await r.arrayBuffer())); }));
console.log("karo", is.length, is[0], is.at(-1));
const b = [BOX[1], BOX[0], BOX[3], BOX[2]];
const r = await fetch(`https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=${b.join()}&width=4096&height=3296&format=image/jpeg`, A);
console.log("uydu", r.status, r.headers.get("content-type")); fs.writeFileSync(".indir/uydu.jpg", Buffer.from(await r.arrayBuffer())); console.log(fs.statSync(".indir/uydu.jpg").size);
