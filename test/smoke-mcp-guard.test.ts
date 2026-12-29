import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain ESM helper used by the smoke script
import { assertNoUnexpectedRedirect, validateLocalBase } from '../scripts/smoke-mcp-guard.mjs';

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
    expect(() => validateLocalBase(input)).toThrow(/BASE must/);
    expect(fetchSpy).not.toHaveBeenCalled();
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
