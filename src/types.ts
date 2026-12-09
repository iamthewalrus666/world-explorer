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
  factsUk: string[];
  // national symbols
  animal: string | null;
  plant: string | null;
  dish: string | null;
  animalUk: string | null;
  plantUk: string | null;
  dishUk: string | null;
  neighbors: string[]; // ISO-2 codes of land-bordering countries
}

export type Continent =
  | "Africa"
  | "Asia"
  | "Europe"
  | "North America"
  | "South America"
  | "Oceania";

export type Tab = "map" | "explore" | "quiz" | "ukraine" | "about";

export type GeoCategory =
  | "nature-climate"
  | "agriculture"
  | "resource-energy"
  | "industry-trade"
  | "population-city"
  | "culture-env";

export interface StatEvidence {
  id: string;
  sourceTitle: string;
  indicator: string;
  year: string;
  valueText: string;
  scopeNote?: string;
  isHistorical?: boolean;
}

export interface GeoStudyCard {
  id: string;
  iso2: string;
  category: GeoCategory;
  regionScope: string;
  title: string;
  summary: string;
  mechanism: string;
  examTip: string;
  caution?: string;
  evidenceIds: string[];
  terms?: { term: string; desc: string }[];
  knowledgeRef: string;
  priority: number;
  isTopicCard?: boolean;
  relatedIsos?: string[];
  lecture?: string;
}

export interface StudySearchEntry {
  iso2: string;
  cardId: string;
  title: string;
  regionScope: string;
  keywords: string[];
}