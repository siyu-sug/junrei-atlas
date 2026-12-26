import fs from "node:fs";
const out = process.argv[2];
const r = await fetch("https://raw.githubusercontent.com/gty5678/darkeye/main/resources/maps/japan-prefectures.geojson");
if (!r.ok) throw new Error("geojson HTTP "+r.status);
const text = await r.text();
const data = JSON.parse(text);
console.log("features", data.features.length, "bytes", text.length);
console.log(data.features.map(f => f.properties.code + ":" + f.properties.name).join(" | "));
fs.writeFileSync(out, text);
