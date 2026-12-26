import fs from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("用法：node scripts/fetch-municipalities.mjs <输出路径>");

// iHideck/geojson 的 medium 市区町村边界：国土交通省 N03 2026 年版（CC BY 4.0），
// 经 200m 保存拓扑的简化，约 1.7MB，适合在浏览器里按高倍率视野按需加载。
const SOURCE = "https://cdn.jsdelivr.net/gh/iHideck/geojson@main/data/japan/municipalities/medium.topojson";
const r = await fetch(SOURCE, { signal: AbortSignal.timeout(300000) });
if (!r.ok) throw new Error("topojson HTTP " + r.status);
const topology = await r.json();
const geometries = topology?.objects?.municipalities?.geometries;
if (topology?.type !== "Topology" || !Array.isArray(geometries) || geometries.length === 0) {
  throw new Error("源数据不是预期的市区町村 Topology");
}

const text = JSON.stringify(topology);
fs.writeFileSync(out, text);
console.log("municipalities", geometries.length, "arcs", topology.arcs?.length ?? 0, "bytes", text.length);
