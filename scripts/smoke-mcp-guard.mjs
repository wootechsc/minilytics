// Local-only guard for the MCP smoke test. Importing this module has no network side effects.
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function validateLocalBase(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error('BASE must be a valid local http:// loopback origin (localhost, 127.0.0.1, or [::1])');
  }
  if (
    url.protocol !== 'http:' ||
    !LOOPBACK_HOSTS.has(url.hostname.toLowerCase()) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== '' && url.pathname !== '/')
  ) {
    throw new Error('BASE must be a local http:// loopback origin without credentials, path, query, or fragment');
  }
  if (url.port && (Number(url.port) < 1 || Number(url.port) > 65535)) {
    throw new Error('BASE port must be between 1 and 65535');
  }
  return url.origin;
}

export function assertNoUnexpectedRedirect(response, allowedStatuses = []) {
  if (response.status >= 300 && response.status < 400 && !allowedStatuses.includes(response.status)) {
    throw new Error(`Unexpected redirect response (${response.status}); refusing to follow it`);
  }
  return response;
}
