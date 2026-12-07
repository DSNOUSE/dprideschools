const PRODUCTION_ORIGIN = 'https://www.dprideschools.com';

function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

/** An auth URL is usable when it is not a local dev address. Production also requires https. */
export function configuredAuthOrigin(): string | null {
  const raw = process.env.NEXTAUTH_URL;
  if (!raw) return null;

  try {
    const url = new URL(raw);
    if (isLocalHost(url.hostname)) return null;
    if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') return null;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function canonicalSiteOrigin(): string {
  const configured = configuredAuthOrigin();
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') return PRODUCTION_ORIGIN;
  return process.env.NEXTAUTH_URL || 'http://localhost:3000';
}

function requestHostname(hostHeader: string | null): string {
  return (hostHeader || '').split(',')[0].trim().split(':')[0].toLowerCase();
}

/**
 * Origin NextAuth should use for this request.
 * A configured public NEXTAUTH_URL wins. Otherwise the school apex and www
 * hosts share one https origin, and any other public host keeps its own https origin.
 */
export function canonicalOriginFromRequest(hostHeader: string | null): string {
  const configured = configuredAuthOrigin();
  if (configured) return configured;

  const hostname = requestHostname(hostHeader);
  if (hostname === 'dprideschools.com' || hostname === 'www.dprideschools.com') {
    return PRODUCTION_ORIGIN;
  }
  if (hostname && !isLocalHost(hostname)) {
    return `https://${hostname}`;
  }
  return canonicalSiteOrigin();
}

export function applyCanonicalAuthUrl(hostHeader: string | null): string {
  const origin = canonicalOriginFromRequest(hostHeader);
  if (process.env.NODE_ENV === 'production') {
    process.env.NEXTAUTH_URL = origin;
  }
  return origin;
}

/** Redirect the apex/www pair onto the one configured origin. Other hosts are left alone. */
export function canonicalRedirectUrl(hostHeader: string | null, pathAndQuery: string): string | null {
  if (process.env.NODE_ENV !== 'production') return null;

  const requestHost = requestHostname(hostHeader);
  const canonicalHost = new URL(canonicalOriginFromRequest(hostHeader)).hostname;
  if (!requestHost || requestHost === canonicalHost) return null;

  const apex = canonicalHost.replace(/^www\./, '');
  const www = `www.${apex}`;
  if (requestHost !== apex && requestHost !== www) return null;

  return new URL(pathAndQuery, canonicalOriginFromRequest(hostHeader)).toString();
}
