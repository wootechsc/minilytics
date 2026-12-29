import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain ESM helper used by the smoke script
import { assertConsentRedirect, assertNoUnexpectedRedirect, validateLocalBase } from '../scripts/smoke-mcp-guard.mjs';

describe('validateLocalBase', () => {
  it.each([
    ['http://localhost:8787', 'http://localhost:8787'],
    ['http://localhost:8787/', 'http://localhost:8787'],
    ['http://127.0.0.1:8787', 'http://127.0.0.1:8787'],
    ['http://[::1]:8787/', 'http://[::1]:8787'],
  ])('accepts loopback %s', (input, expected) => {
    expect(validateLocalBase(input)).toBe(expected);
  });

  it.each([
    'https://localhost:8787',
    'http://example.com:8787',
    'http://localhost.evil.com:8787',
    'http://evil-localhost:8787',
    'http://0.0.0.0:8787',
    'http://192.168.1.10:8787',
    'http://user:pass@localhost:8787',
    'http://localhost:8787/app',
    'http://localhost:8787/?x=1',
    'http://localhost:8787/#x',
    'localhost:8787',
    'not a url',
  ])('rejects %s before transport', (input) => {
    const fetchSpy = vi.fn();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    try {
      expect(() => validateLocalBase(input)).toThrow(/BASE must/);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('assertNoUnexpectedRedirect', () => {
  it('rejects redirects by default and allows only explicit consent 302', () => {
    expect(() => assertNoUnexpectedRedirect({ status: 302 })).toThrow(/Unexpected redirect/);
    expect(() => assertNoUnexpectedRedirect({ status: 301 }, [302])).toThrow(/Unexpected redirect/);
    expect(assertNoUnexpectedRedirect({ status: 302 }, [302]).status).toBe(302);
    expect(assertNoUnexpectedRedirect({ status: 200 }).status).toBe(200);
  });
});

describe('assertConsentRedirect', () => {
  const res = (location: string | null, status = 302) => ({
    status,
    headers: { get: (name: string) => (name === 'location' ? location : null) },
  });
  const expected = 'http://localhost:9999/cb';

  it('accepts exact registered loopback redirect_uri with code/state', () => {
    const loc = assertConsentRedirect(res('http://localhost:9999/cb?code=abc&state=xyz'), expected);
    expect(loc.searchParams.get('code')).toBe('abc');
    expect(loc.searchParams.get('state')).toBe('xyz');
  });

  it.each([
    'https://evil.com/cb?code=abc',
    'http://evil.com/cb?code=abc',
    'http://localhost.evil.com:9999/cb?code=abc',
    'http://localhost:9998/cb?code=abc',
    'http://localhost:9999/other?code=abc',
    'http://user:pass@localhost:9999/cb?code=abc',
    'http://localhost:9999/cb?code=abc#frag',
    '/cb?code=abc',
    'not a url',
    null,
  ])('rejects Location %s', (location) => {
    expect(() => assertConsentRedirect(res(location), expected)).toThrow(/Consent 302/);
  });

  it('rejects non-302 status', () => {
    expect(() => assertConsentRedirect(res('http://localhost:9999/cb?code=abc', 200), expected)).toThrow(/Expected consent redirect 302/);
  });
});
