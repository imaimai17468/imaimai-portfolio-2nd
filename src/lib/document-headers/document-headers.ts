/**
 * The security headers every rendered HTML document carries. The framework
 * sets none of them.
 *
 * The policy stops other sites from framing the page and keeps the opener and
 * the referrer from leaking across origins. It does not restrict scripts,
 * workers or connections, so the Three.js scene, the bundled audio and the
 * fonts load as they did.
 *
 * `Cache-Control` stays the framework's, because the page shows nobody's own
 * data. `Strict-Transport-Security` is absent: it belongs to every response,
 * which is the zone's setting, and a year-long pin sent from a dev build would
 * outlive whoever next serves that host over plain http.
 */
export const DOCUMENT_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

/**
 * Picks the headers a response with `contentType` takes: all of
 * `DOCUMENT_HEADERS` for an HTML document, and none for anything else.
 */
export function pickDocumentHeaders(
  contentType: string | null,
): Readonly<Record<string, string>> {
  return contentType?.startsWith("text/html") ? DOCUMENT_HEADERS : {};
}
