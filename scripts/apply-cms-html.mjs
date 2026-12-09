import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadCmsEnv } from './load-cms-env.mjs';
import { buildCmsSchema } from '../src/cms/schema.js';
import { TOPIC_LIST } from '../src/data/topics.js';
import { cleanHead, headHtml } from './cms-head.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
loadCmsEnv(root);
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');
const contentFile = join(root, 'src/generated/cms-content.json');
const cms = existsSync(contentFile) ? JSON.parse(readFileSync(contentFile, 'utf8')) : {};
const schema = buildCmsSchema('palm-river-mkt');
const original = readFileSync(join(dist, 'index.html'), 'utf8');
const siteUrl = (process.env.CMS_SITE_URL || original.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || 'https://canho-palmriver.vn').replace(/\/$/, '');
const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

let assetFiles = [];
try {
  assetFiles = readdirSync(join(dist, 'assets'));
} catch {
  assetFiles = [];
}
const findAsset = (re) => assetFiles.find((f) => re.test(f));

function meta(html, attr, key, value) {
  if (!value) return html;
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${key}["'])[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}

function addExtraCss(html, cssFile) {
  if (!cssFile) return html;
  const href = `/assets/${cssFile}`;
  if (html.includes(href)) return html;
  return html.replace('</head>', `    <link rel="stylesheet" crossorigin href="${href}" />\n  </head>`);
}

function applyHead(html) {
  const head = cleanHead(cms.head || {});
  const present = [
    ['gtmId', /GTM-[A-Z0-9]{4,10}/g],
    ['ga4Id', /G-[A-Z0-9]{4,12}/g],
    ['googleAdsId', /AW-\d{6,12}/g],
  ];
  for (const [key, pattern] of present) {
    if (head[key] && pattern.test(html)) {
      html = html.replace(pattern, head[key]);
      delete head[key]; // thẻ sẵn có đã được cập nhật; tránh tải 2 lần
    }
  }
  for (const [key, name] of [['googleVerification', 'google-site-verification'], ['facebookVerification', 'facebook-domain-verification'], ['zaloVerification', 'zalo-platform-site-verification'], ['bingVerification', 'msvalidate.01']]) {
    if (head[key]) {
      const pattern = new RegExp(`<meta\\b(?=[^>]*\\bname=["']${name.replace('.', '\\.')}["'])[^>]*>`, 'gi');
      html = html.replace(pattern, '');
    }
  }
  const tags = headHtml(head, { gtm: true });
  if (tags.head) html = html.replace('</head>', `  ${tags.head}\n</head>`);
  if (tags.bodyStart) html = html.replace(/<body([^>]*)>/, `<body$1>\n  ${tags.bodyStart}`);
  return html;
}

/* Preload ảnh LCP + font chính (review C2/C4, D2). Tên file có hash nên tìm trong dist/assets sau khi build. */
function preloadHints(html) {
  if (!assetFiles.length) return html;
  const tags = [];
  // Phải khớp chính xác srcset trong Hero.jsx (640w / 960w / 1088w / 1440w / 1920w)
  const heroSmall = findAsset(/^palm-city-hero-640-[\w-]+\.webp$/);
  const heroMobile = findAsset(/^palm-city-hero-960-[\w-]+\.webp$/);
  const hero1088 = findAsset(/^palm-city-hero-1088-[\w-]+\.webp$/);
  const hero1440 = findAsset(/^palm-city-hero-1440-[\w-]+\.webp$/);
  const hero = findAsset(/^palm-city-hero-(?!(?:640|960|1088|1440)-)[\w-]+\.webp$/);
  const heroCms = cms.images?.['hero.image']?.src;
  if (heroCms) tags.push(`<link rel="preload" as="image" href="${esc(heroCms)}" fetchpriority="high" />`);
  else if (hero && heroMobile) {
    const set = [
      heroSmall && `/assets/${heroSmall} 640w`,
      `/assets/${heroMobile} 960w`,
      hero1088 && `/assets/${hero1088} 1088w`,
      hero1440 && `/assets/${hero1440} 1440w`,
      `/assets/${hero} 1920w`,
    ].filter(Boolean).join(', ');
    tags.push(`<link rel="preload" as="image" href="/assets/${hero}" imagesrcset="${set}" imagesizes="100vw" fetchpriority="high" />`);
  }
  const bg = findAsset(/^bg-web-[\w-]+\.webp$/) || findAsset(/^(bg-web|area-\d)-[\w-]+\.jpg$/);
  if (bg) tags.push(`<link rel="preload" as="image" href="/assets/${bg}" fetchpriority="high" />`);
  const font = findAsset(/^DVNBeaufort-Regular-[\w-]+\.woff2$/);
  if (font) tags.push(`<link rel="preload" as="font" type="font/woff2" href="/assets/${font}" crossorigin />`);
  if (!tags.length || html.includes('rel="preload" as="image"')) return html;
  const block = tags.map((tag) => `\n    ${tag}`).join('');
  return html.replace(/<meta charset="UTF-8" \/>/i, (m) => m + block);
}

function injectAppHtml(html, path, appHtml, prerenderData = null) {
  let out = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root" data-prerendered-path="${esc(path)}">${appHtml}</div>`,
  );
  if (prerenderData) {
    const json = JSON.stringify(prerenderData).replace(/</g, '\\u003c');
    out = out.replace(
      '</body>',
      `    <script id="__PRERENDER_DATA__" type="application/json">${json}</script>\n  </body>`,
    );
  }
  return out;
}

function replaceSiteSchema(html, graph) {
  const pattern = /<script\b[^>]*id=["']site-schema["'][^>]*>[\s\S]*?<\/script>/i;
  if (!graph) return html.replace(pattern, '');
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return html.replace(pattern, `<script id="site-schema" type="application/ld+json">${json}</script>`);
}

function renderBaseHead(path) {
  let html = applyHead(original);
  if (path === '/') html = preloadHints(html);
  const spec = schema.seo.find((item) => item.path === path);
  const override = cms.seo?.[path] || {};
  const values = path === '/' ? (override.vi || override) : { ...spec?.default, ...(override.vi || override) };
  if (values.title) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(values.title)}</title>`);
    html = meta(html, 'property', 'og:title', values.title);
    html = meta(html, 'name', 'twitter:title', values.title);
  }
  if (values.description) {
    html = meta(html, 'name', 'description', values.description);
    html = meta(html, 'property', 'og:description', values.description);
    html = meta(html, 'name', 'twitter:description', values.description);
  }
  const image = override.ogImage?.src;
  if (image) {
    const url = image.startsWith('/') ? siteUrl + image : image;
    html = meta(html, 'property', 'og:image', url);
    html = meta(html, 'property', 'og:image:secure_url', url);
    html = meta(html, 'name', 'twitter:image', url);
  }
  if (siteUrl) {
    const url = siteUrl + (path === '/' ? '/' : path);
    html = html.replace(/<link\s+rel="canonical"\s+href="[^"]+"\s*\/>/i, `<link rel="canonical" href="${esc(url)}" />`);
    html = meta(html, 'property', 'og:url', url);
    html = meta(html, 'name', 'twitter:url', url);
  }
  return html;
}

async function fetchArticlesForPrerender() {
  const apiBase = (process.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  if (!apiBase) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${apiBase}/api/news`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = await res.json();
    return Array.isArray(list) ? list : null;
  } catch (err) {
    console.warn(`[prerender] Không tải được danh sách tin tức (${err.message}), tiếp tục prerender khung trang.`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildSitemapXml(articles) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${siteUrl}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
    ...TOPIC_LIST.map((t) => ({
      loc: `${siteUrl}${t.path}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.9',
    })),
    { loc: `${siteUrl}/tin-tuc`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
  ];
  if (Array.isArray(articles)) {
    for (const a of articles) {
      if (!a?.id) continue;
      urls.push({
        loc: `${siteUrl}/tin-tuc/${encodeURIComponent(a.id)}`,
        lastmod: (a.updated_at || a.published_at || today).slice(0, 10),
        changefreq: 'monthly',
        priority: '0.6',
      });
    }
  }
  const items = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${esc(u.loc)}</loc>\n    <lastmod>${esc(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

async function main() {
  let renderPage = null;
  const ssrEntry = join(ssrDir, 'entry-server.js');
  if (existsSync(ssrEntry)) {
    const mod = await import(pathToFileURL(ssrEntry).href);
    renderPage = mod.renderPage;
  }

  const articles = await fetchArticlesForPrerender();
  const newsPageCss = findAsset(/^NewsPage-[\w-]+\.css$/);
  const newsDetailCss = findAsset(/^NewsDetailPage-[\w-]+\.css$/);
  const topicPageCss = findAsset(/^TopicPage-[\w-]+\.css$/);

  // 1. Trang chủ /
  let homeHtml = renderBaseHead('/');
  if (renderPage) {
    const appHtml = await renderPage('/', { articles });
    homeHtml = injectAppHtml(homeHtml, '/', appHtml);
  }
  writeFileSync(join(dist, 'index.html'), homeHtml);

  // 1b. 6 trang chi tiết theo section (/tong-quan, /vi-tri, /mat-bang-tong-the, /mat-bang-tang, /tien-ich, /hinh-anh)
  for (const topic of TOPIC_LIST) {
    const url = `${siteUrl}${topic.path}`;
    let html = addExtraCss(applyHead(original), topicPageCss);
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(topic.title)}</title>`);
    html = meta(html, 'name', 'description', topic.description);
    html = meta(html, 'property', 'og:title', topic.title);
    html = meta(html, 'property', 'og:description', topic.description);
    html = meta(html, 'name', 'twitter:title', topic.title);
    html = meta(html, 'name', 'twitter:description', topic.description);
    html = html.replace(/<link\s+rel="canonical"\s+href="[^"]+"\s*\/>/i, `<link rel="canonical" href="${esc(url)}" />`);
    html = meta(html, 'property', 'og:url', url);
    html = meta(html, 'name', 'twitter:url', url);
    html = replaceSiteSchema(html, [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        name: topic.title,
        description: topic.description,
        url,
        inLanguage: 'vi',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: topic.breadcrumb, item: url },
        ],
      },
    ]);
    if (renderPage) {
      const appHtml = await renderPage(topic.path, { articles });
      html = injectAppHtml(html, topic.path, appHtml);
    }
    const dir = join(dist, topic.path.replace(/^\//, ''));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
  }

  // 2. Trang danh sách tin tức /tin-tuc
  let newsHtml = addExtraCss(renderBaseHead('/tin-tuc'), newsPageCss);
  newsHtml = replaceSiteSchema(newsHtml, [
    {
      '@type': 'CollectionPage',
      '@id': `${siteUrl}/tin-tuc#webpage`,
      name: 'Tin tức Palm River - Palm City',
      url: `${siteUrl}/tin-tuc`,
      inLanguage: 'vi',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Tin tức', item: `${siteUrl}/tin-tuc` },
      ],
    },
  ]);
  if (renderPage) {
    const appHtml = await renderPage('/tin-tuc', { articles });
    newsHtml = injectAppHtml(newsHtml, '/tin-tuc', appHtml, articles ? { articles } : null);
  }
  const newsDir = join(dist, 'tin-tuc');
  mkdirSync(newsDir, { recursive: true });
  writeFileSync(join(newsDir, 'index.html'), newsHtml);

  // 3. Prerender từng bài viết /tin-tuc/:id (review S5, S10, B3, D1)
  let articleCount = 0;
  if (renderPage && Array.isArray(articles)) {
    for (const article of articles) {
      if (!article?.id) continue;
      const path = `/tin-tuc/${article.id}`;
      const url = `${siteUrl}${path}`;
      const title = `${article.title} | Palm River`;
      const desc = article.excerpt || '';
      const rawImg = article.banner_url || article.image_url || '';
      const ogImg = rawImg ? new URL(rawImg, `${siteUrl}/`).href : '';

      let html = addExtraCss(applyHead(original), newsDetailCss);
      // Gỡ schema trang chủ (RealEstateListing) — ArticleSeo trong component đã xuất JSON-LD Article + BreadcrumbList
      html = replaceSiteSchema(html, null);
      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
      html = meta(html, 'property', 'og:type', 'article');
      html = meta(html, 'property', 'og:title', title);
      html = meta(html, 'name', 'twitter:title', title);
      if (desc) {
        html = meta(html, 'name', 'description', desc);
        html = meta(html, 'property', 'og:description', desc);
        html = meta(html, 'name', 'twitter:description', desc);
      }
      if (ogImg) {
        html = meta(html, 'property', 'og:image', ogImg);
        html = meta(html, 'property', 'og:image:secure_url', ogImg);
        html = meta(html, 'name', 'twitter:image', ogImg);
      }
      html = html.replace(/<link\s+rel="canonical"\s+href="[^"]+"\s*\/>/i, `<link rel="canonical" href="${esc(url)}" />`);
      html = meta(html, 'property', 'og:url', url);
      html = meta(html, 'name', 'twitter:url', url);

      const appHtml = await renderPage(path, { articles });
      html = injectAppHtml(html, path, appHtml, { articles });

      const dir = join(newsDir, article.id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'index.html'), html);
      articleCount += 1;
    }
  }

  // 4. Sitemap cập nhật tự động theo danh sách bài viết
  if (Array.isArray(articles) && articles.length > 0) {
    writeFileSync(join(dist, 'sitemap.xml'), buildSitemapXml(articles));
  }

  if (existsSync(ssrDir)) {
    rmSync(ssrDir, { recursive: true, force: true });
  }

  console.log(`[cms/prerender] Đã tạo HTML tĩnh cho /, /tin-tuc và ${articleCount} bài viết trong dist.`);
}

main().catch((err) => {
  console.error('[cms/prerender] Lỗi:', err);
  process.exit(1);
});
