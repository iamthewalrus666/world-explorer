export interface Country {
  iso2: string;
  iso3: string;
  name: string;
  nameUk: string;
  flag: string; // emoji fallback
  continent: Continent;
  subregion: string;
  capital: string;
  capitalUk: string;
  callingCode: number | null;
  // people
  population: number;
  populationWorldShare: number | null; // fraction (0..1)
  density: number | null;
  fertilityRate: number | null;
  medianAge: number | null;
  urbanPop: number | null; // fraction
  birthsPerDay: number | null;
  // economy
  gdpNominal: number | null; // USD
  gdpPerCapita: number | null; // USD
  gdpWorldShare: number | null; // fraction
  // land
  landAreaKm2: number | null;
  totalAreaKm2: number | null;
  areaWorldShare: number | null; // fraction
  // extras
  peaceIndex: number | null; // GPI 2024, lower = safer
  // content
  knownFor: string[];
  factsUk: string[]; // CHANGED: Phase 3 — Ukrainian "Known for" facts
  // national symbols // CHANGED
  animal: string | null; // CHANGED
  plant: string | null; // CHANGED
  dish: string | null; // CHANGED
  animalUk: string | null; // CHANGED
  plantUk: string | null; // CHANGED
  dishUk: string | null; // CHANGED
  neighbors: string[]; // ISO-2 codes of land-bordering countries
}

export type Continent =
  | "Africa"
  | "Asia"
  | "Europe"
  | "North America"
  | "South America"
  | "Oceania";

export type Tab = "map" | "explore" | "quiz" | "ukraine" | "about"; // CHANGED

// ── 共テ地理 学習カード（Phase 2 で使用） ──────────────────────────────
export type GeoCategory =
  | "nature-climate"   // 地形・気候
  | "agriculture"      // 農林水産業
  | "resource-energy"  // 資源・エネルギー
  | "industry-trade"   // 工業・貿易
  | "population-city"  // 人口・都市
  | "culture-env";     // 民族・言語・環境

export interface StatEvidence {
  id: string;                 // 例: "stat2026-4-3-soybean-BR"
  sourceTitle: string;        // 例: "総務省統計局『世界の統計2026』表4-3（本文p.82）"
  indicator: string;          // 例: "大豆生産量"
  year: string;               // 例: "2023年"（刊行年2026年と混同させない）
  valueText: string;          // 例: "1億5,214万t（世界計の約41.0%）"
  scopeNote?: string;         // 例: "世界計は推計値／本表掲載上位15か国中1位"
  isHistorical?: boolean;     // 2014〜2016年等の過去年次データの場合 true
}

export interface GeoStudyCard {
  id: string;                 // 例: "BR-soybean-cerrado"
  iso2: string;               // 例: "BR"
  category: GeoCategory;
  regionScope: string;        // 適用範囲（例: "内陸部のセラード（熱帯草原）" ※国全体に一般化しない）
  title: string;              // 15〜25字の要点（例: "熱帯草原の土壌改良と大豆の世界的生産"）
  summary: string;            // 1〜2文の結論
  mechanism: string;          // 村瀬系統地理ベースの「なぜそうなるか」（独自文）
  examTip: string;            // 共テ資料読取りの着眼点（例: "生産量シェアと輸出額シェアを区別"）
  caution?: string;           // 間違えやすい点・例外注記
  evidenceIds: string[];      // StatEvidence.id の配列（0個以上）
  terms?: { term: string; desc: string }[]; // 展開式の用語解説（例: セラード、企業的穀物農業）
  knowledgeRef: string;       // 村瀬系統地理の参照講・印刷ページ（例: "第4講 農林水産業 p.168"）
  priority: number;           // 初期表示「要点3〜5枚」の優先順
}

export interface StudySearchEntry {
  iso2: string;
  cardId: string;
  title: string;
  regionScope: string;
  keywords: string[];
}
