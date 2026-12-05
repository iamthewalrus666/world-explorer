#!/usr/bin/env node
/**
 * build_climate_raster.mjs
 * Beck et al. (2023) の 0.1° ケッペン気候区分 GeoTIFF (1991–2020) を、
 * worldmap.json と同一の geoEqualEarth 投影で変換し、以下を生成する：
 *   1. public/climate_koppen.png  （表示用ラスター画像・透過PNG）
 *   2. src/data/climate_grid.json （タップ判定用の軽量グリッド 400x200・Base64）
 *
 * 事前準備：
 *   data-source/koppen_geiger_0p1.tif を配置して実行する。
 *   出典: Beck et al. (2023), Scientific Data (CC BY 4.0)
 *   https://doi.org/10.6084/m9.figshare.21789074
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoEqualEarth } from "d3-geo";
import { fromFile } from "geotiff";
import { PNG } from "pngjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const TIF_PATH = path.join(ROOT, "data-source/koppen_geiger_0p1.tif");
const WORLDMAP_PATH = path.join(ROOT, "src/data/worldmap.json");
const OUT_PNG = path.join(ROOT, "public/climate_koppen.png");
const OUT_GRID = path.join(ROOT, "src/data/climate_grid.json");

if (!fs.existsSync(TIF_PATH)) {
  console.error(`エラー: ${TIF_PATH} が見つかりません。`);
  console.error("Figshare (https://doi.org/10.6084/m9.figshare.21789074) から koppen_geiger_tif.zip を取得し、");
  console.error("1991_2020/koppen_geiger_0p1.tif を data-source/koppen_geiger_0p1.tif に配置してください。");
  process.exit(1);
}

// Beck et al. (2023) 原コード (1..30) -> 共テ13区分コード (1..13, 0=海/欠損)
const BECK_TO_13 = new Uint8Array(31);
BECK_TO_13[1] = 1; // Af
BECK_TO_13[2] = 2; // Am
BECK_TO_13[3] = 3; // Aw
BECK_TO_13[4] = 4; // BWh -> BW
BECK_TO_13[5] = 4; // BWk -> BW
BECK_TO_13[6] = 5; // BSh -> BS
BECK_TO_13[7] = 5; // BSk -> BS
BECK_TO_13[8] = 6; // Csa -> Cs
BECK_TO_13[9] = 6; // Csb -> Cs
BECK_TO_13[10] = 6; // Csc -> Cs
BECK_TO_13[11] = 7; // Cwa -> Cw
BECK_TO_13[12] = 7; // Cwb -> Cw
BECK_TO_13[13] = 7; // Cwc -> Cw
BECK_TO_13[14] = 8; // Cfa
BECK_TO_13[15] = 9; // Cfb
BECK_TO_13[16] = 9; // Cfc -> Cfb
// Dsa..Dsd (17..20) は共テ13区分では Df 系へ統合
BECK_TO_13[17] = 10;
BECK_TO_13[18] = 10;
BECK_TO_13[19] = 10;
BECK_TO_13[20] = 10;
BECK_TO_13[21] = 11; // Dwa -> Dw
BECK_TO_13[22] = 11; // Dwb -> Dw
BECK_TO_13[23] = 11; // Dwc -> Dw
BECK_TO_13[24] = 11; // Dwd -> Dw
BECK_TO_13[25] = 10; // Dfa -> Df
BECK_TO_13[26] = 10; // Dfb -> Df
BECK_TO_13[27] = 10; // Dfc -> Df
BECK_TO_13[28] = 10; // Dfd -> Df
BECK_TO_13[29] = 12; // ET
BECK_TO_13[30] = 13; // EF

// 13区分のRGBAカラー（0は完全透過）
const PALETTE = [
  [0, 0, 0, 0],         // 0: 海/欠損
  [21, 128, 61, 215],   // 1: Af  #15803d
  [34, 197, 94, 215],   // 2: Am  #22c55e
  [132, 204, 22, 215],  // 3: Aw  #84cc16
  [245, 158, 11, 215],  // 4: BW  #f59e0b
  [253, 224, 71, 215],  // 5: BS  #fde047
  [249, 115, 22, 215],  // 6: Cs  #f97316
  [20, 184, 166, 215],  // 7: Cw  #14b8a6
  [56, 189, 248, 215],  // 8: Cfa #38bdf8
  [37, 99, 235, 215],   // 9: Cfb #2563eb
  [99, 102, 241, 215],  // 10: Df #6366f1
  [147, 51, 234, 215],  // 11: Dw #9333ea
  [148, 163, 184, 215], // 12: ET #94a3b8
  [226, 232, 240, 215], // 13: EF #e2e8f0
];

async function main() {
  const worldmap = JSON.parse(fs.readFileSync(WORLDMAP_PATH, "utf8"));
  const mapW = worldmap.w;
  const mapH = worldmap.h;

  // worldmap.json と完全同一の投影
  const projection = geoEqualEarth().fitExtent(
    [
      [0, 0],
      [mapW, mapH],
    ],
    { type: "Sphere" }
  );

  // GeoTIFF 読み込み
  const tiff = await fromFile(TIF_PATH);
  const image = await tiff.getImage();
  const srcW = image.getWidth();
  const srcH = image.getHeight();
  const [originX, originY] = image.getOrigin();
  const [resX, resY] = image.getResolution(); // resY は通常負値 (-0.1)
  const rasters = await image.readRasters({ interleave: true });

  function sampleCode(mapX, mapY) {
    const lonLat = projection.invert([mapX, mapY]);
    if (!lonLat) return 0;
    const [lon, lat] = lonLat;
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return 0;
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return 0;

    // 逆写像が球面外に折り返すピクセルを除外
    const reProj = projection([lon, lat]);
    if (!reProj) return 0;
    if (Math.hypot(reProj[0] - mapX, reProj[1] - mapY) > 1.5) return 0;

    const col = Math.floor((lon - originX) / resX);
    const row = Math.floor((lat - originY) / resY);
    if (col < 0 || col >= srcW || row < 0 || row >= srcH) return 0;

    const raw = rasters[row * srcW + col];
    return raw >= 1 && raw <= 30 ? BECK_TO_13[raw] : 0;
  }

  // 1. 表示用 PNG 生成（2倍解像度）
  const pngW = Math.round(mapW * 2);
  const pngH = Math.round(mapH * 2);
  const png = new PNG({ width: pngW, height: pngH });

  for (let py = 0; py < pngH; py++) {
    const mapY = (py + 0.5) / 2;
    for (let px = 0; px < pngW; px++) {
      const mapX = (px + 0.5) / 2;
      const code = sampleCode(mapX, mapY);
      const [r, g, b, a] = PALETTE[code];
      const idx = (py * pngW + px) * 4;
      png.data[idx] = r;
      png.data[idx + 1] = g;
      png.data[idx + 2] = b;
      png.data[idx + 3] = a;
    }
  }

  fs.mkdirSync(path.dirname(OUT_PNG), { recursive: true });
  await new Promise((resolve, reject) => {
    png
      .pack()
      .pipe(fs.createWriteStream(OUT_PNG))
      .on("finish", resolve)
      .on("error", reject);
  });

  // 2. タップ判定用軽量グリッド生成（400x200）
  const gridW = 400;
  const gridH = 200;
  const grid = new Uint8Array(gridW * gridH);

  for (let gy = 0; gy < gridH; gy++) {
    const mapY = ((gy + 0.5) / gridH) * mapH;
    for (let gx = 0; gx < gridW; gx++) {
      const mapX = ((gx + 0.5) / gridW) * mapW;
      grid[gy * gridW + gx] = sampleCode(mapX, mapY);
    }
  }

  const gridJson = {
    w: gridW,
    h: gridH,
    mapW,
    mapH,
    source: "Beck et al. (2023) Köppen-Geiger 1991–2020 (0.1°, CC BY 4.0)",
    dataBase64: Buffer.from(grid).toString("base64"),
  };

  fs.writeFileSync(OUT_GRID, JSON.stringify(gridJson));
  console.log(
    `wrote ${path.relative(ROOT, OUT_PNG)} (${pngW}x${pngH}) and ${path.relative(ROOT, OUT_GRID)} (${gridW}x${gridH})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});