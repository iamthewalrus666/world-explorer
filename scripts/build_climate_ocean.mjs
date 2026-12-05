import fs from "node:fs";
import { geoEqualEarth, geoPath } from "d3-geo";

// worldmap.json と同じサイズ・投影法（build_worldmap.mjs の幅・高さに合わせる）
const worldmap = JSON.parse(fs.readFileSync("src/data/worldmap.json", "utf8"));
const projection = geoEqualEarth().fitExtent(
  [[0, 0], [worldmap.w, worldmap.h]],
  { type: "Sphere" }
);
const pathGen = geoPath(projection);

// 主要海流（暖流: warm / 寒流: cold）※村瀬系統地理 p.128-129 準拠
const CURRENTS = [
  { id: "kuroshio", name: "黒潮（日本海流）", type: "warm", coords: [[124, 22], [132, 30], [142, 36], [155, 39]] },
  { id: "oyashio", name: "親潮（千島海流）", type: "cold", coords: [[160, 52], [152, 46], [145, 41]] },
  { id: "california", name: "カリフォルニア海流", type: "cold", coords: [[-132, 45], [-126, 36], [-118, 26], [-110, 18]] },
  { id: "peru", name: "ペルー（フンボルト）海流", type: "cold", coords: [[-78, -42], [-75, -30], [-76, -18], [-82, -6]] },
  { id: "gulf", name: "メキシコ湾流", type: "warm", coords: [[-80, 26], [-74, 34], [-62, 40], [-45, 44]] },
  { id: "natlantic", name: "北大西洋海流", type: "warm", coords: [[-45, 44], [-25, 52], [-5, 59], [10, 66]] },
  { id: "canary", name: "カナリア海流", type: "cold", coords: [[-14, 38], [-17, 28], [-19, 18]] },
  { id: "benguela", name: "ベンゲラ海流", type: "cold", coords: [[15, -34], [12, -24], [10, -14]] },
  { id: "brazil", name: "ブラジル海流", type: "warm", coords: [[-35, -10], [-40, -22], [-48, -32]] },
  { id: "waustralia", name: "西オーストラリア海流", type: "cold", coords: [[110, -34], [111, -24], [114, -16]] },
  { id: "eaustralia", name: "東オーストラリア海流", type: "warm", coords: [[155, -18], [154, -28], [151, -36]] }
];

// ケッペン気候区分の代表都市（村瀬系統地理 p.93, 100, 106, 111, 114, 116 準拠）
const CLIMATE_CITIES = [
  { id: "sg", name: "シンガポール", code: "Af", label: "熱帯雨林気候", color: "#15803d", lon: 103.8, lat: 1.3, note: "年中高温多雨・年較差極小" },
  { id: "bkk", name: "バンコク", code: "Aw", label: "サバナ気候", color: "#65a30d", lon: 100.5, lat: 13.7, note: "夏雨季（赤道低圧帯）・冬乾季（亜熱帯高圧帯）" },
  { id: "cai", name: "カイロ", code: "BW", label: "砂漠気候", color: "#d97706", lon: 31.2, lat: 30.0, note: "亜熱帯高圧帯の影響で年中乾燥" },
  { id: "nim", name: "ニアメ", code: "BS", label: "ステップ気候", color: "#eab308", lon: 2.1, lat: 13.5, note: "サヘル地域・短い雨季と短草草原" },
  { id: "sfo", name: "サンフランシスコ", code: "Cs", label: "地中海性気候（北半球）", color: "#ea580c", lon: -122.4, lat: 37.8, note: "7月前後の夏に乾燥・寒流の影響で夏冷涼" },
  { id: "cpt", name: "ケープタウン", code: "Cs", label: "地中海性気候（南半球）", color: "#ea580c", lon: 18.4, lat: -33.9, note: "1月前後の夏に乾燥・冬に偏西風で降水" },
  { id: "hkg", name: "香港", code: "Cw", label: "温暖冬季少雨気候", color: "#0d9488", lon: 114.2, lat: 22.3, note: "夏はモンスーンで多雨・冬は少雨" },
  { id: "tyo", name: "東京", code: "Cfa", label: "温暖湿潤気候", color: "#0284c7", lon: 139.7, lat: 35.7, note: "大陸東岸・四季明瞭・夏高温多雨" },
  { id: "lon", name: "ロンドン", code: "Cfb", label: "西岸海洋性気候", color: "#2563eb", lon: -0.1, lat: 51.5, note: "偏西風と暖流の影響で高緯度でも冬温暖" },
  { id: "chi", name: "シカゴ", code: "Df", label: "冷帯湿潤気候", color: "#4f46e5", lon: -87.6, lat: 41.9, note: "最寒月-3℃未満・年中降水" },
  { id: "ikt", name: "イルクーツク", code: "Dw", label: "冷帯冬季少雨気候", color: "#7c3aed", lon: 104.3, lat: 52.3, note: "シベリア高気圧で冬少雨・年較差極大" },
  { id: "brw", name: "バロー", code: "ET", label: "ツンドラ気候", color: "#64748b", lon: -156.8, lat: 71.3, note: "最暖月0〜10℃・短い夏にコケ類" }
];

const out = {
  currents: CURRENTS.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    d: pathGen({ type: "LineString", coordinates: c.coords })
  })),
  cities: CLIMATE_CITIES.map((c) => {
    const [x, y] = projection([c.lon, c.lat]) ?? [0, 0];
    return { ...c, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  })
};

fs.writeFileSync("src/data/climate_ocean.json", JSON.stringify(out, null, 2));
console.log(`wrote climate_ocean.json (${out.currents.length} currents, ${out.cities.length} cities)`);