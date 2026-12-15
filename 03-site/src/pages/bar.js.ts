// ayebee.online/bar.js : the shared AyeBee bar for every product page.
//   <script src="https://ayebee.online/bar.js" data-slug="imagen" defer></script>
// Generated from the registry at build time. Renders inside a shadow root, so it cannot clash with
// the host app's CSS, and the styles travel inside this one file (no separate stylesheet request).
// Optional: data-position="bottom" pins it to the bottom instead of sitting at the top of the page.
import { ctx, noLabel, live, TYPE_LABEL } from '../lib/site.mjs';
import { logoSvg } from '../lib/mark.mjs';

export function GET() {
  const items = ctx.ordered.filter(i => i.type !== 'talk').map(i => ({
    s: i.slug, n: i.name, no: i.no == null ? (live(i) ? '' : 'Soon') : noLabel(i.no),
    t: TYPE_LABEL[i.type], p: i.pageUrl, u: live(i) ? i.currentUrl : null,
  }));
  const data = JSON.stringify({ apex: ctx.apex, items });
  const js = `/* AyeBee bar. ${ctx.apex}/bar.js, generated from registry.json (${ctx.reg.updated}) */
(function () {
  var D = ${data};
  var me = document.currentScript;
  var slug = me && me.getAttribute('data-slug');
  if (!slug) { var host = location.host + location.pathname; D.items.forEach(function (i) { if (i.u && (host + '/').indexOf(i.u.replace(/^https?:\\/\\//, '')) === 0) slug = i.s; }); }
  var it = D.items.filter(function (i) { return i.s === slug; })[0];
  function el(t, a, h) { var e = document.createElement(t); for (var k in a || {}) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function mount() {
    if (document.getElementById('ayebee-bar')) return;
    var host = el('div', { id: 'ayebee-bar' });
    var bottom = me && me.getAttribute('data-position') === 'bottom';
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var css = ':host{all:initial;display:block;position:relative;z-index:2147483000}' +
      '.b{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:40px;padding:4px 16px;background:#22201C;color:#F2EFE8;font:500 13px/1.3 "Bricolage Grotesque",system-ui,-apple-system,"Segoe UI",sans-serif}' +
      (bottom ? '.b{position:fixed;left:0;right:0;bottom:0}' : '') +
      'a,button{color:#F2EFE8;text-decoration:none;font:inherit;background:none;border:0;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:32px;padding:0 4px;border-radius:6px}' +
      'a:hover,button:hover{color:#7FE0B0}a:focus-visible,button:focus-visible{outline:2px solid #7FE0B0;outline-offset:2px}' +
      '.brand b{font-weight:800;letter-spacing:-.01em;font-size:14px}.r{display:flex;align-items:center;gap:6px;font-family:"DM Mono",ui-monospace,Menlo,monospace;font-size:12px}' +
      '.sep{opacity:.4}.menu{position:absolute;right:12px;' + (bottom ? 'bottom:44px' : 'top:44px') + ';background:#FBFAF7;color:#22201C;border-radius:12px;box-shadow:0 18px 40px -16px rgba(0,0,0,.5);padding:8px;min-width:260px;max-height:70vh;overflow:auto;font:400 14px/1.3 "Bricolage Grotesque",system-ui,sans-serif}' +
      '.menu[hidden]{display:none}.menu a{color:#22201C;display:flex;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:8px 10px;min-height:40px}.menu a:hover{background:#E4E1DB;color:#22201C}' +
      '.menu small{font-family:"DM Mono",ui-monospace,monospace;font-size:11px;color:#5A554D}.menu .all{border-top:1px solid #CFC9BF;margin-top:4px;font-weight:700}' +
      '@media (max-width:480px){.hide-s{display:none}}';
    var mark = ${JSON.stringify(logoSvg({ variant: 'primary', tone: 'fullcolour-dark', width: 140 }))};
    var about = it ? '<a href="' + it.p + '">' + (it.no ? it.no + ' <span class="sep">·</span> ' : '') + 'About this ↗</a><span class="sep hide-s">|</span>' : '';
    var list = D.items.filter(function (i) { return i.s !== slug; }).map(function (i) {
      return '<a href="' + (i.u || i.p) + '"><span>' + i.n + '</span><small>' + [i.no, i.t].filter(Boolean).join(' · ') + '</small></a>';
    }).join('');
    var wrap = el('div', {}, '<style>' + css + '</style><nav class="b" aria-label="AyeBee Online"><a class="brand" href="' + D.apex + '/" aria-label="AyeBee Online">' + mark + '</a>' +
      '<span class="r">' + about + '<button type="button" class="hide-s" aria-expanded="false" aria-haspopup="true">More from the shelf ▾</button></span>' +
      '<div class="menu" hidden>' + list + '<a class="all" href="' + D.apex + '/"><span>The whole shelf</span><small>→</small></a></div></nav>');
    root.appendChild(wrap);
    var btn = root.querySelector('button'), menu = root.querySelector('.menu');
    btn.addEventListener('click', function () { var o = menu.hidden; menu.hidden = !o; btn.setAttribute('aria-expanded', String(o)); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('click', function (e) { if (e.target !== host) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    if (bottom) { document.body.appendChild(host); document.body.style.paddingBottom = '40px'; }
    else document.body.insertBefore(host, document.body.firstChild);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
`;
  // ASCII-only output: product pages may not declare a charset, so non-ASCII characters are \u-escaped.
  const ascii = js.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return new Response(ascii, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
}
