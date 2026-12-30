// Restore the original deep link after GitHub Pages' 404.html redirect.
// Kept external (no inline script) so strict CSP `script-src 'self'` applies.
(function () {
  try {
    var search = window.location.search;
    var prefix = '?redirect=';
    if (search.indexOf(prefix) !== 0) return;
    var raw = search.slice(prefix.length);
    if (!raw || raw.length > 2048) return;
    var target = decodeURIComponent(raw);
    if (
      !target ||
      target.length > 2048 ||
      target.charAt(0) !== '/' ||
      target.charAt(1) === '/' ||
      target.charAt(1) === '\\'
    ) {
      return;
    }
    var base = window.location.pathname.replace(/\/$/, '');
    window.history.replaceState(null, '', base + target);
  } catch {
    // Ignore malformed percent-encoding or blocked history calls cleanly.
  }
})();
