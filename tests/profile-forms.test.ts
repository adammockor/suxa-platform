import './server-context';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import Profile from '@/app/profile/Profile';
import RegistrationForm from '@/app/registration/RegistrationForm';

const props = {
  user: { email: 'eva@example.invalid' },
  userDetails: { name: 'Eva', gdpr_consent: false }
} as ComponentProps<typeof Profile>;

test.each([Profile, RegistrationForm])('%s renders the profile action', (Form) => {
  const html = renderToStaticMarkup(createElement(Form, props));
  expect(html).toContain('<form id="profile"');
  expect(html).toContain('value="Eva"');
  expect(html).toContain('type="submit"');
  expect(html.includes('name="gdpr_consent"')).toBe(Form === RegistrationForm);
});
