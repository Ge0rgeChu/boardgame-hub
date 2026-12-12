# Table fonts

Locally hosted, variable Noto Sans SC and Noto Serif SC subsets from the official
[Google Fonts repository](https://github.com/google/fonts/tree/main/ofl).
Downloaded September 30, 2026. Upstream copyright and SIL OFL 1.1 notices are
preserved in `NotoSansSC-OFL.txt` and `NotoSerifSC-OFL.txt`.

- UI, rules, buttons and tabular figures: Noto Sans SC, CSS alias `Table Sans`.
- Game titles, chapters and card names: Noto Serif SC, CSS alias `Table Serif`.
- Latin and Chinese are separate WOFF2 subsets. `font-display: swap` keeps text
  visible while the local font files load. No external font requests at runtime.
- Active Chinese faces are split into critical hall glyphs and the remainder.
  The browser loads the remaining glyphs when a game, manual or tutorial needs
  them. Original Latin/CJK files remain available for old tabs and rollback.
- Subsets cover interface text in app/components/lib plus Latin and punctuation.
  Other characters in player names/chat use the system Chinese fallback.

`manifest.json` records byte sizes and the SHA-256 of the downloaded source TTFs.
To regenerate after adding Chinese copy, install Python `fonttools` and `brotli`
in a tooling environment, then run:

```
python scripts/subset-fonts.py PATH_TO_SOURCE_FONTS
```

The command above keeps its original four-file behavior. For the current split
layout, run the following instead; it preserves those four files byte-for-byte:

```
python scripts/subset-fonts.py PATH_TO_SOURCE_FONTS --split-hall
python scripts/subset-fonts.py PATH_TO_SOURCE_FONTS --check-split
```

CI can run `python scripts/subset-fonts.py --check-split` without the source TTFs.
It uses the retained complete CJK files as the metrics and variable-axis baseline,
checks recorded WOFF2 hashes, source-provenance consistency and current interface
CJK coverage, and makes no network requests. Supplying the source directory also
verifies the upstream TTF hashes. The verified tooling is fontTools 4.51.0 and
Brotli 1.2.1 on Python 3.12.

The critical Sans set comes from `components/game-hall.tsx`, including its boot
message, punctuation and image descriptions. The Serif set comes from the hall's
literal headings, game titles and the `*.title` keys of its text dictionary. The
rest face contains every other character
in the original CJK subset, so the union stays identical. Existing Latin files,
font families, weight ranges, metrics and `swap` behavior stay the same. If new
interface glyphs are absent from the original files, regenerate the four originals
first, then split them. The read-only check verifies actual cmap coverage, disjoint
partitions, CSS ranges, variable axes, metrics, source hashes and manifest sizes.

The source folder must contain `noto-sans-sc.ttf`, `noto-serif-sc.ttf` and the two
license files. Official originals:

- https://github.com/google/fonts/blob/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf
- https://github.com/google/fonts/blob/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf

The generated files are assets, so normal development and deployment need no
Python installation and do not download fonts during the build.
