# Attribution and modification notice

This is **Auto Price Converter JP**, a non-official modified Chrome extension.
Modified on 2027-01-01 for Japanese users and strict price detection.

Original project: [Xerrion/auto-price-converter](https://github.com/Xerrion/auto-price-converter).
Copyright (C) 2026 Xerrion. Original licensing terms: GNU GPL version 3 or any later version.
The entire modified source is distributed under those terms. See the verbatim LICENSE file.

Upstream version inspected: package.json v3.1.0 (main branch). Individual files inspected (Git blob identifiers):
- src/lib/types.ts — 6227ae85ae20898263e901f25250d82d40f0d0eb (currency metadata / symbol map directly retained and extended in currencies.js)
- src/lib/exchangeRates.ts — 2e24d82cb2bbc4b8fdd8a1494d3b9f3302ed8768 (EUR-based cross-rate and backend design adapted)
- src/content/parsers/priceParser.ts — c9db95082d6daa8e47f3187aad3c6e76f57d895b (parser reviewed; detector rewritten for configurable strict matching)
- src/content/parsers/formatter.ts — 32a8d2580e2d44de6c594fb2f6fa545e80a98c10 (cached Intl number formatting adapted)
- src/entrypoints/content.ts — 1004d54932f35bb03051982c950f9ba445d0befe (scan/revert/observer lifecycle reviewed and adapted)
- src/content/utils/revert.ts — 1be26853d613c2d49de2170509a22490b4159a86 (restoration concept adapted)
- [Upstream LICENSE](https://github.com/Xerrion/auto-price-converter/blob/main/LICENSE) — Git blob `5550aed93eca21cff65a03e4f3d5472f74a858d7`. The bundled LICENSE matches this upstream blob byte for byte.

The package is a dependency-free, native Chrome Manifest V3 port/derivative, not a full Git fork or a drop-in WXT build. UI and icons were created for this modified version; no MyGadgets code or assets are included. No third-party runtime libraries are bundled. Corresponding source files are included unminified in the installation ZIP, and the source ZIP additionally contains the tests and documentation.

Without warranty. Not affiliated with the original project or any rate service.
