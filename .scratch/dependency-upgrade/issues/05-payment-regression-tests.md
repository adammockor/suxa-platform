# P0 · Platby, portál a webhooky

Status: ready-for-agent
Blocked by: 02

## Cieľ a rozsah

Volať POST handlery so syntetickými požiadavkami a simulovanými klientmi.

[Spoločné pravidlá](../spec.md)

## Akceptačné kritériá

- [ ] Checkout a portál pokrývajú oprávneného aj neprihláseného používateľa a chybu služby.
- [ ] Platné udalosti smerujú do správnej funkcie. Chýbajúce tajomstvo alebo odmietnutý podpis nespôsobia zápis.

## Overenie

Overiť HTTP odpovede, argumenty Stripe a vedľajšie účinky pri checkout.session.completed a udalostiach predplatného.

## Comments
