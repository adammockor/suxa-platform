import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import CardSubscription from '@/app/member/CardSubscription';

const products = ['prod_OyC2BoQitp16Ll', 'prod_test'].map((id) => ({
  id,
  prices: [{ id: 'price_' + id, unit_amount: 500, currency: 'eur' }]
})) as ComponentProps<typeof CardSubscription>['products'];

test.each([
  [undefined, 'prod_OyC2BoQitp16Ll'],
  ['prod_test', 'prod_test']
])('selects the membership offer for product setting %s', (setting, expected) => {
  vi.stubEnv('NEXT_PUBLIC_STRIPE_MEMBERSHIP_PRODUCT_ID', setting);
  const html = renderToStaticMarkup(
    createElement(CardSubscription, { subscription: null, products })
  );
  expect(html).toContain(`id="price_${expected}"`);
  expect(html).toContain('Zaplatiť členský príspevok');
});

test('a configured product without prices does not offer another product', () => {
  vi.stubEnv('NEXT_PUBLIC_STRIPE_MEMBERSHIP_PRODUCT_ID', 'prod_test');
  const html = renderToStaticMarkup(
    createElement(CardSubscription, {
      subscription: null,
      products: [products[0], { ...products[1], prices: [] }]
    })
  );
  expect(html).toContain('Zaplatenie členského príspevku nie je dostupné');
  expect(html).not.toContain('Zaplatiť členský príspevok');
});
