# Prejsť na Next.js 16 a React 19

Status: ready-for-agent
Blocked by: 09

## Cieľ a rozsah

Vybrať opravené podporované vydania. Prispôsobiť cookies, formuláre, typy a lint len v potrebnom rozsahu.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [x] Zosúladiť React DOM a eslint-config-next. Zachovať správanie a vzhľad.
- [x] Nevznikli nové typové chyby. Pôvodný typový dlh rieši samostatná úloha.

## Overenie

Zopakovať kontroly z #08 a preskúmať zmeny komponentov. Neuvádzať vizuálnu zhodu ako otestovanú.

## Comments

### 2026-12-12 · Implementované

Next.js a eslint-config-next 16.5.1, React a React DOM 19.3.1. ESLint 9.39.5 kvôli kompatibilite s eslint-plugin-react 7.37.5. Odstránená výnimka pre PostCSS v Next 14. Konfigurácia TypeScriptu zodpovedá výstupu Next 16.

- Proxy zachováva matcher, overenie používateľa a prenos cookies. Test najprv zlyhal na chýbajúcom vstupe, po presune prešlo všetkých 7 kontrol callbacku a proxy.
- Registrácia a profil používajú useActionState. Formulár bráni automatickému resetu pri vrátení chyby. Dva nové testy overujú serverové vykreslenie polí, odosielacieho tlačidla a súhlasu iba pri registrácii. Checkout číta cenu z FormData. Pri kontrole zmien ostali triedy a texty zachované, odkaz na adresár používa Link.
- Čistá inštalácia cez pnpm 10.19.0 s --offline --frozen-lockfile --ignore-scripts prešla. Binárka Supabase CLI bez skriptov chýba. Prvý build v sandboxe sa zastavil pri kompilácii a bol prerušený. V druhej čistej kópii mimo sandboxu produkčný build so syntetickými hodnotami prešiel. Next upozornil na viac lock súborov vo vnorenom pracovnom adresári.
- V koreni aj čistej kópii prešlo 86 z 88 testov, dva preskočené. V režime TZ=UTC STRICT_ACCESS=1 STRICT_DATES=1 STRICT_PAYMENTS=1 zlyhali len známe [časy Stripe](../../maintenance/issues/05-stripe-timestamps.md) a [URL portálu](../../maintenance/issues/06-portal-return-url.md). V #07 prešlo 71 zo 76.
- Lint bez chýb, dve upozornenia na img v Logo a Footer. Build naďalej preskakuje typy. Samostatné tsc --noEmit --incremental false vracia 2 pre pôvodný placeholder na select v CardJob.tsx:97. V #09 ostávali tri chyby, v #07 desať.
- Audit npm oproti #08 a #09 klesol v produkcii z 30 na 4 stredné nálezy (glob a minimatch cez Resend), celkovo z 54 na 26 (5 stredných, 21 vysokých, bez kritických). Vysoké nálezy sú v tar cez vývojové Supabase CLI. Dosah a ďalší postup sú v [#08](08-compatible-updates.md).
- Bez prehliadača a živých služieb. Vizuálna zhoda, interakcie vrátane resetu polí, platby, reálne relácie a doručenie e-mailov ostávajú neoverené. Nasleduje [#11](11-final-verification.md).
