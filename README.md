# Auto Price Converter JP

[日本語](#日本語) | [English](#english)

## 日本語

**Webページの外貨価格を、元の表記を残したまま日本円などで併記するChrome拡張機能**

ポップアップ、詳細設定、ホバー時の換算詳細は Chrome の表示言語に従います。日本語の Chrome では日本語、それ以外では英語で表示されます。価格の数値形式は設定画面で個別に選べます。

2027-01-01 / 非公式改良版 / GPL-3.0-or-later

### 1. インストール

1. 元の Auto Price Converter、MyGadgets、その他の自動換算拡張機能が有効なら、競合防止のためまず無効にします。
2. インストール用 ZIP を解凍します。解凍先には manifest.json が直接存在する必要があります。
   - 例: D:\GitHub\AutoPriceConverterJP
   - ソース版 ZIP もそのまま使用できます。Node.jsやBunによるビルドは不要です。
3. Chromeのアドレスバーに **chrome://extensions/** と入力します。
4. 右上の「デベロッパー モード」を有効にします。
5. 「パッケージ化されていない拡張機能を読み込む」をクリックして、manifest.json のあるフォルダを選択します。
6. 拡張機能をピン留めし、アイコンをクリックします。「詳細設定」を開き、必要な設定を保存します。
7. 既に開いているWebページは一度再読み込みします。

Chromeの標準機能により、通常のHTTP/HTTPSページのテキストへアクセスできる拡張機能として扱われます。
ZIPファイルを直接読み込むのではなく、展開したフォルダを指定してください。

### 2. 推奨初期設定

| 項目 | 推奨値 |
|---|---|
| 自動換算 | ON |
| 換算先 | JPY |
| 通貨記号の検出 | ON |
| ISO通貨コードの検出 | OFF（必要時ON） |
| ISOコードの空白必須 | ON |
| 文字ベース通貨記号 | OFF |
| $ の解釈 | USD |
| ¥ / ￥ の解釈 | JPY |
| 小数点以下 | 1桁（微小な部品単価には3〜6桁） |
| 3桁区切り | ON |
| 表示フォーマット | `{original} ({symbol}{converted})` |
| ホバー詳細 | ON |
| フォーム全体を除外 | OFF（必要時ON） |
| ボタンとコードの除外 | ON |
| レート | 自動 |
| 手数料 | 0% |

$1.0 は USD=160 の固定レートなら $1.0 (¥160.0) と表示されます。

「詳細設定」→「表示形式」→「ホバー時の表示項目」で、換算結果や適用レートなどを個別に選べます。初期状態では全項目が選択されており、すべて外すとホバー詳細は表示されません。
「レートの小数点以下」は基準レートと適用レートに適用されます。「自動」または固定の0〜12桁を選べます。
「通貨の表記」では、換算結果と基準レートの通貨をコード（USD・JPY）または記号（$・¥）で表示できます。

### 3. 通貨検出と誤検出対策

- 通貨記号とISOコードの検出は独立したスイッチです。
- 記号は $ / € / £ / ¥ / ￥ / ₹ / ₩ / HK$ / CA$ / CN¥ などに対応します。
- ISOコードは上流プロジェクトの通貨リストに含まれるコードのみ。大文字で判定します。
- ISOコードは通常 USD 100 / 100 USD のように空白を要求します。設定を解除すると USD100 / 100USD も対象です。
- デフォルトでは RM / kr / Rp など文字のみの通貨記号を認識しません。有効時も空白を要求します。
- 部品型番の内部、裸の数値、負号の付いた金額、通貨不明の文字列は原則対象外です。
- 元通貨と換算先が同一の場合、追記しません。
- 地域の桁区切りが違う場合は入力側の数値形式を変更してください。

| 文字列 | 初期設定での検出 |
|---|---|
| $0.025 | USD 0.025 |
| €1,234.56 | EUR 1234.56 |
| CA$5 | CAD 5 |
| USD 12.50 | 対象外（ISOコードONで検出） |
| 1555C | 対象外 |
| GRM1555C1H472JE01D | 対象外 |
| STM32F103C8T6 | 対象外 |
| 1234 | 対象外 |

設定画面の「検出テスト」で任意の文字列の結果を確認できます。入力文字列は端末内のみで処理します。

### 4. 表示書式

「表示形式」で、換算部分の文字サイズ、文字色、太字、斜体、下線を設定できます。「換算部分に背景色を付ける」をオンにすると、換算時に追加された文字に選択した背景色が付きます。設定は保存前に表示プレビューで確認できます。

| プレースホルダー | 意味 |
|---|---|
| {original} | 元の価格（原文） |
| {converted} | 小数点と桁区切りを設定した換算額 |
| {symbol} | 換算先の通貨記号 |
| {currency} | 換算先のISOコード |
| {source} | 換算元のISOコード |
| {rate} | 手数料込み適用レート（有効数字8桁） |

書式には {original} を1回、{converted} を1回以上含めます。
例: `{original} [約 {converted} {currency}]`。換算部のみ文字色とサイズを変更できます。
ホバーすると、元の金額、換算額、基準レート、上乗せ手数料、適用レート、取得元、レート日付、取得日時を表示します。

### 5. 為替レート

#### 自動取得（初期値）

上流プロジェクトと同じ Xerrion API の /rates/latest にアクセスし、失敗時は Frankfurter v1 を使用します。APIキー不要。
- https://apc-api.xerrion.io/rates/latest
- https://api.frankfurter.dev/v1/latest?base=EUR

EUR基準の通貨テーブルから、換算先レート÷換算元レートで計算します。12時間キャッシュし、1時間ごとのアラームで期限を確認します。
通信失敗時は最後に取得したキャッシュを利用します。「キャッシュ利用の注意」が有効な場合、24時間を超えたキャッシュはホバー詳細で注意表示します。キャッシュも無ければ未換算のまま表示し、架空のレートは使いません。
設定画面またはポップアップの「レート更新」で手動再取得できます。自動モードで取得できない通貨は換算しません。
Frankfurter v1 は非推奨ですが、公式ドキュメントでは継続提供と記載されています。

#### 手動取得（固定）

換算先をJPYにし、手動モードで以下を入力してください（数字は説明用の仮定）。

```
USD=160
EUR=175
CAD=115
```

これは元通貨1単位あたりの換算先の金額です。換算先を変更する際は固定レートも変更してください。
手数料率を設定すると「元の金額 × レート × (1 + 手数料率 / 100)」です。
換算額は参考値であり、カード決済等の最終金額を保証しません。

### 6. 除外設定・サイトごとの設定

入力欄、textarea、select/option、contenteditable、role=textbox、combobox、spinbutton、searchbox、script、style、SVG、hidden 要素等は常に除外します。
フォーム全体を除外すると価格が form の中にあるサイトでも換算しなくなります。通常はフォーム全体除外OFFがおすすめです。
ボタン、pre/code等の除外は設定で切り替えられます。

CSSセレクタ例（1行に1つ）:
```
.part-number
.product-sku
#checkout-total
[data-testid="sku"]
```

除外サイトは example.com のようにドメインを1行ずつ入力します。サブドメインも対象です。
ポップアップから現在のサイトの有効・無効を設定すると、リストより優先されるサイト別上書きが保存されます。
全体OFFはサイト別設定より優先されます。

### 7. 動的変換と復元

MutationObserverで追加・変更されたDOMを検出し、再換算します。自身が挿入した要素は専用属性で管理し、二重換算を防ぎます。
価格のみのテキストノードは可能な限り元のノードを保持するため、サイト側のテキスト更新にも対応します。
ポップアップの全体OFFやサイトOFF、設定変更時に、元の価格のテキストに戻ります。
Chromeの拡張機能管理画面から直接無効化・削除した場合は、スクリプトが停止して復元できない場合があるためページを再読み込みしてください。

### 8. テストと制約

#### 実行済み
- Node.js 24 による価格検出、型番、数値形式、設定、換算、APIモック、キャッシュ、manifestの検証。46件合格。
- JavaScript構文チェック、ZIP構造確認。
- 元リポジトリのLICENSE、関連する実装ファイルの取得・確認。

#### 未実行
実行環境に実際の Chromium 本体が存在しないため、Chromeに読み込んだE2E確認・Webストア実機テスト・外部為替APIへの実通信は未実行です。
LCSC / DigiKey 等の実サイトでの互換性も未確認です。

ソース版の tests/core.test.cjs、tests/background.test.cjs を実行できます。
```powershell
cd D:\GitHub\AutoPriceConverterJP
node --test tests/*.test.cjs
```
tests/dom-harness.html はChromeで直接開くと、設定・レートをモックしたDOM回帰テストが動きます（拡張機能のインストール不要）。
実機テストは、ソース版フォルダで以下を起動し、http://localhost:8000/tests/extension-fixture.html を開きます。
```powershell
python -m http.server 8000
```
拡張機能を有効にし、固定レート USD=160 / EUR=175 を設定すると目視確認できます。

#### 現時点の対象外・注意事項
- 単一テキストノード内の通貨表記に加え、通貨記号・整数・小数が同じ価格欄のインライン要素に分かれていても、欄全体がひとつの価格なら換算します。
- iframe内部、WebサイトのShadow DOM内部、画像・Canvas・CSS疑似要素、Chrome内部ページおよびWebストアなどChromeが注入を制限するページは対象外です。
- WebページのDOMを変更するため、特殊なフレームワーク、仮想スクロール、編集可能状態へ変化する要素などではサイトによって影響が出る可能性があります。問題があればサイト別除外を使用してください。
- 負数、指数表記、全角数字や特殊な数値書式、通貨の推定、複数通貨の曖昧な混在表記には対応していません。
- 省略された記号（例: $、¥）は文脈から推測せず、指定された既定通貨として扱います。
- 型番の中のASCII英数字の境界などを確認しますが、全ての誤検出を完全に防ぐものではありません。
- 通貨データは上流の主要通貨リストを採用しています。自動取得の実際の対応数はAPIごとに異なります。

### 9. ソース構成

| ファイル | 役割 |
|---|---|
| manifest.json | Chrome Manifest V3 |
| currencies.js | 上流の通貨データおよび記号マッピング |
| core.js | 価格検出・換算・書式・設定 |
| content.js | DOM走査・ホバー詳細・監視・復元 |
| background.js | 為替API・キャッシュ・アラーム |
| options.html / options.js | 日英対応の詳細設定 |
| popup.html / popup.js | サイト単位の切り替え |
| i18n.js / _locales/ | 日英の翻訳 |
| ui.css | UIスタイル |
| tests/ | ソース版に付属するテスト |
| LICENSE / NOTICE.md | GPLライセンスと上流帰属 |

### 10. ライセンス

Auto Price Converter (Copyright (C) 2026 Xerrion) の改変版です。
元プロジェクト: https://github.com/Xerrion/auto-price-converter
元ライセンス: GNU General Public License version 3 or any later version (GPL-3.0-or-later)。
LICENSEを原文のまま同梱し、NOTICE.mdに確認した元ソースの識別子と変更内容を記載しました。
依存パッケージなしでChromeに直接読み込めるよう、WXT/Svelte構成から純JavaScript版へ再構成した派生版です。元のGit履歴全体や全機能を引き継いだforkではありません。
MyGadgetsのソースや画像は使用していません。
GPLの条件に従って再配布・修正できます。無保証です。

## English

Auto Price Converter JP is an unofficial Chrome extension that displays converted prices alongside the originals on web pages. It defaults to Japanese yen (JPY), and you can choose another target currency in Settings.

The toolbar popup, Settings and hover details follow Chrome’s display language. Japanese is available when Chrome uses Japanese. English is the fallback for all other languages. Source and converted number formats are configured separately in Settings.

### Install from source

1. Download and extract the source ZIP, or clone this repository. No build is required.
2. Open `chrome://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`. Keep the `_locales` folder alongside it.
4. Open the extension from the toolbar and select **Settings**. Reload web pages that were already open.

### Configure conversion

- Use the toolbar popup to toggle conversion globally or for the current site.
- Choose a target currency and configure detection for currency symbols and ISO codes. ISO code and letter-based symbol detection are off by default. Ambiguous symbols such as `$` use the currency selected in Settings.
- Use **Preview** and **Detection test** to check the display template and price detection before saving.
- Automatic rates come from the Xerrion API, with Frankfurter as a fallback. In manual mode, enter one rate per line, such as `USD=160` when JPY is the target. Each rate gives the amount in the target currency per unit of the source currency.
- Exclude domains or CSS selectors in Settings. The extension skips editable fields and runs on regular HTTP and HTTPS pages.

The extension processes web page text locally and contacts external APIs to retrieve exchange rates. Converted prices are estimates and may differ from payment rates.

### Run tests

Run `node --test tests/*.test.cjs` from the repository root. To run the DOM regression tests with mocked rates and settings, open `tests/dom-harness.html` in Chrome.

### License

Licensed under GPL-3.0-or-later. This project builds on [Xerrion’s Auto Price Converter](https://github.com/Xerrion/auto-price-converter). See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
