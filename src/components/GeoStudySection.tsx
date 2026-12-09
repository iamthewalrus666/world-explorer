import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoCategory, GeoStudyCard } from "../types";
import {
  categoryMeta,
  EVIDENCE_MAP,
  GEO_CATEGORIES,
  loadCountryStudyCards,
  TOPIC_LECTURES,
} from "../lib/study";

export function GeoStudySection({
  iso2,
  focusCardId,
  staticCards,
  titleOverride,
}: {
  iso2: string;
  focusCardId?: string | null;
  staticCards?: GeoStudyCard[];
  titleOverride?: string;
}) {
  const [cards, setCards] = useState<GeoStudyCard[]>(staticCards ?? []);
  const [loading, setLoading] = useState(!staticCards);
  const [activeCat, setActiveCat] = useState<GeoCategory | "top" | "all">(
    staticCards ? "all" : "top"
  );
  const [selectedLecture, setSelectedLecture] = useState<string>("all");
  const [openExtra, setOpenExtra] = useState<Record<string, boolean>>({});
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (staticCards) {
      setCards(staticCards);
      setLoading(false);
      setActiveCat("all");
      setSelectedLecture("all");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setActiveCat(focusCardId ? "all" : "top");
    loadCountryStudyCards(iso2).then((loaded) => {
      if (cancelled) return;
      setCards(loaded);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [iso2, focusCardId, staticCards]);

  useEffect(() => {
    if (!focusCardId || loading) return;
    setOpenExtra((prev) => ({ ...prev, [focusCardId]: true }));
    const el = cardRefs.current[focusCardId];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [focusCardId, loading, cards]);

  const availableCats = useMemo(() => {
    const set = new Set(cards.map((c) => c.category));
    return GEO_CATEGORIES.filter((c) => set.has(c.id));
  }, [cards]);

  const visibleCards = useMemo(() => {
    if (staticCards) {
      if (selectedLecture === "all") return cards;
      return cards.filter((c) => c.lecture === selectedLecture);
    }
    if (activeCat === "top") return cards.slice(0, 5);
    if (activeCat === "all") return cards;
    return cards.filter((c) => c.category === activeCat);
  }, [cards, activeCat, staticCards, selectedLecture]);

  const headingTitle = titleOverride ?? `📘 共テ地理の要点（${cards.length}）`;

  if (loading) {
    return (
      <section className="detail__section">
        <h3 className="detail__section-title">📘 共テ地理の要点</h3>
        <p className="detail__none">読み込み中…</p>
      </section>
    );
  }

  if (cards.length === 0) return null;

  return (
    <section className="detail__section geo-study">
      <h3 className="detail__section-title">{headingTitle}</h3>

      {staticCards && TOPIC_LECTURES.length > 1 && (
        <div className="geo-study__tabs" role="tablist" aria-label="講フィルター">
          <button
            type="button"
            className={`geo-study__tab${selectedLecture === "all" ? " geo-study__tab--on" : ""}`}
            onClick={() => setSelectedLecture("all")}
          >
            すべて（{cards.length}）
          </button>
          {TOPIC_LECTURES.map((lec) => {
            const count = cards.filter((c) => c.lecture === lec).length;
            return (
              <button
                key={lec}
                type="button"
                className={`geo-study__tab${selectedLecture === lec ? " geo-study__tab--on" : ""}`}
                onClick={() => setSelectedLecture(lec)}
              >
                📖 {lec}（{count}）
              </button>
            );
          })}
        </div>
      )}

      {!staticCards && cards.length > 1 && (
        <div className="geo-study__tabs" role="tablist" aria-label="分野フィルター">
          <button
            type="button"
            className={`geo-study__tab${activeCat === "top" ? " geo-study__tab--on" : ""}`}
            onClick={() => setActiveCat("top")}
          >
            要点
          </button>
          <button
            type="button"
            className={`geo-study__tab${activeCat === "all" ? " geo-study__tab--on" : ""}`}
            onClick={() => setActiveCat("all")}
          >
            すべて
          </button>
          {availableCats.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`geo-study__tab${activeCat === cat.id ? " geo-study__tab--on" : ""}`}
              onClick={() => setActiveCat(cat.id)}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>
      )}

      <div className="geo-study__list">
        {visibleCards.map((card) => {
          const cat = categoryMeta(card.category);
          const isFocused = card.id === focusCardId;
          const isOpen = !!openExtra[card.id];
          const evidences = card.evidenceIds
            .map((id) => EVIDENCE_MAP[id])
            .filter(Boolean);

          return (
            <article
              key={card.id}
              ref={(el) => {
                cardRefs.current[card.id] = el;
              }}
              className={`study-card${isFocused ? " study-card--focus" : ""}`}
            >
              <div className="study-card__meta">
                <span className="study-card__badge">
                  {cat.emoji} {cat.label}
                </span>
                {card.isTopicCard && (
                  <span className="study-card__badge study-card__badge--topic">
                    {card.lecture ? `📖 ${card.lecture}` : "🌐 系統地理テーマ"}
                  </span>
                )}
                <span className="study-card__scope">📍 {card.regionScope}</span>
              </div>

              <h4 className="study-card__title">{card.title}</h4>
              <p className="study-card__summary">{card.summary}</p>

              <div className="study-card__block">
                <span className="study-card__label">なぜそうなるか</span>
                <p>{card.mechanism}</p>
              </div>

              {evidences.length > 0 && (
                <div className="study-card__evidence">
                  <span className="study-card__label">📊 統計根拠</span>
                  {evidences.map((ev) => (
                    <div key={ev.id} className="study-card__ev-row">
                      <strong>
                        {ev.indicator}（{ev.year}）
                      </strong>
                      ：{ev.valueText}
                      {ev.scopeNote && <span className="study-card__note"> ※{ev.scopeNote}</span>}
                    </div>
                  ))}
                </div>
              )}

              <div className="study-card__tip">
                <span className="study-card__label">🎯 共テの着眼点</span>
                <p>{card.examTip}</p>
              </div>

              <button
                type="button"
                className="study-card__more-btn"
                onClick={() =>
                  setOpenExtra((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                }
                aria-expanded={isOpen}
              >
                {isOpen ? "▲ 用語・注意点・出典を閉じる" : "▼ 用語・注意点・出典を見る"}
              </button>

              {isOpen && (
                <div className="study-card__extra">
                  {card.caution && (
                    <p className="study-card__caution">
                      <strong>注意点：</strong>
                      {card.caution}
                    </p>
                  )}
                  {card.terms && card.terms.length > 0 && (
                    <dl className="study-card__terms">
                      {card.terms.map((item) => (
                        <div key={item.term}>
                          <dt>{item.term}</dt>
                          <dd>{item.desc}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="study-card__sources">
                    <div>知識参照：{card.knowledgeRef}</div>
                    {evidences.map((ev) => (
                      <div key={ev.id}>統計出典：{ev.sourceTitle}</div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}