import evidenceRaw from "../data/study/evidence.json";
import searchIndexRaw from "../data/study/search-index.json";
import type { GeoCategory, GeoStudyCard, StatEvidence, StudySearchEntry } from "../types";

export const EVIDENCE_MAP = evidenceRaw as Record<string, StatEvidence>;
export const STUDY_SEARCH_INDEX = searchIndexRaw as StudySearchEntry[];

export const GEO_CATEGORIES: { id: GeoCategory; label: string; emoji: string }[] = [
  { id: "nature-climate", label: "地形・気候", emoji: "⛰️" },
  { id: "agriculture", label: "農林水産", emoji: "🌾" },
  { id: "resource-energy", label: "資源・電力", emoji: "⚡" },
  { id: "industry-trade", label: "工業・貿易", emoji: "🏭" },
  { id: "population-city", label: "人口・都市", emoji: "🏙️" },
  { id: "culture-env", label: "民族・環境", emoji: "🌍" },
];

const CATEGORY_BY_ID = new Map(GEO_CATEGORIES.map((c) => [c.id, c]));

export function categoryMeta(id: GeoCategory) {
  return CATEGORY_BY_ID.get(id) ?? GEO_CATEGORIES[0];
}

// 国別JSONを動的ロード対象として登録
const countryLoaders = import.meta.glob<{ default: GeoStudyCard[] }>(
  "../data/study/countries/*.json"
);

const cache = new Map<string, GeoStudyCard[]>();

export async function loadCountryStudyCards(iso2: string): Promise<GeoStudyCard[]> {
  const code = iso2.toUpperCase();
  if (cache.has(code)) return cache.get(code)!;

  const path = `../data/study/countries/${code}.json`;
  const loader = countryLoaders[path];
  if (!loader) {
    cache.set(code, []);
    return [];
  }

  const mod = await loader();
  const sorted = [...mod.default].sort((a, b) => a.priority - b.priority);
  cache.set(code, sorted);
  return sorted;
}