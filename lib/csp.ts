export function shouldUpgradeInsecureRequests(url: URL) {
  // WebKit upgrades loopback image/script URLs too, breaking HTTP-only local previews.
  // All remote hosts, and every HTTPS request, retain the upgrade directive.
  return url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}
