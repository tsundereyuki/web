import { SITE_URL } from "../og/resolver";

/** An ASCII hostname: dot-separated labels of letters, digits and hyphens. */
const HOSTNAME =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Checks a Host header (`example.com` or `example.com:3000`) and returns it
 * lowercased, without a trailing dot, or null when it isn't a plain hostname
 * with an optional port. Anything else (paths, credentials, spaces) is
 * refused, so a forged header can't put another URL into the sitemap.
 */
export function checkHost(value: string | null | undefined): string | null {
  const host = value?.split(",")[0].trim().toLowerCase().replace(/\.$/, "");
  if (!host) return null;
  const match = host.match(/^([^:]+)(?::(\d{1,5}))?$/);
  if (!match || !HOSTNAME.test(match[1])) return null;
  if (match[2] && Number(match[2]) > 65535) return null;
  return host;
}

/**
 * The origin the request was made to, from its (forwarded) Host and protocol
 * headers; SITE_URL when the host is missing or fails the check.
 */
export function requestOrigin(headers: Pick<Headers, "get">): string {
  const host = checkHost(
    headers.get("x-forwarded-host") ?? headers.get("host"),
  );
  if (!host) return SITE_URL;
  const forwarded = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const local = /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])(?::|$)/.test(host);
  const protocol =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : local
        ? "http"
        : "https";
  return `${protocol}://${host}`;
}

// RFC 3492 Punycode, decoding only: enough to show an IDN host as it's typed.
const BASE = 36;
function adapt(delta: number, points: number, first: boolean) {
  delta = first ? Math.floor(delta / 700) : delta >> 1;
  delta += Math.floor(delta / points);
  let k = 0;
  while (delta > 455) {
    delta = Math.floor(delta / 35);
    k += BASE;
  }
  return k + Math.floor((36 * delta) / (delta + 38));
}
function decodeLabel(input: string): string {
  const output: number[] = [];
  const split = input.lastIndexOf("-");
  for (let j = 0; j < Math.max(split, 0); j++) output.push(input.charCodeAt(j));
  let n = 128;
  let i = 0;
  let bias = 72;
  for (let index = split > 0 ? split + 1 : 0; index < input.length;) {
    const old = i;
    for (let w = 1, k = BASE; ; k += BASE) {
      if (index >= input.length) throw new RangeError("Bad punycode");
      const code = input.charCodeAt(index++);
      const digit =
        code - 48 < 10 ? code - 22 : code - 65 < 26 ? code - 65 : code - 97;
      if (digit < 0 || digit >= BASE) throw new RangeError("Bad punycode");
      i += digit * w;
      const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }
    const length = output.length + 1;
    bias = adapt(i - old, length, old === 0);
    n += Math.floor(i / length);
    i %= length;
    output.splice(i++, 0, n);
  }
  return String.fromCodePoint(...output);
}

/** Shows `xn--` labels as Unicode: xn--12c9d9bs.xn--o3cw4h → ยูกิ.ไทย. */
export function displayHostname(hostname: string): string {
  return hostname
    .split(".")
    .map((label) => {
      if (!/^xn--/i.test(label)) return label;
      try {
        return decodeLabel(label.slice(4).toLowerCase());
      } catch {
        return label;
      }
    })
    .join(".");
}
