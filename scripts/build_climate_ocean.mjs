#!/usr/bin/env node
/**
 * build_climate_ocean.mjs
 * worldmap.json と同じ geoEqualEarth 投影で、
 * 主要海流（20本・ベジェ曲線）と緯線・気圧帯（7本）の SVG データを生成する。
 *
 * 出所：村瀬哲史『村瀬のゼロからわかる地理B 系統地理編』
 *   - 緯度・気圧帯：第2講 p.69, 75-77
 *   - 海岸砂漠・サンゴ礁と寒流：第1講 p.65, 第2講 p.89
 *   - 海流・エルニーニョ：第2講 p.126-129
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoEqualEarth, geoPath } from "d3-geo";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const worldmap = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/worldmap.json"), "utf8")
);

const projection = geoEqualEarth().fitExtent(
  [
    [0, 0],
    [worldmap.w, worldmap.h],
  ],
  { type: "Sphere" }
);
const pathGen = geoPath(projection);

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * 投影済み点列 [[x, y], ...] を Catmull-Rom → 3次ベジェ曲線 SVG パスへ変換
 */
function toSmoothBezierPath(points, tension = 0.5) {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M${round1(points[0][0])},${round1(points[0][1])}L${round1(points[1][0])},${round1(points[1][1])}`;
  }
  let d = `M${round1(points[0][0])},${round1(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const cp1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const cp2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const cp2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;

    d += `C${round1(cp1x)},${round1(cp1y)},${round1(cp2x)},${round1(cp2y)},${round1(p2[0])},${round1(p2[1])}`;
  }
  return d;
}

// 主要海流 20本（北半球＝時計回り／南半球＝反時計回りの環流を構成）
const CURRENTS = [
  // --- 太平洋（北） ---
  {
    id: "n_equatorial_pac",
    name: "北赤道海流（太平洋）",
    shortName: "北赤道海流",
    type: "warm",
    gyre: "北太平洋環流（時計回り）",
    coords: [[175, 13], [155, 13], [135, 14], [125, 18]],
    examPoint: "北東貿易風により東から西へ流れる暖流。フィリピン沖で北上して黒潮となる。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "kuroshio",
    name: "黒潮（日本海流）",
    shortName: "黒潮",
    type: "warm",
    gyre: "北太平洋環流（時計回り）",
    coords: [[124, 22], [131, 30], [140, 35], [152, 38]],
    examPoint: "日本の太平洋岸を北上する暖流。三陸沖で寒流の親潮とぶつかり、潮目（好漁場）を形成する。",
    source: "村瀬系統地理 第2講 p.126, 129",
  },
  {
    id: "oyashio",
    name: "親潮（千島海流）",
    shortName: "親潮",
    type: "cold",
    gyre: "北太平洋亜寒帯循環",
    coords: [[162, 54], [154, 47], [146, 42], [143, 38]],
    examPoint: "千島列島沿いに南下する寒流。黒潮との潮目で好漁場をつくるほか、初夏の東北太平洋側の冷害（やませ）とも関わる。",
    source: "村瀬系統地理 第2講 p.83, 126, 128-129",
  },
  {
    id: "n_pacific",
    name: "北太平洋海流",
    shortName: "北太平洋海流",
    type: "warm",
    gyre: "北太平洋環流（時計回り）",
    coords: [[-175, 40], [-155, 42], [-138, 43]],
    examPoint: "偏西風により西から東へ流れる暖流。北アメリカ西岸付近でアラスカ海流とカリフォルニア海流に分かれる。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "alaska",
    name: "アラスカ海流",
    shortName: "アラスカ海流",
    type: "warm",
    gyre: "北太平洋高緯度",
    coords: [[-136, 46], [-138, 54], [-148, 58]],
    examPoint: "アラスカ湾を北上する暖流。偏西風と合わさり、高緯度でも温暖・多雨な西岸海洋性気候をもたらす。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "california",
    name: "カリフォルニア海流",
    shortName: "カリフォルニア海流",
    type: "cold",
    gyre: "北太平洋環流（時計回り）",
    coords: [[-132, 43], [-126, 35], [-120, 26], [-112, 18]],
    examPoint: "北アメリカ西岸を南下する寒流。サンフランシスコの夏の冷涼さ・濃霧や沿岸の少雨に影響する。",
    source: "村瀬系統地理 第2講 p.67, 129",
  },

  // --- 太平洋（南） ---
  {
    id: "s_equatorial_pac",
    name: "南赤道海流（太平洋）",
    shortName: "南赤道海流",
    type: "warm",
    gyre: "南太平洋環流（反時計回り）",
    coords: [[-95, -6], [-120, -7], [-148, -8], [-172, -10]],
    examPoint: "南東貿易風により東から西へ流れる暖流。この流れが弱まるとペルー沖の湧昇流が抑えられエルニーニョ現象が起きる。",
    source: "村瀬系統地理 第2講 p.126-129",
  },
  {
    id: "e_australia",
    name: "東オーストラリア海流",
    shortName: "東豪州海流",
    type: "warm",
    gyre: "南太平洋環流（反時計回り）",
    coords: [[156, -15], [155, -24], [153, -33], [149, -40]],
    examPoint: "オーストラリア東岸を南下する暖流。沿岸の湿潤な気候やグレートバリアリーフ（サンゴ礁）の発達に寄与する。",
    source: "村瀬系統地理 第1講 p.65, 第2講 p.128-129",
  },
  {
    id: "peru",
    name: "ペルー（フンボルト）海流",
    shortName: "ペルー海流",
    type: "cold",
    gyre: "南太平洋環流（反時計回り）",
    coords: [[-78, -42], [-75, -30], [-76, -18], [-82, -6]],
    examPoint: "南米西岸を北上する寒流。湧昇流による好漁場、アタカマ砂漠（海岸砂漠）の形成、サンゴ礁・熱帯低気圧が発達しない要因として超頻出。",
    source: "村瀬系統地理 第1講 p.65, 第2講 p.85, 89, 126-127",
  },

  // --- 大西洋（北） ---
  {
    id: "n_equatorial_atl",
    name: "北赤道海流（大西洋）",
    shortName: "北赤道海流",
    type: "warm",
    gyre: "北大西洋環流（時計回り）",
    coords: [[-24, 14], [-40, 14], [-56, 16], [-68, 20]],
    examPoint: "北東貿易風により西へ流れる暖流。カリブ海・メキシコ湾を経てメキシコ湾流へつながる。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "gulf_stream",
    name: "メキシコ湾流",
    shortName: "メキシコ湾流",
    type: "warm",
    gyre: "北大西洋環流（時計回り）",
    coords: [[-80, 26], [-74, 34], [-62, 39], [-46, 43]],
    examPoint: "北アメリカ東岸を北上する世界最大級の暖流。寒流のラブラドル海流とぶつかり好漁場を形成する。",
    source: "村瀬系統地理 第2講 p.126, 128-129",
  },
  {
    id: "n_atlantic",
    name: "北大西洋海流",
    shortName: "北大西洋海流",
    type: "warm",
    gyre: "北大西洋環流（時計回り）",
    coords: [[-42, 45], [-24, 52], [-6, 59], [10, 66]],
    examPoint: "偏西風と合わさり、西ヨーロッパやノルウェー沿岸に高緯度でも冬温暖な気候（Cfb）と不凍港をもたらす。",
    source: "村瀬系統地理 第2講 p.67, 71, 110",
  },
  {
    id: "labrador",
    name: "ラブラドル海流",
    shortName: "ラブラドル海流",
    type: "cold",
    gyre: "北大西洋亜寒帯循環",
    coords: [[-58, 60], [-53, 52], [-49, 44]],
    examPoint: "カナダ北東岸を南下する寒流。メキシコ湾流と合流するニューファンドランド島沖は好漁場・濃霧地帯となる。",
    source: "村瀬系統地理 第2講 p.126, 128-129",
  },
  {
    id: "canary",
    name: "カナリア海流",
    shortName: "カナリア海流",
    type: "cold",
    gyre: "北大西洋環流（時計回り）",
    coords: [[-13, 38], [-17, 29], [-20, 20]],
    examPoint: "アフリカ北西岸を南下する寒流。亜熱帯高圧帯と重なりサハラ砂漠西部の沿岸乾燥を強める。",
    source: "村瀬系統地理 第2講 p.89, 128-129",
  },

  // --- 大西洋（南） ---
  {
    id: "s_equatorial_atl",
    name: "南赤道海流（大西洋）",
    shortName: "南赤道海流",
    type: "warm",
    gyre: "南大西洋環流（反時計回り）",
    coords: [[4, -4], [-12, -5], [-28, -7]],
    examPoint: "南東貿易風により大西洋を東から西へ流れる暖流。ブラジル沖で南下しブラジル海流となる。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "brazil",
    name: "ブラジル海流",
    shortName: "ブラジル海流",
    type: "warm",
    gyre: "南大西洋環流（反時計回り）",
    coords: [[-34, -10], [-39, -20], [-46, -30], [-52, -38]],
    examPoint: "南アメリカ東岸を南下する暖流。ブラジル沿岸〜アルゼンチン北東部の温暖・湿潤な気候に寄与する。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "benguela",
    name: "ベンゲラ海流",
    shortName: "ベンゲラ海流",
    type: "cold",
    gyre: "南大西洋環流（反時計回り）",
    coords: [[15, -34], [12, -24], [10, -14]],
    examPoint: "アフリカ南西岸を北上する寒流。上昇気流を抑えナミブ砂漠（海岸砂漠）を形成し、サンゴ礁の発達を妨げる。",
    source: "村瀬系統地理 第1講 p.65, 第2講 p.67, 89",
  },

  // --- インド洋・南極海 ---
  {
    id: "agulhas",
    name: "アガラス海流",
    shortName: "アガラス海流",
    type: "warm",
    gyre: "インド洋環流（反時計回り）",
    coords: [[42, -16], [36, -25], [27, -34]],
    examPoint: "アフリカ南東岸を南下する暖流。同じ緯度でも東岸は西岸（ベンゲラ海流）より温暖・湿潤になりやすい。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "w_australia",
    name: "西オーストラリア海流",
    shortName: "西豪州海流",
    type: "cold",
    gyre: "インド洋環流（反時計回り）",
    coords: [[109, -34], [110, -24], [113, -15]],
    examPoint: "オーストラリア西岸を北上する寒流。亜熱帯高圧帯と重なり西部の乾燥に寄与する。",
    source: "村瀬系統地理 第2講 p.128-129",
  },
  {
    id: "antarctic_circumpolar",
    name: "南極環流（西風皮流）",
    shortName: "南極環流（西風皮流）",
    type: "cold",
    gyre: "南半球高緯度（西→東）",
    coords: [[-150, -55], [-90, -57], [-30, -55], [30, -54], [90, -55], [150, -56]],
    examPoint: "南緯50〜60°付近は陸地がほとんどなく、偏西風によって南極大陸の周囲を西から東へ一周する寒流。",
    source: "村瀬系統地理 第2講 p.113, 128-129",
  },
];

// 緯線・気圧帯 7本（村瀬系統地理 第2講 p.69, 75-77 準拠）
const LATITUDES = [
  {
    id: "lat_60n",
    lat: 60,
    name: "北緯60°（亜寒帯低圧帯付近）",
    shortName: "60°N",
    style: "dashed",
    belt: "亜寒帯低圧帯（高緯度低圧帯）",
    examPoint: "暖かい偏西風と冷たい極東風がぶつかり寒帯前線を形成。上昇気流により降水が多い。",
    source: "村瀬系統地理 第2講 p.75-76",
  },
  {
    id: "lat_30n",
    lat: 30,
    name: "北緯30°（亜熱帯高圧帯付近）",
    shortName: "30°N",
    style: "dotted",
    belt: "亜熱帯高圧帯（中緯度高圧帯）",
    examPoint: "下降気流が卓越し乾燥しやすい。夏に北上して地中海性気候（Cs）に乾季をもたらす。",
    source: "村瀬系統地理 第2講 p.75-76, 108-109",
  },
  {
    id: "tropic_cancer",
    lat: 23.436,
    name: "北回帰線（北緯23°26′）",
    shortName: "北回帰線",
    style: "dashed",
    belt: "夏至に太陽高度90°・亜熱帯高圧帯",
    examPoint: "サハラ砂漠やアラビア半島など乾燥帯（BW）が帯状に分布する目安の緯線。",
    source: "村瀬系統地理 第2講 p.69, 75-76",
  },
  {
    id: "equator",
    lat: 0,
    name: "赤道（緯度0°・赤道低圧帯）",
    shortName: "赤道 0°",
    style: "solid",
    belt: "赤道低圧帯（熱帯収束帯）",
    examPoint: "強い日射で年中上昇気流が発生し多雨（Af）。北東・南東貿易風が吹き込む。",
    source: "村瀬系統地理 第2講 p.69, 74-76",
  },
  {
    id: "tropic_capricorn",
    lat: -23.436,
    name: "南回帰線（南緯23°26′）",
    shortName: "南回帰線",
    style: "dashed",
    belt: "南半球夏至に太陽高度90°・亜熱帯高圧帯",
    examPoint: "オーストラリア中部・ナミブ砂漠・アタカマ砂漠など南半球の乾燥帯の目安。",
    source: "村瀬系統地理 第2講 p.69, 75-76, 117",
  },
  {
    id: "lat_30s",
    lat: -30,
    name: "南緯30°（亜熱帯高圧帯付近）",
    shortName: "30°S",
    style: "dotted",
    belt: "亜熱帯高圧帯（中緯度高圧帯）",
    examPoint: "南半球の夏（1月頃）に南下し、ケープタウンやパース・チリ中部に乾季（Cs）をもたらす。",
    source: "村瀬系統地理 第2講 p.75-76, 108-109",
  },
  {
    id: "lat_60s",
    lat: -60,
    name: "南緯60°（亜寒帯低圧帯付近）",
    shortName: "60°S",
    style: "dashed",
    belt: "亜寒帯低圧帯（高緯度低圧帯）",
    examPoint: "陸地がほとんどないため冷帯（D）が分布せず、偏西風による南極環流が一周する。",
    source: "村瀬系統地理 第2講 p.75-76, 113",
  },
];

const builtCurrents = CURRENTS.map((c) => {
  const projected = c.coords.map((pt) => projection(pt)).filter(Boolean);
  const mid = projected[Math.floor(projected.length / 2)] ?? [0, 0];
  return {
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    type: c.type,
    gyre: c.gyre,
    examPoint: c.examPoint,
    source: c.source,
    d: toSmoothBezierPath(projected, 0.5),
    labelPos: [round1(mid[0]), round1(mid[1])],
  };
});

const builtLatitudes = LATITUDES.map((l) => {
  const coords = [];
  for (let lon = -180; lon <= 180; lon += 5) {
    coords.push([lon, l.lat]);
  }
  const d = pathGen({ type: "LineString", coordinates: coords }) ?? "";
  const leftPt = projection([-176, l.lat]) ?? [0, 0];
  return {
    id: l.id,
    lat: l.lat,
    name: l.name,
    shortName: l.shortName,
    style: l.style,
    belt: l.belt,
    examPoint: l.examPoint,
    source: l.source,
    d,
    labelPos: [round1(leftPt[0] + 6), round1(leftPt[1] - 3)],
  };
});

const outPath = path.join(ROOT, "src/data/climate_ocean.json");
fs.writeFileSync(
  outPath,
  JSON.stringify({ currents: builtCurrents, latitudes: builtLatitudes }, null, 2)
);
console.log(
  `wrote src/data/climate_ocean.json (${builtCurrents.length} currents, ${builtLatitudes.length} latitudes)`
);