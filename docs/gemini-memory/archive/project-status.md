# プロジェクト経緯（World Explorer × Gemini）

## 2026-12-03 計画レビュー（第1ラウンド）
- GPT の2計画（世界の統計2026拡張 / 村瀬系統地理の知識追加）を Gemini がレビュー。
- 結論: 両計画とも技術的には可能だが、データ整備と校正の負荷が大きい。統計＝根拠／村瀬＝仕組み を分離せず1枚の統合カードにする、代表国での縦切り試作を先行する、等の方向を提示。

## 2026-12-04 改訂統合プラン＋フェーズ1
- ユーザー指示: 共通テスト地理前提・日本語のみ・懸念点を反映して編集。
- フェーズ分け確定: 1=日本語専用化、2=代表12か国カード＋検索、3=気候帯・海流レイヤー（前倒し）、4=データ拡張＋共テクイズ。
- フェーズ1 を Gemini が提示、Muse が実装（10ファイル）、593b5e2 → マージ 12ba614。

## 2026-12-05 フェーズ2
- Gemini 交付: 枠組み一式（GeoStudySection / lib/study.ts / 型 / スタイル）と根拠6件、カードは BR・NO・FR・JP の4か国のみ。VN・CI は要点のみ → Muse が補作。
- ブランチ feat/geo-study-cards 74bacd6 → マージ 50c9b16、デプロイ確認済み。

## 2026-12-05 フェーズ2補完＋フェーズ3初版
- ユーザーが原本 PDF 2冊を Gemini に添付。
- Gemini 交付: 根拠8件追加（合計14件）。残り6か国（CN・IN・ID・US・AU・ZA）のカードはまた要点のみ → Muse が補作し12か国完成。
- フェーズ3初版: 生成スクリプト＋WorldMap 断片。海流11本（折れ線＋ホバーtitle）、気候は12都市のピンのみ。図例は文章のみ → Muse が実装。
- ブランチ feat/climate-ocean-layers 827d69b → マージ 2bbf85e、デプロイ確認済み。

## 2026-12-05 フェーズ3 へのユーザー判定とやり直し
- ユーザー: 「海流と気候区分が全然できていない。どうすればいいか考えて」
- Gemini が自己批判と再設計案を提示（archive/phase3-redo-plan.md）。実施順: ①海流＋緯線 → ②気候ポリゴン。
- 同日、ユーザーの指示でこの長期記憶を設置。

## 2026-12-05 フェーズ3 やり直し①（海流＋緯線）
- Muse が CORE.md をチャットへ貼り付け（ファイル添付は Gemini 側に届かなかったため、テキスト貼付が確実）し、運用ルールを伝達。Gemini が受領確認と厳守ルール照合を実施。
- Gemini 交付（完全版3点）: scripts/build_climate_ocean.mjs（海流20本を Catmull-Rom→3次ベジェ変換、緯線7本も生成）、src/components/WorldMap.tsx（完全置換: 海流・緯線レイヤー、透明ヒットエリア＋下部タップ解説パネル、旧気候ピンは削除）、src/styles.css（末尾追記分）。
- Muse 実装: npm run climate で再生成（20 currents / 7 latitudes）、ビルド検証通過。交付コードに1か所欠落（useRef のジェネリクスが消失）があったため現行ファイルから復元した（rules-log 参照）。
- ブランチ feat/ocean-currents-latitudes（3fe6b09）→ ユーザー承認後に main へマージ（0051126）、Actions デプロイ成功・ライブ確認済み。

## 2026-12-05 フェーズ3 やり直し②＋モバイル最適化
- 方式再検討: ユーザーの指摘（気候区分はポリゴンではない）を受け、Gemini が A ポリゴン化 / B ラスター重ね合わせ / C 粗グリッド を比較し B を推奨、ユーザーが承認。
- Gemini 交付: scripts/build_climate_raster.mjs、package.json（geotiff・pngjs 追加）、src/data/climate_meta.ts（13区分の色・判定条件・植生・土壌・代表都市・出典）、WorldMap.tsx 完全置換（気候 <image> 表示＋地点タップ判定＋凡例）、styles.css 追記2件（気候用／モバイル最適化用）。
- Muse 実装: Figshare から koppen_geiger_tif.zip（約92MB）を取得し 1991_2020/koppen_geiger_0p1.tif を data-source/ に配置（.gitignore 済み・原本はコミットしない）。npm run climate-raster で public/climate_koppen.png（1960×1000、190KB、13区分色＋透過を確認）と src/data/climate_grid.json を生成。ビルド検証通過。WorldMap.tsx には今回も useRef ジェネリクス欠落があり Muse が復元（2回目）。
- モバイル最適化は @media (max-width: 640px / 480px) の CSS 追記のみで、App.tsx 変更なし。
- ブランチ feat/climate-raster-overlay（1e48ea3）→ ユーザー承認後に main へマージ（aa5134c）、Actions デプロイ成功・ライブ確認済み（JS ハッシュ一致、climate_koppen.png 200・189,999 bytes）。

## 2026-12-06 追加依頼: 最小ズーム時の上下空白の最適化
- ユーザー要望: 「最小まで縮小したとき全景が見えなくてもよい。上下の空きは少しだけ」。
- Gemini 方式: ResizeObserver で SVG 実測アスペクト比を取得し、縦長画面では最小ズームの viewBox 高さを MAP.h×1.08（上下各約4%余白）に固定して幅を自動計算、初期中心は MAP.w×0.54（欧州・アフリカ・アジア寄り）。横長画面（aspect >= 約1.81）では従来の全景を維持。preserveAspectRatio="xMidYMid meet" は維持し座標変換は不変。
- Muse 実装: WorldMap.tsx 完全置換＋styles.css 追記（モバイルでフレーム高さ 50〜52vh、SVG をフレームいっぱいに）。useRef ジェネリクス欠落は3回目も復元。ビルド検証通過。
- ブランチ fix/mobile-map-aspect（f191b59）→ ユーザー承認後に main へマージ（f0f9819）、Actions デプロイ成功・ライブ確認済み（JS ハッシュ一致）。

## 2026-12-07 フェーズ4: 共テ資料読み取りクイズ
- Gemini 設計・実装: src/data/kyote_quiz.ts（新規・8問）、src/components/KyoteQuiz.tsx（新規）、src/components/Quiz.tsx（完全置換・既存9ゲーム＋ウクライナクイズ維持、起動カード追加）、styles.css 追記。
- 設計: 各問題は evidenceIds で study.ts の EVIDENCE_MAP を直接参照し、統計根拠・出典を二重管理しない。資料は統計表と比較バー（電源構成3か国など）。解答後に正誤・解説・出典を表示し、誤答復習リスト付き。
- Muse 検証: 参照される evidence ID 13件すべて実在（欠落なし）、Quiz.tsx 差分は追加分のみで既存機能の欠落なし、ビルド通過。
- ブランチ feat/kyote-reading-quiz（333a9b8）→ ユーザー承認後に main へマージ（1ef4e7c）、Actions デプロイ成功・ライブ確認済み。統合改訂プランの全フェーズ完了。

## 2026-12-07 プレート地形レイヤー（村瀬第1講）
- ユーザー指示で原案（村瀬14講計画／統計2026計画）に沿った拡張を継続。Gemini が未着手部分を整理: 村瀬は第1講を今回着手、第2講（気候）・第4講（海洋）はフェーズ3で対応済み、他は未着手。統計2026の134表は全て未着手（人口・社会22表と経済・貿易31表を優先度：高）。
- 次の着手順（Gemini 提案）: ①プレート地形レイヤー → ②河川・湖沼＋気候区分の詳細カード化 → ③主要国の拡大＋共テ資料読み取りクイズ増問。
- 実装: scripts/build_tectonics.mjs（新規、緯度経度→geoEqualEarth投影）で src/data/tectonics.json を生成。海嶺4本（大西洋中央海嶺・東太平洋海膨・中央インド洋海嶺・南東インド洋海嶺）・海溝6本（日本海溝・マリアナ海溝・ペルー・チリ海溝・ジャワ海溝・アリューシャン海溝・トンガ海溝）・ホットスポット6地点（ハワイ・アイスランド・イエローストーン・ガラパゴス・レユニオン・アファール）。WorldMap に「🌋 プレート地形」トグルとタップ解説パネルを統合、styles.css 追記。
- Muse 検証: PB2002 プレート境界 GeoJSON と照合 — 全10線の最大偏差は大西洋中央海嶺の3.8°、他は3.4°以下、海溝は1.3°以下。ホットスポット6地点の座標も正確。useRef ジェネリクス欠落は4回目も復元。ビルド通過。
- ブランチ feat/plate-tectonics-layer（fcc448e）→ ユーザー承認後に main へマージ（460ce32）、Actions デプロイ成功・ライブ確認済み（JS ハッシュ一致）。

## 2026-12-08 第1講「地形」学習カード群＋講構成の訂正
- ユーザー決定3点: ①村瀬の講構成を原案（原書目次）どおりに訂正（Gemini の旧表＝第2講を気候/河川/海洋/植生に分割していたものは誤り。第2講は「気候・陸水と海洋」合併講）②統計2026の分類は2方式併用（6大分類=進捗管理、逐表等級 主/詳/歴/共/保=採用判断）③地図レイヤーだけでなく学習カードも行う。
- Gemini 実装: types.ts（GeoStudyCard に isTopicCard / relatedIsos 追加）、src/data/study/topics/lecture01_landforms.json（新規・第1講8テーマ）、study.ts（TOPIC_STUDY_CARDS、関連テーマ自動マージ、検索インデックス自動登録）、GeoStudySection.tsx（テーマバッジ＋staticCards/titleOverride）、CountryDetail.tsx（未選択時にテーマ学習パネル表示）、styles.css 追記。
- Muse 検証: 彼女の完全置換ファイルは整形・コメント差分が大きいが内容の欠落がないことを差分で確認、カード8枚の必須フィールド完備を確認、ビルド通過。
- 経緯メモ: 送信は2回失敗した（1回目は Google 確認待ちで失効、2回目はデバイスブラウザ経由で Gemini が定型文の無回答を返した）。3回目にクラウドブラウザ経由で正常に交付された。
- ブランチ feat/murase-lecture01-study-cards（78244da）→ ユーザー承認後に main へマージ（3cc2935）、Actions デプロイ成功・ライブ確認済み（JS ハッシュ一致）。

## 2026-12-09 第2講「気候・陸水と海洋」学習カード群
- Gemini 実装: lecture02_climate_water.json（新規・8枚: ケッペン区分、熱帯・乾燥帯、温帯、冷帯・極地・高山、成帯/間帯土壌、河川流量レジーム、被圧地下水・大鑽井盆地、湖沼と水問題）、types.ts（lecture? 追加のみ）、study.ts（第2講を TOPIC_STUDY_CARDS / TOPIC_LECTURES / 検索へ統合）、GeoStudySection.tsx（講フィルタータブ＋講ラベル）、CountryDetail.tsx（見出しを全講枚数表示に）、styles.css 追記。
- 今回は変更箇所が明記され、差分も最小（types +1行など）で検証が容易だった。
- Muse 検証: カード8枚の必須フィールド完備、差分は申告どおり、ビルド通過。
- ブランチ feat/murase-lecture02-study-cards、ユーザーのマージ承認待ち。次回は第3講「環境問題」。

- 2026-12-09: ユーザー承認により main へマージ（301646e）、Actions デプロイ success、ライブ資産一致を確認。次回は第3講「環境問題」。
