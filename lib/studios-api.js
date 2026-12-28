const { XMLParser } = require('fast-xml-parser');

const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

function escXml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars, maxLines = 4) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cand.length <= maxChars) cur = cand;
    else {
      if (cur) lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars - 1) + '…' : w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.slice(0, maxLines);
}

async function runGeminiStudio(encKeys, prompt, deps, imagesDataUrls = []) {
  const { dec, fetchWithTimeout, discoverGeminiModels, GEMINI_MODELS } = deps;
  if (!encKeys || !encKeys.length) return { ok: false, err: 'No Gemini API keys saved. Add one in Gemini page first.' };

  const parts = [{ text: prompt }];
  for (const durl of (imagesDataUrls || []).slice(0, 4)) {
    const m = String(durl || '').match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
    if (m) {
      parts.push({ inlineData: { mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(), data: m[2] } });
    }
  }

  let lastErr = 'Gemini API request failed.';
  for (const encKey of encKeys) {
    const apiKey = dec(encKey);
    if (!apiKey) continue;
    const candidates = [...GEMINI_MODELS];
    let discovered = false;
    let idx = 0;
    while (idx < candidates.length) {
      const model = candidates[idx++];
      try {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          },
          35000
        );
        const r = await res.json();
        if (r.error && r.error.message) {
          lastErr = r.error.message;
          if (!discovered && (res.status === 404 || /not found|not supported/i.test(lastErr))) {
            discovered = true;
            for (const lm of await discoverGeminiModels(apiKey)) {
              if (!candidates.includes(lm)) candidates.push(lm);
            }
          }
          continue;
        }
        const rawText = r.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!rawText) continue;
        try {
          const parsed = JSON.parse(rawText);
          return { ok: true, model, data: parsed };
        } catch {
          const m = rawText.match(/\{[\s\S]*\}/);
          if (m) {
            return { ok: true, model, data: JSON.parse(m[0]) };
          }
          return { ok: true, model, data: { raw: rawText } };
        }
      } catch (e) {
        lastErr = e.message || 'Gemini error';
      }
    }
  }
  return { ok: false, err: lastErr };
}

async function fetchTrending(geo = 'BD', fetchWithTimeout) {
  const cleanGeo = /^[A-Z]{2}$/i.test(geo) ? geo.toUpperCase() : 'BD';
  const items = [];
  try {
    const res = await fetchWithTimeout(`https://trends.google.com/trending/rss?geo=${cleanGeo}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoat/2.0)' },
    }, 10000);
    if (res.ok) {
      const xml = await res.text();
      const doc = xmlParser.parse(xml);
      const rawItems = doc?.rss?.channel?.item;
      const arr = Array.isArray(rawItems) ? rawItems : (rawItems ? [rawItems] : []);
      for (const it of arr.slice(0, 20)) {
        const newsRaw = it['ht:news_item'];
        const firstNews = Array.isArray(newsRaw) ? newsRaw[0] : newsRaw;
        items.push({
          title: String(it.title || '').trim(),
          traffic: String(it['ht:approx_traffic'] || '100+').trim(),
          img: String(it['ht:picture'] || firstNews?.['ht:news_item_picture'] || '').trim(),
          newsTitle: String(firstNews?.['ht:news_item_title'] || '').replace(/<[^>]+>/g, '').trim(),
          link: String(firstNews?.['ht:news_item_url'] || it.link || '').trim(),
          source: String(firstNews?.['ht:news_item_source'] || 'Google Trends').trim(),
          pubDate: String(it.pubDate || '').trim(),
        });
      }
    }
  } catch {}

  if (!items.length) {
    try {
      const gNewsUrl = `https://news.google.com/rss?hl=en-${cleanGeo}&gl=${cleanGeo}&ceid=${cleanGeo}:en`;
      const res = await fetchWithTimeout(gNewsUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 10000);
      if (res.ok) {
        const doc = xmlParser.parse(await res.text());
        const rawItems = doc?.rss?.channel?.item;
        const arr = Array.isArray(rawItems) ? rawItems : (rawItems ? [rawItems] : []);
        arr.slice(0, 16).forEach((it, idx) => {
          items.push({
            title: String(it.title || '').replace(/\s+-\s+[^-]+$/, '').trim(),
            traffic: idx < 4 ? '10000+' : '1000+',
            img: '',
            newsTitle: String(it.title || '').trim(),
            link: String(it.link || '').trim(),
            source: 'Google News',
            pubDate: String(it.pubDate || '').trim(),
          });
        });
      }
    } catch {}
  }

  return { ok: true, geo: cleanGeo, items };
}

async function extractLinkDetails(url, deps) {
  const { isSafePublicUrl, fetchWithTimeout } = deps;
  if (!isSafePublicUrl(url)) return { ok: false, err: 'Invalid or unsafe URL' };
  try {
    const res = await fetchWithTimeout(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    }, 12000);
    if (!res.ok) return { ok: false, err: `HTTP ${res.status} fetching URL` };
    const html = await res.text();
    const pickMeta = (name) => {
      const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i');
      const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, 'i');
      const m = html.match(r1) || html.match(r2);
      return m ? m[1].replace(/&amp;/g, '&').trim() : '';
    };
    const titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = pickMeta('og:title') || (titleM ? titleM[1].replace(/\s+/g, ' ').trim() : '');
    const desc = pickMeta('og:description') || pickMeta('description') || '';
    let img = pickMeta('og:image') || pickMeta('twitter:image') || '';
    if (img && img.startsWith('/')) {
      const u = new URL(url);
      img = `${u.protocol}//${u.host}${img}`;
    }
    const cleanBody = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3000);
    return { ok: true, url, title, desc, img, body: cleanBody };
  } catch (e) {
    return { ok: false, err: e.message || 'Could not read link' };
  }
}

async function fetchGoogleSuggest(q, geo, fetchWithTimeout) {
  try {
    const res = await fetchWithTimeout(
      `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${encodeURIComponent(geo)}&q=${encodeURIComponent(q)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
      6000
    );
    if (!res.ok) return [];
    const arr = await res.json();
    return Array.isArray(arr?.[1]) ? arr[1] : [];
  } catch {
    return [];
  }
}

async function runKeywordResearch(seed, geo, encKeys, deps) {
  const cleanSeed = String(seed || '').trim();
  if (!cleanSeed) return { ok: false, err: 'Enter a seed keyword first.' };
  const cleanGeo = /^[A-Z]{2}$/i.test(geo) ? geo.toUpperCase() : 'US';

  const queries = [
    cleanSeed,
    `how ${cleanSeed}`,
    `best ${cleanSeed}`,
    `${cleanSeed} vs`,
    `${cleanSeed} for`,
    `what is ${cleanSeed}`,
  ];
  const results = await Promise.all(queries.map((q) => fetchGoogleSuggest(q, cleanGeo, deps.fetchWithTimeout)));
  const unique = [];
  const seen = new Set();
  for (const list of results) {
    for (const kw of list) {
      const k = String(kw).trim();
      if (k && !seen.has(k.toLowerCase())) {
        seen.add(k.toLowerCase());
        unique.push(k);
      }
    }
  }

  let aiAnalysis = null;
  if (encKeys && encKeys.length) {
    const prompt = `Analyze this seed keyword: "${cleanSeed}" (Country: ${cleanGeo}). Real search autocomplete suggestions found: ${JSON.stringify(unique.slice(0, 25))}.
Return ONLY valid JSON:
{
  "summary": "2-sentence overview of search demand and opportunity",
  "keywords": [
    {"keyword": "...", "intent": "Informational|Commercial|Transactional", "difficulty": "Low|Medium|High", "contentAngle": "short angle"}
  ],
  "titleIdeas": ["SEO title 1", "SEO title 2", "SEO title 3", "SEO title 4", "SEO title 5"],
  "questions": ["People Also Ask question 1", "People Also Ask question 2", "People Also Ask question 3", "People Also Ask question 4"]
}`;
    const g = await runGeminiStudio(encKeys, prompt, deps);
    if (g.ok) aiAnalysis = g.data;
  }

  const fallbackKeywords = unique.slice(0, 20).map((kw) => {
    const lower = kw.toLowerCase();
    let intent = 'Informational';
    if (/buy|price|cheap|deal|discount|tool|software|app/.test(lower)) intent = 'Transactional';
    else if (/best|top|review|vs|compare/.test(lower)) intent = 'Commercial';
    const wordCount = kw.split(/\s+/).length;
    const difficulty = wordCount >= 4 ? 'Low' : wordCount === 3 ? 'Medium' : 'High';
    return { keyword: kw, intent, difficulty, contentAngle: wordCount >= 4 ? 'Long-tail quick win' : 'Pillar guide' };
  });

  return {
    ok: true,
    seed: cleanSeed,
    geo: cleanGeo,
    suggestions: unique,
    analysis: aiAnalysis || {
      summary: `Found ${unique.length} live autocomplete queries for "${cleanSeed}" in ${cleanGeo}. Longer 4+ word phrases offer faster ranking potential.`,
      keywords: fallbackKeywords,
      titleIdeas: [
        `Complete Guide to ${cleanSeed} in ${new Date().getFullYear()}`,
        `How to Master ${cleanSeed}: Step-by-Step`,
        `Best ${cleanSeed} Tips & Tools Compared`,
      ],
      questions: unique.filter((k) => /^(how|what|why|when|is|can)/i.test(k)).slice(0, 5),
    },
  };
}

async function runAeoChecker(url, encKeys, deps) {
  const { isSafePublicUrl, fetchWithTimeout } = deps;
  if (!isSafePublicUrl(url)) return { ok: false, err: 'Enter a valid public https:// URL' };
  try {
    const res = await fetchWithTimeout(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoatAEO/2.0)' },
    }, 12000);
    if (!res.ok) return { ok: false, err: `Failed to fetch page (HTTP ${res.status})` };
    const html = await res.text();

    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim();
    const metaDesc = (
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1] ||
      ''
    ).trim();
    const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || '').trim();
    const robotsMeta = (html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i)?.[1] || '').toLowerCase();

    const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    const h2Matches = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    const questionHeadings = [...h1Matches, ...h2Matches].filter((h) => /\?$/.test(h) || /^(what|how|why|when|where|who|which|can|does|is)\b/i.test(h));

    const ldScripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    const schemaTypes = [];
    for (const s of ldScripts) {
      try {
        const parsed = JSON.parse(s[1].trim());
        const arr = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
        for (const node of arr) {
          if (node?.['@type']) schemaTypes.push(Array.isArray(node['@type']) ? node['@type'].join(',') : node['@type']);
        }
      } catch {}
    }

    const bodyText = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
    const hasNoIndex = robotsMeta.includes('noindex');

    let robotsTxtInfo = 'Not checked';
    let blocksAiBots = false;
    try {
      const u = new URL(url);
      const rRes = await fetchWithTimeout(`${u.protocol}//${u.host}/robots.txt`, {}, 5000);
      if (rRes.ok) {
        const rTxt = await rRes.text();
        const blocked = [];
        for (const bot of ['GPTBot', 'OAI-SearchBot', 'Google-Extended', 'PerplexityBot', 'ClaudeBot']) {
          const re = new RegExp(`User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*/\\s*($|\\n)`, 'i');
          if (re.test(rTxt)) blocked.push(bot);
        }
        blocksAiBots = blocked.length > 0;
        robotsTxtInfo = blocked.length ? `Blocking: ${blocked.join(', ')}` : 'Allows AI search crawlers';
      } else {
        robotsTxtInfo = 'No restrictive robots.txt found';
      }
    } catch {}

    const checks = [
      { label: 'Indexable & AI Crawlers Allowed', ok: !hasNoIndex && !blocksAiBots, detail: hasNoIndex ? 'Meta robots has noindex' : robotsTxtInfo, pts: 20 },
      { label: 'Clear Title & Meta Description', ok: title.length >= 15 && metaDesc.length >= 50, detail: `Title: ${title.length} chars, Meta: ${metaDesc.length} chars`, pts: 15 },
      { label: 'Structured Data (JSON-LD Schema)', ok: schemaTypes.length > 0, detail: schemaTypes.length ? `Found: ${[...new Set(schemaTypes)].join(', ')}` : 'No JSON-LD schema detected', pts: 20 },
      { label: 'Question-Based Headings (H1/H2)', ok: questionHeadings.length >= 1, detail: `${questionHeadings.length} question heading(s), ${h2Matches.length} H2s`, pts: 15 },
      { label: 'FAQ / Direct Answer Depth', ok: wordCount >= 350 && schemaTypes.some((t) => /faq|howto|article/i.test(t)), detail: `${wordCount} words extracted`, pts: 15 },
      { label: 'Canonical URL & Authority Signals', ok: Boolean(canonical), detail: canonical || 'Missing rel="canonical"', pts: 15 },
    ];
    const score = checks.reduce((acc, c) => acc + (c.ok ? c.pts : Math.round(c.pts * 0.25)), 0);

    let aiVerdict = null;
    if (encKeys && encKeys.length) {
      const prompt = `Evaluate this webpage for AEO (Answer Engine Optimization — whether ChatGPT, Perplexity, and Google AI Overviews will quote/cite it).
URL: ${url}
Title: ${title}
Meta: ${metaDesc}
H1/H2: ${JSON.stringify([...h1Matches, ...h2Matches].slice(0, 12))}
Schemas: ${JSON.stringify(schemaTypes)}
Excerpt: ${bodyText.slice(0, 1500)}
Return ONLY valid JSON:
{
  "canQuote": true,
  "verdict": "2-3 sentence assessment of how AI engines view and quote this page",
  "sampleCitation": "A 2-sentence answer AI would quote from this page",
  "fixes": ["Concrete AEO improvement 1", "Concrete AEO improvement 2", "Concrete AEO improvement 3"],
  "faqSchema": [{"q": "Question 1?", "a": "Concise 40-word answer"}, {"q": "Question 2?", "a": "Concise 40-word answer"}]
}`;
      const g = await runGeminiStudio(encKeys, prompt, deps);
      if (g.ok) aiVerdict = g.data;
    }

    return {
      ok: true,
      url,
      score: Math.min(100, score),
      title,
      metaDesc,
      wordCount,
      schemaTypes: [...new Set(schemaTypes)],
      headings: [...h1Matches.slice(0, 3), ...h2Matches.slice(0, 8)],
      checks,
      aiVerdict,
    };
  } catch (e) {
    return { ok: false, err: e.message || 'AEO check error' };
  }
}

async function renderPinImage(srcBuffer, title, badge, cta, brand, sharp) {
  const w = 1000;
  const h = 1500;
  let baseImg;
  if (srcBuffer) {
    baseImg = sharp(srcBuffer).resize(w, h, { fit: 'cover' });
  } else {
    baseImg = sharp({ create: { width: w, height: h, channels: 3, background: { r: 30, g: 41, b: 59 } } });
  }

  const barColor = /^#[0-9a-f]{3,6}$/i.test(brand?.barColor || '') ? brand.barColor : '#ffd23f';
  const textColor = /^#[0-9a-f]{3,6}$/i.test(brand?.textColor || '') ? brand.textColor : '#1f1a10';
  const cleanTitle = String(title || 'Discover More').trim();
  const cleanBadge = String(badge || 'FEATURED').trim().toUpperCase().slice(0, 22);
  const cleanCta = String(cta || brand?.bottomText || 'Save this Pin & Read More').trim().slice(0, 48);

  const lines = wrapLines(cleanTitle, 22, 4);
  const cardH = Math.max(360, lines.length * 76 + 170);
  const cardY = h - cardH - 110;

  const svgParts = [
    `<defs><linearGradient id="pinGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(15,23,42,0.1)"/><stop offset="100%" stop-color="rgba(15,23,42,0.88)"/></linearGradient></defs>`,
    `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#pinGrad)"/>`,
    `<rect x="56" y="56" width="${Math.min(w - 112, Math.max(220, cleanBadge.length * 20 + 60))}" height="56" rx="28" fill="${barColor}"/>`,
    `<text x="${56 + Math.min(w - 112, Math.max(220, cleanBadge.length * 20 + 60)) / 2}" y="92" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="24" fill="${textColor}">${escXml(cleanBadge)}</text>`,
    `<rect x="44" y="${cardY}" width="${w - 88}" height="${cardH}" rx="28" fill="rgba(15,23,42,0.82)" stroke="${barColor}" stroke-width="4"/>`,
  ];

  lines.forEach((ln, i) => {
    svgParts.push(`<text x="${w / 2}" y="${cardY + 115 + i * 76}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="56" fill="#FFFFFF">${escXml(ln)}</text>`);
  });

  svgParts.push(
    `<rect x="140" y="${h - 145}" width="${w - 280}" height="74" rx="37" fill="${barColor}"/>`,
    `<text x="${w / 2}" y="${h - 99}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="28" fill="${textColor}">${escXml(cleanCta)}</text>`
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svgParts.join('')}</svg>`;
  return await baseImg.composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 92 }).toBuffer();
}

async function testWordPressSite(site, fetchWithTimeout) {
  const baseUrl = String(site.url || '').trim().replace(/\/$/, '');
  if (!/^https?:\/\//i.test(baseUrl)) return { ok: false, err: 'Enter valid https:// site URL' };
  const auth = Buffer.from(`${(site.username || '').trim()}:${(site.appPassword || '').trim()}`).toString('base64');
  try {
    const res = await fetchWithTimeout(`${baseUrl}/wp-json/wp/v2/users/me`, {
      headers: { Authorization: `Basic ${auth}` },
    }, 12000);
    const data = await res.json();
    if (res.ok && data.id) {
      return { ok: true, name: data.name || data.slug || baseUrl, msg: `Connected as ${data.name || data.slug}` };
    }
    return { ok: false, err: data.message || `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, err: e.message || 'WordPress connection failed' };
  }
}

async function publishWordPressPost(site, post, fetchWithTimeout) {
  const baseUrl = String(site.url || '').trim().replace(/\/$/, '');
  const auth = Buffer.from(`${(site.username || '').trim()}:${(site.appPassword || '').trim()}`).toString('base64');
  let featuredMediaId;
  if (post.imageUrl && /^https?:\/\//i.test(post.imageUrl)) {
    try {
      const imgRes = await fetchWithTimeout(post.imageUrl, {}, 15000);
      if (imgRes.ok) {
        const buf = Buffer.from(await imgRes.arrayBuffer());
        const ctype = imgRes.headers.get('content-type') || 'image/jpeg';
        const mRes = await fetchWithTimeout(`${baseUrl}/wp-json/wp/v2/media`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': ctype,
            'Content-Disposition': 'attachment; filename="javagoat-featured.jpg"',
          },
          body: buf,
        }, 20000);
        const mData = await mRes.json();
        if (mData.id) featuredMediaId = mData.id;
      }
    } catch {}
  }

  const payload = {
    title: post.title || 'Untitled Post',
    content: post.html || post.content || '',
    status: post.status === 'publish' ? 'publish' : 'draft',
  };
  if (featuredMediaId) payload.featured_media = featuredMediaId;
  if (post.excerpt) payload.excerpt = post.excerpt;

  const res = await fetchWithTimeout(`${baseUrl}/wp-json/wp/v2/posts`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, 20000);
  const data = await res.json();
  if (res.ok && data.id) {
    return { ok: true, id: data.id, link: data.link || '', msg: `Published (${data.status}) to WordPress!` };
  }
  return { ok: false, err: data.message || `WordPress HTTP ${res.status}` };
}

function extractBloggerApiDisabledUrl(msg) {
  const m = String(msg || '').match(/https:\/\/console\.developers\.google\.com\/apis\/api\/blogger\.googleapis\.com[^\s"'<>]*/i);
  return m ? m[0] : '';
}

async function discoverBloggerByUrl(blogUrl, fetchWithTimeout) {
  let cleanUrl = String(blogUrl || '').trim();
  if (!cleanUrl) return { ok: false, err: 'Enter your Blogger blog URL (e.g. https://yourblog.blogspot.com).' };
  if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = 'https://' + cleanUrl;
  let origin = '';
  try {
    const u = new URL(cleanUrl);
    origin = `${u.protocol}//${u.host}`;
  } catch {
    return { ok: false, err: 'Invalid URL format. Example: https://yourblog.blogspot.com' };
  }

  let blogId = '';
  let name = '';
  let postsCount = 0;

  // 1. Try official public Blogger JSON feed (works on nearly all Blogger & custom-domain Blogger sites)
  try {
    const feedRes = await fetchWithTimeout(`${origin}/feeds/posts/summary?alt=json&max-results=1`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoat/2.0)' },
    }, 12000);
    if (feedRes.ok) {
      const feedData = await feedRes.json();
      const feed = feedData && feedData.feed;
      if (feed) {
        const idStr = String(feed.id?.$t || '');
        const m = idStr.match(/blog-(\d+)/i);
        if (m) blogId = m[1];
        if (feed.title?.$t) name = String(feed.title.$t).trim();
        if (feed.openSearch$totalResults?.$t) postsCount = Number(feed.openSearch$totalResults.$t) || 0;
      }
    }
  } catch {}

  // 2. Fallback: Inspect blog homepage HTML for EditURI / blogId metadata
  if (!blogId || !name) {
    try {
      const htmlRes = await fetchWithTimeout(origin, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoat/2.0)' },
      }, 12000);
      if (htmlRes.ok) {
        const html = await htmlRes.text();
        if (!blogId) {
          const m = html.match(/blogID=(\d+)/i) || html.match(/feeds\/(\d+)\/posts/i) || html.match(/"blogId"\s*:\s*"?(\d+)"?/i);
          if (m) blogId = m[1];
        }
        if (!name) {
          const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          if (tm) name = tm[1].replace(/\s+/g, ' ').trim();
        }
      }
    } catch {}
  }

  if (!blogId) {
    return {
      ok: false,
      err: `Could not detect a Blogger site at ${origin}. Make sure it is a public Blogger (.blogspot.com) or Blogger custom-domain blog.`,
    };
  }

  return {
    ok: true,
    blogId: String(blogId),
    name: name || origin.replace(/^https?:\/\//i, ''),
    url: `${origin}/`,
    postsCount,
  };
}

async function publishBloggerPost(cfg, post, fetchWithTimeout) {
  const blogId = String(cfg.blogId || '').trim();
  const token = String(cfg.token || '').trim();
  if (!blogId || !token) {
    return {
      ok: false,
      needsAuth: true,
      err: 'Google Blogger OAuth token required for auto-publishing. Reconnect via Google or paste a Blogger OAuth token.',
    };
  }
  const res = await fetchWithTimeout(
    `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(blogId)}/posts/${post.isDraft ? '?isDraft=true' : ''}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'blogger#post',
        title: post.title || 'Untitled Post',
        content: post.html || post.content || '',
        labels: Array.isArray(post.labels) ? post.labels : [],
      }),
    },
    15000
  );
  const data = await res.json();
  if (res.ok && data.id) {
    return { ok: true, id: data.id, link: data.url || '', msg: 'Posted to Blogger!' };
  }
  const errMsg = data.error?.message || `Blogger HTTP ${res.status}`;
  const apiDisabledUrl = extractBloggerApiDisabledUrl(errMsg);
  return { ok: false, err: errMsg, ...(apiDisabledUrl ? { apiDisabledUrl } : {}) };
}

async function fetchGoogleBloggerBlogs(token, fetchWithTimeout) {
  const cleanTok = String(token || '').trim();
  if (!cleanTok) return { ok: false, err: 'Google OAuth access token missing' };
  try {
    const [blogsRes, userRes] = await Promise.all([
      fetchWithTimeout('https://www.googleapis.com/blogger/v3/users/self/blogs?fetchUserInfo=true', {
        headers: { Authorization: `Bearer ${cleanTok}` },
      }, 15000),
      fetchWithTimeout('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${cleanTok}` },
      }, 10000).catch(() => null),
    ]);
    const data = await blogsRes.json();
    let userEmail = '';
    if (userRes && userRes.ok) {
      try { userEmail = (await userRes.json()).email || ''; } catch {}
    }
    if (!blogsRes.ok) {
      const msg = data?.error?.message || `Google Blogger API returned HTTP ${blogsRes.status}`;
      const apiDisabledUrl = extractBloggerApiDisabledUrl(msg);
      return {
        ok: false,
        err: apiDisabledUrl
          ? 'Google Blogger API v3 is not enabled yet on this Google Cloud project. Click "Enable Blogger API v3" below (takes 10 seconds), or connect your blog instantly by Blogspot URL.'
          : msg,
        rawErr: msg,
        ...(apiDisabledUrl ? { apiDisabledUrl } : {}),
      };
    }
    const items = Array.isArray(data.items) ? data.items : [];
    const blogs = items.map((b) => ({
      blogId: String(b.id),
      name: String(b.name || 'Untitled Blog'),
      url: String(b.url || ''),
      postsCount: Number(b.posts?.totalItems || 0),
      status: String(b.status || 'LIVE'),
    }));
    return { ok: true, email: userEmail, blogs };
  } catch (e) {
    return { ok: false, err: e.message || 'Failed to reach Google Blogger API' };
  }
}

async function generateSeoBlogArticle(encKeys, opts, deps) {
  const { category, customPrompt, language = 'English', words = 1200, includePictures = true, includeLinks = true, recentTitles = [] } = opts || {};
  const topicDesc = customPrompt
    ? `Custom Prompt: ${customPrompt}`
    : `Category: ${category || 'Technology & Lifestyle'}`;
  const avoidNote = recentTitles.length ? `Do NOT repeat any of these recent titles: ${recentTitles.slice(-8).join(' | ')}.` : '';
  const linkInstruction = includeLinks
    ? 'Include 2 to 3 real, reputable outside HTML links (<a href="https://..." target="_blank" rel="noopener noreferrer">...</a> to well-known official resources like Wikipedia, NIH, Harvard Health, MDN, IRS, etc.) naturally inside the article.'
    : 'Do not include external links.';

  const prompt = `Write a complete, Google SEO-friendly blog article in ${language} (~${words} words).
${topicDesc}
${avoidNote}
${linkInstruction}
Return ONLY valid JSON:
{
  "title": "compelling SEO article title",
  "metaDescription": "150 char meta description",
  "tags": ["tag1", "tag2", "tag3", "tag4"],
  "imagePrompt": "short vivid photography prompt matching the article",
  "html": "<p>Strong introduction...</p><h2>...</h2><p>...</p><h2>Frequently Asked Questions</h2><h3>...</h3><p>...</p>",
  "socialPost": "engaging 40-word teaser post with 2 hashtags"
}`;
  const g = await runGeminiStudio(encKeys, prompt, deps);
  if (!g.ok) return g;
  const d = g.data || {};
  return {
    ok: true,
    model: g.model,
    article: {
      title: d.title || category || 'New Blog Article',
      metaDescription: d.metaDescription || '',
      tags: Array.isArray(d.tags) ? d.tags : [category || 'Blog'],
      imagePrompt: includePictures ? (d.imagePrompt || d.title || category || 'editorial photo') : '',
      html: d.html || `<p>${d.raw || ''}</p>`,
      socialPost: d.socialPost || d.title || '',
    },
  };
}

module.exports = {
  runGeminiStudio,
  fetchTrending,
  extractLinkDetails,
  runKeywordResearch,
  runAeoChecker,
  renderPinImage,
  testWordPressSite,
  publishWordPressPost,
  publishBloggerPost,
  fetchGoogleBloggerBlogs,
  discoverBloggerByUrl,
  extractBloggerApiDisabledUrl,
  generateSeoBlogArticle,
};
