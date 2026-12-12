import evidenceRaw from "../data/study/evidence.json";
import evidenceL04Raw from "../data/study/evidence_lecture04.json";
import searchIndexRaw from "../data/study/search-index.json";
import lecture01TopicsRaw from "../data/study/topics/lecture01_landforms.json";
import lecture02TopicsRaw from "../data/study/topics/lecture02_climate_water.json";
import lecture03TopicsRaw from "../data/study/topics/lecture03_environment.json";
import lecture04TopicsRaw from "../data/study/topics/lecture04_agriculture.json";
import type { GeoCategory, GeoStudyCard, StatEvidence, StudySearchEntry } from "../types";

export const EVIDENCE_MAP: Record<string, StatEvidence> = {
  ...(evidenceRaw as Record<string, StatEvidence>),
  ...(evidenceL04Raw as Record<string, StatEvidence>),
};

const lecture01Cards: GeoStudyCard[] = (lecture01TopicsRaw as GeoStudyCard[]).map((c) => ({
  ...c,
  lecture: c.lecture ?? "第1講 地形",
}));

const lecture02Cards: GeoStudyCard[] = (lecture02TopicsRaw as GeoStudyCard[]).map((c) => ({
  ...c,
  lecture: c.lecture ?? "第2講 気候・陸水と海洋",
}));

const lecture03Cards: GeoStudyCard[] = (lecture03TopicsRaw as GeoStudyCard[]).map((c) => ({
  ...c,
  lecture: c.lecture ?? "第3講 環境問題",
}));

const lecture04Cards: GeoStudyCard[] = (lecture04TopicsRaw as GeoStudyCard[]).map((c) => ({
  ...c,
  lecture: c.lecture ?? "第4講 農林水産業",
}));

export const TOPIC_STUDY_CARDS: GeoStudyCard[] = [
  ...lecture01Cards,
  ...lecture02Cards,
  ...lecture03Cards,
  ...lecture04Cards,
].sort((a, b) => a.priority - b.priority);

export const TOPIC_LECTURES: string[] = Array.from(
  new Set(TOPIC_STUDY_CARDS.map((c) => c.lecture).filter((v): v is string => Boolean(v)))
);

const baseSearchIndex = searchIndexRaw as StudySearchEntry[];
const topicSearchEntries: StudySearchEntry[] = TOPIC_STUDY_CARDS.map((card) => ({
  iso2: card.iso2,
  cardId: card.id,
  title: card.title,
  regionScope: card.regionScope,
  keywords: [
    ...(card.terms?.map((t) => t.term) ?? []),
    ...(card.lecture ? [card.lecture] : []),
    card.knowledgeRef,
  ],
}));

export const STUDY_SEARCH_INDEX: StudySearchEntry[] = [
  ...baseSearchIndex,
  ...topicSearchEntries,
];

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
  let countryCards: GeoStudyCard[] = [];

  if (loader) {
    const mod = await loader();
    countryCards = [...mod.default];
  }

  // 当該国が代表例（relatedIsos）に含まれる系統地理テーマカードを自動結合
  const relatedTopics = TOPIC_STUDY_CARDS.filter(
    (card) => card.iso2 === code || (card.relatedIsos ?? []).includes(code)
  );

  const merged = [...countryCards, ...relatedTopics].sort(
    (a, b) => a.priority - b.priority
  );
  cache.set(code, merged);
  return merged;
}