export interface AppOriginEnvironment {
  [name: string]: string | undefined;
  APP_URL?: string | undefined;
  APP_ALLOWED_ORIGINS?: string | undefined;
}

export interface AppOrigins {
  readonly canonical: string;
  readonly origins: readonly string[];
  readonly hosts: readonly string[];
  readonly hostnames: readonly string[];
}

const loopbackHosts = ["localhost", "127.0.0.1"] as const;

function originUrl(input: string): URL {
  const value = input.trim();
  // Validate the written value as well as URL's normalized result: /foo/..,
  // empty query/hash suffixes and backslashes must not become trusted origins.
  if (
    !/^https?:\/\/[^/?#\\\s]+\/?$/i.test(value) ||
    value.includes("*") ||
    value.includes("@")
  )
    throw new Error("Application origins must be exact HTTP(S) origins.");
  const parsed = new URL(value);
  if (
    parsed.username ||
    parsed.password ||
    parsed.hostname.includes("*") ||
    (parsed.protocol !== "https:" &&
      !loopbackHosts.some((host) => host === parsed.hostname))
  )
    throw new Error("Application origins require HTTPS outside loopback.");
  return parsed;
}

/** Configuration shared by Next, route handlers and server-side sessions. */
export function getAppOrigins(
  environment: AppOriginEnvironment = {},
): AppOrigins {
  const canonical = originUrl(environment.APP_URL || "http://localhost:3000");
  const additional = environment.APP_ALLOWED_ORIGINS?.trim();
  const values = additional ? additional.split(",").map(originUrl) : [];
  const origins = new Set([
    canonical.origin,
    ...values.map((url) => url.origin),
  ]);
  if (loopbackHosts.some((host) => host === canonical.hostname)) {
    for (const host of loopbackHosts) {
      const alias = new URL(canonical.origin);
      alias.hostname = host;
      origins.add(alias.origin);
    }
  }
  const urls = [...origins].map((origin) => new URL(origin));
  return {
    canonical: canonical.origin,
    origins: [...origins],
    hosts: [...new Set(urls.map((url) => url.host))],
    hostnames: [...new Set(urls.map((url) => url.hostname))],
  };
}

function requestHost(value: string): string {
  if (!value || /[\s,/?#\\*@]/.test(value))
    throw new Error("Untrusted application request host.");
  const parsed = new URL(`http://${value}`);
  if (parsed.username || parsed.password || parsed.pathname !== "/")
    throw new Error("Untrusted application request host.");
  const port = value.match(/:(\d+)$/)?.[1];
  return port ? `${parsed.hostname}:${Number(port)}` : parsed.hostname;
}

/**
 * Resolve an approved public origin without trusting arbitrary Host/forwarded
 * headers. Both loopback aliases may be used by a development forwarding proxy.
 */
export function resolveRequestOrigin(
  configuration: AppOrigins,
  requestHeaders: Headers,
  requestUrl?: string,
): string {
  const browserValue = requestHeaders.get("origin");
  const browserOrigin = browserValue ? originUrl(browserValue).origin : null;
  if (browserOrigin && !configuration.origins.includes(browserOrigin))
    throw new Error("Untrusted application request origin.");
  if (browserValue !== null && !browserOrigin)
    throw new Error("Untrusted application request origin.");

  const hostValue = requestHeaders.get("host");
  const forwardedValue = requestHeaders.get("x-forwarded-host");
  const host = hostValue === null ? null : requestHost(hostValue);
  const forwardedHost =
    forwardedValue === null ? null : requestHost(forwardedValue);
  const matchingOrigins = (candidate: string) =>
    configuration.origins
      .map((origin) => new URL(origin))
      .filter(
        (origin) =>
          new URL(`${origin.protocol}//${candidate}`).origin === origin.origin,
      );
  for (const candidate of [host, forwardedHost]) {
    if (candidate !== null && matchingOrigins(candidate).length === 0)
      throw new Error("Untrusted application request host.");
  }

  const url = requestUrl ? new URL(requestUrl) : null;
  if (
    url &&
    (url.username ||
      url.password ||
      !["http:", "https:"].includes(url.protocol))
  )
    throw new Error("Untrusted application request URL.");
  const effectiveHost =
    forwardedHost ?? host ?? (url ? requestHost(url.host) : null);
  if (!effectiveHost || matchingOrigins(effectiveHost).length === 0)
    throw new Error("Untrusted application request host.");

  const forwardedProtocol = requestHeaders.get("x-forwarded-proto");
  if (
    forwardedProtocol !== null &&
    !["http", "https"].includes(forwardedProtocol)
  )
    throw new Error("Untrusted application request protocol.");
  const protocols = matchingOrigins(effectiveHost).map(
    (origin) => origin.protocol,
  );
  const protocol = forwardedProtocol
    ? `${forwardedProtocol}:`
    : (url?.protocol ?? (new Set(protocols).size === 1 ? protocols[0] : null));
  if (!protocol) throw new Error("Ambiguous application request protocol.");
  const actual = new URL(`${protocol}//${effectiveHost}`).origin;
  if (!configuration.origins.includes(actual))
    throw new Error("Untrusted application request origin.");
  if (browserOrigin && new URL(browserOrigin).protocol !== protocol)
    throw new Error("Conflicting application request protocol.");
  return browserOrigin ?? actual;
}
