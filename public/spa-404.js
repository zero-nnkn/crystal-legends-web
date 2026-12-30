// GitHub Pages serves 404.html for unknown paths.
// Encode the requested route as ?redirect=... on the app base URL;
// spa-redirect.js in index.html restores it before React mounts.
(function () {
  try {
    var meta = document.querySelector('meta[name="app-base"]');
    var base = (meta && meta.getAttribute('content')) || '/';
    if (base.charAt(0) !== '/' || base.charAt(1) === '/') base = '/';
    if (base.charAt(base.length - 1) !== '/') base += '/';
    var pathname = window.location.pathname || '/';
    var rel = pathname.indexOf(base) === 0 ? pathname.slice(base.length) : pathname.replace(/^\/+/, '');
    var target = '/' + rel + window.location.search + window.location.hash;
    window.location.replace(base + '?redirect=' + encodeURIComponent(target));
  } catch {
    // Ignore unexpected navigation failures cleanly.
  }
})();
