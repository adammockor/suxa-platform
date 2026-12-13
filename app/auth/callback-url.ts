export function getAuthCallbackUrl(source: 'signin' | 'signup') {
  if (typeof window === 'undefined') return undefined;
  return `${window.location.origin}/auth/callback?source=${source}`;
}
