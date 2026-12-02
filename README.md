# SpoolLog

Offline-first 3D printer filament spool inventory and print cost calculator for makers and small print shops.

- **Package / Bundle ID**: `com.seorilabs.spoollog`
- **Distribution**: Google Play (`Seolee Apps`, free ad-supported via AdMob, no Play Billing, Zero-Firebase default)
- **Languages**: 15 localized UI catalogs (`en`, `ko`, `ja`, `de`, `fr`, `es`, `pt-BR`, `it`, `nl`, `pl`, `tr`, `id`, `vi`, `zh-Hans`, `zh-Hant`)

## Key Features

- **Spool Inventory**: Track PLA, PLA+, PETG, ABS, ASA, TPU, Nylon, PETG-CF, and Silk PLA with visual color reels, remaining percentage gauges, physics-based remaining meter estimates, and storage status.
- **Kitchen Scale Tare Calibration**: Subtract empty spool tare weights (built-in presets for Bambu Lab, Prusament, eSUN, Overture, Polymaker, Sunlu, Generic) from gross scale readings.
- **Print Cost Calculator**: Compute filament cost (with failure buffer), electricity, machine wear, extras, suggested selling price, margin, stacked cost breakdown chart, and spool coverage check.
- **Print Log & Automatic Deduction**: Log completed or failed prints, deduct filament automatically, and optionally restore deducted grams when deleting an entry.
- **Customer Quote Export**: Generate clean plain-text or printable HTML customer quote sheets.
- **Local Backup & Privacy**: On-device SQLite storage, JSON backup export/restore, and instant local data erasure.

## Architecture

```text
packages/product-core/   Pure TypeScript domain logic & Vitest unit tests (no RN/Expo/SDK imports)
apps/mobile/             Expo SDK 58 React Native app + Workshop Precision theme + 15 locales
  src/platform/          Platform boundary (*.tsx native @seorilabs/app-mobile-kit / *.web.tsx dev runtime)
docs/                    Product spec, release targets, ad policy, Google Play ledger, design & test plan
play-store/              Google Play config, localized ASO metadata, icons, feature graphic & screenshots
```

## Development Commands

```bash
pnpm install --frozen-lockfile
pnpm run check            # unit tests + typecheck + architecture + i18n + public hygiene + docs
pnpm run check:release    # release placeholder & required file gate
pnpm run prepare:android  # Expo CNG Android prebuild verification
```
