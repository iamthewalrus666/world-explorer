import { useMemo, useState } from "react";
import { KYOTE_QUESTIONS, type KyoteQuestion } from "../data/kyote_quiz";
import { EVIDENCE_MAP } from "../lib/study";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ShuffledQuestion {
  base: KyoteQuestion;
  options: { text: string; isCorrect: boolean }[];
}

function buildSession(): ShuffledQuestion[] {
  return shuffle(KYOTE_QUESTIONS).map((q) => {
    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.answerIndex,
    }));
    return {
      base: q,
      options: shuffle(indexed),
    };
  });
}

export function KyoteQuiz({ onExit }: { onExit: () => void }) {
  const [questions, setQuestions] = useState<ShuffledQuestion[]>(() => buildSession());
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState<
    { q: ShuffledQuestion; pickedText: string; correctText: string }[]
  >([]);
  const [showMistakes, setShowMistakes] = useState(false);

  const current = questions[idx] ?? null;

  const evidences = useMemo(() => {
    if (!current) return [];
    return current.base.evidenceIds.map((id) => EVIDENCE_MAP[id]).filter(Boolean);
  }, [current]);

  const restart = () => {
    setQuestions(buildSession());
    setIdx(0);
    setScore(0);
    setPickedIdx(null);
    setMistakes([]);
    setShowMistakes(false);
  };

  // ---- 結果画面 ----
  if (!current) {
    const pct = Math.round((score / questions.length) * 100);
    const cheer =
      pct === 100
        ? "満点！資料読み取り完璧です 🏆"
        : pct >= 75
        ? "高得点！共テ本番レベルです 🎉"
        : pct >= 50
        ? "あと少し！解説を確認して定着させよう 👍"
        : "資料の着眼点を復習して再挑戦しよう 💪";

    return (
      <div className="quiz quiz--result kyote-quiz">
        <h2 className="quiz__title">{cheer}</h2>
        <p className="quiz__score-big">
          {score} / {questions.length}（{pct}%）
        </p>

        <div className="quiz__result-actions">
          <button type="button" className="btn btn--primary" onClick={restart}>
            もう一度挑戦する
          </button>
          <button type="button" className="btn" onClick={onExit}>
            クイズ一覧へ戻る
          </button>
        </div>

        {mistakes.length > 0 && (
          <div className="kyote-quiz__mistakes-wrap">
            <button
              type="button"
              className="quiz__mistakes-toggle"
              onClick={() => setShowMistakes((v) => !v)}
            >
              {showMistakes ? "▲" : "▼"} 間違えた問題を復習する（{mistakes.length}問）
            </button>
            {showMistakes && (
              <div className="kyote-quiz__mistakes">
                {mistakes.map((m, i) => (
                  <div key={i} className="kyote-quiz__mistake-card">
                    <div className="kyote-quiz__mistake-cat">{m.q.base.category}</div>
                    <p className="kyote-quiz__mistake-prompt">{m.q.base.prompt}</p>
                    <p className="kyote-quiz__mistake-wrong">✗ あなたの解答：{m.pickedText}</p>
                    <p className="kyote-quiz__mistake-right">✓ 正解：{m.correctText}</p>
                    <p className="kyote-quiz__mistake-exp">{m.q.base.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ---- 出題画面 ----
  const answered = pickedIdx !== null;
  const visual = current.base.visual;

  const handlePick = (optIdx: number) => {
    if (answered) return;
    setPickedIdx(optIdx);
    const chosen = current.options[optIdx];
    if (chosen.isCorrect) {
      setScore((s) => s + 1);
    } else {
      const correctOpt = current.options.find((o) => o.isCorrect);
      setMistakes((prev) => [
        ...prev,
        {
          q: current,
          pickedText: chosen.text,
          correctText: correctOpt?.text ?? "",
        },
      ]);
    }
  };

  const handleNext = () => {
    setPickedIdx(null);
    setIdx((i) => i + 1);
  };

  return (
    <div className="quiz quiz--play kyote-quiz">
      <div className="kyote-quiz__topbar">
        <button type="button" className="kyote-quiz__back" onClick={onExit}>
          ← 戻る
        </button>
        <span className="kyote-quiz__cat-badge">{current.base.category}</span>
        <span className="quiz__progress">
          第 {idx + 1} 問 / {questions.length}
        </span>
        <span className="quiz__score">正解：{score}</span>
      </div>

      <p className="kyote-quiz__prompt">{current.base.prompt}</p>

      {/* 資料エリア */}
      <div className="kyote-quiz__visual">
        <div className="kyote-quiz__visual-caption">{visual.caption}</div>

        {visual.kind === "table" && (
          <div className="kyote-quiz__table-scroll">
            <table className="kyote-quiz__table">
              <thead>
                <tr>
                  {visual.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visual.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {visual.kind === "stacked-bar" && (
          <div className="kyote-quiz__bars">
            <div className="kyote-quiz__bar-legend">
              {visual.legend.map((lg) => (
                <span key={lg.label} className="kyote-quiz__bar-legend-item">
                  <span
                    className="kyote-quiz__bar-swatch"
                    style={{ background: lg.color }}
                  />
                  {lg.label}
                </span>
              ))}
            </div>
            {visual.items.map((item) => (
              <div key={item.label} className="kyote-quiz__bar-row">
                <span className="kyote-quiz__bar-label">{item.label}</span>
                <div className="kyote-quiz__bar-track">
                  {item.segments
                    .filter((seg) => seg.pct > 0)
                    .map((seg) => (
                      <div
                        key={seg.label}
                        className="kyote-quiz__bar-seg"
                        style={{
                          width: `${seg.pct}%`,
                          background: seg.color,
                        }}
                      >
                        {seg.pct >= 12 ? `${seg.pct.toFixed(0)}%` : ""}
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {visual.kind === "evidence-only" && evidences.length > 0 && (
          <div className="kyote-quiz__ev-cards">
            {evidences.map((ev) => (
              <div key={ev.id} className="kyote-quiz__ev-card">
                <div className="kyote-quiz__ev-head">
                  <strong>{ev.indicator}</strong>
                  <span>（{ev.year}）</span>
                </div>
                <div className="kyote-quiz__ev-val">{ev.valueText}</div>
                {ev.scopeNote && <div className="kyote-quiz__ev-note">※{ev.scopeNote}</div>}
              </div>
            ))}
          </div>
        )}

        {"note" in visual && visual.note && (
          <p className="kyote-quiz__visual-note">{visual.note}</p>
        )}
      </div>

      {/* 4択ボタン（タッチ操作最適化） */}
      <div className="kyote-quiz__options">
        {current.options.map((opt, oIdx) => {
          let cls = "kyote-quiz__option";
          if (answered) {
            if (opt.isCorrect) cls += " kyote-quiz__option--correct";
            else if (oIdx === pickedIdx) cls += " kyote-quiz__option--wrong";
            else cls += " kyote-quiz__option--dim";
          }
          return (
            <button
              key={oIdx}
              type="button"
              className={cls}
              onClick={() => handlePick(oIdx)}
              disabled={answered}
            >
              <span className="kyote-quiz__option-num">{oIdx + 1}</span>
              <span className="kyote-quiz__option-text">{opt.text}</span>
            </button>
          );
        })}
      </div>

      {/* 解答後の解説・出典パネル */}
      {answered && (
        <div className="kyote-quiz__explain" role="region" aria-live="polite">
          <div className="kyote-quiz__explain-head">
            {current.options[pickedIdx].isCorrect ? "⭕ 正解！" : "❌ 不正解"}
          </div>
          <p className="kyote-quiz__explain-body">{current.base.explanation}</p>
          <div className="kyote-quiz__explain-sources">
            <div>知識出典：{current.base.knowledgeSource}</div>
            {evidences.map((ev) => (
              <div key={ev.id}>
                統計出典：{ev.sourceTitle}（{ev.indicator}・{ev.year}）
              </div>
            ))}
          </div>
          <div className="kyote-quiz__next-wrap">
            <button type="button" className="btn btn--primary" onClick={handleNext}>
              {idx + 1 === questions.length ? "結果を見る →" : "次の問題へ →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}