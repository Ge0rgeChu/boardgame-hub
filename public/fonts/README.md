# Table fonts

Locally hosted, variable Noto Sans SC and Noto Serif SC subsets from the official
[Google Fonts repository](https://github.com/google/fonts/tree/main/ofl).
Downloaded September 30, 2026. Upstream copyright and SIL OFL 1.1 notices are
preserved in `NotoSansSC-OFL.txt` and `NotoSerifSC-OFL.txt`.

- UI, rules, buttons and tabular figures: Noto Sans SC, CSS alias `Table Sans`.
- Game titles, chapters and card names: Noto Serif SC, CSS alias `Table Serif`.
- Latin and Chinese are separate WOFF2 subsets. `font-display: swap` keeps text
  visible while the local font files load. No external font requests at runtime.
- Subsets cover interface text in app/components/lib plus Latin and punctuation.
  Other characters in player names/chat use the system Chinese fallback.

`manifest.json` records byte sizes and the SHA-256 of the downloaded source TTFs.
To regenerate after adding Chinese copy, install Python `fonttools` and `brotli`
in a tooling environment, then run:

```
python scripts/subset-fonts.py PATH_TO_SOURCE_FONTS
```

The source folder must contain `noto-sans-sc.ttf`, `noto-serif-sc.ttf` and the two
license files. Official originals:

- https://github.com/google/fonts/blob/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf
- https://github.com/google/fonts/blob/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf

The generated files are assets, so normal development and deployment need no
Python installation and do not download fonts during the build.
