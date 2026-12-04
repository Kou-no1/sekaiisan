# まなびたね 紹介動画制作（レビュー版）

公開ページをPlaywrightで収録し、設定JSONからナレーション、映像・字幕・オリジナルBGM・投稿文を生成します。既存サイトやmainには変更を加えません。

## 実行
Python 3.11+, FFmpeg/FFprobe, Noto Sans CJK JP, Playwright Chromium, Pillow, NumPy が必要です。
```
pip install playwright pillow numpy
python -m playwright install chromium
docker run -d -p 127.0.0.1:50022:50121 voicevox/voicevox_nemo_engine:cpu-latest --port 50121
docker run -d -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest
python video-production/produce.py video-production/config.json --samples-only
python video-production/produce.py video-production/config.json --voice "nemo:女性2" --out review
```
WindowsはVOICEVOX/Nemoアプリ起動後、環境変数 NEMO_URL と VOICEVOX_URL を各エンジンに設定し、JP_FONT_BOLD/JP_FONT_REGULARを実在する日本語フォントへ指定。ChromiumはCHROMIUM_PATHで指定可能。
Azureは有料層契約と明示的な --allow-paid-azure、AZURE_SPEECH_REGION/KEY が必要。--voice azure:ja-JP-NanamiNeural。APIキーを設定ファイルに書かない。Edge非公式接続なし。

最初にsamples内の同一原稿を実際に試聴し、話者を選択。出力は確認用。quality.jsonの寸法、コーデック、時間、画面stillに加え、実際の音声・映像・文字切れ・クレジットを人が確認する。承認後にのみ完成版とする。字幕と音声長は実測で調整し40秒を超えるなら原稿を短くする。速度は0.95を固定。音声がない場合、BGMのみ。公開URLが使えない場合、架空画面で代替しない。

config.jsonのアプリ情報、caption、spoken、actionsを変更すれば他アプリに転用可（click/fill/pick/drag/wait/scroll/assert/ifpressed。アプリ固有のセレクターと地図待機は変更が必要）。
VOICEVOX Nemo: https://voicevox.hiroshiba.jp/nemo/term/ ／ 東北ずん子: https://zunko.jp/con_ongen_kiyaku.html ／ Azure条件: https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/allprograms
