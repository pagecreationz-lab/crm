// Fetch only the public metadata of supported property listing and social pages.
// Never follow a redirect to an unrelated host or execute page scripts.
const pageHosts = {
  instagram: new Set(['instagram.com', 'www.instagram.com']),
  facebook: new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.watch']),
  nobroker: new Set(['nobroker.in', 'www.nobroker.in'])
};
const cache = new Map();

function publicUrl(value, base) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch { /* Invalid link. */ }
  return null;
}

function platformFor(url) {
  return Object.keys(pageHosts).find(platform => pageHosts[platform].has(url.hostname));
}

function safeImage(value, page, platform) {
  const url = publicUrl(value, page);
  if (!url) return null;
  const host = url.hostname;
  const domain = suffix => host === suffix || host.endsWith('.' + suffix);
  const allowed = platform === 'nobroker'
    ? domain('nobroker.in') || domain('nobroker.com') || /^nobroker-[a-z0-9-]+\.s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com$/.test(host)
    : domain('cdninstagram.com') || (domain('fbcdn.net') && !host.startsWith('static.')) || domain('fbsbx.com');
  return allowed ? url.href : null;
}

function decodeAttribute(value) {
  return value.replace(/&(?:amp|quot|apos|#39|#34|#x27|#x22);/gi, entity => ({
    '&amp;':'&', '&quot;':'"', '&apos;':"'", '&#39;':"'", '&#34;':'"', '&#x27;':"'", '&#x22;':'"'
  })[entity.toLowerCase()] || entity);
}

export function extractThumbnail(html, page, platform) {
  const images = new Map();
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = {};
    for (const match of tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attributes[match[1].toLowerCase()] = decodeAttribute(match[2] ?? match[3] ?? match[4]);
    }
    const name = (attributes.property || attributes.name || '').toLowerCase();
    if (['og:image:secure_url','og:image','og:image:url','twitter:image','twitter:image:src'].includes(name) && attributes.content) {
      const image = safeImage(attributes.content, page, platform);
      if (image && !images.has(name)) images.set(name, image);
    }
  }
  for (const name of ['og:image:secure_url','og:image','og:image:url','twitter:image','twitter:image:src']) {
    if (images.has(name)) return images.get(name);
  }
  return null;
}

async function readHead(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = '', bytes = 0;
  try {
    while (bytes < 750_000) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.length;
      html += decoder.decode(value, {stream:true});
      if (/<\/head\s*>/i.test(html)) break;
    }
    return html.split(/<\/head\s*>/i)[0];
  } finally {
    await reader.cancel().catch(() => {});
  }
}

async function fetchThumbnail(page, platform, fetchPage) {
  const signal = AbortSignal.timeout(6500);
  for (let redirect = 0; redirect <= 3; redirect++) {
    const response = await fetchPage(page, {
      redirect:'manual', signal,
      headers:{accept:'text/html', 'user-agent':'EaseHomeCRM/1.0 (public link previews)'}
    });
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      const next = publicUrl(response.headers.get('location'), page);
      if (!next || !pageHosts[platform].has(next.hostname)) return null;
      page = next;
      continue;
    }
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/html')) {
      await response.body?.cancel();
      return null;
    }
    return extractThumbnail(await readHead(response), page, platform);
  }
  return null;
}

export async function propertyThumbnail(value, fetchPage = fetch) {
  const page = publicUrl(value);
  if (!page) return null;
  const platform = platformFor(page);
  if (!platform) return null;
  page.hash = '';
  const key = page.href;
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return existing.result;
  const result = fetchThumbnail(page, platform, fetchPage).catch(() => null);
  // Bound cache size; a missing preview is retried rather than saved to CRM data.
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  cache.set(key, {result, expires:Date.now() + 5 * 60_000});
  const image = await result;
  if (image && cache.get(key)?.result === result) cache.get(key).expires = Date.now() + 15 * 60_000;
  return image;
}
