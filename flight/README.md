# 地球の翼 / EARTH FLIGHT v1.10.0

独立したフライトモジュール（flight.js / flight.css）。既存の MapLibre 地球儀を再利用し、世界遺産データと検索・図鑑を保持する。

## 今回の実装
- 5つの自動コース＋タイムトラベル＋自由飛行。既存の世界遺産キーを参照し、重複する日本の世界遺産を自由飛行では除外。
- 地球儀 → 接近 → 観賞の3段階カメラ、雲の場面転換、専用HUD、全画面、停止・再開・スキップ・離脱。
- 自動音声再生なし。音をONにした場合のみオリジナルのシンセ環境音を再生。動きを抑える設定とOSの設定に対応。非表示タブでは一時停止。
- 最終観賞まで到達した遺産だけをこの端末に記録。飛ばした場所は未訪問扱い。全地点観賞したコースだけ完了回数を記録。
- 退出時に地球儀のカメラ・レイヤー・設定を復元。追加API・ユーザーアカウントは不要。
- 「昼と夜」は現時点の昼夜境界を既存機能で表示。都市の夜景・オーロラ映像ではない。

## 未実装・次のステージ
現状は衛星写真・地図による飛行と、ライセンス確認済みの実写静止画を組み合わせたシネマ演出。3D地形は試験機能（初期OFF）。立体建造物、実写空撮動画、建造時の生成再現画は未実装。歴史資料と建造期の文章案内による時の扉は実装済み。音声ガイドは日本語の端末内読み上げ音声が利用可能な場合のみ再生。教育用途では生成画像を実写と区別し、史実と推定も区別する。将来の動画・写真は再配布可能な権利を確認した素材のみ登録。現在のEOX衛星画像配信は非商用向け条件があるため商用版へ自動転用しない。

## 検証
`node --test flight/flight.test.cjs`。ブラウザで入口、各コース、写真なし、端末幅320/768/1440、停止・再開・スキップ、Escape、退出時復元、キーボード、音声、保存、再読み込みを確認する。

## 立体地形（試験）
- 利用者がONにした時だけ、接近・観賞中に MapLibre の raster-dem + setTerrain を使用する。誇張率1。大きな移動時、夜の地球、動きを抑えるモード、退出時はOFF。エラー時は通常地図に戻る。
- 出典：[Mapterhorn](https://mapterhorn.com/data-access/) の Terrarium 標高タイル、[標高データ提供元・ライセンス](https://mapterhorn.com/attribution/)。[FAQ](https://mapterhorn.com/faq/)に従い地形表示中は出典へのリンクを表示。タイルは外部から読み込む。実機でのパフォーマンスと外部タイルの接続検証が必要。

## シネマ写真と音声案内（v1.2.0）
- 世界一周の8地点＋姫路城の計9地点。1280pxの実写写真。空撮と現地写真を明示し、実際の動画・リアルタイム映像と誤認させない。夜コースでは写真を表示しない。写真は現行地点のみ事前読み込み。失敗時・オフ設定時は地図で続行する。
- コースの4カードに写真。写真クレジットを画面と出典一覧に表示。外部配信（Wikimedia Commons）への接続が必要。原画像を加工・再配布する場合は各ライセンスに従う。現時点で写真のバイナリはリポジトリに格納していない。
- 観察ガイドは全遺産で字幕表示、音声は初期OFF。日本語かつ localService=true の端末音声のみ使用。停止・スキップ・タブ非表示・退出で読み上げを停止し、非対応時は字幕のみ。観賞時間14秒。

| 遺産 | 作者・ライセンス | 原本 |
|---|---|---|
| 富士山 | Manish Prabhune / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Mount_Fuji_from_a_JAL_flight.jpg](https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_a_JAL_flight.jpg) |
| 万里の長城 | 黃景淵 / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Great_wall_in_China.jpg](https://commons.wikimedia.org/wiki/File:Great_wall_in_China.jpg) |
| アンコール・ワット | Steve Jurvetson / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Angkor_Wat_aerial_view.jpg](https://commons.wikimedia.org/wiki/File:Angkor_Wat_aerial_view.jpg) |
| ギザのピラミッド | Robster1983 / [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Giza-pyramids.JPG](https://commons.wikimedia.org/wiki/File:Giza-pyramids.JPG) |
| グランドキャニオン | brewbooks / [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | [Over_the_Grand_Canyon.jpg](https://commons.wikimedia.org/wiki/File:Over_the_Grand_Canyon.jpg) |
| マチュ・ピチュ | Alec Gamoff / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Panoramic_view_of_Machu_Picchu.jpg](https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Machu_Picchu.jpg) |
| イグアスの滝 | Chensiyuan / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [1_iguaz_falls_aerial_panorama_rainbow_2014.jpg](https://commons.wikimedia.org/wiki/File:1_iguaz_falls_aerial_panorama_rainbow_2014.jpg) |
| グレートバリアリーフ | Nerdge / [Public domain](https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG) | [Great_Barrier_Reef_(aerial_view).JPG](https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG) |
| 姫路城 | Loggieloggie / [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Himeji_Castle_20260403120700.jpg](https://commons.wikimedia.org/wiki/File:Himeji_Castle_20260403120700.jpg) |

## 時の扉（v1.3.0）
ギザ・アンコール・マチュ・ピチュ・姫路城の4地点。飛行して現地に到達後、時間制限のない学習ステーションに入る。現代の写真、19〜20世紀初頭の実際の歴史資料、建造された時代の文章をボタンで切り替える。確認されている史実と不明な点を分け、参考資料を明示。史料は建造当時の写真ではない。生成再現画は未作成・未登録。画像は2倍表示と原本リンク、外部読み込み失敗時の案内を備える。写真OFF設定も継承。各地点のクイズ正解で専用スタンプを端末保存し、既存の訪問記録と区別する。パスポートから各地点の時の扉へ再訪できる。

### 歴史資料
- ギザのピラミッド：1857年、[南西から見たピラミッド](https://commons.wikimedia.org/wiki/File:The_pyramids_of_El_Geezeh._From_the_South-west%2C_RP-F-F25403-L.jpg)、Francis Frith / Rijksmuseum、CC0 1.0。[エジプト観光・考古省：大ピラミッド](https://egymonuments.gov.eg/monuments/the-great-pyramid/)・[スコットランド国立博物館：外装石](https://www.nms.ac.uk/discover-catalogue/casing-stone-from-the-great-pyramid-of-giza)・[UNESCO：世界遺産の説明](https://whc.unesco.org/en/list/86/)
- アンコール・ワット：1866年、[アンコール・ワットの記録写真](https://commons.wikimedia.org/wiki/File:Angkor1866.jpg)、Émile Gsell、Public domain。[APSARA国家機構：アンコール・ワット](https://apsaraauthority.gov.kh/2021/06/14/angkor-wat/)・[UNESCO：アンコール](https://whc.unesco.org/en/list/668/)
- マチュ・ピチュ：1912年、[調査時のマチュ・ピチュ](https://commons.wikimedia.org/wiki/File:Machupicchu_hb10.jpg)、Hiram Bingham III / National Geographic (1913)、Public domain (US)。[UNESCO：マチュ・ピチュ](https://whc.unesco.org/en/list/274/)
- 姫路城：1870年ごろ、[姫路城内の見取り図](https://commons.wikimedia.org/wiki/File:Himeji-Castle-Painting-Early-Meiji-Period.png)、作者不詳 / Wikimedia Commons、Public Domain Mark 1.0。[UNESCO：姫路城](https://whc.unesco.org/ja/list/661/)

## v1.4.0 シネマ音楽・歴史再現画の表示基盤
- Web Audioでオリジナルの和音・主旋律・分散和音と風の環境音を生成する。移動、接近、観賞、夜コースの4テーマ。楽曲ファイルや外部音源なし。初期OFF、ユーザー操作で解錠し、読み上げ中は音楽を下げる。停止・終了・タブ非表示で停止。API非対応時は無音。
- ギザのGPT Imagesによる教材用再現画（1536×1024、WebP化済み）に対応する。画像バイナリは別途素材パック、リポジトリへの配置は未完了。実ファイルが存在して読み込み成功した場合にだけ表示。未配置でも歴史解説は使える。端末の画像を外部送信せず一時プレビュー可能。端末から選んだ任意画像は未検証と明記し、退出時に破棄する。
- 既存の現代写真、歴史資料、史実・推定の区別、クイズ、スタンプを保持。新規の生成画像は史料とは分離し、使用範囲と注意点を記録する。

## v1.5.0 地球のパイロット・景色を広く
- 自由飛行で「おまかせ飛行」「自分で操縦」を選択。既存データの登録地点を目的地として、周辺から出発する。
- 前進・後退、左右旋回、地図ズームによる高度相当の変更、3段階の移動量、真上・ななめ視点。押下・長押し・キーボード操作。指を離すと停止し、タブ非表示・フォーカス離脱・終了で長押しを解除する。動きを抑える設定は真上固定で適用。
- 球面距離・方位、目的地の画面内マーカー。文化遺産は0.8 km、その他は3 kmの登録地点到着圏（保護区域全体の境界ではない）。到着ボタンを押した場合のみ操縦スタンプを保存する。地図の拡大率は実高度ではない。飛行物理のシミュレーターではない。
- 自動飛行に切り替える救済機能、出発地点へのリセット。既存の訪問記録と操縦スタンプを別キーで端末保存。自動飛行の「景色を広く」では字幕や進捗HUDを抑え、遺産名・写真クレジットと操作を残す。
- ブラウザでタッチ長押し・キー・横画面・縮小画面・退出時の復元を確認すること。描画・実機の検証は別途必要。ギザのWebPバイナリは依然未配置。

## v1.6.0 世界遺産ミュージアム
- 独立した museum.js / museum.css のダイアログ。地図が未準備でも入口から開ける。フライト観賞、到着画面、時の扉、パスポートからも移動できる。飛行中は一時停止、閉じてから手動再開する。
- 写真9地点、歴史資料4地点、全1273件の基本情報検索、お気に入り。9地点の専用観察課題。画像のない場所は文章・基本情報を表示する。国名・登録年・種類は既存データを再利用。
- 全体・1.5・2・3・4倍表示、マウスドラッグ、タッチ・スクロール、大型画面表示。標準1280px、高精細は利用者の操作で最大3840px幅（原本が小さければ原本）。高精細取得失敗時は標準を試し、原本リンクを残す。表示された実画像サイズと原画像サイズを明示する。原画像を高画質化したり、4倍の画素数と称したりしない。
- 歴史資料の年代、写真の作者・ライセンス、AI生成画を区別。ギザの生成画はバイナリ未配置。読み込めない場合も文章を表示する。
- 端末に観察メモ（600字）、お気に入り、観察完了のスタンプを保存。別ストレージキー `sekaiisan-museum-v1`、既存記録との混同なし。観察記録のテキスト書き出し。名前等の個人情報を入力しない注意を表示。
- 原本サイズはWikimedia Commonsの各写真・史料のファイル説明で照合（2026-12-08）。高精細画像の配信・実機の操作性はブラウザ検証が必要。
- テスト: `node --test flight/flight.test.cjs flight/museum.test.cjs`。

## v1.7.0 地球のものさし
- ミュージアムのトップと対象展示から開く独立した比較モジュール。12地点を建造物の高さ3、山の標高3、登録面積6に分類。A/Bの比較対象をカードで選択し、同一単位の比を計算。棒の長さ、面積を表す正方形（一辺は面積比の平方根）をCSSで描画する数学的な図であり実物のイラストではない。25mの長さ、富士山の標高、10km四方の面積と比較。表示する値は適宜丸める。
- 各展示に測定範囲と一次情報へのリンクを表示。UNESCOのProperty（ha）を100で割ってkm²に換算し、緩衝地帯は除く。大ピラミッドは建造当時、姫路城は大天守建物のみ、自由の女神は台座込み、エベレストは2020年の両国共同発表。
- クイズ6問、端末内の達成記録（sekaiisan-scale-v1）、パスポートの達成数に連携。画像追加はなし。実ブラウザ検証は未実施。

## v1.8.0 地球探検ミッション
- 既存の地球儀・フライト・到着画面・パスポート・ミュージアムから開く独立した expedition.js / expedition.css のミッションボード。16の総合目標、6段階の探検家ランク、6地域の訪問状況、未達成の学習先を提案し各機能へ移動する。画像がなくても利用でき、地図が準備できない場合は飛行系の開始を無効化する。
- 訪問、異なる完走コース、操縦、時間スタンプ、観察完了、大きさクイズを既存の端末内記録から集計。別の経験値ストレージは持たない。重複・無効キーは除外し、既存の登録データの地域を使用。日本の展示地点はアジアとして数える。複数地域の世界遺産は該当地域を数える。
- ランクは達成した異なるミッションの個数（0/2/5/8/12/16）で決め、追加機能の解放条件・課金・連続ログインを設けない。既存の進捗を引き継ぐ。観察と訪問の総合ミッションは同じ遺産キーの積集合を使う。
- ミュージアムの大きさ比較に直接移動。既存の旅の途中では飛行・操縦の新規開始を無効化し、観察・大きさの利用は可能。実ブラウザでのUI・公開サイト検証は別途必要。
- テスト: `node --test flight/*.test.cjs`。

## v1.9.0 冒険のエントランス
- 独立した entrance.js / entrance.css の全画面ロビー。通常アクセスではブラウザのセッション内で初回だけ開く。ハッシュ付き遺産直接リンクは従来どおり、次回から地球儀優先の設定も端末保存。地球儀の入口と従来の3つの直接ボタンを維持。
- 富士山・マチュ・ピチュ・イグアス・ギザの既存クレジット付き写真を手動で切り替える。自動再生なし。8つの体験カード、探検家ランクと既存の訪問記録を表示。写真OFF、読み込み失敗、外部接続不可でも文字とボタンで操作可能。新規画像素材は追加していない。
- 地図準備状態をロビー表示中のみ監視。飛行系は準備完了後に利用可、地図不要のミュージアム・ものさし・ミッション・基本情報は先に利用可。モーダルを閉じてから遷移、深いリンク時に閉じる。地図の初期位置は入口表示の影響を受けない。
- 前版の世界遺産・地図データ・端末記録は維持。ブラウザ実機、画像の外部配信、公開反映は未確認。ギザ再現画本体は未配置。

## v1.9.1 品質改善・回帰検証
- 地図のライブラリ取得をミラーごとに7秒で切り替え、地図準備に15秒以上かかった場合は代替学習機能を案内。準備完了すれば入口の飛行ボタンを復帰させる。深いリンクの説明は地図を待たずに開く。
- 旧地球儀のクリック処理をパネルと地図に限定し、モーダル・フライト内イベントを除外。地図未準備時のカメラ操作をガード。写真の遅延取得を観賞中の同一地点にだけ反映し、次の1地点を先読み。写真カードは640pxサムネイル、メイン風景は1280px。高精細展示は従来の明示操作のみ。終了時の画像ノード解放・タイマー停止。小画面のフライト操作バーをスクロール可能に。
- 自動テスト: `node --test flight/flight.test.cjs flight/museum.test.cjs flight/scale.test.cjs flight/expedition.test.cjs flight/entrance.test.cjs flight/quality.test.cjs`。ブラウザスモーク: `npm install --no-save playwright@1.56.1 && npx playwright install chromium && node --test flight/browser-smoke.cjs`。外部通信を遮断したChromiumで320/768/1440幅、深いリンク、展示・保存、クイズ・ミッション、入口設定を確認するテスト。実際のWebGL描画・外部画像・端末音声は別途確認が必要。テストの実行結果はCIを参照。

## v1.9.2 展示・描画品質
- エベレスト、ヨセミテ、タージ・マハルの実写3地点を追加（写真展示は12地点）。撮影者・ライセンス・原画像サイズ・原本へのリンクを登録。自然・歴史コースにも適用。外部配信の接続状況によっては地図に戻る。
- Commonsのファイルページに掲載される330/960pxの標準サムネイルをsrcsetで切替。観賞は1280px、明示的な高精細表示は従来どおり。MapLibre GL JS 5.24.1に更新（同5系の修正リリース）。
- ChromiumでローカルMapLibreとソフトウェアWebGLを使い、実際の地球儀を初期化する2つのテストを追加。フライトの停止・展示・再開待機・スキップ・復元、自力操縦・到着・スタンプ。衛星タイルや音声の実環境テストではない。

| 新規展示 | 原本サイズ | 撮影者・ライセンス | 出典 |
|---|---|---|---|
| エベレストとクンブ氷河 | 5848 × 4387 | Matheus Hobold Sovernigo / CC BY-SA 4.0 | [原本](https://commons.wikimedia.org/wiki/File:Mount_Everest_from_Kala_Patthar.jpg) |
| ヨセミテ渓谷 | 6327 × 4200 | Williamgayde / CC BY-SA 4.0 | [原本](https://commons.wikimedia.org/wiki/File:Yosemite_Valley_from_Tunnel.jpg) |
| タージ・マハル | 4000 × 3000 | Nitish kumar / CC BY-SA 3.0 | [原本](https://commons.wikimedia.org/wiki/File:Taj_Mahal%2C_19_May_2012.jpg) |

### WebGL検証の診断強化（v1.9.2）
前回CIでは地図なしの5項目は成功、実地球儀2項目は初期化待ちで失敗。ライブラリ、地形データ、コンストラクタ、スタイル、ソース、マーカー、準備完了の段階を地図要素に記録し、コンソールに失敗原因を出す。テストは通常Chromiumの新ヘッドレスとローカルの最小グローブを併用し、失敗時にステージ・コンソール・リクエスト失敗をログに出す。実ブラウザの結果で判断する。

## v1.9.3 地球儀の起動障害修正
- CIの最小グローブ検証は正常。アプリの診断ログは `Earth globe library failed: Illegal invocation`、ライブラリ段階、canvasなしを示した。ブラウザネイティブのタイマーを別オブジェクトのメソッドとして実行していた点を、windowを受け手にするアロー関数に修正。直接の実ブラウザ回帰テストを追加。
- 外部ネットワーク遮断下で地球儀の初期化・飛行・操縦の実地テストを再実行。実機や外部素材の配信状況は別途検証。

## v1.10.0 EARTH CINEMA 実写映像
- 3地点の実写を登録。富士山（Nesnad、安定化Hike395、CC BY-SA 3.0）、イグアス（Arian Zwegers、CC BY 2.0）、ヨセミテ（G. Edward Johnson、CC BY 4.0、夕景タイムラプス・山火事の煙）。Commonsの原本・ライセンス、撮影時映像であること、無音で一部を再生することを明示。アプリで映像を生成したり、空撮でない映像を空撮と称したりしない。
- 対応地点の接近段階から1本だけ先読みし、実際の playing イベントで地図／写真の上にフェード。標準480p、高画質720pまたは1080p、OFFの選択。動きを抑える設定・画像OFF・夜コースでは動画を取得しない。データセーバー環境の初期設定OFF。6秒の再生待ち・停滞、エラー・非対応時は写真または地図にフォールバック。停止・スキップ・退出で再生や通信を停止。短い動画は終端で停止しループしない。
- 実写3地点専用のシネマツアー（自由飛行扱い）と通常コースでの動画観賞を追加。富士山・イグアスは24秒の観賞、ヨセミテは14秒。元の7コースと記録互換性を維持。
- Commonsの原本ページと480p/高画質のトランスコード完了情報は2026-12-08確認。配信URLはCommonsの形式から組み立て、外部の動画バイナリ自体の再生は未確認。再生できない場合のフォールバックを備える。ブラウザテストは小さなローカルWebM（テスト用）で実デコード、無音、自動再生、停止、解除、失敗時写真、動き抑制を確認する。外部素材の配信・実機の鑑賞品質は別途検証。
