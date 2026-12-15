// JSON-LD and head metadata for every ayebee.online page type, generated from the registry.
// Every graph shares stable @ids, so the apex pages, the lessons home and the product apps
// all describe the same Organization, Person and thing nodes.
//
//   import { load } from './registry.mjs';
//   import { graphFor, metaFor, toScriptTag } from './jsonld.mjs';
//   const ctx = load();
//   const page = { kind: 'make', slug: 'imagen' };
//   toScriptTag(graphFor(ctx, page));   // <script type="application/ld+json">…</script>
//   metaFor(ctx, page);                 // { title, description, canonical, robots }

const SEP = ' · ';
const trimDot = s => (s || '').replace(/[.\s]+$/, '');
const compact = o => {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (v == null || (Array.isArray(v) && v.length === 0)) delete o[k];
  }
  return o;
};
const ref = id => ({ '@id': id });

// ---------- ids ----------
const ids = ctx => ({
  org: ctx.site.orgId,
  person: ctx.site.owner.personId,
  website: `${ctx.apex}/#website`,
  lessonsSite: `https://${ctx.hosts.lessons}/#website`,
});

// ---------- shared nodes ----------
export function organization(ctx) {
  return compact({
    '@type': 'Organization',
    '@id': ids(ctx).org,
    name: ctx.site.name,
    url: `${ctx.apex}/`,
    slogan: ctx.site.tagline,
    logo: { '@type': 'ImageObject', url: ctx.cfg.assets.logo },
    founder: ref(ids(ctx).person),
  });
}

export function person(ctx) {
  const o = ctx.site.owner;
  return compact({
    '@type': 'Person',
    '@id': o.personId,
    name: o.name,
    alternateName: o.alternateName,
    jobTitle: o.jobTitle,
    url: o.url,
    homeLocation: o.homeLocation ? { '@type': 'Place', name: o.homeLocation } : null,
    sameAs: ctx.site.sameAs.filter(u => u.replace(/\/$/, '') !== o.url.replace(/\/$/, '')),
  });
}

export function website(ctx) {
  return {
    '@type': 'WebSite',
    '@id': ids(ctx).website,
    url: `${ctx.apex}/`,
    name: ctx.site.name,
    description: ctx.site.tagline,
    inLanguage: ctx.cfg.language,
    publisher: ref(ids(ctx).org),
    creator: ref(ids(ctx).person),
  };
}

export function lessonsWebsite(ctx) {
  return {
    '@type': 'WebSite',
    '@id': ids(ctx).lessonsSite,
    url: `https://${ctx.hosts.lessons}/`,
    name: 'AyeBee Lessons',
    inLanguage: ctx.cfg.language,
    publisher: ref(ids(ctx).org),
    creator: ref(ids(ctx).person),
    isPartOf: ref(ids(ctx).website),
  };
}

// ---------- the thing itself ----------
const abs = (ctx, p) => (p ? (/^https?:/.test(p) ? p : `${ctx.apex}/${p.replace(/^\//, '')}`) : null);

export function thing(ctx, it, { episodes = [] } = {}) {
  const live = it.status === 'live';
  const common = {
    '@id': it.entityId,
    name: it.name,
    alternateName: it.fullName && it.fullName !== it.name ? it.fullName : null,
    description: it.oneLiner,
    // a building item's URL does not resolve yet, so it is not advertised
    url: it.reachable ? it.currentUrl : null,
    image: abs(ctx, it.art?.cover || it.art?.shot),
    creator: ref(ctx.site.owner.personId),
    publisher: ref(ctx.site.orgId),
    inLanguage: ctx.cfg.language,
    datePublished: it.launched,
    dateModified: it.updated,
    creativeWorkStatus: it.status === 'building' ? 'In development' : it.status === 'retired' ? 'Retired' : null,
    mainEntityOfPage: it.pageUrl,
  };

  if (it.type === 'lesson') {
    const f = it.facts || {};
    return compact({
      '@type': 'Course',
      ...common,
      provider: ref(ctx.site.orgId),
      learningResourceType: 'Interactive lesson',
      educationalLevel: f.level,
      timeRequired: /^P/.test(f.time || '') ? f.time : null, // ISO 8601 duration only
      audience: f.for ? { '@type': 'Audience', audienceType: f.for } : null,
      isPartOf: it.box ? ref(`${ctx.apex}/box/${it.box}/#webpage`) : null,
    });
  }

  if (it.type === 'tool' || it.type === 'experiment') {
    return compact({
      '@type': 'WebApplication',
      ...common,
      applicationCategory: ctx.cfg.applicationCategory?.[it.slug],
      operatingSystem: 'Web',
    });
  }

  // talk: the series, with episodes from the YouTube feed when the build has them
  return compact({
    '@type': 'CreativeWorkSeries',
    ...common,
    sameAs: [it.url],
    hasPart: episodes.map(ep => video(ctx, ep, it)),
  });
}

// Episode shape (from the channel feed): { id, slug, title, description, published, thumbnail, duration? }
export function video(ctx, ep, series) {
  return compact({
    '@type': 'VideoObject',
    '@id': `${ctx.apex}/talks/${ep.slug}/#video`,
    name: ep.title,
    description: ep.description || ep.title,
    thumbnailUrl: ep.thumbnail || `https://i.ytimg.com/vi/${ep.id}/hqdefault.jpg`,
    uploadDate: ep.published,
    duration: ep.duration, // ISO 8601, e.g. PT24M10S; omitted if the feed lacks it
    embedUrl: `https://www.youtube.com/embed/${ep.id}`,
    url: `https://www.youtube.com/watch?v=${ep.id}`,
    creator: ref(ctx.site.owner.personId),
    isPartOf: series ? ref(series.entityId) : null,
  });
}

// ---------- breadcrumbs ----------
function shelfCrumb(ctx, it) {
  return {
    lessons: { name: 'Lessons', url: `https://${ctx.hosts.lessons}/` },
    tools: { name: 'Tools', url: `${ctx.apex}/tools/` },
    experiments: { name: 'Experiments', url: `${ctx.apex}/lab/` },
    talks: { name: 'Talks', url: `${ctx.apex}/talks/` },
  }[it.shelf];
}

function breadcrumb(ctx, pageUrl, trail) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
}

function itemList(ctx, pageUrl, list, urlOf = it => it.pageUrl) {
  return {
    '@type': 'ItemList',
    '@id': `${pageUrl}#list`,
    numberOfItems: list.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: list.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: urlOf(it), name: it.name })),
  };
}

// ---------- page graphs ----------
// page.kind: home | shelf (shelf: tools|experiments|talks) | box (slug) | make (slug)
//            | about | contact | terms | log | lessonsHome | episode (episode) | product (slug)
export function graphFor(ctx, page, opts = {}) {
  const I = ids(ctx);
  const base = [organization(ctx), person(ctx), website(ctx)];
  const webpage = (url, type, name, extra = {}) => compact({
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name,
    isPartOf: ref(I.website),
    inLanguage: ctx.cfg.language,
    ...extra,
  });
  const graph = nodes => ({ '@context': 'https://schema.org', '@graph': nodes });
  const byShelf = s => ctx.ordered.filter(i => i.shelf === s && i.index !== false);

  switch (page.kind) {
    case 'home': {
      const url = `${ctx.apex}/`;
      const list = ctx.ordered.filter(i => i.index !== false);
      return graph([...base,
        webpage(url, 'CollectionPage', metaFor(ctx, page).title, { about: ref(I.org), mainEntity: ref(`${url}#list`) }),
        itemList(ctx, url, list)]);
    }
    case 'shelf': {
      const path = { tools: '/tools/', experiments: '/lab/', talks: '/talks/' }[page.shelf];
      const url = ctx.apex + path;
      const list = byShelf(page.shelf);
      const crumb = breadcrumb(ctx, url, [{ name: 'The shelf', url: `${ctx.apex}/` }, { name: metaFor(ctx, page).h, url }]);
      if (page.shelf === 'talks') {
        const series = list[0];
        return graph([...base,
          webpage(url, 'CollectionPage', metaFor(ctx, page).title, { mainEntity: ref(series.entityId), breadcrumb: ref(crumb['@id']) }),
          thing(ctx, series, opts), crumb]);
      }
      return graph([...base,
        webpage(url, 'CollectionPage', metaFor(ctx, page).title, { mainEntity: ref(`${url}#list`), breadcrumb: ref(crumb['@id']) }),
        itemList(ctx, url, list), crumb]);
    }
    case 'box': {
      const box = ctx.boxes.find(b => b.slug === page.slug);
      if (!box) throw new Error(`no box ${page.slug}`);
      const url = box.pageUrl;
      const crumb = breadcrumb(ctx, url, [
        { name: 'The shelf', url: `${ctx.apex}/` },
        { name: 'Lessons', url: `https://${ctx.hosts.lessons}/` },
        { name: box.name, url }]);
      return graph([...base,
        webpage(url, 'CollectionPage', metaFor(ctx, page).title, {
          description: box.blurb, image: abs(ctx, box.cover),
          mainEntity: ref(`${url}#list`), breadcrumb: ref(crumb['@id']) }),
        itemList(ctx, url, box.items), crumb]);
    }
    case 'make': {
      const it = ctx.items.find(i => i.slug === page.slug);
      if (!it) throw new Error(`no item ${page.slug}`);
      const url = it.pageUrl;
      const box = it.box ? ctx.boxes.find(b => b.slug === it.box) : null;
      const trail = [{ name: 'The shelf', url: `${ctx.apex}/` }, shelfCrumb(ctx, it)];
      if (box) trail.push({ name: box.name, url: box.pageUrl });
      trail.push({ name: it.name, url });
      const crumb = breadcrumb(ctx, url, trail);
      return graph([...base,
        webpage(url, 'ItemPage', metaFor(ctx, page).title, {
          description: it.oneLiner, mainEntity: ref(it.entityId), breadcrumb: ref(crumb['@id']),
          primaryImageOfPage: abs(ctx, it.art?.shot || it.art?.cover),
          datePublished: it.launched, dateModified: it.updated }),
        thing(ctx, it, opts), crumb]);
    }
    case 'episode': {
      const ep = page.episode;
      const series = ctx.items.find(i => i.type === 'talk');
      const url = `${ctx.apex}/talks/${ep.slug}/`;
      const crumb = breadcrumb(ctx, url, [
        { name: 'The shelf', url: `${ctx.apex}/` }, { name: 'Talks', url: `${ctx.apex}/talks/` }, { name: ep.title, url }]);
      return graph([...base,
        webpage(url, 'WebPage', `${trimDot(ep.title)}${SEP}AyeBee Talks`, { mainEntity: ref(`${url}#video`), breadcrumb: ref(crumb['@id']) }),
        video(ctx, ep, series), crumb]);
    }
    case 'about': {
      const url = `${ctx.apex}/about/`;
      return graph([...base, webpage(url, 'AboutPage', metaFor(ctx, page).title, { about: ref(I.org) })]);
    }
    case 'contact': {
      const url = `${ctx.apex}/contact/`;
      return graph([...base, webpage(url, 'ContactPage', metaFor(ctx, page).title, { about: ref(I.org) })]);
    }
    case 'terms': {
      const url = `${ctx.apex}/terms/`;
      return graph([...base, webpage(url, 'WebPage', metaFor(ctx, page).title, { about: ref(I.org) })]);
    }
    case 'log': {
      const url = `${ctx.apex}/log/`;
      return graph([...base, webpage(url, 'WebPage', metaFor(ctx, page).title)]);
    }
    case 'lessonsHome': {
      const url = `https://${ctx.hosts.lessons}/`;
      const list = byShelf('lessons');
      return graph([organization(ctx), person(ctx), website(ctx), lessonsWebsite(ctx),
        compact({ '@type': 'CollectionPage', '@id': `${url}#webpage`, url, name: metaFor(ctx, page).title,
          isPartOf: ref(I.lessonsSite), inLanguage: ctx.cfg.language, mainEntity: ref(`${url}#list`) }),
        itemList(ctx, url, list, it => (it.reachable ? it.currentUrl : it.pageUrl))]);
    }
    case 'product': {
      // Paste into the head of the product itself (e.g. lessons.ayebee.online/image-generation/).
      // Same @id as the slug page's thing node, so search engines join the two.
      const it = ctx.items.find(i => i.slug === page.slug);
      const url = it.url;
      const site = it.shelf === 'lessons' ? lessonsWebsite(ctx) : null;
      return graph([organization(ctx), person(ctx), website(ctx), ...(site ? [site] : []),
        compact({ '@type': 'WebPage', '@id': `${url}#webpage`, url, name: it.name,
          isPartOf: ref(site ? I.lessonsSite : I.website), inLanguage: ctx.cfg.language,
          mainEntity: ref(it.entityId), relatedLink: it.pageUrl }),
        // the product page is the new address by definition, so its markup uses it even before cutover
        thing(ctx, { ...it, currentUrl: it.url }, opts)]);
    }
    default:
      throw new Error(`unknown page kind ${page.kind}`);
  }
}

// ---------- head metadata (titles follow the brief: "·" is the only separator) ----------
export function metaFor(ctx, page) {
  const S = ctx.site.name;
  const it = page.slug ? ctx.items.find(i => i.slug === page.slug) : null;
  const m = (title, description, canonical, h) => ({ title, description, canonical, robots: 'index, follow', h });
  switch (page.kind) {
    case 'home':
      return m(`Things I make${SEP}${S}`, 'Lessons, tools, experiments and talks, built in Bengaluru and hosted on my own server.', `${ctx.apex}/`);
    case 'shelf': {
      const h = { tools: 'Tools', experiments: 'Experiments', talks: 'Talks' }[page.shelf];
      const p = { tools: '/tools/', experiments: '/lab/', talks: '/talks/' }[page.shelf];
      return m(`${h}${SEP}${S}`, null, ctx.apex + p, h);
    }
    case 'box': {
      const b = ctx.boxes.find(x => x.slug === page.slug);
      return m(`${b.name}: a box set of lessons${SEP}${S}`, b.blurb, b.pageUrl, b.name);
    }
    case 'make':
      return m(`${it.name}: ${trimDot(it.oneLiner)}${SEP}${S}`, it.oneLiner, it.pageUrl, it.name);
    case 'product':
      return {
        ...m(it.shelf === 'lessons' ? `${it.fullName || it.name}${(it.fullName || it.name).includes(':') ? ', an' : ': an'} interactive guide${SEP}AyeBee Lessons` : `${it.name}: ${trimDot(it.oneLiner)}${SEP}${S}`,
          it.oneLiner, it.url),
        robots: it.index === false ? 'noindex, follow' : 'index, follow',
      };
    case 'lessonsHome':
      return m(`Interactive guides${SEP}AyeBee Lessons`, null, `https://${ctx.hosts.lessons}/`);
    case 'about': return m(`About${SEP}${S}`, null, `${ctx.apex}/about/`);
    case 'contact': return m(`Contact${SEP}${S}`, null, `${ctx.apex}/contact/`);
    case 'terms': return m(`Terms of use${SEP}${S}`, null, `${ctx.apex}/terms/`);
    case 'log': return m(`Ship log${SEP}${S}`, null, `${ctx.apex}/log/`);
    default: return m(S, null, `${ctx.apex}/`);
  }
}

// Safe for inline <script>: no "</script>" breakout.
export const toJson = g => JSON.stringify(g, null, 2).replace(/</g, '\\u003c');
export const toScriptTag = g => `<script type="application/ld+json">${JSON.stringify(g).replace(/</g, '\\u003c')}</script>`;
