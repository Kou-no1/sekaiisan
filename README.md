# 世界遺産ちきゅうぎ

世界遺産を地球儀にピンで表示する、小学校向けの学習アプリです（試作）。「日本」（27件）と「世界」（1273件）の2つのタブがあります。

- 公開ページ: https://manabitane.jp/sekaiisan/
- 情報は2026年12月時点（世界1273件・日本27件。2026年の第48回世界遺産委員会で登録された遺産まで）

## できること

- 地球儀の上で、日本の世界遺産27件をピンで表示（文=文化遺産、自=自然遺産）
- 種類・学年の単元（6年社会、5年社会、6年理科）でしぼりこみ
- 北から順・近い順・登録が古い順・時代順でならべかえ
- 都道府県庁所在地から、まっすぐはかったきょりを表示
- ふりがな付きの説明と「ここを見よう」、Google Earth・Googleマップへのリンク
- URLの末尾に `#himeji` などを付けると、その遺産を直接開ける

### 世界タブ

- 1273件すべてをピンで表示（文=文化遺産、自=自然遺産、複=複合遺産）
- 名前・国名でさがす（ひらがなでもカタカナの名前が見つかる）、大陸・種類・国・危機遺産でしぼりこみ
- 「おすすめ」で、有名な世界遺産（子ども向けの説明つき）と日本の27件を表示
- いま昼か夜かを地球儀に表示し、遺産の場所の「太陽の高さ」を出す
- 日本からのきょりを、地球の丸みにそった線（大円）で表示

ブラウザだけで動き、入力した内容を外部に送りません（ふりがなの表示と、きょりをはかる県だけを端末に保存します）。

## 地球の翼（EARTH FLIGHT）

世界一周・日本・大自然・文明と歴史・昼と夜・自由飛行の6モード。地球儀を全画面の自動飛行に切り替え、訪れた場所を「地球のパスポート」に記録します。音は初期OFF、動きを抑える設定があります。3D地形は試験機能として切り替えられます（初期OFF）。実写空撮・3D建造物ではなく衛星写真と地図による飛行です。詳細は [フライト設計](flight/README.md)。

## 世界遺産データの更新

世界の1273件のデータは [Wikidata](https://www.wikidata.org/)（CC0）から作っています。

1. GitHub の Actions で「Wikidata から世界遺産データを取得」を実行する（`wikidata-raw` ブランチに取得結果が保存される）
2. `wikidata-raw` ブランチの `sites.json`・`inscription.json`・`danger.json` を1つのフォルダに置く
3. `python3 tools/world/build_world_data.py --raw そのフォルダ --html index.html` を実行する

Wikidata に日本語名がない遺産は `tools/world/ja_names.tsv`（まなびたねによる訳）で補います。新しく登録された遺産に日本語名がないときは、実行時に表示されるので、このファイルに書き足します。

## 出典・ライセンス

- 世界遺産のデータ: [Wikidata](https://www.wikidata.org/)（CC0）。日本語名の一部と危機遺産の情報は、Wikidata の記録とまなびたねの訳にもとづきます
- 地図の形（陸地・県境）: [Natural Earth](https://www.naturalearthdata.com/)（パブリックドメイン）
- 航空写真: 国土地理院「[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)」（全国最新写真）
- 世界の衛星写真: [Sentinel-2 cloudless - https://s2maps.eu](https://s2maps.eu) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016 & 2017)（CC BY 4.0）。配信サービス（maps.eox.at）は非商用向けのため、有料化する場合は条件を確認すること
- 地図の表示: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) 5.24.0（BSD-3-Clause、CDNから読み込み）
- 説明文: まなびたね（独自に作成）

© 2026 まなびたね
