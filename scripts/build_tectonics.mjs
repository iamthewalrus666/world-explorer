#!/usr/bin/env node
/**
 * build_tectonics.mjs
 * worldmap.json と同じ geoEqualEarth 投影で、
 * 主要な海嶺（4本）・海溝（6本）・ホットスポット（6地点）の SVG データを生成する。
 *
 * 出所：村瀬哲史『村瀬のゼロからわかる地理B 系統地理編』第1講 p.26-31
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoEqualEarth } from "d3-geo";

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

const round1 = (n) => Math.round(n * 10) / 10;

function toPolylinePath(points) {
  if (points.length < 2) return "";
  return (
    `M${round1(points[0][0])},${round1(points[0][1])}` +
    points
      .slice(1)
      .map((p) => `L${round1(p[0])},${round1(p[1])}`)
      .join("")
  );
}

// 主要な海嶺（広がる境界：4本）
const RIDGES = [
  {
    id: "mid_atlantic_ridge",
    name: "大西洋中央海嶺",
    shortName: "大西洋中央海嶺",
    plates: "北米・南米プレート ↔ ユーラシア・アフリカプレート",
    boundary: "広がる境界",
    examPoint:
      "大西洋の中央を南北に縦断する巨大な海底山脈。裂け目から上昇したマントル物質が冷却されて形成され、アイスランドでは海嶺上部が海面上に現れている。",
    source: "村瀬系統地理 第1講 p.26, 28",
    coords: [
      [-18, 65],
      [-28, 52],
      [-32, 38],
      [-42, 22],
      [-30, 8],
      [-14, 0],
      [-14, -18],
      [-14, -36],
      [-8, -52],
    ],
  },
  {
    id: "east_pacific_rise",
    name: "東太平洋海膨",
    shortName: "東太平洋海膨",
    plates: "太平洋プレート ↔ ココス・ナスカ・南極プレート",
    boundary: "広がる境界",
    examPoint:
      "太平洋東部の広がる境界。ここで生まれたナスカプレートが東へ移動し、南アメリカ大陸西岸のペルー・チリ海溝で沈み込む。",
    source: "村瀬系統地理 第1講 p.27",
    coords: [
      [-108, 20],
      [-104, 8],
      [-105, -5],
      [-111, -20],
      [-112, -35],
      [-115, -52],
    ],
  },
  {
    id: "central_indian_ridge",
    name: "インド洋中央海嶺",
    shortName: "インド洋中央海嶺",
    plates: "アフリカプレート ↔ インド・オーストラリアプレート",
    boundary: "広がる境界",
    examPoint:
      "インド洋中央部の広がる境界。北西へ延びてアデン湾・紅海・アフリカ大地溝帯へとつながり、南では南西・南東インド洋海嶺へ分岐する。",
    source: "村瀬系統地理 第1講 p.26, 28",
    coords: [
      [58, 12],
      [65, 2],
      [68, -10],
      [70, -24],
    ],
  },
  {
    id: "southeast_indian_ridge",
    name: "南東インド洋海嶺",
    shortName: "南東インド洋海嶺",
    plates: "インド・オーストラリアプレート ↔ 南極プレート",
    boundary: "広がる境界",
    examPoint:
      "オーストラリア大陸と南極大陸の間を走る広がる境界。インド・オーストラリアプレートが北上する原動力の一部となっている。",
    source: "村瀬系統地理 第1講 p.26-27",
    coords: [
      [70, -25],
      [84, -38],
      [105, -48],
      [130, -50],
      [150, -54],
    ],
  },
];

// 主要な海溝（狭まる境界・沈み込み帯：6本）
const TRENCHES = [
  {
    id: "japan_trench",
    name: "日本海溝・千島カムチャツカ海溝",
    shortName: "日本海溝",
    plates: "太平洋プレート → 北アメリカプレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "重い海洋プレート（太平洋プレート）が大陸プレートの下に沈み込んで形成。プレートの反発による海溝型地震（2011年東北地方太平洋沖地震など）や津波が発生しやすい。",
    source: "村瀬系統地理 第1講 p.27, 29-31",
    coords: [
      [162, 52],
      [152, 45],
      [145, 41],
      [144, 37],
      [142, 34],
    ],
  },
  {
    id: "mariana_trench",
    name: "伊豆・小笠原〜マリアナ海溝",
    shortName: "マリアナ海溝",
    plates: "太平洋プレート → フィリピン海プレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "世界最深部（チャレンジャー海淵）を含む海溝系。海洋プレート同士の沈み込みにより、西側に伊豆・小笠原・マリアナ諸島の火山弧（島弧）が形成される。",
    source: "村瀬系統地理 第1講 p.27, 29",
    coords: [
      [142, 33],
      [144, 26],
      [147, 19],
      [146, 13],
      [142, 11],
    ],
  },
  {
    id: "aleutian_trench",
    name: "アリューシャン海溝",
    shortName: "アリューシャン海溝",
    plates: "太平洋プレート → 北アメリカプレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "アラスカ南部からアリューシャン列島の南側に沿う海溝。環太平洋造山帯の北縁を構成し、地震・火山活動が活発。",
    source: "村瀬系統地理 第1講 p.15, 27",
    coords: [
      [-150, 58],
      [-162, 54],
      [-175, 51],
      [172, 52],
    ],
  },
  {
    id: "java_trench",
    name: "ジャワ（スンダ）海溝",
    shortName: "ジャワ海溝",
    plates: "インド・オーストラリアプレート → ユーラシアプレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "スマトラ島・ジャワ島の南西沖に延びる海溝。2004年のスマトラ島沖地震（海溝型地震・大津波）が発生し、島弧には火山が多数分布する。",
    source: "村瀬系統地理 第1講 p.27, 30",
    coords: [
      [94, 4],
      [99, -3],
      [105, -8],
      [114, -10],
      [122, -10],
    ],
  },
  {
    id: "peru_chile_trench",
    name: "ペルー・チリ海溝",
    shortName: "ペルー・チリ海溝",
    plates: "ナスカプレート → 南アメリカプレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "南アメリカ西岸沿いに延びる海溝。ナスカプレートの沈み込みにより、陸側には高く険しい新期造山帯のアンデス山脈と多数の火山が形成された。",
    source: "村瀬系統地理 第1講 p.15, 20, 26",
    coords: [
      [-81, -5],
      [-78, -14],
      [-72, -23],
      [-73, -34],
      [-76, -45],
    ],
  },
  {
    id: "tonga_kermadec_trench",
    name: "トンガ・ケルマデック海溝",
    shortName: "トンガ海溝",
    plates: "太平洋プレート → インド・オーストラリアプレートの下へ沈み込み",
    boundary: "狭まる境界",
    examPoint:
      "ニュージーランド北東からトンガ沖へ延びる深い海溝。環太平洋造山帯の南西縁にあたり、ニュージーランドの火山活動・地震の要因となる。",
    source: "村瀬系統地理 第1講 p.18, 27",
    coords: [
      [-173, -16],
      [-175, -24],
      [-177, -32],
      [179, -37],
    ],
  },
];

// 主要なホットスポット（プレート内部・海嶺上のマグマ上昇域：6地点）
const HOTSPOTS = [
  {
    id: "hawaii",
    name: "ハワイ",
    shortName: "ハワイ",
    plate: "太平洋プレート内部",
    examPoint:
      "プレート境界から離れた海洋プレート内部のホットスポット。粘性の小さい玄武岩質マグマが楯状火山（マウナロア等）をつくり、プレートの北西移動により火山列島が並んでいる。",
    source: "村瀬系統地理 第1講 p.35（楯状火山）／一般的プレート地形知識",
    coord: [-155.5, 19.5],
  },
  {
    id: "iceland",
    name: "アイスランド",
    shortName: "アイスランド",
    plate: "大西洋中央海嶺上（北米・ユーラシア境界）",
    examPoint:
      "大西洋中央海嶺とホットスポットが重なる島。火山活動が極めて活発で、豊富な地熱発電や温泉観光に利用されている。",
    source: "村瀬系統地理 第1講 p.17, 28, 35",
    coord: [-19.0, 64.8],
  },
  {
    id: "yellowstone",
    name: "イエローストーン",
    shortName: "イエローストーン",
    plate: "北アメリカプレート内部",
    examPoint:
      "大陸プレート内部の代表的ホットスポット。過去の巨大噴火によるカルデラや間欠泉・温泉などの地熱地形が広がる。",
    source: "村瀬系統地理 第1講 p.35（火山と恩恵）／一般的プレート地形知識",
    coord: [-110.5, 44.6],
  },
  {
    id: "galapagos",
    name: "ガラパゴス諸島",
    shortName: "ガラパゴス",
    plate: "ナスカプレート（東太平洋海膨付近）",
    examPoint:
      "赤道直下の太平洋東部にあるホットスポット由来の火山島群。大陸から隔絶された環境と寒流（ペルー海流）の影響で独自の生態系が育まれた。",
    source: "村瀬系統地理 第1講 p.26（ナスカプレート）／一般的プレート地形知識",
    coord: [-90.5, -0.5],
  },
  {
    id: "reunion",
    name: "レユニオン",
    shortName: "レユニオン",
    plate: "アフリカプレート内部（インド洋）",
    examPoint:
      "マダガスカル東方のインド洋にあるホットスポット火山島。白亜紀末のインドのデカン高原（玄武岩・レグール土壌）の形成とも関係が深い。",
    source: "村瀬系統地理 第2講 p.120（デカン高原の玄武岩）／一般的プレート地形知識",
    coord: [55.5, -21.1],
  },
  {
    id: "afar",
    name: "アファール（アフリカ大地溝帯）",
    shortName: "アファール",
    plate: "アフリカ・アラビアプレート境界（三重点）",
    examPoint:
      "紅海・アデン湾・アフリカ大地溝帯が交わる広がる境界のホットスポット。大陸が引き裂かれる場であり、エチオピア高原やキリマンジャロ等の火山活動と結びつく。",
    source: "村瀬系統地理 第1講 p.19, 26, 28",
    coord: [41.0, 11.5],
  },
];

const builtRidges = RIDGES.map((r) => {
  const projected = r.coords.map((pt) => projection(pt)).filter(Boolean);
  const mid = projected[Math.floor(projected.length / 2)] ?? [0, 0];
  return {
    id: r.id,
    name: r.name,
    shortName: r.shortName,
    plates: r.plates,
    boundary: r.boundary,
    examPoint: r.examPoint,
    source: r.source,
    d: toPolylinePath(projected),
    labelPos: [round1(mid[0]), round1(mid[1])],
  };
});

const builtTrenches = TRENCHES.map((tr) => {
  const projected = tr.coords.map((pt) => projection(pt)).filter(Boolean);
  const mid = projected[Math.floor(projected.length / 2)] ?? [0, 0];
  return {
    id: tr.id,
    name: tr.name,
    shortName: tr.shortName,
    plates: tr.plates,
    boundary: tr.boundary,
    examPoint: tr.examPoint,
    source: tr.source,
    d: toPolylinePath(projected),
    labelPos: [round1(mid[0]), round1(mid[1])],
  };
});

const builtHotspots = HOTSPOTS.map((hs) => {
  const pt = projection(hs.coord) ?? [0, 0];
  return {
    id: hs.id,
    name: hs.name,
    shortName: hs.shortName,
    plate: hs.plate,
    examPoint: hs.examPoint,
    source: hs.source,
    pos: [round1(pt[0]), round1(pt[1])],
  };
});

const outPath = path.join(ROOT, "src/data/tectonics.json");
fs.writeFileSync(
  outPath,
  JSON.stringify(
    { ridges: builtRidges, trenches: builtTrenches, hotspots: builtHotspots },
    null,
    2
  )
);
console.log(
  `wrote src/data/tectonics.json (${builtRidges.length} ridges, ${builtTrenches.length} trenches, ${builtHotspots.length} hotspots)`
);