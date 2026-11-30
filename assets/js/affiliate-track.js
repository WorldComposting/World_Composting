/* World Composting affiliate click tracking (GA4 event: affiliate_click)
   Fires on every outbound link that carries rel="sponsored" or points at a
   known affiliate program host. Params: product, page, destination.
   Loaded with `defer` on every GA4 content page; not on pinterest canvases. */
(function () {
  'use strict';
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return;

  // Known affiliate program hosts (matched case-insensitively on suffix).
  var AFFILIATE_HOSTS = [
    'amzn.to',
    'amazon.com',
    'hungryworms.com',
    'vermibag.com',
    'reencle.co',
    'gemebio.com',
    'pxf.io',           // impact.com short links (The Mill)
    'urbanwormbag.com'
  ];
  // Generic shorteners that are affiliate links only at known paths.
  var AFFILIATE_PATHS = [
    { host: 'bit.ly', path: '/3sJ7wC8' } // Urban Worm Bag (uppromote)
  ];

  function isAffiliate(a) {
    var rel = (a.getAttribute('rel') || '').toLowerCase();
    if (/(^|\s)sponsored(\s|$)/.test(rel)) return true;
    try {
      var u = new URL(a.href, window.location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      if (u.hostname === window.location.hostname) return false;
      var host = u.hostname.toLowerCase();
      for (var i = 0; i < AFFILIATE_HOSTS.length; i++) {
        var h = AFFILIATE_HOSTS[i];
        if (host === h || host.endsWith('.' + h)) return true;
      }
      for (var j = 0; j < AFFILIATE_PATHS.length; j++) {
        var p = AFFILIATE_PATHS[j];
        if (host === p.host && u.pathname.indexOf(p.path) === 0) return true;
      }
    } catch (err) { /* malformed href, not an affiliate link */ }
    return false;
  }

  // Product label: heading that contains the link, else the nearest heading
  // preceding it (gear cards put the <h3> product name as a sibling), else link text.
  function productLabel(a) {
    var label = '';
    var h = a.closest('h2, h3, h4'); // h1 is the page title, not a product
    if (h) label = h.textContent;
    if (!label) {
      var n = a;
      while (n && !label) {
        var p = n;
        while (p = p.previousElementSibling) {
          if (/^H[2-4]$/.test(p.tagName)) { label = p.textContent; break; }
          var inner = p.querySelector ? p.querySelector('h2,h3,h4') : null;
          if (inner) { label = inner.textContent; break; }
        }
        n = n.parentElement;
      }
    }
    if (!label) label = a.textContent;
    label = label.replace(/\s*[\(（]\s*affiliate link\s*[\)）]\s*/gi, ' ');
    label = label.replace(/\s+/g, ' ').trim().replace(/\u2192/g, '').trim();
    return label.slice(0, 120);
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !isAffiliate(a)) return;
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'affiliate_click', {
      product: productLabel(a),
      page: window.location.pathname,
      destination: a.href
    });
  }, true);
})();
