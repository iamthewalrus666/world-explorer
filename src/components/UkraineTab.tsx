import oblastsJa from "../data/oblasts_ja.json";
import { useEffect, useMemo, useState } from "react";
import regionsData from "../data/ukraine_regions.json";
import { useLang } from "../lib/i18n";

type Lang = "ua" | "en" | "ja";

interface UNode {
  id: number;
  name: string;
  depth: number;
  pop: number;
  count: number;
  children?: UNode[];
}
interface Prepared {
  root: UNode;
  leaves: { name: string; path: string; pop: number }[];
}
interface RawNode {
  name: string;
  value?: string | number;
  children?: RawNode[];
}
interface Region {
  id: string;
  name: string;
  ie: number;
  iu: number;
  d: string;
}
const REGIONS = regionsData as { w: number; h: number; regions: Region[] };

const LEVEL_COLORS = ["#2c3e50", "#3498db", "#e74c3c", "#f39c12", "#27ae60"];
const LEVEL_LABELS: Record<Lang, string[]> = {
 ja: ["国", "州", "地区", "自治体", "集落"],
  en: ["Country", "Region", "District", "Hromada", "Settlement"],
  ua: ["Країна", "Область", "Район", "Громада", "Нас. пункт"],
};

const T = {
 ja: {title:"ウクライナの集落",sub:"州・地区・自治体・集落を選択／人口：2001年国勢調査。集落名は原版のローマ字表記。",search:"集落名をローマ字で検索…",collapse:"すべて折りたたむ",loading:"読み込み中…",error:"データを読み込めませんでした。",pop:"人口（2001年）",count:"件数",found:"件",mapHint:"州を選ぶと集落を調べられます",back:"州の地図に戻る",fullTree:"🌳 すべての集落",toMap:"🗺️ 州の地図"},
  en: {
    title: "Populated places of Ukraine",
    sub: "Click a region → District → Hromada → Settlement · population, 2001 census",
    search: "Search a settlement…",
    collapse: "Collapse all",
    loading: "Loading…",
    error: "Could not load the data.",
    pop: "Population 2001",
    count: "Count",
    found: "found",
    mapHint: "Click a region to explore its settlements",
    back: "← Regions map",
    fullTree: "🌳 All settlements",
    toMap: "🗺️ Regions map",
  },
  ua: {
    title: "Населені пункти України",
    sub: "Натисни область → Район → Громада → Населений пункт · населення за переписом 2001",
    search: "Пошук населеного пункту…",
    collapse: "Згорнути все",
    loading: "Завантаження…",
    error: "Не вдалося завантажити дані.",
    pop: "Населення 2001",
    count: "К-сть",
    found: "знайдено",
    mapHint: "Натисни область, щоб переглянути її населені пункти",
    back: "← До карти областей",
    fullTree: "🌳 Усі населені пункти",
    toMap: "🗺️ Карта областей",
  },
};

function prepare(raw: RawNode): Prepared {
  let id = 0;
  const leaves: Prepared["leaves"] = [];
  function walk(n: RawNode, depth: number, anc: string[]): UNode {
    const node: UNode = { id: id++, name: n.name, depth, pop: 0, count: 0 };
    if (n.children && n.children.length) {
      const childAnc = depth === 0 ? [] : [...anc, n.name];
      node.children = n.children.map((c) => walk(c, depth + 1, childAnc));
      node.pop = node.children.reduce((s, c) => s + c.pop, 0);
      node.count = node.children.reduce((s, c) => s + c.count, 0);
    } else {
      node.pop = Number(n.value) || 0;
      node.count = 1;
      leaves.push({ name: n.name, path: anc.join(" › "), pop: node.pop });
    }
    return node;
  }
  return { root: walk(raw, 0, []), leaves };
}

const cache: Partial<Record<Lang, Prepared>> = {};

export function UkraineTab() {
  const { lang: gLang } = useLang();
  const lang: Lang = gLang === "ja" ? "ja" : gLang === "uk" ? "ua" : "en";
  const [data, setData] = useState<Prepared | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [regionId, setRegionId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [mode, setMode] = useState<"map" | "tree">("map");

  useEffect(() => {
    if (cache[lang]) {
      setData(cache[lang]!);
      setLoading(false);
      setError(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(false);
    setData(null);
    const file = lang === "ua" ? "ukraine_ua.json" : "ukraine_eng.json";
    fetch(import.meta.env.BASE_URL + file)
      .then((r) => r.json())
      .then((raw: RawNode) => {
        if (cancelled) return;
        const p = prepare(raw);
        cache[lang] = p;
        setData(p);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const t = T[lang];
  const fmt = (n: number) => n.toLocaleString(lang === "ja" ? "ja-JP" : lang === "ua" ? "uk-UA" : "en-US");
  const regionName = (r: Region) =>
    lang === "ja" ? ((oblastsJa as Record<string,{name:string}>)[r.id]?.name ?? r.name) : lang === "ua" && data ? data.root.children?.[r.iu]?.name ?? r.name : r.name;

  // the subtree to show: a selected region (drill-down), else the whole country
  const treeRoot = useMemo(() => {
    if (!data) return null;
    if (mode === "tree") return data.root;
    if (!regionId) return data.root;
    const r = REGIONS.regions.find((x) => x.id === regionId);
    if (!r) return data.root;
    const idx = lang === "ua" ? r.iu : r.ie;
    return data.root.children?.[idx] ?? data.root;
  }, [data, mode, regionId, lang]);

  // when the shown subtree changes, expand just its root
  useEffect(() => {
    if (treeRoot) setExpanded(new Set([treeRoot.id]));
  }, [treeRoot]);

  const rows = useMemo(() => {
    if (!treeRoot) return [];
    const out: UNode[] = [];
    const rec = (n: UNode) => {
      out.push(n);
      if (expanded.has(n.id) && n.children) n.children.forEach(rec);
    };
    rec(treeRoot);
    return out;
  }, [treeRoot, expanded]);

  const results = useMemo(() => {
    if (!data) return null;
    const q = query.trim().toLowerCase();
    if (q.length < 2) return null;
    return data.leaves.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 300);
  }, [data, query]);

  const toggle = (id: number) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const baseDepth = treeRoot?.depth ?? 0;
  const showMap = !results && mode === "map" && !regionId;
  const showTree = !results && (mode === "tree" || (mode === "map" && !!regionId));
  const hoverRegion = hoverId ? REGIONS.regions.find((r) => r.id === hoverId) : null;
  const collapseAll = () => data && treeRoot && setExpanded(new Set([treeRoot.id]));
  const legendItems = LEVEL_LABELS[lang]
    .map((l, i) => ({ l, i }))
    .filter((x) => x.i >= baseDepth);

  return (
    <div className="uk">
      <div className="uk__bar">
        <h2 className="uk__title">🇺🇦 {t.title}</h2>
      </div>
      <p className="uk__sub">{t.sub}</p>

      <div className="uk__controls">
        <input
          className="uk__search"
          type="search"
          placeholder={t.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {showMap && (
          <button type="button" className="btn" onClick={() => setMode("tree")}>
            {t.fullTree}
          </button>
        )}
        {!results && mode === "map" && regionId && (
          <button type="button" className="btn" onClick={() => setRegionId(null)}>
            {t.back}
          </button>
        )}
        {!results && mode === "tree" && (
          <>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMode("map");
                setRegionId(null);
              }}
            >
              {t.toMap}
            </button>
            <button type="button" className="btn" onClick={collapseAll}>
              {t.collapse}
            </button>
          </>
        )}
      </div>

      {loading && <p className="uk__msg">{t.loading}</p>}
      {error && <p className="uk__msg">{t.error}</p>}

      {/* search results (any view) */}
      {data && results && (
        <div className="uk__tree">
          <div className="uk__rescount">
            {results.length}
            {results.length >= 300 ? "+" : ""} {t.found}
          </div>
          {results.map((r, i) => (
            <div key={i} className="uk__row">
              <span className="uk__namewrap">
                <span className="uk__leaf" aria-hidden>
                  <i style={{ background: LEVEL_COLORS[4] }} />
                </span>
                <span className="uk__name">{r.name}</span>
                <span className="uk__path">{r.path}</span>
              </span>
              <span className="uk__pop">{r.pop ? fmt(r.pop) : "—"}</span>
              <span className="uk__cnt">—</span>
            </div>
          ))}
        </div>
      )}

      {/* regions map (entry) */}
      {showMap && (
        <div className="uk__map">
          <div className="uk__maphdr">{hoverRegion ? regionName(hoverRegion) : t.mapHint}</div>
          <svg
            className="uk__mapsvg"
            viewBox={`0 0 ${REGIONS.w} ${REGIONS.h}`}
            role="img"
            aria-label={lang === "ja" ? "ウクライナの州の地図" : lang === "ua" ? "Карта областей України" : "Map of Ukraine regions"}
          >
            {REGIONS.regions.map((r) => (
              <path
                key={r.id}
                d={r.d}
                className="uk__region"
                tabIndex={0}
                role="button"
                aria-label={regionName(r)}
                onClick={() => setRegionId(r.id)}
                onMouseEnter={() => setHoverId(r.id)}
                onMouseLeave={() => setHoverId(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setRegionId(r.id);
                  }
                }}
              >
                <title>{regionName(r)}</title>
              </path>
            ))}
          </svg>
        </div>
      )}

      {/* drilled-in region tree */}
      {data && showTree && treeRoot && (
        <>
          <div className="uk__legend">
            {legendItems.map((x) => (
              <span key={x.i} className="uk__leg">
                <span className="uk__dot" style={{ background: LEVEL_COLORS[x.i] }} />
                {x.l}
              </span>
            ))}
          </div>
          <div className="uk__tree">
            <div className="uk__cols">
              <span className="uk__namewrap" />
              <span className="uk__pop uk__colh">{t.pop}</span>
              <span className="uk__cnt uk__colh">{t.count}</span>
            </div>
            {rows.map((n) => {
              const hasCh = !!n.children;
              const isExp = expanded.has(n.id);
              const color = LEVEL_COLORS[Math.min(n.depth, 4)];
              return (
                <div key={n.id} className="uk__row">
                  <span
                    className="uk__namewrap"
                    style={{ paddingLeft: (n.depth - baseDepth) * 18 }}
                  >
                    {hasCh ? (
                      <button
                        type="button"
                        className="uk__toggle"
                        style={{ color, borderColor: color }}
                        onClick={() => toggle(n.id)}
                        aria-label={lang === "ja" ? (isExp ? "折りたたむ" : "展開") : lang === "ua" ? (isExp ? "Згорнути" : "Розгорнути") : (isExp ? "collapse" : "expand")}
                      >
                        {isExp ? "−" : "+"}
                      </button>
                    ) : (
                      <span className="uk__leaf" aria-hidden>
                        <i style={{ background: color }} />
                      </span>
                    )}
                    <span className="uk__name" style={{ color, fontWeight: hasCh ? 600 : 400 }}>
                      {n.name}
                    </span>
                  </span>
                  <span className="uk__pop">{n.pop ? fmt(n.pop) : "—"}</span>
                  <span className="uk__cnt">{hasCh ? fmt(n.count) : "—"}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
