# Členská platforma SUXA

Členská zóna, kde si členovia SUXA spravujú profil a ročné členstvo a nájdu ďalších ľudí z komunity.

- Registrovať sa ako člen a prihlásiť cez odkaz v e-maile bez hesla.
- Upraviť si profil a rozhodnúť, či ostatní členovia uvidia ich e-mail.
- Prezerať si adresár členov a pristupovať k Slacku a dokumentom v Slite.
- Vybrať si výšku ročného príspevku, zaplatiť kartou a spravovať predplatné v Stripe.

## Lokálne spustenie

Potrebuješ Node.js 26 (verzia v `.node-version`), pnpm 10.19.0, spustený Docker, Supabase CLI 3 a Vercel CLI. V koreňovom priečinku repozitára prepoj **existujúci projekt SUXA** na Verceli a stiahni premenné pre Development.

```sh
pnpm install --frozen-lockfile --ignore-scripts
vercel login
vercel link
vercel env pull .env.local --environment=development
supabase start
```

Pri prvom spustení Supabase načíta migrácie aj testovacie dáta. V `.env.local` skontroluj lokálnu adresu Supabase (`http://127.0.0.1:54321`) a príslušné kľúče. Pre lokálny web a testovací produkt nastav tieto hodnoty.

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_STRIPE_MEMBERSHIP_PRODUCT_ID=prod_PfetHZexsaB1VB
```

Spusti `pnpm dev` a otvor [localhost:3000](http://localhost:3000). Prihlasovací odkaz nájdeš v [Mailpite](http://localhost:54324). Databázu si môžeš prezrieť v [Supabase Studio](http://localhost:54323).

### Testovanie platieb

V Stripe CLI vyber **SUXA KURZY → Test mode**. V druhom termináli spusti nasledujúce príkazy.

```sh
stripe login
stripe listen --forward-to localhost:3000/api/webhooks \
  --events product.created,product.updated,price.created,price.updated,checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted
```

Nechaj príkaz bežať. Podpisový kľúč z výstupu ulož do `STRIPE_WEBHOOK_SECRET` v `.env.local` a reštartuj `pnpm dev`. Použi iba testovacie Stripe kľúče a novú registráciu, napríklad `delivered+suxa-test-01@resend.dev`. Uvítací e-mail po platbe ide cez Resend mimo Mailpitu.

## Nasadenie na Vercel

V prepojenom projekte skontroluj premenné **Production** pre Supabase, Stripe a Resend. Nastav `NEXT_PUBLIC_SITE_URL` na produkčnú doménu s HTTPS. Pre členstvo použi živé ID produktu alebo ponechaj pôvodné predvolené ID. Stripe webhook musí smerovať na `/api/webhooks` na produkčnej doméne a používať vlastný podpisový kľúč.

Spusti `pnpm test`. Ak testy prejdú, vytvor náhľad príkazom `vercel`. Po kontrole náhľadu nasaď aplikáciu do produkcie príkazom `vercel --prod`.
