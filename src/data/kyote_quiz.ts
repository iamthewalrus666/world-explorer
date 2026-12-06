export type KyoteVisual =
  | {
      kind: "table";
      caption: string;
      headers: string[];
      rows: string[][];
      note?: string;
    }
  | {
      kind: "stacked-bar";
      caption: string;
      legend: { label: string; color: string }[];
      items: {
        label: string;
        segments: { pct: number; color: string; label: string }[];
      }[];
      note?: string;
    }
  | {
      kind: "evidence-only";
      caption: string;
    };

export interface KyoteQuestion {
  id: string;
  category: string;
  prompt: string;
  visual: KyoteVisual;
  options: string[];
  answerIndex: number;
  explanation: string;
  knowledgeSource: string;
  evidenceIds: string[];
}

/**
 * 共通テスト地理・資料読み取り問題（全8問）
 * - 統計根拠・出典は src/lib/study.ts の EVIDENCE_MAP を evidenceIds で直接参照する。
 * - 比較表・グラフ内の数値はすべて総務省統計局『世界の統計2026』原本確認済み。
 */
export const KYOTE_QUESTIONS: KyoteQuestion[] = [
  {
    id: "kyote-power-mix",
    category: "資源・エネルギー",
    prompt:
      "次のグラフは、ノルウェー・フランス・南アフリカの3か国の発電電力量の構成比（2022年）を示したものである。ア〜ウに該当する国の正しい組合せを選べ。",
    visual: {
      kind: "stacked-bar",
      caption: "3か国の電源構成（2022年・総発電電力量に対する割合）",
      legend: [
        { label: "火力", color: "#ef4444" },
        { label: "水力", color: "#3b82f6" },
        { label: "原子力", color: "#f59e0b" },
        { label: "風力・太陽光・その他", color: "#10b981" },
      ],
      items: [
        {
          label: "ア",
          segments: [
            { pct: 1.3, color: "#ef4444", label: "火力" },
            { pct: 88.2, color: "#3b82f6", label: "水力" },
            { pct: 0, color: "#f59e0b", label: "原子力" },
            { pct: 10.5, color: "#10b981", label: "その他" },
          ],
        },
        {
          label: "イ",
          segments: [
            { pct: 14.8, color: "#ef4444", label: "火力" },
            { pct: 10.8, color: "#3b82f6", label: "水力" },
            { pct: 62.1, color: "#f59e0b", label: "原子力" },
            { pct: 12.4, color: "#10b981", label: "その他" },
          ],
        },
        {
          label: "ウ",
          segments: [
            { pct: 86.0, color: "#ef4444", label: "火力" },
            { pct: 3.1, color: "#3b82f6", label: "水力" },
            { pct: 4.2, color: "#f59e0b", label: "原子力" },
            { pct: 6.8, color: "#10b981", label: "その他" },
          ],
        },
      ],
      note: "『世界の統計2026』表6-4（本文p.133）の発電量より算出。四捨五入のため合計が100%にならない場合がある。",
    },
    options: [
      "ア：ノルウェー ／ イ：フランス ／ ウ：南アフリカ",
      "ア：フランス ／ イ：ノルウェー ／ ウ：南アフリカ",
      "ア：ノルウェー ／ イ：南アフリカ ／ ウ：フランス",
      "ア：南アフリカ ／ イ：フランス ／ ウ：ノルウェー",
    ],
    answerIndex: 0,
    explanation:
      "アは水力が88.2%と圧倒的で、氷河地形（U字谷・フィヨルド）と偏西風の多雨を活かすノルウェー。イは原子力が62.1%を占めるフランス。ウは古期造山帯（ドラケンスバーグ山脈付近）の豊富な石炭を背景に火力が86.0%を占める南アフリカ。",
    knowledgeSource: "村瀬系統地理 第1講 p.19・58 / 第5講 p.210",
    evidenceIds: [
      "stat2026-6-4-hydro-NO",
      "stat2026-6-4-nuclear-FR",
      "stat2026-6-4-coal-ZA",
    ],
  },
  {
    id: "kyote-self-sufficiency",
    category: "農林水産業",
    prompt:
      "次の表は、日本・オーストラリア・フランスの小麦と米の自給率（重量ベース）を示したものである。ア〜ウの国の正しい組合せを選べ。",
    visual: {
      kind: "table",
      caption: "主要農産物の自給率（重量ベース・%）",
      headers: ["国", "小麦", "米"],
      rows: [
        ["ア", "12.8%", "96.0%"],
        ["イ", "356.5%", "93.4%"],
        ["ウ", "191.4%", "8.1%"],
      ],
      note: "『世界の統計2026』表4-5（本文p.86）。アは脚注により2022年、イ・ウは2023年。",
    },
    options: [
      "ア：日本 ／ イ：オーストラリア ／ ウ：フランス",
      "ア：日本 ／ イ：フランス ／ ウ：オーストラリア",
      "ア：フランス ／ イ：オーストラリア ／ ウ：日本",
      "ア：オーストラリア ／ イ：日本 ／ ウ：フランス",
    ],
    answerIndex: 0,
    explanation:
      "アは主食の米が96.0%と高く小麦が12.8%と低い日本。イは人口が少なくマリーダーリング盆地等で企業的穀物農業による小麦余剰が大きいオーストラリア（356.5%）。ウは欧州最大の小麦生産・輸出国で米の自給率が低いフランス（191.4%）。",
    knowledgeSource: "村瀬系統地理 第4講 p.168-169, 178, 185",
    evidenceIds: ["stat2026-4-5-grain-JP", "stat2026-4-5-wheat-AU"],
  },
  {
    id: "kyote-cocoa-ci",
    category: "農林水産業",
    prompt:
      "下の統計根拠に示されるように、カカオ豆の生産量で世界の4割超を占める国と、その主な栽培地域の組合せとして正しいものを選べ。",
    visual: {
      kind: "evidence-only",
      caption: "カカオ豆の生産集中（2023年）",
    },
    options: [
      "コートジボワール ／ ギニア湾岸の熱帯地域",
      "ブラジル ／ アンデス山脈の高山地域",
      "ベトナム ／ メコン川河口の三角州",
      "インドネシア ／ 乾燥したステップ気候帯",
    ],
    answerIndex: 0,
    explanation:
      "カカオ豆は高温多雨で水はけのよい環境を好み、西アフリカのギニア湾岸（コートジボワール・ガーナなど）でプランテーション栽培が集中している。なお、カカオ豆の生産シェアが高いことだけから国の全輸出額に占める割合を断定してはならない。",
    knowledgeSource: "村瀬系統地理 第4講 p.180-181",
    evidenceIds: ["stat2026-4-3-cocoa-CI"],
  },
  {
    id: "kyote-soybean-br",
    category: "農林水産業",
    prompt:
      "下の統計根拠のように、世界計の約41.0%にあたる大豆を生産する国について、その主産地と発展要因の説明として最も適切なものを選べ。",
    visual: {
      kind: "evidence-only",
      caption: "大豆の世界的生産（2023年）",
    },
    options: [
      "ブラジル高原のセラードで、酸性土壌の改良や品種改良を進めて企業的畑作が拡大した。",
      "アマゾン盆地の熱帯雨林をすべて水田化し、二期作によって大豆を増産した。",
      "アンデス山脈の急斜面で、棚田を造成して労働集約的に栽培している。",
      "パタゴニアの乾燥地域で、カナートによる灌漑を行って栽培している。",
    ],
    answerIndex: 0,
    explanation:
      "ブラジル内陸部のブラジル高原（サバナ気候）に広がる熱帯草原セラードでは、石灰投入による土壌改良・品種改良・大型機械化により、世界最大級の大豆生産地帯が形成された。ブラジル全土を熱帯雨林と短絡させない点が重要。",
    knowledgeSource: "村瀬系統地理 第2講 p.101 / 第4講 p.171",
    evidenceIds: ["stat2026-4-3-soybean-BR"],
  },
  {
    id: "kyote-cattle-in",
    category: "農林水産業・文化",
    prompt:
      "2024年に推計人口が世界最多となり、下の統計根拠のように牛の飼養数（世界2位）・牛乳生産量（世界1位）が極めて多い国について、この統計の背景として最も適切なものを選べ。",
    visual: {
      kind: "evidence-only",
      caption: "人口・牛飼養数・牛乳生産量",
    },
    options: [
      "ヒンドゥー教徒が多く牛を神聖視して食さない一方、牛乳は貴重なタンパク源として広く利用されるため。",
      "イスラム教徒が多数を占め、牛肉の輸出を外貨獲得の最大の柱としているため。",
      "冷涼な気候と氷河地形のやせ地が広がり、穀物栽培ができず酪農に特化しているため。",
      "国土の大部分がステップ気候で、冷凍船による欧州向け牛肉輸出が発展したため。",
    ],
    answerIndex: 0,
    explanation:
      "インドはヒンドゥー教徒が多く牛肉を食さないが、牛乳・バターなどの乳製品は貴重なタンパク源として消費されるため、牛の飼養数・牛乳生産量ともに世界有数となる。",
    knowledgeSource: "村瀬系統地理 第4講 p.179",
    evidenceIds: ["stat2026-2-4-pop-IN", "stat2026-4-3-cattle-milk-IN"],
  },
  {
    id: "kyote-china-grain",
    category: "農林水産業・気候",
    prompt:
      "下の統計根拠のように、米（世界2位）と小麦（世界1位）をともに極めて多く生産している国について、両作物の国内分布を分ける自然条件の境界として正しいものを選べ。",
    visual: {
      kind: "evidence-only",
      caption: "米・小麦の生産量と電力構成",
    },
    options: [
      "年降水量およそ1,000mm線を境に、南の長江流域で稲作、北の華北平原で小麦などの畑作が行われる。",
      "赤道を境に、北半球側で小麦、南半球側で稲作が行われる。",
      "偏西風帯と貿易風帯を境に、西岸で稲作、東岸で小麦栽培が行われる。",
      "永久凍土の南限を境に、北側で稲作、南側で小麦栽培が行われる。",
    ],
    answerIndex: 0,
    explanation:
      "中国では季節風の影響を受ける年降水量1,000mm以上の長江中下流域でアジア式稲作、1,000mm未満の華北平原（黄河流域）で小麦・雑穀などの畑作が行われるため、米・小麦ともに世界トップクラスの生産量となる。",
    knowledgeSource: "村瀬系統地理 第4講 p.165-168",
    evidenceIds: ["stat2026-4-3-wheat-rice-CN", "stat2026-6-4-thermal-CN"],
  },
  {
    id: "kyote-rubber-id",
    category: "農林水産業",
    prompt:
      "次の表は天然ゴム生産量の上位4か国（2023年）である。2位に位置するインドネシアの天然ゴム栽培の条件として最も適切なものを選べ。",
    visual: {
      kind: "table",
      caption: "天然ゴム生産量 上位4か国（2023年・単位：千t）",
      headers: ["順位", "国名", "生産量（千t）"],
      rows: [
        ["1位", "タイ", "4,707"],
        ["2位", "インドネシア", "2,651"],
        ["3位", "コートジボワール", "1,548"],
        ["4位", "ベトナム", "1,270"],
      ],
      note: "『世界の統計2026』表4-3（本文p.84）。世界計は14,757千t（推計値）。",
    },
    options: [
      "年降水量2,000mm以上の高温多雨な熱帯地域で、プランテーション栽培が行われている。",
      "夏に乾燥する地中海性気候のもとで、灌漑に頼らず耐乾性作物として栽培されている。",
      "冷涼な西岸海洋性気候のもとで、飼料作物との輪作により生産されている。",
      "乾燥帯のオアシスで、地下水路を用いて集約的に栽培されている。",
    ],
    answerIndex: 0,
    explanation:
      "天然ゴムはアマゾン川流域が原産で、年降水量2,000mm以上の高温多雨地域が適地。現在は東南アジア（タイ・インドネシア・ベトナムなど）を中心にプランテーション栽培が行われている。",
    knowledgeSource: "村瀬系統地理 第4講 p.180, 183",
    evidenceIds: ["stat2026-4-3-rubber-ID"],
  },
  {
    id: "kyote-corn-us",
    category: "農林水産業",
    prompt:
      "下の統計根拠のように、とうもろこし生産量で世界の約31.4%（世界1位）を占める国の農業の特徴として、最も適切なものを選べ。",
    visual: {
      kind: "evidence-only",
      caption: "とうもろこし生産量（2023年）",
    },
    options: [
      "大型機械を用いた企業的農業により労働生産性が極めて高く、家畜飼料やバイオ燃料原料としても大量に利用される。",
      "狭い農地に多数の家族労働を投下する労働集約的農業で、ほぼ全量が国内の主食として消費される。",
      "熱帯雨林を焼き払った草木灰を肥料とする移動式焼畑農業が中心である。",
      "降水量が少ない砂漠気候帯のため、ほぼ全量が輸入に依存している。",
    ],
    answerIndex: 0,
    explanation:
      "アメリカ合衆国の中西部では、広大な農地に大型機械を投入する企業的農業（高い労働生産性・高い資本集約度）によりとうもろこしが大量生産され、家畜の飼料やバイオエタノールの原料として広く利用されている。",
    knowledgeSource: "村瀬系統地理 第4講 p.156-159, 170",
    evidenceIds: ["stat2026-4-3-corn-US"],
  },
];