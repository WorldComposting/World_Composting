/* World Composting affiliate click tracking (GA4 event: affiliate_click)
   Fires on every outbound link that carries rel="sponsored" or points at a
   known affiliate program host.
   Event params (all strings, <=100 chars):
     affiliate_program  program name mapped from the host (amazon, impact, geme, ...)
     product_name       heading-derived product label
     link_placement     header | nav | breadcrumb | hero | cta | table | footer | body
     link_type          button | image | text
     link_text          anchor text (or img alt)
     link_domain        destination hostname
     link_url           destination URL (truncated to 100)
     page               page pathname (legacy, kept for continuity)
     destination        same as link_url (legacy, kept for continuity)
   GA4 predefined dimensions cover page path/title automatically for every event.
   Loaded with `defer` on every GA4 content page; not on pinterest canvases. */
(function () {
  'use strict';
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return;

  // Known affiliate program hosts (matched case-insensitively on suffix).
  // Second column = the affiliate_program value reported to GA4.
  var AFFILIATE_HOSTS = [
    ['amzn.to', 'amazon'],
    ['amazon.com', 'amazon'],
    ['hungryworms.com', 'hungryworms'],
    ['vermibag.com', 'urbanwormbag'],
    ['urbanwormbag.com', 'urbanwormbag'],
    ['reencle.co', 'reencle'],
    ['gemebio.com', 'geme'],
    ['pxf.io', 'impact']            // impact.com short links (The Mill)
  ];
  // Generic shorteners that are affiliate links only at known paths.
  var AFFILIATE_PATHS = [
    { host: 'bit.ly', path: '/3sJ7wC8', program: 'uppromote' } // Urban Worm Bag (uppromote)
  ];

  function matchAffiliate(a) {
    var rel = (a.getAttribute('rel') || '').toLowerCase();
    var sponsored = /(^|\s)sponsored(\s|$)/.test(rel);
    try {
      var u = new URL(a.href, window.location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (u.hostname === window.location.hostname) return null;
      var host = u.hostname.toLowerCase();
      for (var i = 0; i < AFFILIATE_HOSTS.length; i++) {
        var h = AFFILIATE_HOSTS[i][0];
        if (host === h || host.endsWith('.' + h)) return { url: u, program: AFFILIATE_HOSTS[i][1] };
      }
      for (var j = 0; j < AFFILIATE_PATHS.length; j++) {
        var p = AFFILIATE_PATHS[j];
        if (host === p.host && u.pathname.indexOf(p.path) === 0) return { url: u, program: p.program };
      }
      if (sponsored) return { url: u, program: 'other-sponsored' };
    } catch (err) { /* malformed href, not an affiliate link */ }
    return null;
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
    return label.slice(0, 100);
  }

  function placement(a) {
    if (a.closest('footer, .site-footer')) return 'footer';
    if (a.closest('.wc-breadcrumb')) return 'breadcrumb';
    if (a.closest('header, .top-nav')) return 'header';
    if (a.closest('[class*="hero"]')) return 'hero';
    if (a.closest('aside, .sidebar')) return 'sidebar';
    if (a.closest('table')) return 'table';
    if (a.closest('.btn') || /\bbtn\b|cta/i.test(a.className || '')) return 'cta';
    return 'body';
  }

  function linkType(a) {
    if (a.querySelector('img')) return 'image';
    if (a.closest('.btn') || /\bbtn\b/i.test(a.className || '')) return 'button';
    return 'text';
  }

  function linkText(a) {
    var img = a.querySelector('img');
    var t = img ? (img.getAttribute('alt') || '') : a.textContent;
    return t.replace(/\s+/g, ' ').trim().replace(/\u2192/g, '').slice(0, 100);
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var m = matchAffiliate(a);
    if (!m) return;
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'affiliate_click', {
      affiliate_program: m.program,
      product_name: productLabel(a),
      link_placement: placement(a),
      link_type: linkType(a),
      link_text: linkText(a),
      link_domain: m.url.hostname,
      link_url: m.url.href.slice(0, 100),
      page: window.location.pathname,
      destination: m.url.href.slice(0, 100)
    });
  }, true);
})();
