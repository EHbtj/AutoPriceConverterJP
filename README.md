# Auto Price Converter JP

Auto Price Converter JP is an unofficial Chrome extension that displays converted prices alongside the originals on web pages. It defaults to Japanese yen (JPY), and you can choose another target currency in Settings.

[日本語の README](README_JA.md)

The toolbar popup, Settings and hover details follow Chrome’s display language. Japanese is available when Chrome uses Japanese. English is the fallback for all other languages. Source and converted number formats are configured separately in Settings.

## Install from source

1. Download and extract the source ZIP, or clone this repository. No build is required.
2. Open `chrome://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`. Keep the `_locales` folder alongside it.
4. Open the extension from the toolbar and select **Settings**. Reload web pages that were already open.

## Configure conversion

- Use the toolbar popup to toggle conversion globally or for the current site.
- Choose a target currency and configure detection for currency symbols and ISO codes. ISO code and letter-based symbol detection are off by default. Ambiguous symbols such as `$` use the currency selected in Settings.
- Use **Preview** and **Detection test** to check the display template and price detection before saving.
- Automatic rates come from the Xerrion API, with Frankfurter as a fallback. In manual mode, enter one rate per line, such as `USD=160` when JPY is the target. Each rate gives the amount in the target currency per unit of the source currency.
- Exclude domains or CSS selectors in Settings. The extension skips editable fields and runs on regular HTTP and HTTPS pages.

The extension processes web page text locally and contacts external APIs to retrieve exchange rates. Converted prices are estimates and may differ from payment rates.

## Run tests

Run `node --test tests/*.test.cjs` from the repository root. To run the DOM regression tests with mocked rates and settings, open `tests/dom-harness.html` in Chrome.

## License

Licensed under GPL-3.0-or-later. This project builds on [Xerrion’s Auto Price Converter](https://github.com/Xerrion/auto-price-converter). See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
