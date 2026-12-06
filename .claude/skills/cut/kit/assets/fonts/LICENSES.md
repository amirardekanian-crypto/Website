# Fonts in the kit

Every font here is under the **SIL Open Font License 1.1**: free for commercial use (videos, reels, ads, products), may be bundled and shared, may not be sold on its own.
A video or image made with the fonts is not a "derivative": there is nothing to credit and nothing to pay. Each font has its licence text next to it (`*-OFL.txt`).
Files were fetched on 2026-10-02 from the designers' own release pages or from the Fontsource packages (Google Fonts builds, jsDelivr). Only the Arabic-script part of the Fontsource builds is kept
(Persian letters, Persian digits, ZWNJ, the Persian comma and question mark all checked with fontTools; Lalezar has no glyph for ZWNJ, which the browser handles itself).

| Font (CSS family) | Files | Designer / project | Version | Source | Looks like |
|---|---|---|---|---|---|
| Vazirmatn | Vazirmatn-Variable.woff2 (100-900) | Saber Rastikerdar | 33.003 | github.com/rastikerdar/vazirmatn | clean, neutral, the reel default |
| Estedad | Estedad-Variable.woff2 (100-900) | Amin Abedi | 8.5 (2026-03-20) | github.com/aminabedi68/Estedad, release 8.5 | modern, a little geometric, friendly |
| Mikhak | Mikhak-Black.woff2, Mikhak-Bold.woff2 | Amin Abedi | 3.4 | github.com/aminabedi68/Mikhak, release 3.4 | soft, monoline, half handwritten |
| Lalezar | Lalezar-Regular.woff2 | Borna Izadpanah (Google Fonts) | 1.004 | Fontsource `@fontsource/lalezar` | chunky vintage poster display |
| Noto Kufi Arabic | NotoKufiArabic-Black.woff2, -Bold.woff2 | Google, Noto project | 2.109 | Fontsource `@fontsource/noto-kufi-arabic` | wide geometric Kufi, strong |
| Noto Sans Arabic | NotoSansArabic-Variable.woff2 (100-900) | Google, Noto project | 2.012 | Fontsource `@fontsource-variable/noto-sans-arabic` | neutral, very readable |
| Playpen Sans Arabic | PlaypenSansArabic-Variable.woff2 (100-800) | TypeTogether (Google Fonts) | 2.000 | Fontsource `@fontsource-variable/playpen-sans-arabic` | casual handwriting |
| Amiri | Amiri-Bold.woff2, Amiri-Regular.woff2 | Khaled Hosny and the Amiri project | 1.002 | Fontsource `@fontsource/amiri` | classic Naskh, editorial |

## Not here on purpose
The fonts Iranian creators call trendy on Instagram are sold by Fontiran: Yekan Bakh, Morabba, Kalameh and Peyda are free for personal use and need a paid licence for business, web, app or video use; Dana and IRANSansX are Fontiran trademarks that need a licence; Rokh, Dibaj, Gramophone and Maneli are sold only by Fontiran (desktop, web and app licences, one-time payment). Read on Fontiran's own pages on 2026-10-02. Anjoman is also called trendy; I could not confirm its licence. None of them is downloaded or copied here. If Amir buys one, drop its woff2 into this folder and add a `@font-face` to `kit.css` and an entry to `CAPF` in `kit.js`.
Looked at on a test sheet (same Persian line, two sizes, digits, the six Persian letters) and left out: Readex Pro and Tajawal (no Persian letters in the Google build), Zain (Persian digits drawn as Latin digits),
Reem Kufi, Lemonada, Aref Ruqaa, Vibes, Rakkas, Changa, Alexandria, Kufam (too wide, too ornate or hard to read at caption size), Cairo, Almarai, Rubik, Mada, IBM Plex Sans Arabic, Noto Naskh Arabic, Scheherazade New,
Harmattan, Markazi Text, El Messiri, Baloo Bhaijaan 2 (fine or close to one that is kept, but nothing new for a caption).

Barlow and Barlow Condensed (Barlow-900, BarlowCondensed-700/900): Jeremy Tribby, SIL Open Font License 1.1 (Google Fonts). Used for English words and the cover ending.
