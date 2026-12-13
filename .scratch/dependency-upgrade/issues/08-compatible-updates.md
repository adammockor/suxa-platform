# Aktualizovať kompatibilné závislosti

Status: ready-for-agent
Blocked by: 07

## Cieľ a rozsah

Po schválení #07 zafixovať podporovaný Node LTS a pnpm. Aktualizovať kompatibilné patch a minor verzie vrátane nepriamych závislostí.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Bez nesúvisiacich migrácií. Stripe a Resend ponechať v rovnakej major verzii, pokiaľ bezpečnosť alebo kompatibilita nevyžaduje zmenu.
- [x] Zdokumentovať zostávajúce nálezy a ich dosah.

## Overenie

Overiť inštaláciu s --frozen-lockfile a porovnať testy, build, typy a audit s #01 a #07.

## Comments

### 2026-12-12 · Aktualizácia nad ad77809 po schválení #07

Verziu [Node LTS](https://nodejs.org/en/download/current/) určuje `.node-version` (26.14.0), engines povoľuje 26.x. Pole packageManager určuje pnpm 10.19.0 z #01. Bez zmeny globálneho prostredia, aplikačného kódu či externých služieb.

V lock súbore sa zmenilo 12 z 34 priamych verzií. pnpm zvýšil aj dolné hranice niektorých už nainštalovaných verzií. Next 14.2.35, React 18.3.1, Stripe 12.18.0, Stripe JS 1.54.2 a Resend 2.1.0 zostali rovnaké.

| Oblasť | Zmeny nainštalovaných verzií |
|---|---|
| Radix UI | Avatar 1.1.10 → 1.3.4, Collapsible 1.1.12 → 1.2.4, Label 2.1.7 → 2.1.20, Radio Group 1.3.8 → 1.5.4 |
| Dáta a štýly | Supabase JS 2.76.1 → 2.120.0, Tailwind 3.4.18 → 3.4.19 |
| Typy | @types/node 20.19.23 → 20.19.43, @types/react 18.3.26 → 18.3.32 |
| Nástroje | Autoprefixer 10.4.21 → 10.7.1, PostCSS 8.5.6 → 8.5.35, eslint-config-next 13.4.3 → 13.5.11, eslint-plugin-tailwindcss 3.18.2 → 3.18.3 |

Aktualizácia v povolených rozsahoch zahŕňa napríklad qs 6.17.2 a cross-spawn 7.1.2. Dve výnimky v pnpm.overrides menia presne vyžadované nepriame verzie. Next 14.2.35 dostane PostCSS 8.5.35 namiesto 8.4.31. Supabase CLI 1.226.4 dostane tar 7.5.24 namiesto 7.4.3. Pri zmene rodičovskej verzie výnimku odstrániť a skontrolovať nový strom.

### Overenie oproti [#01](01-inventory-and-audit.md) a [#07](07-review-test-coverage.md)

- `pnpm install --offline --frozen-lockfile --ignore-scripts` prešlo v novej kópii bez node_modules s naplneným lokálnym úložiskom aj v koreňovom projekte. Bez skriptov chýba binárka Supabase CLI. Jej inštalácia ani funkčnosť neboli overené.
- `pnpm build` v čistej kópii prešiel so syntetickými hodnotami, rovnako ako #01 preskočil validáciu typov. Prvé načítanie /signin a /signup podľa buildu stúplo zo 162 na 180 kB, middleware zo 71,9 na 87,9 kB.
- `tsc --noEmit --incremental false` pred buildom aj v koreni vrátil kód 2. Výstup je identický s #01 vrátane všetkých 10 chýb.
- `pnpm test --no-cache` v oboch kópiách prešlo so 71 úspechmi a 5 preskočenými kontrolami. Pri `TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 pnpm test --no-cache` zlyhalo rovnakých päť kontrol ako v #07. Ide o čítanie adresára, zápis profilu, časy Stripe, anonymný checkout a URL portálu. Žiadne nové zlyhania. Bez overenia prehliadača, nasadenia a živých integrácií.

### Audit npm

Oba príkazy `pnpm audit --prod --json` a `pnpm audit --json` vrátili 1 pre zostávajúce nálezy. Počty podľa metadata.vulnerabilities sa medzi rozsahmi prekrývajú. V #01 ešte nebol Vitest.

| Strom | Nízke | Stredné | Vysoké | Kritické | Spolu |
|---|---:|---:|---:|---:|---:|
| Produkčný #01 | 5 | 32 | 37 | 4 | 78 |
| Produkčný #08 | 2 | 16 | 9 | 3 | 30 |
| Celý #01 | 5 | 44 | 73 | 5 | 127 |
| Celý #08 | 2 | 19 | 30 | 3 | 54 |

- Next má 26 záznamov vrátane všetkých troch kritických a deviatich vysokých v produkčnom strome. Kritické nálezy podľa #01 sa týkajú Windows a optimalizácie AVIF/SVG. Dopad na nasadenie nebol overený. Najvyššia dostupná 14.x je 14.2.35. Prioritou zostáva [#10](10-nextjs-react-migration.md).
- Štyri stredné produkčné nálezy patria glob a minimatch cez formátovanie HTML v Resend. Opravy podľa auditu vyžadujú vyššie hlavné verzie. Dosah na vstupy používateľov nie je potvrdený. Pri ďalšom [posúdení SDK](../../maintenance/issues/04-sdk-review.md) overiť ich odstránenie.
- Vývojový tar 7.5.24 cez Supabase CLI už nemá pôvodný kritický nález, ale zostáva 21 vysokých a jeden stredný. Osem vysokých identifikátorov pribudlo oproti #01. Riziká zahŕňajú spracovanie odkazov pri rozbaľovaní archívov a nedostupnosť procesu. Audit vyžaduje tar 8.x, pre niektoré nálezy aspoň 8.0.2. Pred povolením inštalačných skriptov preveriť kompatibilnú migráciu CLI. Úplný audit zahŕňa aj ďalšie výskyty glob vo vývojovom strome.

Výsledky sú základom pre [#09](09-supabase-migration.md). Nepotvrdzujú bezpečnosť nasadenia.
