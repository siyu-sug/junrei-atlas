import fs from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("用法：node scripts/fetch-geodata.mjs <输出路径>");

// Maderaojen Geodata Catalog 的 v1 / 2026-08-04.1 都道府县数据，来自国土交通省
// N03 2026-01-01 版（CC BY 4.0）。相比旧的简化版保留更多海岸与离岛顶点。
const SOURCE = "https://geo.maderaojen.me/datasets/jp-prefectures/releases/v1/2026-08-04.1/data.geojson";
const r = await fetch(SOURCE, { signal: AbortSignal.timeout(600000) });
if (!r.ok) throw new Error("geojson HTTP " + r.status);
const raw = await r.json();

// 统一为本站使用的 47 个 MultiPolygon Feature，并只保留 code / name 两个字段。
// 高精度源文件里有 8 个都道府县是 Polygon，需要先包成 MultiPolygon。
const features = raw.features.map((feature) => {
  const properties = feature.properties ?? {};
  const code = properties.PREF_CODE;
  const name = properties.N03_001;
  if (!code || !name || !feature.geometry) {
    throw new Error("源数据缺少 PREF_CODE / N03_001 或 geometry");
  }
  const polygons = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return {
    type: "Feature",
    properties: { code, name },
    geometry: { type: "MultiPolygon", coordinates: polygons },
  };
});
if (features.length !== 47) throw new Error(`预期 47 个都道府县，实际 ${features.length}`);

const text = JSON.stringify({ type: "FeatureCollection", features });
fs.writeFileSync(out, text);
console.log("features", features.length, "bytes", text.length);
console.log(features.map((f) => f.properties.code + ":" + f.properties.name).join(" | "));
