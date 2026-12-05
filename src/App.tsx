import { useEffect, useMemo, useState } from "react";
import rawData from "./data/countries.json";
import type { Continent, Country, Tab } from "./types";
import { CONTINENT_ORDER } from "./lib/continents";
import {
  LangContext,
  continentLabel,
  displayCapital,
  displayName,
  translate,
  type Lang,
} from "./lib/i18n";
import { Sidebar, type ContinentFilter } from "./components/Sidebar";
import { CountryCard } from "./components/CountryCard";
import { CountryDetail } from "./components/CountryDetail";
import { WorldMap } from "./components/WorldMap";
import { Quiz } from "./components/Quiz";
import { UkraineTab } from "./components/UkraineTab";
import { RecordsTab } from "./components/RecordsTab"; // CHANGED
import { AboutTab } from "./components/AboutTab";
import { STUDY_SEARCH_INDEX } from "./lib/study";

const COUNTRIES = rawData as unknown as Country[];

const slug = (s: string) => s.toLowerCase().replace(/\s+/g, "-");
const continentBySlug = (s: string): Continent | null =>
  CONTINENT_ORDER.find((c) => slug(c) === s) ?? null;

interface HashState {
  tab: Tab;
  continent: ContinentFilter;
  iso: string | null;
}

function parseHash(): HashState {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [tab, a, b] = h.split("/");
  if (tab === "quiz") return { tab: "quiz", continent: "All", iso: null };
  if (tab === "ukraine") return { tab: "ukraine", continent: "All", iso: null };
  if (tab === "about") return { tab: "about", continent: "All", iso: null };
  if (tab === "map") return { tab: "map", continent: "All", iso: a ? a.toUpperCase() : null };
  if (tab === "explore") {
    const continent = a ? continentBySlug(a) ?? "All" : "All";
    return { tab: "explore", continent, iso: b ? b.toUpperCase() : null };
  }
  return { tab: "map", continent: "All", iso: null }; // default landing
}

function writeHash(s: HashState) {
  let h = `#/${s.tab}`;
  if (s.tab === "map") {
    if (s.iso) h += `/${s.iso}`;
  } else if (s.tab === "explore") {
    h += `/${slug(s.continent)}`;
    if (s.iso) h += `/${s.iso}`;
  }
  if (window.location.hash !== h) {
    history.replaceState(null, "", h);
  }
}

export default function App() {
  const initial = parseHash();
  const [tab, setTab] = useState<Tab>(initial.tab);
  const [continent, setContinent] = useState<ContinentFilter>(initial.continent);
  const [selectedIso, setSelectedIso] = useState<string | null>(initial.iso);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false); // CHANGED: for dropdown
  const [focusCardId, setFocusCardId] = useState<string | null>(null); // Phase 2: search jump target
  const lang: Lang = "ja"; // 日本語専用

  useEffect(() => {
    document.documentElement.lang = "ja";
  }, []);

  const t = (k: Parameters<typeof translate>[1], p?: Record<string, string | number>) =>
    translate(lang, k, p);

  const counts = useMemo(() => {
    const c = {} as Record<Continent, number>;
    for (const name of CONTINENT_ORDER) c[name] = 0;
    for (const country of COUNTRIES) c[country.continent]++;
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      const inScope = continent === "All" || c.continent === continent;
      if (!inScope) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        displayName("ja", c).toLowerCase().includes(q) || displayCapital("ja", c).toLowerCase().includes(q)
      );
    });
  }, [continent, query, lang]);

  const selected = useMemo(
    () => COUNTRIES.find((c) => c.iso2 === selectedIso) ?? null,
    [selectedIso]
  );

  // CHANGED: global search suggestions (map tab dropdown, all continents)
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        displayName("ja", c).toLowerCase().includes(q) || displayCapital("ja", c).toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query, lang]);

  // Phase 2: study-card search suggestions (用語からカードへジャンプ)
  const studySuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return STUDY_SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.regionScope.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
    ).slice(0, 5);
  }, [query]);

  const byIso = useMemo(() => new Map(COUNTRIES.map((c) => [c.iso2, c])), []);
  const neighbors = useMemo(
    () => (selected?.neighbors ?? []).map((iso) => byIso.get(iso)).filter(Boolean) as Country[],
    [selected, byIso]
  );

  useEffect(() => {
    writeHash({ tab, continent, iso: selectedIso });
  }, [tab, continent, selectedIso]);

  useEffect(() => {
    const onHash = () => {
      const s = parseHash();
      setTab(s.tab);
      setContinent(s.continent);
      setSelectedIso(s.iso);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang: () => {} }}>
      <div className="app">
        <header className="topbar">
          {/* CHANGED: brand click → home/map */}
          <button
            type="button"
            className="brand"
            onClick={() => { setTab("map"); setSelectedIso(null); setFocusCardId(null); }}
            aria-label={t("a11y.home")}
          >
            <span className="brand__globe" aria-hidden>🌍</span>
            <span className="brand__name">World Explorer</span>
          </button>

          <nav className="tabs" aria-label={t("a11y.sections")}>
            <button
              className={`tab${tab === "map" ? " tab--active" : ""}`}
              onClick={() => setTab("map")}
              type="button"
            >
              {t("tab.map")}
            </button>
            <button
              className={`tab${tab === "explore" ? " tab--active" : ""}`}
              onClick={() => setTab("explore")}
              type="button"
            >
              {t("tab.explore")}
            </button>
            <button
              className={`tab${tab === "quiz" ? " tab--active" : ""}`}
              onClick={() => setTab("quiz")}
              type="button"
            >
              {t("tab.quiz")}
            </button>
            <button
              className={`tab${tab === "ukraine" ? " tab--active" : ""}`}
              onClick={() => setTab("ukraine")}
              type="button"
            >
              🇺🇦 {t("tab.ukraine")}
            </button>
            <button
              className={`tab${tab === "about" ? " tab--active" : ""}`}
              onClick={() => setTab("about")}
              type="button"
            >
              {t("tab.about")}
            </button>
          </nav>

          {/* CHANGED: search is global — visible on map + explore tabs */}
          {(tab === "map" || tab === "explore") && (
            <div className="search">
              <span className="search__icon" aria-hidden>🔎</span>
              <input
                className="search__input"
                type="search"
                placeholder={t("search.placeholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t("search.placeholder")}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
              />
              {query && (
                <button
                  type="button"
                  className="search__clear"
                  onClick={() => setQuery("")}
                  aria-label={t("a11y.clear")}
                >
                  ✕
                </button>
              )}
              {/* CHANGED: dropdown suggestions for map tab */}
              {tab === "map" && searchFocused && (suggestions.length > 0 || studySuggestions.length > 0) && (
                <div className="search__dropdown">
                  {suggestions.map((c) => (
                    <button
                      key={c.iso2}
                      type="button"
                      className="search__suggestion"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setSelectedIso(c.iso2);
                        setFocusCardId(null);
                        setQuery("");
                        setSearchFocused(false);
                      }}
                    >
                      <span className={`fi fi-${c.iso2.toLowerCase()} search__suggestion-flag`} />
                      <span>{displayName(lang, c)}</span>
                      <span className="search__suggestion-cap">{displayCapital(lang, c)}</span>
                    </button>
                  ))}
                  {studySuggestions.map((item) => (
                    <button
                      key={`study-${item.cardId}`}
                      type="button"
                      className="search__suggestion"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setSelectedIso(item.iso2);
                        setFocusCardId(item.cardId);
                        setQuery("");
                        setSearchFocused(false);
                      }}
                    >
                      <span aria-hidden>📘</span>
                      <span>{item.title}</span>
                      <span className="search__suggestion-cap">{item.regionScope}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

        </header>

        {tab === "map" && (
          <div className={`maplayout${selected ? " maplayout--detail-open" : ""}`}>
            {/* CHANGED: mobile backdrop closes panel on tap */}
            {selected && <div className="detail-backdrop" onClick={() => { setSelectedIso(null); setFocusCardId(null); }} aria-hidden />}
            <WorldMap
              countries={COUNTRIES}
              selectedIso={selectedIso}
              onSelect={(iso) => { setSelectedIso(iso); setFocusCardId(null); }}
              showNeighbors
            />
            <CountryDetail
              country={selected}
              onClose={() => { setSelectedIso(null); setFocusCardId(null); }}
              neighbors={neighbors}
              focusCardId={focusCardId}
              onSelectNeighbor={(iso) => { setSelectedIso(iso); setFocusCardId(null); }}
            />
          </div>
        )}

        {tab === "explore" && (
          <div className={`layout${selected ? " layout--detail-open" : ""}`}>
            {/* CHANGED: mobile backdrop */}
            {selected && <div className="detail-backdrop" onClick={() => { setSelectedIso(null); setFocusCardId(null); }} aria-hidden />}
            <Sidebar
              counts={counts}
              total={COUNTRIES.length}
              selected={continent}
              onSelect={(c) => {
                setContinent(c);
                setSelectedIso(null);
              }}
            />

            <main className="main">
              <div className="main__head">
                <h1 className="main__title">
                  {continent === "All" ? t("main.all") : continentLabel(lang, continent)}
                </h1>
                <span className="main__count">
                  {filtered.length} {t("unit.countries")}
                </span>
              </div>

              {filtered.length === 0 ? (
                <p className="empty">
                  {t("empty.noMatch")} “{query}”.
                </p>
              ) : (
                <div className="grid">
                  {filtered.map((c) => (
                    <CountryCard
                      key={c.iso2}
                      country={c}
                      selected={c.iso2 === selectedIso}
                      onSelect={(x) => { setSelectedIso(x.iso2); setFocusCardId(null); }}
                    />
                  ))}
                </div>
              )}

              {/* CHANGED: World Records section below country grid */}
              <div className="explore-records">
                <RecordsTab countries={COUNTRIES} />
              </div>
            </main>

            <CountryDetail
              country={selected}
              onClose={() => { setSelectedIso(null); setFocusCardId(null); }}
              onLocate={() => setTab("map")}
              neighbors={neighbors}
              focusCardId={focusCardId}
              onSelectNeighbor={(iso) => { setSelectedIso(iso); setFocusCardId(null); }}
            />
          </div>
        )}

        {tab === "quiz" && (
          <div className="quiz-wrap">
            <Quiz key={lang} countries={COUNTRIES} />
          </div>
        )}

        {tab === "ukraine" && (
          <div className="uk-wrap">
            <UkraineTab />
          </div>
        )}

        {tab === "about" && (
          <div className="about-wrap">
            <AboutTab />
          </div>
        )}

        {/* CHANGED: fixed author footer */}
        <footer className="app-footer">
          <span className="app-footer__name">Vasyl Krupka</span>
          <span className="app-footer__sep" aria-hidden>·</span>
          <span className="app-footer__role">Senior Fullstack Engineer</span>
          <span className="app-footer__sep" aria-hidden>·</span>
          <span>Ukraine 🇺🇦</span>
          <span className="app-footer__sep" aria-hidden>·</span>
          <a
            href="https://www.linkedin.com/in/vasyl-krupka/"
            target="_blank"
            rel="noopener noreferrer"
            className="app-footer__link"
          >
            LinkedIn ↗
          </a>
        </footer>
      </div>

    </LangContext.Provider>
  );
}
