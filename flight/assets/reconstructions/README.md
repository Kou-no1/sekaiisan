# 歴史再現画のアセット

アプリは w-86.webp が配置されて実際に読み込めた場合のみ表示する。未配置時は説明にフォールバックし、教員向けの端末内プレビューも使用できる。

| key | path | size | source |
|---|---|---|---|
| w-86 | flight/assets/reconstructions/w-86.webp | 1536×1024 / 459860 bytes | GPT Images・まなびたね |

画像の SHA-256: `8b16a08604afefa17f5303a0514c8fa657dc6b3100385c11c9d780f64f178e47`。
生成されたWebPはアプリ用素材パックに収録。今回のコミットに画像バイナリは含まれていない。

史実に基づく部分（石灰岩の外装）と推定・演出（景観、人物、作業、光、建物細部）を明示する。教材用イメージであり厳密な考古学復元図ではない。SVG・擬似写真は使用しない。追加の再現画は実際に生成・確認後に登録する。

## v1.16 新しい試作
GPT Imagesで1536×1024原本を生成、WebP（413592 bytes）に変換。予定パス: flight/assets/reconstructions/w-86-v116.webp。SHA-256: d1045ca50689a6f6331e88aff4dbc4896b9d2aa3f6076a0a75e8146ab32d10af。バイナリは別素材、GitHub未配置。現在写真比較と端末内プレビューを実装。石灰岩外装はエジプト観光・考古省の資料を確認。入口・川・周囲の景観は推定であり、建築細部は監修前。公開前にバイナリ配置と視覚レビューを行う。

### v1.18.1 配置検証
`node flight/check-reconstruction.cjs --require-assets` をリポジトリ直下で実行すると、実ファイルのSHA-256・容量・画像形式・寸法が台帳と一致する場合だけ成功する。通常の回帰テストは未配置を明示し、厳密モードでは未配置も失敗とする。配布素材パックのWebPは別途 `flight/assets/reconstructions/w-86-v116.webp` に置く。監修の承認は別工程。

### v1.18.2 安全な素材配置
別配布ZIPを展開した後、開発ブランチのリポジトリ直下で `node flight/install-reconstruction.cjs <展開した素材フォルダ>/flight/assets/reconstructions/w-86-v116.webp` を実行。入力ファイルのSHA-256・寸法・容量を検証し、同じ素材が既にあれば何も変更しない。異なる既存ファイルがあればエラーとして上書きしない。続けて `node flight/check-reconstruction.cjs --require-assets`。git操作・公開は実行しない。本体はまだGitHub未配置、史実監修も別工程。

### v1.20.0 比較展示
4地点に比較展示と、先生が自分の画像を端末内で一時表示する機能を追加。新しい歴史再現画は未制作・未登録。ギザの別配布WebPもGitHubには未配置。生成画と歴史資料を区別し、画像をアップロード・永続保存しない。

## v1.24.0 追加構造イラスト
`w-274-v124.webp`（1536×1024 / 863156 bytes）を新規制作・WebP変換済み。台帳 `w-274-v124.json`。GitHub本体未配置、専門監修前。ギザとマチュ・ピチュのWebPは別素材パックから各々 `node flight/install-reconstruction.cjs <path/to/元のファイル名.webp>` で検証して配置。2点とも厳密検証する `node flight/check-reconstruction.cjs --require-assets` を公開前に実行。端末内一時比較は未検証ラベルを表示し、写真OFF・退出・展示切替で解放する。

## v1.25.0 追加素材
`w-668-v125.webp`（1536×1024、756204 bytes）を生成・変換済み。台帳 `w-668-v125.json`。3点のWebPを個別に既存インストーラーで配置し、`node flight/check-reconstruction.cjs --require-assets` で検証する。GitHubに本体未配置、専門監修前。姫路城は未制作（不適切な生成結果を除外）。

## v1.26.0 4遺産素材
`himeji-v126.webp`（1536×1024、738126 bytes）と `himeji-v126.json` を追加。全4点の厳密検証に拡張。先生用の一括表示では素材パックを展開しWebP4枚を選択すると、登録ファイル名・容量・SHA-256が一致する素材のみを一時的に使用。展示室を閉じる／画像OFFで解放。恒久配置は既存インストーラーで検証後、GitHub開発ブランチへ本体配置が必要。専門監修前。
