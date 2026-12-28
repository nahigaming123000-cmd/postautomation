const path = require('path');
const crypto = require('crypto');
const express = require('express');
const sharp = require('sharp');
const { XMLParser } = require('fast-xml-parser');
const { DATABASE_URL, rtdb, verifyUserToken: verifyTokenUnified } = require('./lib/db');
const { PLATFORM_META, testAccountCreds: testPlatCreds, publishAccount: publishPlatAccount } = require('./lib/platforms');
const {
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
} = require('./lib/studios-api');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.get('/studios.js', (req, res) => res.sendFile(path.join(__dirname, 'public', 'studios.js')));

// ==================== CONFIGURATION ====================
const APP_SECRET = process.env.APP_SECRET || crypto.randomBytes(32).toString('hex');
const DEFAULT_TZ = process.env.DEFAULT_TZ || 'Asia/Kathmandu';
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
const FIREBASE_WEB_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDI2Dx3QHjYIAX7JB8MaCKEYUTfidfthpg';

const NEWS_CATEGORIES = {
  world: { label: 'World News', q: 'world breaking news today', feeds: ['https://feeds.bbci.co.uk/news/world/rss.xml', 'https://www.aljazeera.com/xml/rss/all.xml'] },
  sports: { label: 'Sports', q: 'sports news football cricket', feeds: ['https://feeds.bbci.co.uk/sport/rss.xml', 'https://www.espn.com/espn/rss/news'] },
  health: { label: 'Health', q: 'health medical wellness news', feeds: ['https://feeds.bbci.co.uk/news/health/rss.xml', 'https://www.sciencedaily.com/rss/health_medicine.xml'] },
  education: { label: 'Education', q: 'education university students news', feeds: ['https://feeds.bbci.co.uk/news/education/rss.xml', 'https://www.sciencedaily.com/rss/science_society/education.xml'] },
  business: { label: 'Business', q: 'business economy finance market news', feeds: ['https://feeds.bbci.co.uk/news/business/rss.xml', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10001147'] },
  ai: { label: 'AI', q: 'artificial intelligence AI news', feeds: ['https://techcrunch.com/category/artificial-intelligence/feed/', 'https://www.technologyreview.com/topic/artificial-intelligence/feed'] },
  coding: { label: 'Coding & Dev', q: 'software development programming coding', feeds: ['https://dev.to/feed', 'https://www.smashingmagazine.com/feed/'] },
  tech: { label: 'Technology', q: 'technology gadgets innovation news', feeds: ['https://feeds.bbci.co.uk/news/technology/rss.xml', 'https://techcrunch.com/feed/'] },
  science: { label: 'Science', q: 'science space discovery news', feeds: ['https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', 'https://www.sciencedaily.com/rss/top/science.xml'] },
  entertainment: { label: 'Entertainment', q: 'entertainment movies music news', feeds: ['https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml'] },
};

const BRAND_STYLES = {
  news_card: 'News Card (Category Badge + Headline + Brand Bar)',
  classic: 'Classic (Top & Bottom Brand Bars)',
  frame: 'Framed Border Card',
  minimal_pill: 'Minimal Floating Pill + Bottom Bar',
};

// ==================== FIREBASE & HELPERS ====================
function getAppBase(req) {
  if (!req) return process.env.PUBLIC_URL || '';
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}

async function verifyUserToken(req) {
  return await verifyTokenUnified(req, FIREBASE_WEB_API_KEY);
}

function enc(plain) {
  const iv = crypto.randomBytes(16);
  const key = crypto.createHash('sha256').update(APP_SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([iv, cipher.update(String(plain), 'utf8'), cipher.final()]).toString('base64');
}

function dec(cipherB64) {
  const secrets = [APP_SECRET];
  const bin = Buffer.from(String(cipherB64 || ''), 'base64');
  if (bin.length < 17) return '';
  for (const sec of secrets) {
    try {
      const key = crypto.createHash('sha256').update(sec).digest();
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, bin.subarray(0, 16));
      const out = Buffer.concat([decipher.update(bin.subarray(16)), decipher.final()]).toString('utf8');
      if (out && /^[\x20-\x7E\r\n\t]+$/.test(out)) return out;
    } catch {}
  }
  return '';
}

function strCut(s, len) {
  return String(s || '').slice(0, len);
}

function defaultBrandCfg() {
  return {
    onAuto: true,
    onManual: false,
    showTop: true,
    style: 'news_card',
    bottomText: 'For more content, Like and Share',
    barColor: '#ffd23f',
    textColor: '#1f1a10',
    overrides: {},
  };
}

async function loadCol(uid, name) {
  const snap = await rtdb().ref(`users/${uid}/${name}`).get();
  return snap.exists() ? (snap.val() || {}) : {};
}

async function loadBrand(uid) {
  return { ...defaultBrandCfg(), ...(await loadCol(uid, 'branding')) };
}

async function addNotif(uid, title, msg) {
  await rtdb().ref(`users/${uid}/notifications`).push({ ts: Math.floor(Date.now() / 1000), title, msg });
}

function isSafePublicUrl(url) {
  try {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h.startsWith('10.') || h.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.endsWith('.local')) return false;
    return true;
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

// ==================== PUBLIC MEDIA & SHARP BRANDING ====================
async function savePublicMedia(buffer, mime = 'image/jpeg', temp = false, baseUrl = '') {
  const id = (temp ? 'brand_' : 'img_') + crypto.randomBytes(8).toString('hex');
  await rtdb().ref(`publicMedia/${id}`).set({ data: buffer.toString('base64'), mime, ts: Date.now(), temp: Boolean(temp) });
  const base = (baseUrl || process.env.PUBLIC_URL || '').replace(/\/$/, '');
  return { id, url: `${base}/api/media?id=${encodeURIComponent(id)}` };
}

async function cleanupExpiredMedia(maxAgeMs = 48 * 3600 * 1000) {
  const snap = await rtdb().ref('publicMedia').get();
  if (!snap.exists()) return;
  const now = Date.now();
  const updates = {};
  snap.forEach((child) => {
    const v = child.val();
    if (v && v.temp && now - (v.ts || 0) > maxAgeMs) updates[child.key] = null;
  });
  if (Object.keys(updates).length) await rtdb().ref('publicMedia').update(updates);
}

function escXml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars, maxLines = 3) {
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

async function renderBrandedImage(srcBuffer, topText, bottomText, brand, ctx = {}) {
  const w = 1080;
  let baseImg;
  let h = 1080;

  if (srcBuffer) {
    const meta = await sharp(srcBuffer).metadata();
    h = Math.max(600, Math.min(1350, Math.round((meta.height || 1080) * (w / (meta.width || 1080)))));
    baseImg = sharp(srcBuffer).resize(w, h, { fit: 'cover' });
  } else {
    h = 760;
    baseImg = sharp({ create: { width: w, height: h, channels: 3, background: { r: 55, g: 72, b: 98 } } });
  }

  const style = ctx.style || brand.style || 'news_card';
  const barH = Math.max(64, Math.round(h * 0.085));
  const barColor = /^#[0-9a-f]{3,6}$/i.test(brand.barColor || '') ? brand.barColor : '#ffd23f';
  const textColor = /^#[0-9a-f]{3,6}$/i.test(brand.textColor || '') ? brand.textColor : '#1f1a10';
  const badge = String(ctx.badge || '').trim().toUpperCase();
  const headline = String(ctx.headline || '').trim();
  const svgParts = [];

  if (style === 'frame') {
    svgParts.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="${barColor}" stroke-width="48"/>`);
  }

  if (style === 'news_card') {
    const scrimTop = Math.round(h * (headline ? 0.45 : 0.68));
    svgParts.push(`<defs><linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(10,12,18,0)" /><stop offset="100%" stop-color="rgba(10,12,18,0.88)" /></linearGradient></defs><rect x="0" y="${scrimTop}" width="${w}" height="${h - scrimTop}" fill="url(#scrim)"/>`);
    if (badge) {
      const bw = Math.min(w - 80, Math.max(180, badge.length * 19 + 48));
      const by = brand.showTop && topText ? barH + 22 : 28;
      svgParts.push(`<rect x="34" y="${by}" width="${bw}" height="48" rx="10" fill="#dc2626"/><text x="${34 + bw / 2}" y="${by + 31}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="22" fill="#FFFFFF">${escXml(badge)}</text>`);
    }
    if (headline) {
      const lines = wrapLines(headline, 34, 3);
      const bottomPad = bottomText ? barH + 34 : 42;
      const startY = h - bottomPad - (lines.length - 1) * 52;
      lines.forEach((ln, i) => {
        svgParts.push(`<text x="40" y="${startY + i * 52}" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="42" fill="#FFFFFF">${escXml(ln)}</text>`);
      });
    }
  }

  if (style === 'minimal_pill') {
    if (brand.showTop && topText) {
      const pw = Math.min(w - 80, Math.max(200, topText.length * 17 + 50));
      svgParts.push(`<rect x="30" y="28" width="${pw}" height="52" rx="26" fill="${barColor}"/><text x="${30 + pw / 2}" y="62" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="24" fill="${textColor}">${escXml(strCut(topText, 36))}</text>`);
    }
    if (badge) {
      const bw = Math.min(340, Math.max(150, badge.length * 17 + 44));
      svgParts.push(`<rect x="${w - bw - 30}" y="28" width="${bw}" height="52" rx="26" fill="#1e1a12"/><text x="${w - 30 - bw / 2}" y="62" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="22" fill="#ffd23f">${escXml(badge)}</text>`);
    }
  } else if (brand.showTop && topText) {
    svgParts.push(`<rect x="0" y="0" width="${w}" height="${barH}" fill="${barColor}"/><text x="${w / 2}" y="${Math.round(barH * 0.65)}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="${Math.round(barH * 0.44)}" fill="${textColor}">${escXml(strCut(topText, 48))}</text>`);
  }

  if (bottomText) {
    svgParts.push(`<rect x="0" y="${h - barH}" width="${w}" height="${barH}" fill="${barColor}"/><text x="${w / 2}" y="${h - barH + Math.round(barH * 0.65)}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="${Math.round(barH * 0.42)}" fill="${textColor}">${escXml(strCut(bottomText, 55))}</text>`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svgParts.join('')}</svg>`;
  return await baseImg.composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 90 }).toBuffer();
}

// ==================== GEMINI AI ====================
async function discoverGeminiModels(apiKey) {
  try {
    const j = await (await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`)).json();
    if (!Array.isArray(j.models)) return [];
    const flash = [], other = [];
    for (const m of j.models) {
      if (!Array.isArray(m.supportedGenerationMethods) || !m.supportedGenerationMethods.includes('generateContent')) continue;
      const name = String(m.name || '').replace(/^models\//, '');
      if (!name || !/gemini/i.test(name) || /(tts|image|embedding|audio|live|robotics|computer-use|aqa)/i.test(name)) continue;
      if (/flash/i.test(name)) flash.push(name); else other.push(name);
    }
    return [...new Set([...flash.sort().reverse(), ...other])];
  } catch { return []; }
}

async function genAi(encKeys, topic, lang, words, tags, ctx = '') {
  if (!encKeys || !encKeys.length) return { ok: false, err: 'No Gemini API keys saved.' };
  const prompt = `Write a fresh, original social media post about: ${topic}. Language: ${lang}. Length: ${words} words. ${tags ? 'End with 2-3 fitting hashtags. ' : 'No hashtags. '}Never include URLs in the caption. ${ctx ? `Context: ${ctx}. ` : ''}Return ONLY valid JSON: {"caption":"...","image_prompt":"short English visual description of a fitting photo","headline":"short 5-8 word visual cover headline"}`;

  let lastErr = 'Gemini API request failed.';
  for (const encKey of encKeys) {
    const apiKey = dec(encKey);
    if (!apiKey) continue;
    const candidates = [...GEMINI_MODELS];
    let discovered = false, idx = 0;
    while (idx < candidates.length) {
      const model = candidates[idx++];
      try {
        const res = await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
        });
        const r = await res.json();
        if (r.error && r.error.message) {
          lastErr = r.error.message;
          if (!discovered && (res.status === 404 || /not found|not supported/i.test(lastErr))) {
            discovered = true;
            for (const lm of await discoverGeminiModels(apiKey)) if (!candidates.includes(lm)) candidates.push(lm);
          }
          continue;
        }
        const parsed = JSON.parse(r.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        if (parsed.caption) return { ok: true, model, caption: String(parsed.caption).trim(), image_prompt: String(parsed.image_prompt || topic).trim(), headline: String(parsed.headline || '').trim() };
      } catch (e) { lastErr = e.message || 'Gemini error'; }
    }
  }
  return { ok: false, err: lastErr };
}

function aiImageUrl(prompt) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1080&height=1080&nologo=true&seed=${Math.floor(1000 + Math.random() * 900000)}`;
}

// ==================== RSS & LIVE CATEGORY NEWS ====================
const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

function extractFirstAttrUrl(val) {
  if (!val) return '';
  if (Array.isArray(val)) return extractFirstAttrUrl(val[0]);
  if (typeof val === 'object') return val['@_url'] || val['@_href'] || '';
  return typeof val === 'string' ? val : '';
}

async function fetchRssItems(url) {
  if (!isSafePublicUrl(url)) return [];
  try {
    const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoat/2.0)' } }, 12000);
    if (!res.ok) return [];
    const doc = xmlParser.parse(await res.text());
    const items = [];
    if (doc?.rss?.channel?.item) {
      const arr = Array.isArray(doc.rss.channel.item) ? doc.rss.channel.item : [doc.rss.channel.item];
      for (const it of arr) {
        let img = extractFirstAttrUrl(it.enclosure) || extractFirstAttrUrl(it['media:content']) || extractFirstAttrUrl(it['media:thumbnail']);
        if (!img && it['News:Image']) img = typeof it['News:Image'] === 'string' ? it['News:Image'] : (it['News:Image']['#text'] || '');
        const descRaw = String(it.description || it['content:encoded'] || '');
        if (!img) { const m = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i); if (m) img = m[1]; }
        items.push({ title: String(it.title || '').replace(/<[^>]+>/g, '').trim(), link: String(it.link || '').trim(), desc: descRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), img: String(img || '').trim() });
      }
    } else if (doc?.feed?.entry) {
      const arr = Array.isArray(doc.feed.entry) ? doc.feed.entry : [doc.feed.entry];
      for (const it of arr) {
        const link = Array.isArray(it.link) ? (it.link.find((l) => l['@_rel'] === 'alternate') || it.link[0])?.['@_href'] || '' : (it.link?.['@_href'] || String(it.link || ''));
        const descRaw = String(it.content?.['#text'] || it.content || it.summary?.['#text'] || it.summary || '');
        const m = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i);
        items.push({ title: String(it.title?.['#text'] || it.title || '').trim(), link: String(link).trim(), desc: descRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), img: m ? m[1] : '' });
      }
    }
    return items.slice(0, 15);
  } catch { return []; }
}

async function fetchOgImage(url) {
  if (!isSafePublicUrl(url) || url.includes('news.google.com')) return '';
  try {
    const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JavaGoat/2.0)', Range: 'bytes=0-65535' } }, 5500);
    if (!res.ok) return '';
    const html = await res.text();
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    if (m && /^https?:\/\//i.test(m[1])) return m[1].replace(/&amp;/g, '&');
  } catch {}
  return '';
}

async function searchCategoryNews(category, query = '', limit = 10) {
  const cat = NEWS_CATEGORIES[category] || NEWS_CATEGORIES.world;
  const q = query.trim() || cat.q;
  const urls = [...(query.trim() ? [] : cat.feeds), `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss`, `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`];
  const out = [], seen = new Set();
  for (const u of urls) {
    for (const it of await fetchRssItems(u)) {
      if (!it.title || !it.link) continue;
      const key = it.title.toLowerCase().slice(0, 55);
      if (seen.has(key)) continue;
      seen.add(key);
      const bm = it.link.match(/[?&]url=([^&]+)/i);
      if (bm) it.link = decodeURIComponent(bm[1]);
      if (!it.img && out.length < 6) it.img = await fetchOgImage(it.link);
      it.category = cat.label;
      it.cat_key = NEWS_CATEGORIES[category] ? category : 'world';
      out.push(it);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

// ==================== SOCIAL ACCOUNT APIs ====================
async function testAccountCreds(type, c) {
  return await testPlatCreds(type, c, { fetchWithTimeout });
}

async function publishAccount(acc, text, imgUrl, brand, applyBrand, link = '', baseUrl = '', brandCtx = {}) {
  return await publishPlatAccount(acc, text, imgUrl, brand, applyBrand, link, baseUrl, brandCtx, {
    dec,
    rtdb,
    isSafePublicUrl,
    fetchWithTimeout,
    renderBrandedImage,
    savePublicMedia,
  });
}

async function postAll(uid, accIds, text, imgUrl = '', applyBrand = false, link = '', baseUrl = '', brandCtx = {}) {
  const accs = await loadCol(uid, 'accounts');
  const brand = await loadBrand(uid);
  const out = {};
  for (const aid of accIds || []) {
    if (!accs[aid]) continue;
    const a = { ...accs[aid], _id: aid };
    const r = await publishAccount(a, text, imgUrl, brand, applyBrand, link, baseUrl, brandCtx);
    await rtdb().ref(`users/${uid}/accounts/${aid}`).update({ lastOk: r.ok, lastErr: r.ok ? '' : (r.err || 'Publish error') });
    await rtdb().ref(`users/${uid}/posts`).push({ ts: Math.floor(Date.now() / 1000), text, img: imgUrl, accId: aid, acc: a.name, avatar: a.avatar || '', type: a.type, ok: r.ok, err: r.err });
    if (!r.ok) await addNotif(uid, `Post failed on ${a.name}`, r.err);
    out[a.name] = r;
  }
  return out;
}

// ==================== AUTO JOB & 24/7 CRON ====================
function getUserTimeParts(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz || DEFAULT_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(new Date());
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return { dayKey: `${map.year}-${map.month}-${map.day}`, hour: parseInt(map.hour, 10) % 24 };
  } catch {
    const d = new Date();
    return { dayKey: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
  }
}

async function runAutoJob(uid, jid, j, baseUrl = '') {
  const keys = Object.values(await loadCol(uid, 'gemini'));
  const brand = await loadBrand(uid);
  const jobStyle = j.brandStyle || '';
  const applyBrand = jobStyle === 'none' ? false : (Boolean(brand.onAuto) || jobStyle !== '');
  const { dayKey } = getUserTimeParts((await loadCol(uid, 'profile')).tz);
  const kind = j.kind || 'ai';

  if (kind === 'blog_auto') {
    if (!keys.length) {
      await addNotif(uid, `Blogger automation paused (${j.name || 'Blog'})`, 'Add a Gemini key in Gemini page first.');
      return { ok: false, err: 'No Gemini API keys saved.' };
    }
    const g = await generateSeoBlogArticle(
      keys,
      {
        category: j.category || 'Technology & AI',
        customPrompt: j.customPrompt || '',
        language: j.lang || 'English',
        words: Number(j.words || 1200),
        includePictures: j.pic !== false,
        includeLinks: j.includeLinks !== false,
        recentTitles: Array.isArray(j.seen) ? j.seen : [],
      },
      { dec, isSafePublicUrl, fetchWithTimeout, discoverGeminiModels, GEMINI_MODELS }
    );
    if (!g.ok) {
      await addNotif(uid, `Blog writer error in "${j.name || 'Blogger'}"`, g.err);
      return { ok: false, err: g.err };
    }
    const art = g.article;
    const imgUrl = j.pic !== false && art.imagePrompt ? aiImageUrl(art.imagePrompt) : '';
    const postHtml = (imgUrl ? `<p><img src="${imgUrl}" alt="${art.title.replace(/"/g, '&quot;')}" style="max-width:100%;border-radius:12px"/></p>\n` : '') + art.html;
    let pub = { ok: false, err: 'Blog not found', link: '' };
    let blogName = j.blogName || 'Blog';

    if (j.blogKind === 'wordpress') {
      const wpSite = (await loadCol(uid, 'wpSites'))[j.blogKey];
      if (!wpSite) {
        await rtdb().ref(`users/${uid}/blogPosts`).push({ ts: Math.floor(Date.now() / 1000), blogKey: j.blogKey || '', blogName, blogKind: 'wordpress', category: j.category || 'Custom', title: art.title, link: '', ok: false, err: 'WordPress site removed' });
        return { ok: false, err: 'WordPress site no longer connected.' };
      }
      blogName = wpSite.name || wpSite.url;
      pub = await publishWordPressPost(
        { url: wpSite.url, username: wpSite.username, appPassword: dec(wpSite.passEnc) },
        { title: art.title, html: art.html, excerpt: art.metaDescription, imageUrl: imgUrl, status: 'publish' },
        fetchWithTimeout
      );
    } else {
      const bBlog = (await loadCol(uid, 'bloggerBlogs'))[j.blogKey];
      const tok = bBlog ? dec(bBlog.tokEnc) : '';
      blogName = (bBlog && bBlog.name) || blogName;
      if (!bBlog || !tok) {
        if (bBlog) await rtdb().ref(`users/${uid}/bloggerBlogs/${j.blogKey}`).update({ status: 'PAUSED', lastErr: 'Google paused new posts — press Connect Blogger to refresh access.' });
        await rtdb().ref(`users/${uid}/blogPosts`).push({ ts: Math.floor(Date.now() / 1000), blogKey: j.blogKey || '', blogName, blogKind: 'blogger', category: j.category || 'Custom', title: art.title, link: '', ok: false, err: 'Google paused new posts — reconnect Blogger' });
        return { ok: false, err: 'Google paused new posts — reconnect Blogger.' };
      }
      pub = await publishBloggerPost(
        { blogId: bBlog.blogId || j.blogKey, token: tok },
        { title: art.title, html: postHtml, labels: art.tags || [], isDraft: false },
        fetchWithTimeout
      );
      if (!pub.ok && /401|403|unauth|credential|token|expired|invalid|permission/i.test(String(pub.err || ''))) {
        await rtdb().ref(`users/${uid}/bloggerBlogs/${j.blogKey}`).update({ status: 'PAUSED', lastErr: 'Google paused new posts — press Connect Blogger to reconnect.' });
      } else if (pub.ok) {
        await rtdb().ref(`users/${uid}/bloggerBlogs/${j.blogKey}`).update({ status: 'LIVE', lastErr: '', postsCount: Number(bBlog.postsCount || 0) + 1 });
      }
    }

    await rtdb().ref(`users/${uid}/blogPosts`).push({
      ts: Math.floor(Date.now() / 1000),
      blogKey: j.blogKey || '',
      blogName,
      blogKind: j.blogKind || 'blogger',
      category: j.customPrompt ? 'Custom prompt' : (j.category || 'General'),
      title: art.title,
      link: pub.link || '',
      ok: Boolean(pub.ok),
      err: pub.ok ? '' : (pub.err || 'Publish error'),
    });

    if (!pub.ok) {
      await addNotif(uid, `Blog post failed on ${blogName}`, pub.err || 'Publish error');
      return { ok: false, err: pub.err };
    }

    const shareIds = Array.isArray(j.accounts) && j.accounts.length ? j.accounts : (Array.isArray(j.shareAccounts) ? j.shareAccounts : []);
    if (shareIds.length) {
      const shareTxt = `${art.socialPost || art.title}${pub.link ? `\n\n${pub.link}` : ''}`;
      await postAll(uid, shareIds, shareTxt, imgUrl, applyBrand, pub.link || '', baseUrl, { style: jobStyle && jobStyle !== 'none' ? jobStyle : (brand.style || 'news_card'), badge: (j.category || 'BLOG').toUpperCase().slice(0, 14), headline: art.title });
    }
    const seen = Array.isArray(j.seen) ? [...j.seen, art.title].slice(-25) : [art.title];
    await rtdb().ref(`users/${uid}/jobs/${jid}`).update({ last: Math.floor(Date.now() / 1000), dayKey, n: (j.dayKey === dayKey ? (j.n || 0) : 0) + 1, seen });
    return { ok: true, msg: `Published article "${strCut(art.title, 65)}" to ${blogName}` };
  }

  if (kind === 'news') {
    const cats = (j.cats || ['world']).filter((c) => NEWS_CATEGORIES[c]);
    if (!cats.length) cats.push('world');
    const idx = (j.catIdx || 0) % cats.length;
    let pickedCat = cats[idx];
    const seen = Array.isArray(j.seen) ? [...j.seen] : [];
    let picked = null;

    for (const tryCat of [pickedCat, ...cats.filter((c) => c !== pickedCat)]) {
      for (const it of await searchCategoryNews(tryCat, j.query || '', 10)) {
        const sig = crypto.createHash('md5').update(it.title.toLowerCase().slice(0, 60)).digest('hex');
        if (!seen.includes(it.link) && !seen.includes(sig)) { picked = { ...it, _sig: sig }; pickedCat = tryCat; break; }
      }
      if (picked) break;
    }
    if (!picked) return { ok: false, err: 'No fresh unseen news articles right now' };

    const catLabel = NEWS_CATEGORIES[pickedCat]?.label || pickedCat;
    let headline = picked.title;
    let text = picked.title + (picked.desc ? `\n\n${strCut(picked.desc, 240)}` : '');
    let img = picked.img || '';

    if (j.useAi && keys.length) {
      const g = await genAi(keys, picked.title, j.lang || 'English', j.len || '60 to 110', Boolean(j.tags), `Category: ${catLabel}. Summary: ${strCut(picked.desc, 350)}`);
      if (g.ok) { text = g.caption; if (g.headline) headline = g.headline; if (!img) img = aiImageUrl(g.image_prompt); }
    }
    if (!img) img = aiImageUrl(`${catLabel} editorial news photo: ${strCut(picked.title, 80)}`);
    if (j.includeLink) text += `\n\n${(j.pre || 'Read more:').trim()} ${picked.link}`;

    await postAll(uid, j.accounts || [], text, img, applyBrand, j.includeLink ? picked.link : '', baseUrl, { style: jobStyle && jobStyle !== 'none' ? jobStyle : (brand.style || 'news_card'), badge: catLabel.toUpperCase(), headline });
    seen.push(picked.link, picked._sig);
    await rtdb().ref(`users/${uid}/jobs/${jid}`).update({ last: Math.floor(Date.now() / 1000), dayKey, n: (j.dayKey === dayKey ? (j.n || 0) : 0) + 1, seen: seen.slice(-80), catIdx: (idx + 1) % cats.length });
    return { ok: true, msg: `Published [${catLabel}] news: ${strCut(picked.title, 70)}` };
  }

  if (kind === 'rss') {
    const items = await fetchRssItems(j.rssUrl || '');
    const seen = Array.isArray(j.seen) ? [...j.seen] : [];
    const picked = items.find((it) => it.link && !seen.includes(it.link));
    if (!picked) return { ok: false, err: 'No new unseen articles in feed' };

    let headline = picked.title, text = `${picked.title}\n\n${strCut(picked.desc, 200)}`;
    if (j.useAi && keys.length) {
      const g = await genAi(keys, picked.title, j.lang || 'English', j.len || '60 to 110', Boolean(j.tags), strCut(picked.desc, 350));
      if (g.ok) { text = g.caption; if (g.headline) headline = g.headline; }
    }
    text += `\n\n${(j.pre || 'Read more:').trim()} ${picked.link}`;
    const img = picked.img || (await fetchOgImage(picked.link)) || (j.pic ? aiImageUrl(picked.title) : '');
    await postAll(uid, j.accounts || [], text, img, applyBrand, picked.link, baseUrl, { style: jobStyle && jobStyle !== 'none' ? jobStyle : (brand.style || 'classic'), headline });
    seen.push(picked.link);
    await rtdb().ref(`users/${uid}/jobs/${jid}`).update({ last: Math.floor(Date.now() / 1000), dayKey, n: (j.dayKey === dayKey ? (j.n || 0) : 0) + 1, seen: seen.slice(-40) });
    return { ok: true, msg: `Shared RSS: ${picked.title}` };
  }

  const g = await genAi(keys, j.topic || '', j.lang || 'English', j.len || '60 to 110', Boolean(j.tags));
  if (!g.ok) { await addNotif(uid, `Gemini AI error in "${j.name || 'Auto post'}"`, g.err); return { ok: false, err: g.err }; }
  const text = g.caption + (j.link ? `\n\n${(j.pre || '').trim()} ${j.link}` : '');
  const img = j.pic ? aiImageUrl(g.image_prompt) : '';
  await postAll(uid, j.accounts || [], text, img, applyBrand, j.link || '', baseUrl, { style: jobStyle && jobStyle !== 'none' ? jobStyle : (brand.style || 'classic'), headline: g.headline || '' });
  await rtdb().ref(`users/${uid}/jobs/${jid}`).update({ last: Math.floor(Date.now() / 1000), dayKey, n: (j.dayKey === dayKey ? (j.n || 0) : 0) + 1 });
  return { ok: true, msg: `Published AI post for "${j.name || 'Auto post'}"` };
}

async function processUserSchedule(uid, baseUrl) {
  const nowSec = Math.floor(Date.now() / 1000), actions = [];
  const queue = await loadCol(uid, 'queue');
  let sentQueue = 0;
  for (const [qid, q] of Object.entries(queue)) {
    if ((q.status || 'waiting') !== 'waiting' || Number(q.runAt || 0) > nowSec) continue;
    await rtdb().ref(`users/${uid}/queue/${qid}`).remove();
    await postAll(uid, q.accounts || [], q.text || '', q.img || '', Boolean(q.brand), '', baseUrl);
    actions.push('Sent scheduled post');
    if (++sentQueue >= 4) break;
  }

  const { dayKey, hour } = getUserTimeParts((await loadCol(uid, 'profile')).tz);
  for (const [jid, j] of Object.entries(await loadCol(uid, 'jobs'))) {
    if (!j.active) continue;
    const from = Number(j.from ?? 0), to = Number(j.to ?? 24);
    const inWin = from <= to ? (hour >= from && hour < to) : (hour >= from || hour < to);
    if (!inWin || nowSec - Number(j.last || 0) < Math.max(1, Number(j.gap || 4)) * 3600) continue;
    if (j.dayKey === dayKey && Number(j.n || 0) >= Number(j.perDay || 3)) continue;
    await rtdb().ref(`users/${uid}/jobs/${jid}`).update({ last: nowSec });
    const res = await runAutoJob(uid, jid, j, baseUrl);
    actions.push(res.msg || res.err);
    break;
  }
  return actions;
}

// ==================== EXPRESS ROUTES ====================
app.get('/api/cron', async (req, res) => {
  const secret = process.env.CRON_SECRET || '';
  if (secret && req.headers.authorization !== `Bearer ${secret}` && req.query.secret !== secret) {
    return res.status(401).json({ ok: false, err: 'Unauthorized cron request' });
  }
  try {
    await cleanupExpiredMedia();
    const snap = await rtdb().ref('users').get();
    const users = snap.exists() ? (snap.val() || {}) : {};
    const actions = [];
    for (const uid of Object.keys(users)) {
      for (const a of await processUserSchedule(uid, getAppBase(req))) actions.push(`${uid.slice(0, 6)}: ${a}`);
    }
    return res.json({ ok: true, ts: new Date().toISOString(), usersChecked: Object.keys(users).length, ran: actions.length, actions });
  } catch (e) {
    return res.status(500).json({ ok: false, err: e.message });
  }
});

app.get('/api/media', async (req, res) => {
  try {
    if (req.query.preview === '1') {
      const style = String(req.query.style || 'news_card');
      const jpg = await renderBrandedImage(null, String(req.query.top || 'JavaGoat'), String(req.query.bot || 'For more content, Like and Share'), { showTop: req.query.showTop !== '0', style, barColor: String(req.query.bar || '#ffd23f'), textColor: String(req.query.txt || '#1f1a10') }, { style, badge: 'SPORTS', headline: 'Champions League Thriller Ends With Stoppage-Time Winner' });
      return res.set('Content-Type', 'image/jpeg').send(jpg);
    }
    if (req.query.proxy) {
      const url = String(req.query.proxy);
      if (!isSafePublicUrl(url)) return res.status(400).send('Invalid URL');
      const dl = await fetchWithTimeout(url, { headers: { 'User-Agent': 'Mozilla/5.0 JavaGoat/2.0' } }, 20000);
      if (!dl.ok) return res.status(404).send('Not found');
      const ctype = dl.headers.get('content-type') || 'image/jpeg';
      if (!ctype.startsWith('image/')) return res.status(415).send('Not an image');
      return res.set({ 'Content-Type': ctype, 'Access-Control-Allow-Origin': '*' }).send(Buffer.from(await dl.arrayBuffer()));
    }
    const id = String(req.query.id || '').replace(/[^a-z0-9_]/gi, '');
    if (!id) return res.status(400).send('Missing id');
    const snap = await rtdb().ref(`publicMedia/${id}`).get();
    if (!snap.exists()) return res.status(404).send('Not found');
    const item = snap.val();
    return res.set({ 'Content-Type': item.mime || 'image/jpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=86400' }).send(Buffer.from(item.data, 'base64'));
  } catch (e) {
    return res.status(500).send(e.message);
  }
});

app.post('/api/app', async (req, res) => {
  try {
    const decoded = await verifyUserToken(req);
    const uid = decoded.uid, baseUrl = getAppBase(req), body = req.body || {}, action = req.query.action || body.action || 'bootstrap';
    const studioDeps = { dec, isSafePublicUrl, fetchWithTimeout, discoverGeminiModels, GEMINI_MODELS };

    if (action === 'bootstrap') {
      await rtdb().ref(`users/${uid}/profile`).update({ email: decoded.email || '', name: decoded.name || '', last: Math.floor(Date.now() / 1000) });
      const [accounts, jobs, geminiRaw, posts, queue, notifications, branding, profile, wpRaw, bloggerRaw, blogPosts, commSnap] = await Promise.all([
        loadCol(uid, 'accounts'),
        loadCol(uid, 'jobs'),
        loadCol(uid, 'gemini'),
        loadCol(uid, 'posts'),
        loadCol(uid, 'queue'),
        loadCol(uid, 'notifications'),
        loadBrand(uid),
        loadCol(uid, 'profile'),
        loadCol(uid, 'wpSites'),
        loadCol(uid, 'bloggerBlogs'),
        loadCol(uid, 'blogPosts'),
        rtdb().ref('community/posts').get(),
      ]);
      const gemini = {}, safeAcc = {}, wpSites = {}, bloggerBlogs = {};
      for (const [k, v] of Object.entries(geminiRaw)) { const raw = dec(v); gemini[k] = raw ? `${raw.slice(0, 5)}••••${raw.slice(-4)}` : 'Key'; }
      for (const [k, a] of Object.entries(accounts)) safeAcc[k] = { type: a.type, name: a.name, avatar: a.avatar || '', lastOk: a.lastOk !== false, lastErr: a.lastErr || '' };
      for (const [k, s] of Object.entries(wpRaw)) wpSites[k] = { url: s.url, name: s.name || s.url, username: s.username || '' };
      for (const [k, b] of Object.entries(bloggerRaw)) {
        bloggerBlogs[k] = {
          blogId: b.blogId || k,
          name: b.name || 'Untitled Blog',
          url: b.url || '',
          postsCount: Number(b.postsCount || 0),
          email: b.email || decoded.email || '',
          status: b.status || 'LIVE',
          lastErr: b.lastErr || '',
          connectedAt: b.connectedAt || 0,
          hasToken: Boolean(b.tokEnc),
        };
      }
      const community = commSnap.exists() ? (commSnap.val() || {}) : {};
      return res.json({ ok: true, uid, email: decoded.email || '', name: decoded.name || '', tz: profile.tz || DEFAULT_TZ, accounts: safeAcc, jobs, gemini, posts, queue, notifications, branding, wpSites, bloggerBlogs, blogPosts, community, categories: NEWS_CATEGORIES, brandStyles: BRAND_STYLES });
    }
    if (action === 'upload_media') {
      const m = String(body.dataUrl || '').match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,(.+)$/i);
      if (!m) return res.status(400).json({ ok: false, err: 'Invalid image data URL' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 3.5 * 1024 * 1024) return res.status(400).json({ ok: false, err: 'Image exceeds 3.5 MB limit' });
      const saved = await savePublicMedia(buf, m[1], false, baseUrl);
      return res.json({ ok: true, id: saved.id, url: saved.url });
    }
    if (action === 'save_keys') {
      const slots = Math.max(0, 10 - Object.keys(await loadCol(uid, 'gemini')).length);
      let saved = 0, bad = 0, lastErr = '';
      for (const k of String(body.keys || '').trim().split(/\s+/).filter(Boolean)) {
        if (saved >= slots) break;
        const r = await (await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(k)}`)).json();
        if (Array.isArray(r.models)) { await rtdb().ref(`users/${uid}/gemini`).push(enc(k)); saved++; }
        else { bad++; lastErr = r.error?.message || 'Invalid Gemini key'; }
      }
      if (saved === 0 && lastErr) return res.json({ ok: false, err: lastErr });
      return res.json({ ok: true, msg: `${saved} valid key(s) saved.${bad ? ` ${bad} invalid rejected.` : ''}` });
    }
    if (action === 'add_account') {
      const creds = body.creds || {};
      const hasAnyValue = Object.values(creds).some((v) => String(v || '').trim() !== '');
      if (!hasAnyValue) {
        return res.status(400).json({ ok: false, err: 'Please fill in your account credentials before clicking Add.' });
      }
      const check = await testAccountCreds(body.type, creds);
      if (!check.ok && !body.saveAnyway) {
        return res.json({
          ok: false,
          err: check.info || 'Could not verify account credentials.',
          msg: `Could not connect: ${check.info || 'Invalid credentials'}`,
        });
      }
      await rtdb().ref(`users/${uid}/accounts`).push({
        type: body.type,
        name: (body.name || '').trim() || check.remote_name || body.type,
        avatar: check.avatar || '',
        lastOk: check.ok,
        lastErr: check.ok ? '' : check.info,
        c: enc(JSON.stringify(creds)),
      });
      return res.json({ ok: true, msg: check.ok ? `Account connected! (${check.info})` : `Saved, but test returned: ${check.info}` });
    }
    if (action === 'test_account') {
      const a = (await loadCol(uid, 'accounts'))[body.id];
      if (!a) return res.status(404).json({ ok: false, info: 'Not found' });
      const check = await testAccountCreds(a.type, JSON.parse(dec(a.c || '') || '{}'));
      await rtdb().ref(`users/${uid}/accounts/${body.id}`).update({
        ...(check.ok && check.avatar ? { avatar: check.avatar } : {}),
        lastOk: check.ok,
        lastErr: check.ok ? '' : check.info,
      });
      return res.json(check);
    }
    if (action === 'delete_item') {
      if (!['gemini', 'accounts', 'jobs', 'queue', 'notifications', 'wpSites', 'posts', 'bloggerBlogs', 'blogPosts'].includes(body.col) || !/^[-\w]+$/.test(String(body.id || ''))) return res.status(400).json({ ok: false, err: 'Invalid target' });
      await rtdb().ref(`users/${uid}/${body.col}/${body.id}`).remove();
      return res.json({ ok: true, msg: 'Removed.' });
    }
    if (action === 'toggle_job') {
      await rtdb().ref(`users/${uid}/jobs/${body.id}`).update({ active: Boolean(body.on) });
      return res.json({ ok: true, msg: body.on ? 'Auto post resumed.' : 'Auto post paused.' });
    }
    if (action === 'run_job_now') {
      const j = (await loadCol(uid, 'jobs'))[body.id];
      return j ? res.json(await runAutoJob(uid, body.id, j, baseUrl)) : res.status(404).json({ ok: false, err: 'Not found' });
    }
    if (action === 'create_job') {
      const job = body.job || {};
      if (job.kind !== 'blog_auto' && (!Array.isArray(job.accounts) || !job.accounts.length)) return res.status(400).json({ ok: false, err: 'Pick at least one account.' });
      if (job.kind === 'blog_auto' && !job.blogKey) return res.status(400).json({ ok: false, err: 'Select a connected Blogger or WordPress blog first.' });
      await rtdb().ref(`users/${uid}/jobs`).push({ ...job, active: true, seen: [], catIdx: 0 });
      return res.json({ ok: true, msg: job.kind === 'blog_auto' ? '24/7 Blog automation started!' : '24/7 Auto post started!' });
    }
    if (action === 'publish_post') {
      let finalText = (body.text || '').trim(), finalImg = (body.img || '').trim();
      if (!finalText && body.topic) {
        const g = await genAi(Object.values(await loadCol(uid, 'gemini')), body.topic, body.lang || 'English', '60 to 110', true);
        if (!g.ok) return res.json({ ok: false, err: g.err });
        finalText = g.caption;
        if (!finalImg && body.pic) finalImg = aiImageUrl(g.image_prompt);
      }
      if (!finalText) return res.status(400).json({ ok: false, err: 'Write post text or generate with AI.' });
      if (!Array.isArray(body.accIds) || !body.accIds.length) return res.status(400).json({ ok: false, err: 'Pick at least one account.' });
      if (body.when === 'later') {
        const runAt = Math.floor(new Date(body.schedAt).getTime() / 1000);
        if (!runAt || runAt <= Math.floor(Date.now() / 1000)) return res.status(400).json({ ok: false, err: 'Pick a future date & time.' });
        await rtdb().ref(`users/${uid}/queue`).push({ text: finalText, img: finalImg, accounts: body.accIds, brand: Boolean(body.brand), runAt, status: 'waiting' });
        return res.json({ ok: true, msg: 'Post scheduled in 24/7 queue!' });
      }
      const r = await postAll(uid, body.accIds, finalText, finalImg, Boolean(body.brand), '', baseUrl);
      const parts = [], anyErr = Object.values(r).some((x) => !x.ok);
      for (const [n, v] of Object.entries(r)) parts.push(`${n}: ${v.ok ? 'Sent' : `Failed (${v.err})`}`);
      return res.json({ ok: !anyErr && parts.length > 0, msg: parts.join(' · ') || 'No accounts posted.' });
    }
    if (action === 'retry_post') {
      const posts = await loadCol(uid, 'posts');
      const p = posts[body.postId || body.id];
      if (!p) return res.status(404).json({ ok: false, err: 'Post not found' });
      const accs = await loadCol(uid, 'accounts');
      let targetAccId = p.accId && accs[p.accId] ? p.accId : '';
      if (!targetAccId) {
        const found = Object.entries(accs).find(([, a]) => a.name === p.acc && a.type === p.type);
        if (found) targetAccId = found[0];
      }
      if (!targetAccId) return res.status(400).json({ ok: false, err: 'Original account no longer connected. Use Edit to pick an account.' });
      const r = await postAll(uid, [targetAccId], p.text || '', p.img || '', false, '', baseUrl);
      const first = Object.values(r)[0] || { ok: false, err: 'Failed' };
      return res.json({ ok: first.ok, msg: first.ok ? 'Retried and sent!' : `Retry failed: ${first.err}` });
    }
    if (action === 'bulk_schedule') {
      if (!Array.isArray(body.accIds) || !body.accIds.length) return res.status(400).json({ ok: false, err: 'Pick at least one account.' });
      let queued = 0;
      for (const it of (body.items || []).slice(0, 10)) {
        if (!(it.text || '').trim() && !(it.img || '').trim()) continue;
        let runAt = Math.floor(new Date(it.schedAt).getTime() / 1000);
        if (!runAt || runAt <= Math.floor(Date.now() / 1000)) runAt = Math.floor(Date.now() / 1000) + 60 * (queued + 1);
        await rtdb().ref(`users/${uid}/queue`).push({ text: (it.text || '').trim() || ' ', img: (it.img || '').trim(), accounts: body.accIds, brand: Boolean(it.brand), runAt, status: 'waiting' });
        queued++;
      }
      return res.json({ ok: queued > 0, msg: queued > 0 ? `Scheduled ${queued} post(s) into 24/7 queue!` : 'No valid posts.' });
    }
    if (action === 'save_branding') { await rtdb().ref(`users/${uid}/branding`).set(body.branding || {}); return res.json({ ok: true, msg: 'Branding saved.' }); }
    if (action === 'save_settings') { await rtdb().ref(`users/${uid}/profile`).update({ tz: body.tz || DEFAULT_TZ }); return res.json({ ok: true, msg: 'Timezone saved.' }); }
    if (action === 'clear_notifs') { await rtdb().ref(`users/${uid}/notifications`).remove(); return res.json({ ok: true, msg: 'Notifications cleared.' }); }
    if (action === 'gen_preview') {
      const g = await genAi(Object.values(await loadCol(uid, 'gemini')), body.topic || '', body.lang || 'English', '60 to 110', Boolean(body.tags !== false));
      if (g.ok && body.withImg) g.image_url = aiImageUrl(g.image_prompt);
      return res.json(g);
    }
    if (action === 'ai_image') return res.json({ ok: true, url: aiImageUrl(body.prompt || 'modern vibrant graphic design') });
    if (action === 'search_news') { const items = await searchCategoryNews(body.cat || 'world', body.q || '', 8); return res.json({ ok: items.length > 0, items }); }
    if (action === 'test_rss') { const items = await fetchRssItems(body.url || ''); return res.json({ ok: items.length > 0, items: items.slice(0, 5) }); }
    if (action === 'test_gemini') return res.json(await genAi(Object.values(await loadCol(uid, 'gemini')), 'Short tip for digital creators', 'English', '20 to 35', true));
    if (action === 'run_cron_user') { const acts = await processUserSchedule(uid, baseUrl); return res.json({ ok: true, ran: acts.length, msg: acts.join(' · ') || 'Checked — nothing due right now.' }); }

    // ==================== NEW STUDIOS & RESEARCH ACTIONS ====================
    if (action === 'get_trending') {
      return res.json(await fetchTrending(body.geo || 'BD', fetchWithTimeout));
    }
    if (action === 'extract_link') {
      return res.json(await extractLinkDetails(body.url || '', { isSafePublicUrl, fetchWithTimeout }));
    }
    if (action === 'link_to_posts') {
      const info = await extractLinkDetails(body.url || '', { isSafePublicUrl, fetchWithTimeout });
      if (!info.ok) return res.json(info);
      const keys = Object.values(await loadCol(uid, 'gemini'));
      if (!keys.length) {
        return res.json({
          ok: true,
          title: info.title,
          img: info.img,
          posts: [
            { platform: 'Facebook / LinkedIn', text: `${info.title}\n\n${info.desc}\n\nRead more: ${info.url}` },
            { platform: 'X / Bluesky / Threads', text: `${strCut(info.title, 200)}\n${info.url}` },
          ],
        });
      }
      const g = await runGeminiStudio(
        keys,
        `Convert this webpage into 3 ready-to-publish social posts (Tone: ${body.tone || 'Engaging'}).
Title: ${info.title}
Description: ${info.desc}
Excerpt: ${info.body.slice(0, 1200)}
URL: ${info.url}
Return ONLY JSON: {"posts":[{"platform":"Facebook / LinkedIn","text":"..."},{"platform":"X / Bluesky / Threads","text":"under 260 chars with URL"},{"platform":"Instagram / Pinterest","text":"engaging caption + 3 hashtags"}]}`,
        studioDeps
      );
      if (!g.ok) return res.json(g);
      return res.json({ ok: true, title: info.title, img: info.img, posts: g.data?.posts || [] });
    }
    if (action === 'keyword_research') {
      const keys = Object.values(await loadCol(uid, 'gemini'));
      return res.json(await runKeywordResearch(body.seed, body.geo, keys, studioDeps));
    }
    if (action === 'aeo_check') {
      const keys = Object.values(await loadCol(uid, 'gemini'));
      return res.json(await runAeoChecker(body.url, keys, studioDeps));
    }
    if (action === 'render_pin') {
      let srcBuf = null;
      const imgUrl = String(body.imgUrl || '').trim();
      if (imgUrl) {
        const mediaMatch = imgUrl.match(/[?&]id=([a-z0-9_]+)/i);
        if (mediaMatch && imgUrl.includes('/api/media')) {
          const mSnap = await rtdb().ref(`publicMedia/${mediaMatch[1]}`).get();
          if (mSnap.exists() && mSnap.val()?.data) srcBuf = Buffer.from(mSnap.val().data, 'base64');
        } else if (isSafePublicUrl(imgUrl)) {
          const dl = await fetchWithTimeout(imgUrl, {}, 15000);
          if (dl.ok) srcBuf = Buffer.from(await dl.arrayBuffer());
        }
      }
      const brand = await loadBrand(uid);
      const pinBuf = await renderPinImage(srcBuf, body.title, body.badge, body.cta, brand, sharp);
      const saved = await savePublicMedia(pinBuf, 'image/jpeg', false, baseUrl);
      return res.json({ ok: true, url: saved.url });
    }
    if (action === 'wp_save_site') {
      const check = await testWordPressSite(body, fetchWithTimeout);
      if (!check.ok) return res.json(check);
      await rtdb().ref(`users/${uid}/wpSites`).push({
        url: String(body.url || '').trim().replace(/\/$/, ''),
        name: check.name,
        username: String(body.username || '').trim(),
        passEnc: enc(String(body.appPassword || '').trim()),
      });
      return res.json({ ok: true, msg: check.msg });
    }
    if (action === 'wp_publish') {
      const site = (await loadCol(uid, 'wpSites'))[body.siteId];
      if (!site) return res.status(404).json({ ok: false, err: 'WordPress site not found' });
      return res.json(await publishWordPressPost({ url: site.url, username: site.username, appPassword: dec(site.passEnc) }, { ...(body.post || {}), status: body.status || 'draft' }, fetchWithTimeout));
    }
    if (action === 'blogger_publish') {
      const blogKey = String(body.blogKey || body.blogId || '').trim();
      let token = String(body.token || '').trim();
      let blogId = String(body.blogId || '').trim();
      if ((!token || !blogId) && blogKey) {
        const bBlog = (await loadCol(uid, 'bloggerBlogs'))[blogKey];
        if (bBlog) {
          blogId = blogId || bBlog.blogId || blogKey;
          token = token || dec(bBlog.tokEnc || '');
        }
      }
      return res.json(await publishBloggerPost({ blogId, token }, body.post || {}, fetchWithTimeout));
    }
    if (action === 'blogger_connect_url') {
      const disc = await discoverBloggerByUrl(body.url || '', fetchWithTimeout);
      if (!disc.ok) return res.json(disc);
      const tok = String(body.token || '').trim();
      const nowSec = Math.floor(Date.now() / 1000);
      await rtdb().ref(`users/${uid}/bloggerBlogs/${disc.blogId}`).set({
        blogId: disc.blogId,
        name: disc.name,
        url: disc.url,
        postsCount: disc.postsCount || 0,
        email: String(body.email || decoded.email || '').trim(),
        status: tok ? 'LIVE' : 'URL_ONLY',
        lastErr: tok ? '' : 'Connected via Blog URL (enable Blogger API or add OAuth token for 1-click auto-publish; AI Writer creates ready HTML meanwhile).',
        ...(tok ? { tokEnc: enc(tok) } : {}),
        connectedAt: nowSec,
      });
      return res.json({
        ok: true,
        blog: disc,
        msg: `Connected "${disc.name}" (${disc.postsCount} articles found)!`,
      });
    }
    if (action === 'blogger_sync') {
      const tok = String(body.accessToken || '').trim();
      if (!tok) return res.status(400).json({ ok: false, err: 'Google Blogger access token is required.' });
      const r = await fetchGoogleBloggerBlogs(tok, fetchWithTimeout);
      if (!r.ok) return res.json(r);
      const email = r.email || body.email || decoded.email || '';
      const nowSec = Math.floor(Date.now() / 1000);
      for (const b of r.blogs) {
        await rtdb().ref(`users/${uid}/bloggerBlogs/${b.blogId}`).set({
          blogId: b.blogId,
          name: b.name,
          url: b.url,
          postsCount: b.postsCount,
          email,
          status: b.status || 'LIVE',
          lastErr: '',
          tokEnc: enc(tok),
          connectedAt: nowSec,
        });
      }
      return res.json({
        ok: true,
        count: r.blogs.length,
        email,
        blogs: r.blogs,
        msg: r.blogs.length ? `Synced ${r.blogs.length} Blogger blog(s) from ${email || 'Google'}!` : 'No Blogger blogs found on this Google account yet.',
      });
    }
    if (action === 'blogger_connect_manual') {
      const rawInput = String(body.urlOrId || '').trim();
      const tok = String(body.token || '').trim();
      if (!rawInput) return res.status(400).json({ ok: false, err: 'Enter your Blogspot URL or numeric Blog ID.' });
      // Allow connecting purely by Blogspot URL when no token is provided
      if (!tok) {
        if (/^https?:\/\//i.test(rawInput) || rawInput.includes('.')) {
          const disc = await discoverBloggerByUrl(rawInput, fetchWithTimeout);
          if (!disc.ok) return res.json(disc);
          await rtdb().ref(`users/${uid}/bloggerBlogs/${disc.blogId}`).set({
            blogId: disc.blogId,
            name: disc.name,
            url: disc.url,
            postsCount: disc.postsCount || 0,
            email: decoded.email || '',
            status: 'URL_ONLY',
            lastErr: 'Connected via URL. Add OAuth token or enable Blogger API v3 for automatic publishing.',
            connectedAt: Math.floor(Date.now() / 1000),
          });
          return res.json({ ok: true, msg: `Connected "${disc.name}" via Blog URL!` });
        }
        return res.status(400).json({ ok: false, err: 'Paste your Blogspot URL (e.g. https://myblog.blogspot.com) or enter a Blog ID + OAuth Token.' });
      }
      const endpoint = /^https?:\/\//i.test(rawInput)
        ? `https://www.googleapis.com/blogger/v3/blogs/byurl?url=${encodeURIComponent(rawInput)}`
        : `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(rawInput)}`;
      const resBlog = await fetchWithTimeout(endpoint, { headers: { Authorization: `Bearer ${tok}` } }, 12000);
      const b = await resBlog.json();
      if (!resBlog.ok || !b.id) {
        const msg = b?.error?.message || `Blogger API HTTP ${resBlog.status}`;
        const apiDisabledUrl = extractBloggerApiDisabledUrl(msg);
        return res.json({ ok: false, err: msg, ...(apiDisabledUrl ? { apiDisabledUrl } : {}) });
      }
      const blogId = String(b.id);
      await rtdb().ref(`users/${uid}/bloggerBlogs/${blogId}`).set({
        blogId,
        name: String(b.name || 'Blogger Blog'),
        url: String(b.url || rawInput),
        postsCount: Number(b.posts?.totalItems || 0),
        email: decoded.email || '',
        status: String(b.status || 'LIVE'),
        lastErr: '',
        tokEnc: enc(tok),
        connectedAt: Math.floor(Date.now() / 1000),
      });
      return res.json({ ok: true, msg: `Connected "${b.name || blogId}"!` });
    }
    if (action === 'blogger_publish_article') {
      const keys = Object.values(await loadCol(uid, 'gemini'));
      if (!keys.length) return res.status(400).json({ ok: false, err: 'Add a Gemini API key first in the Gemini page.' });
      const g = await generateSeoBlogArticle(
        keys,
        {
          category: body.category || '',
          customPrompt: body.customPrompt || '',
          language: body.language || 'English',
          words: Number(body.words || 1200),
          includePictures: body.includePictures !== false,
          includeLinks: body.includeLinks !== false,
        },
        studioDeps
      );
      if (!g.ok) return res.json(g);
      const art = g.article;
      const imgUrl = body.includePictures !== false && art.imagePrompt ? aiImageUrl(art.imagePrompt) : '';
      const postHtml = (imgUrl ? `<p><img src="${imgUrl}" alt="${art.title.replace(/"/g, '&quot;')}" style="max-width:100%;border-radius:12px"/></p>\n` : '') + art.html;

      let pub = { ok: false, err: 'Select a blog first', link: '' };
      let blogName = 'Blog';
      let bloggerBlogId = '';
      const blogKey = String(body.blogKey || '').trim();
      const blogKind = body.blogKind === 'wordpress' ? 'wordpress' : 'blogger';

      if (blogKind === 'wordpress') {
        const site = (await loadCol(uid, 'wpSites'))[blogKey];
        if (!site) return res.status(404).json({ ok: false, err: 'WordPress site not found' });
        blogName = site.name || site.url;
        pub = await publishWordPressPost(
          { url: site.url, username: site.username, appPassword: dec(site.passEnc) },
          { title: art.title, html: art.html, excerpt: art.metaDescription, imageUrl: imgUrl, status: body.status === 'draft' ? 'draft' : 'publish' },
          fetchWithTimeout
        );
      } else {
        const bBlog = (await loadCol(uid, 'bloggerBlogs'))[blogKey];
        if (!bBlog) return res.status(404).json({ ok: false, err: 'Blogger blog not found. Connect Blogger first.' });
        blogName = bBlog.name || bBlog.url;
        bloggerBlogId = String(bBlog.blogId || blogKey);
        const tok = String(body.bloggerAccessToken || '').trim() || dec(bBlog.tokEnc);
        if (body.bloggerAccessToken) await rtdb().ref(`users/${uid}/bloggerBlogs/${blogKey}`).update({ tokEnc: enc(tok) });
        pub = await publishBloggerPost(
          { blogId: bloggerBlogId, token: tok },
          { title: art.title, html: postHtml, labels: art.tags || [], isDraft: body.status === 'draft' },
          fetchWithTimeout
        );
        if (!pub.ok && /401|403|unauth|credential|token|expired|invalid|permission/i.test(String(pub.err || ''))) {
          await rtdb().ref(`users/${uid}/bloggerBlogs/${blogKey}`).update({ status: 'PAUSED', lastErr: 'Reconnect Google Blogger or copy the generated HTML below.' });
        } else if (pub.ok) {
          await rtdb().ref(`users/${uid}/bloggerBlogs/${blogKey}`).update({ status: 'LIVE', lastErr: '', postsCount: Number(bBlog.postsCount || 0) + 1 });
        }
      }

      await rtdb().ref(`users/${uid}/blogPosts`).push({
        ts: Math.floor(Date.now() / 1000),
        blogKey,
        blogName,
        blogKind,
        category: body.customPrompt ? 'Custom prompt' : (body.category || 'General'),
        title: art.title,
        link: pub.link || '',
        ok: Boolean(pub.ok),
        err: pub.ok ? '' : (pub.err || 'Ready to copy/paste'),
      });

      const shareAccIds = Array.isArray(body.shareAccIds) ? body.shareAccIds : [];
      if (pub.ok && shareAccIds.length) {
        const brand = await loadBrand(uid);
        const shareTxt = `${art.socialPost || art.title}${pub.link ? `\n\n${pub.link}` : ''}`;
        await postAll(uid, shareAccIds, shareTxt, imgUrl, Boolean(brand.onAuto), pub.link || '', baseUrl, { style: brand.style || 'news_card', badge: (body.category || 'BLOG').toUpperCase().slice(0, 14), headline: art.title });
      }
      return res.json({
        ok: pub.ok,
        msg: pub.ok ? `Published "${art.title}" to ${blogName}!` : pub.err,
        err: pub.ok ? '' : pub.err,
        ...(pub.apiDisabledUrl ? { apiDisabledUrl: pub.apiDisabledUrl } : {}),
        ...(pub.needsAuth ? { needsAuth: true } : {}),
        bloggerComposeUrl: bloggerBlogId ? `https://www.blogger.com/blog/posts/${encodeURIComponent(bloggerBlogId)}` : '',
        link: pub.link || '',
        article: { ...art, imageUrl: imgUrl, html: postHtml },
      });
    }
    if (action === 'community_post') {
      const title = String(body.title || '').trim(), text = String(body.body || '').trim();
      if (!title || !text) return res.status(400).json({ ok: false, err: 'Enter both a title and message.' });
      const profile = await loadCol(uid, 'profile');
      const author = profile.name || decoded.name || (decoded.email || 'Creator').split('@')[0];
      await rtdb().ref('community/posts').push({ uid, author, title, tag: body.tag || 'Discussion', body: text, ts: Math.floor(Date.now() / 1000), likes: 0 });
      return res.json({ ok: true, msg: 'Published to Community!' });
    }
    if (action === 'community_like') {
      const pRef = rtdb().ref(`community/posts/${body.id}`);
      const snap = await pRef.get();
      if (!snap.exists()) return res.status(404).json({ ok: false, err: 'Not found' });
      const cur = snap.val() || {};
      await pRef.update({ likes: Number(cur.likes || 0) + 1 });
      return res.json({ ok: true });
    }
    if (action === 'community_reply') {
      const text = String(body.text || '').trim();
      if (!text) return res.status(400).json({ ok: false, err: 'Reply cannot be empty' });
      const profile = await loadCol(uid, 'profile');
      const author = profile.name || decoded.name || (decoded.email || 'Creator').split('@')[0];
      await rtdb().ref(`community/posts/${body.id}/replies`).push({ uid, author, text, ts: Math.floor(Date.now() / 1000) });
      return res.json({ ok: true });
    }
    if (action === 'run_studio') {
      const keys = Object.values(await loadCol(uid, 'gemini'));
      const st = body.studio;
      const prompts = {
        prompts_content: `Topic: ${body.topic}. Platform: ${body.platform}. Return ONLY JSON: {"beforePrompt":"detailed AI prompt for before state","afterPrompt":"detailed AI prompt for dramatic after state","reelCaption":"viral reel hook + caption + hashtags","blogOutline":"300 word mini blog post explaining the prompt transformation"}`,
        faceless_studio: `Create a ${body.duration || 45}s faceless video storyboard about "${body.topic}" in style "${body.style || 'Modern'}". Return ONLY JSON: {"title":"...","scenes":[{"title":"2-4 word scene title","narration":"15-22 word voiceover line","visualPrompt":"short English photo prompt","duration":5}]}`,
        shorts_generator: `Create ${body.count || 5} distinct viral Shorts/Reels scripts in ${body.lang || 'English'} about "${body.topic}". Return ONLY JSON: {"shorts":[{"title":"...","hook":"first 3-sec spoken hook","script":"45-70 word punchy script","hashtags":"#tag1 #tag2 #tag3"}]}`,
        threads_grow: `Create a ${body.days || 14}-day Threads growth posting plan for niche "${body.topic}" promoting "${body.link || ''}". Mix value threads, questions, and soft-sell posts. Return ONLY JSON: {"days":[{"day":1,"type":"Value Hook","post":"ready to publish Threads post under 450 chars"}]}`,
        audio_maker: `Create a rich storytelling audio script (Part 1) and blog continuation (Part 2) about "${body.topic}" in ${body.lang || 'English'} (Genre: ${body.style || 'Storytelling'}). Return ONLY JSON: {"title":"...","part1Narration":"engaging 700+ word spoken audio narrative with natural pauses","part2BlogText":"450 word Part 2 summary & takeaways","part2BlogHtml":"<h2>Part 2: Deep Dive</h2><p>...</p>"}`,
        music_scripts: `Create an AI music prompt & arrangement script for genre "${body.genre}" and mood "${body.topic}" tailored for acemusic.ai/Suno. Return ONLY JSON: {"title":"track title","bpm":"e.g. 142 BPM","key":"e.g. F# Minor","prompt":"detailed style/instrument/mix prompt","arrangement":"[Intro]\\n...\\n[Build]\\n...\\n[Drop]\\n...\\n[Outro]\\n..."}`,
        shorts_maker: `Extract 3 high-retention short video clips from this source: ${strCut(body.source, 3500)}. Return ONLY JSON: {"clips":[{"title":"clip title","hook":"3-sec opening hook","script":"punchy 45-75 word short script"}]}`,
        pin_affiliate: `Create high-converting Pinterest Affiliate Pin copy for "${body.topic}" (${body.url || ''}). Return ONLY JSON: {"pinTitle":"catchy under 90 chars","pinDescription":"SEO Pinterest description with keywords & affiliate disclosure","badge":"TOP DEAL","cta":"Shop Now"}`,
        video_translator: `Translate the following video script/SRT into ${body.lang || 'English'} keeping timestamps/SRT structure if present: ${strCut(body.source, 3500)}. Return ONLY JSON: {"title":"translated title","translatedText":"full translated script","srt":"SRT formatted subtitles","caption":"localized social caption + hashtags"}`,
        carousel: `Create a ${body.count || 5}-slide high-save social carousel on "${body.topic}". Slide 1 is the Hook, middle slides are actionable points, final slide is CTA. Return ONLY JSON: {"caption":"engaging post caption + hashtags","slides":[{"heading":"short 3-6 word slide title","body":"concise 14-24 word slide body text"}]}`,
        blogger: `Write a complete SEO Blogger article in ${body.lang || 'English'} (~${body.words || 1000} words) about "${body.topic}". Return ONLY JSON: {"title":"SEO H1 title","metaDescription":"150 char summary","tags":["tag1","tag2","tag3"],"html":"clean HTML using <h2>, <p>, <ul>, <li>, and a 2-question FAQ section","socialPost":"short teaser post to share this article"}`,
        news_maker: `Turn this news story into an original SEO blog article AND a social post. Title: ${body.title}. Summary: ${body.desc}. Source link: ${body.link}. Return ONLY JSON: {"title":"engaging news headline","metaDescription":"summary","tags":["News","Update"],"html":"<p>...</p><h2>Key Takeaways</h2><ul><li>...</li></ul>","socialPost":"engaging social post summarizing the news with ${body.link}"}`,
        quiz_maker: `Create an engaging ${body.count || 5}-question ${body.difficulty || 'Medium'} trivia quiz on "${body.topic}". Return ONLY JSON: {"title":"Quiz Title","socialTeaser":"fun social post inviting followers to play the quiz","questions":[{"q":"question text","options":["A","B","C","D"],"answerIndex":0}]}`,
        bilibili: `Create a Bilibili video package in Simplified Chinese (简体中文) for topic "${body.topic}" in zone "${body.zone}". Return ONLY JSON: {"chineseTitle":"吸引人的B站标题","tags":["标签1","标签2","标签3","标签4"],"description":"B站视频简介与三连引导","script":"分镜脚本文案（含开场弹幕互动引导）"}`,
        pin_blogger: `Create a complete blog article AND a matching Pinterest Pin for "${body.topic}" (${body.link || ''}). Return ONLY JSON: {"title":"Blog SEO Title","metaDescription":"summary","tags":["tag1","tag2"],"html":"<h2>...</h2><p>...</p>","pinTitle":"Tall Pin Headline","socialPost":"Pinterest Pin description + ${body.link || ''}"}`,
        bee_tiktok: `Turn this source/topic into a viral TikTok short script (Angle: ${body.angle}): ${strCut(body.topic, 1500)}. Return ONLY JSON: {"title":"...","hook":"scroll-stopping 3-sec hook","script":"spoken script with [on-screen text] cues","caption":"TikTok caption + 4 hashtags"}`,
        scripts_hooks: `Generate 5 distinct viral opening hooks for a "${body.format}" video about "${body.topic}". Return ONLY JSON: {"hooks":["Hook 1","Hook 2","Hook 3","Hook 4","Hook 5"]}`,
        scripts_full: `Expand this winning hook into a full "${body.format}" script with timestamps, B-roll cues, and CTA. Topic: "${body.topic}". Hook: "${body.hook}". Return ONLY JSON: {"script":"[0:00] Hook...\\n[0:15] ..."}`,
        voice_polish: `Polish this voiceover script so it sounds natural, rhythmic, and clear when spoken aloud: ${strCut(body.script, 2500)}. Return ONLY JSON: {"polished":"improved spoken script"}`,
        wordpress: `Write a complete WordPress post in ${body.lang || 'English'} about "${body.topic}". ${body.videoUrl ? `Embed or reference this video URL cleanly: ${body.videoUrl}.` : ''} Return ONLY JSON: {"title":"WordPress Post Title","metaDescription":"SEO excerpt","tags":["tag1","tag2"],"html":"well-structured HTML with <h2>, <p>, <ul><li>","socialPost":"social teaser caption"}`,
        traffic_gainer: `Create 3 high-curiosity Reel/Short scripts designed to drive traffic to "${body.topic}" using CTA keyword "${body.cta || 'LINK'}". Return ONLY JSON: {"reels":[{"hook":"3-sec hook","script":"short script ending with Comment ${body.cta || 'LINK'}","caption":"Reel caption driving readers to the link"}]}`,
        pinterest_prompts: `Generate 6 detailed, aesthetic AI image prompts for Google Flow / Imagen in category "${body.category}" (${body.topic || ''}). Return ONLY JSON: {"prompts":[{"title":"Short Pin Title","prompt":"detailed photographic prompt with lighting, lens, composition"}]}`,
        alpha_blogging: `Look closely at the uploaded pictures and write a rich, engaging illustrated blog article about them. Extra context: ${body.topic || 'None'}. Return ONLY JSON: {"title":"Article Title","metaDescription":"summary","tags":["photo","blog"],"html":"<h2>...</h2><p>Detailed story and observations about the photos...</p>","socialPost":"social media caption"}`,
      };

      if (!prompts[st]) return res.status(400).json({ ok: false, err: 'Unknown studio' });
      const g = await runGeminiStudio(keys, prompts[st], studioDeps, st === 'alpha_blogging' ? (body.images || []) : []);
      if (!g.ok) return res.json(g);

      const extra = {};
      if (st === 'faceless_studio' && Array.isArray(g.data?.scenes)) {
        extra.sceneImgs = g.data.scenes.map((sc) => aiImageUrl(sc.visualPrompt || body.topic));
      }
      if (st === 'pin_affiliate' || st === 'pin_blogger') {
        let srcBuf = null;
        const pImg = body.imgUrl || aiImageUrl(body.topic || g.data?.pinTitle || 'editorial photography');
        if (isSafePublicUrl(pImg)) {
          try {
            const dl = await fetchWithTimeout(pImg, {}, 15000);
            if (dl.ok) srcBuf = Buffer.from(await dl.arrayBuffer());
          } catch {}
        }
        const brand = await loadBrand(uid);
        const pinBuf = await renderPinImage(srcBuf, g.data?.pinTitle || body.topic, g.data?.badge || (st === 'pin_affiliate' ? 'TOP PICK' : 'BLOG POST'), g.data?.cta || 'Read More', brand, sharp);
        extra.pinUrl = (await savePublicMedia(pinBuf, 'image/jpeg', false, baseUrl)).url;
      }
      if (st === 'news_maker') extra.imageUrl = body.imgUrl || '';
      return res.json({ ok: true, model: g.model, data: g.data, ...extra });
    }

    return res.status(400).json({ ok: false, err: 'Unknown action' });
  } catch (e) {
    return res.status(401).json({ ok: false, err: e.message || 'Auth error' });
  }
});

// ==================== FRONTEND HTML ====================
const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>JavaGoat – 24/7 Social Automation & Image Editor</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Fraunces:wght@600;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
<style>
:root{--bg:#f6f1e7;--card:#fff;--border:#ebe2d0;--text:#2b2518;--muted:#7a705d;--gold:#ffd23f;--gold-d:#d9ae1c;--gold-soft:#fff7d6;--shadow:0 8px 22px rgba(43,37,24,.06)}
body.dark{--bg:#12110e;--card:#1c1a16;--border:#2e2a22;--text:#f5efe2;--muted:#a39884;--gold-soft:#312913;--shadow:0 8px 24px rgba(0,0,0,.35)}
body.dark aside.jg-aside{background:#181612;border-color:var(--border)}
body.dark .nav-item:hover{background:#25221b}
body.dark input[type=text],body.dark input[type=email],body.dark input[type=password],body.dark input[type=url],body.dark input[type=datetime-local],body.dark input[type=file],body.dark input[type=number],body.dark select,body.dark textarea{background:#151310;border-color:#353026;color:var(--text)}
body.dark .logout-btn,body.dark .btn.ghost,body.dark .back-link,body.dark .acc-pick,body.dark .cat-chip,body.dark .bs-card,body.dark .news-item,body.dark .bulk-row,body.dark .sw-row,body.dark .top-header,body.dark .hdr-icon-btn,body.dark .studio-card,body.dark .trend-chip,body.dark .code-box,body.dark .article-preview,body.dark .latest-post-card,body.dark .comm-mini-card{background:#221f19;border-color:var(--border);color:var(--text)}
body.dark .top-header{background:rgba(28,26,22,.92)}
body.dark code{background:#2a261e;color:#ffd23f}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--text);min-height:100vh;overflow-x:hidden;transition:background .15s,color .15s}
a{color:inherit} code{background:#f3ecdc;padding:2px 6px;border-radius:6px;font-size:12px}

/* Login */
.login-wrap{min-height:100vh;display:grid;place-items:center;background:#f6f1e7;padding:18px}
.login-card{background:#fff;border-radius:24px;padding:34px;width:min(395px,100%);box-shadow:0 14px 36px rgba(43,37,24,.08);border:1px solid #ece3d0}
.brand{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.logo{width:38px;height:38px;border-radius:12px;background:#1e1a12;color:#ffd23f;display:grid;place-items:center;font-weight:800;font-size:16px}
.login-card h1{margin:0;font-size:26px}.login-card h1 u{text-decoration-color:#ffd23f;text-decoration-thickness:3px;text-underline-offset:4px}

/* Shell */
.shell{display:none;min-height:100vh;max-width:100vw;overflow-x:hidden}.shell.on{display:flex}
aside.jg-aside{width:248px;padding:14px 12px;background:#fffdf9;border-right:1px solid var(--border);position:sticky;top:0;height:100vh;display:flex;flex-direction:column;flex-shrink:0}
.brand-row{display:flex;align-items:center;gap:10px;padding:4px 8px 14px;text-decoration:none;cursor:pointer}
.brand-badge{width:34px;height:34px;border-radius:10px;background:#1e1a12;color:var(--gold);display:grid;place-items:center;font-weight:800;font-size:14px}
.brand-text{font-size:20px;font-weight:800}.brand-text u{text-decoration-color:var(--gold);text-decoration-thickness:3px;text-underline-offset:3px}
.nav-list{flex:1;overflow-y:auto;padding-right:2px}
.nav-item{position:relative;display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:12px;text-decoration:none;font-size:13.5px;font-weight:500;margin-bottom:3px;border:1px solid transparent;cursor:pointer;transition:.15s}
.nav-item:hover{background:#faf5ea}
.nav-item.on{background:var(--gold-soft);border-color:#f2d265;font-weight:700}
.nico{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;flex-shrink:0;box-shadow:0 2px 5px rgba(0,0,0,.1)}
.nico svg{width:16px;height:16px}
.nbadge{margin-left:auto;background:#ef4444;color:#fff;font-size:11px;font-weight:700;padding:1px 6px;border-radius:99px}
.sbadge{position:absolute;top:3px;left:32px;font-size:8.5px;font-weight:800;padding:1px 5px;border-radius:99px;letter-spacing:.4px;color:#fff;pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.sbadge.new{background:#ea580c}.sbadge.grow{background:#16a34a}
.side-foot{border-top:1px solid var(--border);padding-top:10px;margin-top:8px}
.user-box{display:flex;align-items:center;gap:10px;padding:6px 6px 8px}
.avatar{width:34px;height:34px;border-radius:50%;background:var(--gold);color:#211b0f;display:grid;place-items:center;font-weight:800;font-size:15px;flex-shrink:0}
.u-meta{min-width:0;flex:1}.u-name{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.u-mail{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.logout-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px;border-radius:10px;border:1px solid var(--border);background:#fff;cursor:pointer;font-size:13px;font-weight:600}
.tk-pill{font-size:11px;color:var(--muted);text-align:center;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:5px}
.dot{width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block}
main.jg-main{flex:1;padding:18px 28px 36px;max-width:1200px;min-width:0}

/* Top Header Bar */
.top-header{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(255,253,249,.92);backdrop-filter:blur(8px);border:1px solid var(--border);border-radius:18px;padding:9px 12px;margin-bottom:20px;box-shadow:0 4px 14px rgba(43,37,24,.05);position:sticky;top:10px;z-index:40;max-width:100%}
.hdr-user{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
.hdr-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}
.hdr-status-pill{display:inline-flex;align-items:center;gap:6px;background:var(--gold-soft);border:1px solid #f2d265;padding:5px 11px;border-radius:99px;font-size:12px;font-weight:700;color:#714e00}
.hdr-icon-btn{position:relative;width:36px;height:36px;border-radius:10px;border:1px solid var(--border);background:#fff;color:var(--text);display:grid;place-items:center;cursor:pointer;font-size:14px;transition:.15s}
.hdr-icon-btn:hover{border-color:#d9ae1c;background:var(--gold-soft)}
.hdr-nbadge{position:absolute;top:-5px;right:-5px;background:#ef4444;color:#fff;font-size:10px;font-weight:800;padding:1px 5px;border-radius:99px;line-height:1.2}

/* Health Banner, Studio Grid, Trends, Code Box & Latest Posts */
.health-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:14px;padding:11px 16px;margin-bottom:16px;font-size:13.5px}
.studio-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:22px}
.studio-card{position:relative;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px 15px;display:flex;align-items:center;gap:12px;cursor:pointer;transition:.16s;box-shadow:0 4px 14px rgba(43,37,24,.04)}
.studio-card:hover{transform:translateY(-2px);border-color:#e5c65c;box-shadow:0 10px 22px rgba(43,37,24,.09)}
.studio-card h3{margin:0 0 2px;font-size:14px;font-weight:700}.studio-card p{margin:0;font-size:12px;color:var(--muted);line-height:1.35}
.st-badge{position:absolute;top:-7px;right:10px;font-size:9.5px;font-weight:800;padding:2px 7px;border-radius:99px;color:#fff;letter-spacing:.4px}
.st-badge.new{background:#ea580c}.st-badge.grow{background:#16a34a}
.trend-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.trend-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:99px;border:1px solid var(--border);background:#fffdf9;font-size:12.5px;font-weight:600;cursor:pointer;color:var(--text);transition:.15s}
.trend-chip:hover{border-color:#d9ae1c;background:var(--gold-soft)}
.tr-vol{font-size:11px;font-weight:800;color:#dc2626}
.code-box{background:#faf6ec;border:1px solid var(--border);border-radius:12px;padding:12px;font-size:13px;line-height:1.55;white-space:pre-wrap;word-break:break-word;margin-top:6px}
.comm-mini-card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:13px;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:.15s}
.comm-mini-card:hover{border-color:#d9ae1c}
.latest-post-card{position:relative;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px 16px;margin-bottom:12px;box-shadow:0 4px 14px rgba(43,37,24,.04)}
.lp-acc-pill{display:inline-block;background:var(--gold-soft);border:1px solid #f2d265;border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:700;color:#6e4f00;margin-bottom:8px}

/* Blogger Studio Hero, Banner, Blogs & FAQ */
.blg-step-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:14px}
.blg-step-card{position:relative;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px 14px;box-shadow:0 3px 12px rgba(43,37,24,.04)}
.blg-step-num{position:absolute;top:-9px;left:12px;background:#f97316;color:#fff;font-size:11px;font-weight:800;width:22px;height:22px;border-radius:7px;display:grid;place-items:center;box-shadow:0 2px 6px rgba(249,115,22,.35)}
.blg-step-ico{width:34px;height:34px;border-radius:10px;background:var(--gold-soft);border:1px solid #f4dc7a;display:grid;place-items:center;font-size:15px;margin:4px 0 10px}
.blg-connect-banner{background:linear-gradient(135deg,#fb923c 0%,#ea580c 100%);color:#fff;border-radius:20px;padding:18px 20px;box-shadow:0 10px 26px rgba(234,88,12,.25);margin:16px 0}
.blg-connect-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}
.blg-b-badge{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;font-weight:900;font-size:20px;color:#fff;flex-shrink:0}
.blg-btn-white{background:#fff;color:#1f1a10;border:0;border-radius:11px;padding:10px 16px;font-weight:800;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 12px rgba(0,0,0,.12)}
.blg-btn-wp{background:#1d4ed8;color:#fff;border:0;border-radius:11px;padding:10px 16px;font-weight:800;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 12px rgba(0,0,0,.15)}
.blg-blog-card{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:16px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:10px}
.blg-meta-box{background:#faf6ec;border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:12.5px;display:flex;flex-direction:column;gap:6px}
.blg-meta-row{display:flex;justify-content:space-between;gap:10px;align-items:center}
.blg-cat-wrap{display:flex;flex-wrap:wrap;gap:7px;max-height:190px;overflow-y:auto;padding:4px 2px}
.blg-cat-chip{padding:6px 11px;border-radius:99px;border:1px solid var(--border);background:#fffdf9;font-size:12px;font-weight:600;cursor:pointer;transition:.14s;color:var(--text)}
.blg-cat-chip.on{background:#f97316;border-color:#ea580c;color:#fff}
.blg-faq-item{background:var(--card);border:1px solid var(--border);border-radius:14px;margin-bottom:10px;overflow:hidden}
.blg-faq-q{width:100%;background:transparent;border:0;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;text-align:left;font-size:14px;font-weight:700;color:var(--text)}
.blg-faq-arr{width:26px;height:26px;border-radius:8px;background:var(--gold-soft);border:1px solid #f4dc7a;display:grid;place-items:center;font-size:12px;flex-shrink:0;color:#714e00}
.blg-faq-a{padding:0 16px 15px;font-size:14px;line-height:1.65;color:var(--text);border-top:1px dashed var(--border);padding-top:12px}
body.dark .blg-meta-box,body.dark .blg-cat-chip,body.dark .blg-step-card,body.dark .blg-blog-card,body.dark .blg-faq-item{background:#221f19;border-color:var(--border);color:var(--text)}
body.dark .blg-cat-chip.on{background:#ea580c;border-color:#ea580c;color:#fff}


/* Professional Warm Theme Components */
.top-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.page-head{display:flex;align-items:center;gap:14px}
h1{margin:0;font-size:28px;letter-spacing:-.4px}.mu{color:var(--muted);font-size:14px}.lnk{color:#9a6b00;font-weight:600}
.card{background:var(--card);border-radius:20px;padding:22px;box-shadow:var(--shadow);border:1px solid var(--border)}
.grid-4{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:16px}
.grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-bottom:22px}
.grid-2{display:grid;grid-template-columns:1.15fr .85fr;gap:20px;align-items:start}
.grid-2-eq{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}
.stat-card{display:flex;align-items:center;gap:14px;padding:18px}
.stat-ico{width:42px;height:42px;border-radius:12px;background:var(--gold-soft);border:1px solid #f4dc7a;display:grid;place-items:center;flex-shrink:0;color:#b77900;font-size:18px}
.stat-num{font-size:28px;font-weight:800;line-height:1.1}.stat-lbl{font-size:12px;color:var(--muted);margin-top:2px}
.action-card{display:flex;align-items:center;gap:14px;text-decoration:none;padding:16px 18px;cursor:pointer;transition:.18s}
.action-card:hover{transform:translateY(-2px);border-color:#e5c65c;box-shadow:0 12px 26px rgba(43,37,24,.09)}
.action-card h3{margin:0 0 3px;font-size:15px}.action-card p{margin:0;font-size:12.5px;color:var(--muted)}
.mode-card{cursor:pointer;transition:.2s;display:flex;flex-direction:column;gap:10px;position:relative}
.mode-card:hover{transform:translateY(-3px);border-color:#e5c65c;box-shadow:0 14px 30px rgba(43,37,24,.1)}
.mode-card .mode-cta{margin-top:auto;padding-top:10px;font-size:13px;font-weight:700;color:#9a6b00;display:flex;align-items:center;justify-content:space-between}
.sec-head{display:flex;align-items:center;justify-content:space-between;margin:8px 0 12px}.sec-head h2{margin:0;font-size:18px}
.plat-card{position:relative;padding:20px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.plat-card::after{content:'';position:absolute;left:18px;right:18px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--pc,#ddd)}
.plat-pill{position:absolute;top:12px;right:16px;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;background:#f5efe0;color:var(--muted);border:1px solid var(--border)}
.plat-pill.ok{background:#dcfce7;color:#166534;border-color:#bbf7d0}
.plat-top{display:flex;align-items:flex-start;gap:14px;margin-top:6px}.plat-top h3{margin:0 0 4px;font-size:16px}.plat-top p{margin:0;font-size:12.5px;color:var(--muted);line-height:1.4}
.plat-foot{margin-top:auto;display:flex;justify-content:center;padding-top:4px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:var(--gold);color:#211b0f;border:0;border-radius:11px;padding:10px 18px;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 3px 0 var(--gold-d);text-decoration:none;font-family:inherit;transition:.15s}
.btn:hover{filter:brightness(1.03);transform:translateY(-1px)}.btn:active{transform:translateY(1px)}
.btn.sm{padding:6px 12px;font-size:12px;border-radius:9px}.btn.ghost{background:#f3ecdc;box-shadow:none}.btn.dark{background:#1e1a12;color:#ffd23f;box-shadow:none}.btn.block{width:100%}.btn.lg{padding:13px 22px;font-size:15px}

/* Pro Form Styling */
.form-sec-head{display:flex;align-items:center;gap:10px;padding-bottom:10px;margin-bottom:14px;border-bottom:1px solid #f1eadb}
.form-sec-num{width:26px;height:26px;border-radius:8px;background:var(--gold-soft);border:1px solid #f2d265;color:#8a5d00;font-size:12px;font-weight:800;display:grid;place-items:center;flex-shrink:0}
.form-sec-head h3{margin:0;font-size:15px;font-weight:800;letter-spacing:-.1px}
.form-sec-head span.sub{margin-left:auto;font-size:11.5px;color:var(--muted);font-weight:600}
label.fl{display:block;font-size:12.5px;font-weight:700;color:#4f4635;margin:12px 0 5px}
input[type=text],input[type=email],input[type=password],input[type=url],input[type=datetime-local],input[type=file],input[type=number],select,textarea{width:100%;padding:11px 13px;border:1.5px solid #e5dcc8;border-radius:12px;font:inherit;font-size:14px;background:#fffdf9;color:var(--text);transition:border-color .15s,box-shadow .15s,background .15s}
input:focus,select:focus,textarea:focus{outline:none;border-color:#d9ae1c;background:#fff;box-shadow:0 0 0 3px rgba(255,210,63,.25)}
.row-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.row-3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}

/* Toggle Switch Rows */
.sw-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 13px;border-radius:12px;background:#faf6ec;border:1px solid #efe7d6;margin:8px 0;cursor:pointer}
.sw-row b{font-size:13.5px;display:block}.sw-row small{font-size:11.5px;color:var(--muted)}
.jg-switch{position:relative;width:44px;height:24px;flex-shrink:0}
.jg-switch input{opacity:0;width:0;height:0;position:absolute}
.jg-slider{position:absolute;inset:0;background:#dcd2bc;border-radius:99px;transition:.2s}
.jg-slider::before{content:'';position:absolute;width:18px;height:18px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.jg-switch input:checked + .jg-slider{background:#eab308}
.jg-switch input:checked + .jg-slider::before{transform:translateX(20px)}
.ck{display:flex;align-items:flex-start;gap:8px;margin:8px 0;font-size:13.5px;cursor:pointer}.ck input{margin-top:3px}

/* Selectable Account & Category Pills */
.acc-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:8px 0 4px}
.acc-pick{display:flex;align-items:center;gap:9px;padding:10px 11px;border:1.5px solid var(--border);border-radius:12px;background:#fffdf9;cursor:pointer;transition:.15s}
.acc-pick:hover{border-color:#dfbe54}
.acc-pick:has(input:checked){background:var(--gold-soft);border-color:#e0b422;box-shadow:0 2px 8px rgba(217,174,28,.16)}
.acc-pick span.ap-meta{display:flex;flex-direction:column;min-width:0}.acc-pick b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acc-pick small{font-size:11px;color:var(--muted)}
.cat-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}
.cat-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border:1.5px solid var(--border);border-radius:99px;background:#fffdf9;font-size:13px;font-weight:600;cursor:pointer;transition:.15s;user-select:none}
.cat-chip:hover{border-color:#e0b422}
.cat-chip:has(input:checked){background:var(--gold-soft);border-color:#d9ae1c;color:#4a3500;box-shadow:0 2px 6px rgba(217,174,28,.18)}
.seg-group{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#f4ede0;padding:4px;border-radius:12px}
.seg-opt{text-align:center;padding:8px 6px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--muted);transition:.15s}
.seg-opt input{display:none}
.seg-opt:has(input:checked){background:#fff;color:var(--text);box-shadow:0 2px 6px rgba(43,37,24,.1)}
.brand-style-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
.bs-card{border:1.5px solid var(--border);border-radius:12px;padding:10px 12px;background:#fffdf9;cursor:pointer;transition:.15s;display:flex;align-items:flex-start;gap:8px}
.bs-card input{margin-top:3px;accent-color:#d9ae1c}
.bs-card:has(input:checked){background:var(--gold-soft);border-color:#d9ae1c}
.bs-card b{font-size:12.5px;display:block}.bs-card small{font-size:11px;color:var(--muted)}
.sched-summary{margin-top:12px;padding:10px 13px;border-radius:11px;background:#fff7d6;border:1px solid #f2d265;font-size:12.5px;font-weight:600;color:#574000;display:flex;align-items:center;gap:8px}

.av-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.av-img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:1px solid var(--border);background:#f3ecdc}
.av-bdg{position:absolute;right:-3px;bottom:-3px;border-radius:50%;background:#fff;padding:1px;display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.alert{padding:12px 16px;border-radius:12px;margin-bottom:16px;font-size:14px;font-weight:500;border:1px solid #f0d77b;background:#fff7d6;display:none;word-break:break-word;overflow-wrap:anywhere;line-height:1.45;max-width:100%}
.alert.err{background:#fee2e2;border-color:#fca5a5;color:#991b1b}.alert.show{display:block}
.jg-modal-wrap{position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.56);backdrop-filter:blur(3px);display:none;place-items:center;padding:16px}
.jg-modal-wrap.open{display:grid}
.jg-modal{background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:20px;padding:22px;width:min(420px,100%);box-shadow:0 20px 50px rgba(0,0,0,.25)}
.steps{display:flex;flex-direction:column;gap:12px;margin:14px 0 18px}.step{display:flex;align-items:flex-start;gap:11px;font-size:13.5px;line-height:1.45}
.step-num{width:24px;height:24px;border-radius:8px;background:var(--gold);font-weight:800;font-size:12px;display:grid;place-items:center;flex-shrink:0}
.back-link{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);text-decoration:none;margin-bottom:14px;font-weight:700;cursor:pointer;padding:6px 12px;border-radius:99px;background:#fffdf9;border:1px solid var(--border)}
.back-link:hover{background:var(--gold-soft);border-color:#f2d265;color:var(--text)}
.tbl-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:11px 10px;border-bottom:1px solid var(--border);font-size:13.5px;vertical-align:top}
th{font-size:12px;text-transform:uppercase;color:var(--muted)}
.st-pill{display:inline-block;padding:3px 9px;border-radius:99px;font-size:11.5px;font-weight:700}
.st-ok{background:#dcfce7;color:#166534}.st-err{background:#fee2e2;color:#991b1b}.st-wait{background:#fef3c7;color:#92400e}
.swatches{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.sw{width:38px;height:36px;border-radius:10px;border:2px solid transparent;font-weight:800;font-size:13px;cursor:pointer;display:grid;place-items:center}.sw.on{border-color:#2b2518;transform:scale(1.06)}
.empty-box{text-align:center;padding:34px 18px}.empty-ico{width:52px;height:52px;border-radius:14px;background:var(--gold);display:grid;place-items:center;margin:0 auto 12px;box-shadow:0 4px 0 var(--gold-d);font-size:22px}
.mode-tabs{display:inline-flex;flex-wrap:wrap;max-width:100%;background:#efe6d4;padding:4px;border-radius:12px;gap:4px}
.mode-tab{padding:8px 14px;border-radius:9px;border:0;background:transparent;font-weight:700;font-size:13px;cursor:pointer;color:var(--muted)}
.mode-tab.on{background:#fff;color:var(--text);box-shadow:0 2px 6px rgba(0,0,0,.08)}
.news-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:12px}
.news-item{border:1px solid var(--border);border-radius:12px;overflow:hidden;background:#fffdf9;display:flex;flex-direction:column}
.news-item img{width:100%;height:115px;object-fit:cover;background:#eee}
.news-item-b{padding:10px;display:flex;flex-direction:column;gap:6px;flex:1}.news-item-b h4{margin:0;font-size:12.5px;line-height:1.35}
.bulk-row{display:grid;grid-template-columns:130px 1fr 220px;gap:14px;padding:14px;border:1px solid var(--border);border-radius:14px;background:#fffdf9;margin-bottom:12px;align-items:start}
.bulk-thumb{width:130px;height:130px;border-radius:11px;border:1px solid var(--border);background:#f3ecdc;overflow:hidden;display:grid;place-items:center}
.bulk-thumb img{width:100%;height:100%;object-fit:cover}

/* JAVAGOAT IMAGE EDITOR (YOUR CODE) */
.ie-overlay{position:fixed;inset:0;z-index:500;display:none;flex-direction:column;background:#F8FAFC;font-family:'DM Sans',sans-serif;color:#1E293B}.ie-overlay.open{display:flex}
.ie-header{background:rgba(255,255,255,.92);backdrop-filter:blur(12px);border-bottom:1px solid #E2E8F0;padding:0 1.25rem;height:66px;display:flex;align-items:center;justify-content:space-between;position:relative;flex-shrink:0}
.ie-header::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#2563EB,#EF4444,#F59E0B)}
.ie-logo{font-family:'Fraunces',serif;font-size:1.5rem;font-weight:800;background:linear-gradient(135deg,#2563EB,#EF4444,#F59E0B);-webkit-background-clip:text;-webkit-text-fill-color:transparent;display:flex;align-items:center;gap:.5rem}
.ie-btn{padding:.55rem 1rem;border:none;border-radius:10px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.45rem;font-size:.85rem;font-family:inherit}
.ie-btn-primary{background:linear-gradient(135deg,#2563EB,#1D4ED8);color:#fff}
.ie-btn-secondary{background:linear-gradient(135deg,#0F172A,#1E293B);color:#fff}
.ie-btn-gold{background:var(--gold);color:#211b0f;box-shadow:0 2px 0 var(--gold-d);font-weight:800}
.ie-btn-ghost{background:#fff;color:#64748B;border:1px solid #E2E8F0}
.ie-btn-icon{width:38px;height:38px;padding:0}
.ie-main{display:flex;flex:1;overflow:hidden;position:relative}
.ie-sidebar{width:84px;background:#fff;border-right:1px solid #E2E8F0;display:flex;flex-direction:column;align-items:center;padding:1rem 0;gap:.4rem;flex-shrink:0}
.tool-btn{width:66px;height:62px;border:none;background:transparent;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;color:#64748B;gap:5px;font-size:.63rem;font-weight:700;text-transform:uppercase;position:relative}
.tool-btn.active{background:#fff;color:#2563EB;box-shadow:0 4px 12px rgba(15,23,42,.08)}
.tool-btn.active::before{content:'';position:absolute;left:-9px;top:20%;height:60%;width:4px;background:linear-gradient(to bottom,#2563EB,#F59E0B);border-radius:0 4px 4px 0}
.tool-btn i{font-size:1.25rem}
.panel-drawer{width:330px;background:#fff;border-right:1px solid #E2E8F0;display:none;flex-direction:column;overflow-y:auto;flex-shrink:0}
.panel-drawer.active{display:flex}
.panel-header{padding:1.15rem 1.25rem;border-bottom:1px solid #E2E8F0;font-weight:800;font-size:1rem;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:#fff;z-index:5}
.close-panel-mobile{display:none;background:none;border:none;font-size:1.2rem;cursor:pointer}
.panel-content{padding:1.25rem;padding-bottom:80px}.panel-section{margin-bottom:1.5rem}
.panel-section-title{font-size:.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#64748B;margin-bottom:.85rem;display:flex;align-items:center;gap:.5rem}
.panel-section-title::after{content:'';flex:1;height:1px;background:#E2E8F0}
.canvas-area{flex:1;background-color:#F8FAFC;position:relative;display:flex;flex-direction:column;overflow:hidden;background-image:radial-gradient(#E2E8F0 1.5px,transparent 1.5px);background-size:24px 24px}
.canvas-toolbar{height:56px;display:flex;align-items:center;padding:0 1.25rem;gap:.5rem;flex-shrink:0}
.zoom-controls{display:flex;align-items:center;gap:.25rem;background:#fff;padding:.3rem;border-radius:12px;box-shadow:0 2px 4px rgba(15,23,42,.04);border:1px solid #E2E8F0}
.canvas-container{flex:1;overflow:auto;position:relative;display:flex;justify-content:center;align-items:center;padding:40px}
.canvas-wrapper{position:relative;box-shadow:0 24px 48px -12px rgba(15,23,42,.18);background:#fff;user-select:none;transform-origin:center center;border-radius:4px}
.transform-controls{position:absolute;border:2px solid #2563EB;pointer-events:none;display:none;z-index:100;box-sizing:border-box}.transform-controls.active{display:block}
.transform-handle{position:absolute;width:14px;height:14px;background:#fff;border:2px solid #2563EB;border-radius:50%;pointer-events:auto;transform:translate(-50%,-50%)}
.handle-nw{top:0;left:0;cursor:nwse-resize}.handle-ne{top:0;left:100%;cursor:nesw-resize}.handle-sw{top:100%;left:0;cursor:nesw-resize}.handle-se{top:100%;left:100%;cursor:nwse-resize}
.rotate-handle{position:absolute;bottom:-42px;left:50%;transform:translateX(-50%);width:30px;height:30px;background:#fff;border:2px solid #2563EB;border-radius:50%;pointer-events:auto;cursor:grab;display:flex;align-items:center;justify-content:center;color:#2563EB;box-shadow:0 4px 12px rgba(15,23,42,.08)}
.text-editor-overlay{position:absolute;background:transparent;border:2px dashed #F59E0B;outline:none;z-index:200;display:none;line-height:1.2;white-space:pre-wrap;word-wrap:break-word;align-items:center;justify-content:center;cursor:text}
.context-menu{position:fixed;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);border:1px solid #E2E8F0;box-shadow:0 24px 48px -12px rgba(15,23,42,.18);border-radius:12px;padding:8px;min-width:200px;z-index:9999;display:none}
.context-item{padding:9px 12px;cursor:pointer;font-size:.85rem;font-weight:500;display:flex;justify-content:space-between;align-items:center;border-radius:8px}
.context-item:hover{background:#F8FAFC;color:#2563EB}
.context-separator{height:1px;background:#E2E8F0;margin:5px 0}
.template-grid{display:grid;grid-template-columns:1fr 1fr;gap:.85rem}
.template-card{aspect-ratio:1;border:2px solid transparent;border-radius:14px;cursor:pointer;overflow:hidden;position:relative;background:#fff;box-shadow:0 2px 4px rgba(15,23,42,.04)}
.template-card .template-label{position:absolute;bottom:0;left:0;right:0;background:linear-gradient(to top,rgba(15,23,42,.9),transparent);color:#fff;padding:1.2rem .6rem .6rem;font-size:.78rem;font-weight:700}
.preset-card{padding:.85rem;border:1px solid #E2E8F0;border-radius:12px;cursor:pointer;background:#fff;margin-bottom:.65rem;display:flex;align-items:center;gap:.85rem}
.preset-card i{font-size:1.2rem;color:#F59E0B;background:rgba(245,158,11,.15);padding:10px;border-radius:10px}
.slider-container{margin-bottom:1rem}.slider-container label{display:flex;justify-content:space-between;font-size:.82rem;font-weight:600;margin-bottom:.4rem}
.slider{width:100%;accent-color:#2563EB}
.color-row{display:flex;align-items:center;gap:.85rem;margin-bottom:1rem}
.color-preview{width:38px;height:38px;border-radius:10px;border:2px solid #E2E8F0;overflow:hidden;position:relative;cursor:pointer}
.color-preview input[type=color]{position:absolute;top:-50%;left:-50%;width:200%;height:200%;cursor:pointer;border:none;padding:0}
.toggle-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;font-weight:500}
.toggle-switch{position:relative;width:46px;height:24px;background:#E2E8F0;border-radius:12px;cursor:pointer}
.toggle-switch.active{background:linear-gradient(135deg,#2563EB,#60A5FA)}
.toggle-switch::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;background:#fff;border-radius:50%;transition:.25s}
.toggle-switch.active::after{left:24px}
.layer-item{display:flex;align-items:center;gap:.8rem;padding:.75rem;border-radius:10px;cursor:pointer;margin-bottom:.4rem;background:#F8FAFC}.layer-item.active{background:rgba(37,99,235,.1);color:#2563EB}
.gradient-presets{display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem;margin-top:.6rem}
.gradient-preset{height:40px;border-radius:8px;cursor:pointer;border:2px solid transparent}.gradient-preset.active{border-color:#0F172A}
.shape-btn{border:2px solid #E2E8F0;height:64px;border-radius:12px;background:#fff}

@media(max-width:1020px){.studio-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){.grid-2,.grid-2-eq,.brand-style-grid{grid-template-columns:1fr}.bulk-row{grid-template-columns:1fr}}
@media(max-width:740px){.shell.on{display:block}aside.jg-aside{width:auto;height:auto;position:static;border-right:0;border-bottom:1px solid var(--border);padding:12px}.nav-list{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px}.nav-item{white-space:nowrap;margin-bottom:0}.side-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px}.logout-btn{width:auto;padding:7px 12px}main.jg-main{padding:14px}.studio-grid{grid-template-columns:1fr}.hdr-status-pill{display:none}.row-2,.row-3{grid-template-columns:1fr}.ie-sidebar{order:3;width:100%;height:66px;flex-direction:row;border-right:0;border-top:1px solid #E2E8F0;overflow-x:auto;padding:0 .5rem}.ie-main{flex-direction:column}.panel-drawer{position:fixed;bottom:66px;left:0;width:100%;max-height:48vh;z-index:600;border-radius:20px 20px 0 0}.close-panel-mobile{display:block}}
</style>
</head>
<body>

<div class="login-wrap" id="loginWrap">
  <div class="login-card">
    <div class="brand"><div class="logo">JG</div><h1>Java<u>Goat</u></h1></div>
    <p class="mu" style="margin:0 0 18px">Set it once, it posts 24/7.</p>
    <input id="em" type="email" placeholder="Email" style="margin-bottom:8px">
    <input id="pw" type="password" placeholder="Password (6+ characters)" style="margin-bottom:8px">
    <button class="btn block" onclick="authRun('in')">Sign in</button>
    <button class="btn ghost block" style="margin-top:8px" onclick="authRun('up')">Create account</button>
    <button class="btn ghost block" style="margin-top:8px" onclick="authGoogle()">
      <svg width="17" height="17" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>
      Continue with Google
    </button>
    <div id="authErr" style="color:#c0392b;font-size:13px;min-height:18px;margin-top:10px"></div>
  </div>
</div>

<div class="shell" id="appShell">
  <aside class="jg-aside">
    <div class="brand-row" onclick="goPage('home')"><span class="brand-badge">JG</span><span class="brand-text">Java<u>Goat</u></span></div>
    <div class="nav-list" id="navList"></div>
    <div class="side-foot">
      <div class="user-box"><div class="avatar" id="uAvatar">J</div><div class="u-meta"><div class="u-name" id="uName">JavaGoat</div><div class="u-mail" id="uMail"></div></div></div>
      <button class="logout-btn" onclick="authOut()">Log out</button>
      <div class="tk-pill"><span class="dot"></span> 24/7 Active</div>
    </div>
  </aside>
  <main class="jg-main">
    <header class="top-header">
      <div class="hdr-user">
        <div class="avatar" id="hdrAvatar">J</div>
        <div class="u-meta">
          <div class="u-name" id="hdrName">JavaGoat</div>
          <div class="u-mail" id="hdrMail"></div>
        </div>
      </div>
      <div class="hdr-actions">
        <span class="hdr-status-pill"><span class="dot"></span> 24/7 Active</span>
        <button class="hdr-icon-btn" title="Notifications" onclick="goPage('notifications')">
          <i class="fas fa-bell"></i>
          <span class="hdr-nbadge" id="hdrNotifBadge" style="display:none">0</span>
        </button>
        <button class="hdr-icon-btn" id="darkModeBtn" title="Toggle Dark Mode" onclick="toggleDarkMode()">
          <i class="fas fa-moon"></i>
        </button>
        <button class="hdr-icon-btn" title="Settings" onclick="goPage('settings')">
          <i class="fas fa-cog"></i>
        </button>
        <button class="hdr-icon-btn" title="Log out" onclick="authOut()">
          <i class="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </header>
    <div class="alert" id="globalAlert"></div>
    <div id="pageRoot"></div>
  </main>
</div>

<!-- JAVAGOAT IMAGE EDITOR (YOUR CODE) -->
<div class="ie-overlay" id="ieModal">
  <header class="ie-header">
    <div class="ie-logo"><i class="fas fa-layer-group" style="color:#2563EB"></i><span>javagoat</span></div>
    <div style="display:flex;align-items:center;gap:.55rem;flex-wrap:wrap">
      <button class="ie-btn ie-btn-ghost ie-btn-icon" id="undoBtn" title="Undo"><i class="fas fa-undo"></i></button>
      <button class="ie-btn ie-btn-ghost ie-btn-icon" id="redoBtn" title="Redo"><i class="fas fa-redo"></i></button>
      <button class="ie-btn ie-btn-ghost" onclick="closeImageEditor()">Close</button>
      <button class="ie-btn ie-btn-gold" id="ieUseInPostBtn" style="display:none" onclick="saveEditorToPost()"><i class="fas fa-check"></i> Save &amp; Use in Post</button>
      <button class="ie-btn ie-btn-primary" id="downloadBtn"><i class="fas fa-download"></i> <span>Export</span></button>
    </div>
  </header>
  <div class="ie-main">
    <aside class="ie-sidebar">
      <button class="tool-btn active" data-target="upload-panel"><i class="fas fa-cloud-upload-alt"></i><span>Upload</span></button>
      <button class="tool-btn" data-target="templates-panel"><i class="fas fa-th-large"></i><span>Templates</span></button>
      <button class="tool-btn" data-target="text-panel"><i class="fas fa-font"></i><span>Text</span></button>
      <button class="tool-btn" data-target="elements-panel"><i class="fas fa-shapes"></i><span>Shapes</span></button>
      <button class="tool-btn" data-target="adjust-panel"><i class="fas fa-sliders-h"></i><span>Adjust</span></button>
      <button class="tool-btn" data-target="ai-panel"><i class="fas fa-magic"></i><span>AI Designer</span></button>
      <button class="tool-btn" data-target="layers-panel" onclick="updateLayersList()"><i class="fas fa-layer-group"></i><span>Layers</span></button>
    </aside>
    <div class="panel-drawer active" id="sidePanel">
      <div class="panel-header"><span id="panelTitle">Upload &amp; Size</span><button class="close-panel-mobile" onclick="closePanel()"><i class="fas fa-chevron-down"></i></button></div>
      <div id="common-properties" style="padding:1.1rem;background:#F8FAFC;border-bottom:1px solid #E2E8F0;display:none">
        <div class="slider-container"><label><span>Opacity</span> <span id="opacityVal" style="color:#2563EB">100%</span></label><input type="range" class="slider" id="opacitySlider" min="0" max="1" step="0.01" value="1" oninput="document.getElementById('opacityVal').innerText=Math.round(this.value*100)+'%'"></div>
        <div class="panel-section-title">Shadow Effect</div>
        <div class="row-2"><div class="color-row" style="margin-bottom:0"><div class="color-preview"><input type="color" id="shadowColorInput" value="#000000"></div><span style="font-size:.82rem;font-weight:600">Color</span></div><div><input type="range" class="slider" id="shadowBlurInput" min="0" max="50" value="0" style="margin-top:10px"></div></div>
        <div class="row-2" style="margin-top:10px"><div><label style="font-size:.75rem;color:#64748B">Offset X</label><input type="range" class="slider" id="shadowOffXInput" min="-50" max="50" value="0"></div><div><label style="font-size:.75rem;color:#64748B">Offset Y</label><input type="range" class="slider" id="shadowOffYInput" min="-50" max="50" value="0"></div></div>
      </div>
      <div class="panel-content" id="upload-panel">
        <div class="panel-section">
          <button class="ie-btn ie-btn-primary" style="width:100%;margin-bottom:10px" id="uploadBtn"><i class="fas fa-image"></i> Upload Image</button>
          <input type="file" id="imageUpload" accept="image/*" hidden>
          <button class="ie-btn ie-btn-ghost" style="width:100%" onclick="setBgImagePrompt()"><i class="fas fa-link"></i> Load Background URL</button>
        </div>
        <div class="panel-section">
          <div class="panel-section-title">Canvas Size</div>
          <div class="preset-card" onclick="resizeCanvas(1080,1080)"><i class="fab fa-instagram" style="color:#EF4444"></i><div><b>Instagram</b><br><small>1080 x 1080</small></div></div>
          <div class="preset-card" onclick="resizeCanvas(1280,720)"><i class="fab fa-youtube"></i><div><b>YouTube</b><br><small>1280 x 720</small></div></div>
          <div class="preset-card" onclick="resizeCanvas(1080,1920)"><i class="fab fa-tiktok" style="color:#0F172A"></i><div><b>Story/Reel</b><br><small>1080 x 1920</small></div></div>
          <div class="preset-card" onclick="resizeCanvas(1200,630)"><i class="fab fa-facebook" style="color:#2563EB"></i><div><b>Facebook</b><br><small>1200 x 630</small></div></div>
          <div class="preset-card" onclick="resizeCanvas(1500,500)"><i class="fab fa-twitter" style="color:#60A5FA"></i><div><b>Twitter</b><br><small>1500 x 500</small></div></div>
        </div>
      </div>
      <div class="panel-content" id="templates-panel" style="display:none">
        <div class="panel-section">
          <div class="panel-section-title">Social Media &amp; News</div>
          <div class="template-grid">
            <div class="template-card" onclick="loadTemplate('news')"><div style="background:linear-gradient(135deg,#0f172a,#dc2626);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fas fa-newspaper"></i></div><div class="template-label">Breaking News</div></div>
            <div class="template-card" onclick="loadTemplate('javagoat_brand')"><div style="background:linear-gradient(135deg,#ffd23f,#2b2518);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fas fa-certificate"></i></div><div class="template-label">Brand Overlay</div></div>
            <div class="template-card" onclick="loadTemplate('youtube')"><div style="background:linear-gradient(135deg,#EF4444,#991B1B);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fab fa-youtube"></i></div><div class="template-label">YouTube</div></div>
            <div class="template-card" onclick="loadTemplate('instagram')"><div style="background:linear-gradient(45deg,#F59E0B,#EF4444,#BE185D);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fab fa-instagram"></i></div><div class="template-label">Instagram</div></div>
            <div class="template-card" onclick="loadTemplate('tiktok')"><div style="background:linear-gradient(135deg,#0F172A,#06B6D4,#E11D48);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fab fa-tiktok"></i></div><div class="template-label">TikTok</div></div>
            <div class="template-card" onclick="loadTemplate('business')"><div style="background:linear-gradient(135deg,#2563EB,#4338CA);height:100%;display:grid;place-items:center;color:#fff;font-size:2rem"><i class="fas fa-briefcase"></i></div><div class="template-label">Business</div></div>
          </div>
        </div>
        <div class="panel-section">
          <div class="panel-section-title">Colors &amp; Gradients</div>
          <div class="template-grid">
            <div class="template-card" onclick="loadTemplate('gradient1')"><div style="background:linear-gradient(135deg,#6366F1,#A855F7);height:100%"></div><div class="template-label">Purple</div></div>
            <div class="template-card" onclick="loadTemplate('gradient2')"><div style="background:linear-gradient(135deg,#F59E0B,#EF4444);height:100%"></div><div class="template-label">Sunset</div></div>
            <div class="template-card" onclick="loadTemplate('gradient3')"><div style="background:linear-gradient(135deg,#06B6D4,#3B82F6);height:100%"></div><div class="template-label">Ocean</div></div>
            <div class="template-card" onclick="loadTemplate('gradient4')"><div style="background:linear-gradient(135deg,#10B981,#059669);height:100%"></div><div class="template-label">Emerald</div></div>
          </div>
        </div>
      </div>
      <div class="panel-content" id="text-panel" style="display:none">
        <div class="panel-section">
          <button class="ie-btn ie-btn-primary" style="width:100%;margin-bottom:8px" onclick="addText('Heading',72,true)"><i class="fas fa-heading"></i> Add 3D Heading</button>
          <button class="ie-btn ie-btn-secondary" style="width:100%;margin-bottom:8px" onclick="addText('Subheading',42)"><i class="fas fa-font"></i> Add Subheading</button>
          <button class="ie-btn ie-btn-ghost" style="width:100%" onclick="addText('Body text',26)"><i class="fas fa-paragraph"></i> Add Body Text</button>
        </div>
        <div id="text-properties" style="display:none;border-top:1px dashed #E2E8F0;padding-top:1rem">
          <div class="panel-section-title">Text Style</div>
          <div class="slider-container"><label><span>Font Size</span></label><input type="range" class="slider" id="fontSizeSlider" min="10" max="200" value="40"></div>
          <div style="margin-bottom:1rem"><label class="fl">Font Family</label><select id="fontSelect"><option value="DM Sans">DM Sans</option><option value="Fraunces">Fraunces</option><option value="Arial">Arial</option><option value="Impact">Impact</option><option value="Georgia">Georgia</option><option value="Courier New">Courier New</option></select></div>
          <div class="color-row"><div class="color-preview"><input type="color" id="textColorInput" value="#1E293B"></div><span style="font-size:.85rem;font-weight:600">Text Color</span></div>
          <div class="panel-section-title">Gradient Effect</div>
          <div class="toggle-row"><span>Enable Gradient</span><div class="toggle-switch" id="gradientToggle" onclick="toggleGradient()"></div></div>
          <div id="gradient-controls" style="display:none">
            <div class="gradient-presets">
              <div class="gradient-preset active" style="background:linear-gradient(135deg,#2563EB,#F59E0B)" onclick="setGradient('#2563EB','#F59E0B',this)"></div>
              <div class="gradient-preset" style="background:linear-gradient(135deg,#EF4444,#F59E0B)" onclick="setGradient('#EF4444','#F59E0B',this)"></div>
              <div class="gradient-preset" style="background:linear-gradient(135deg,#06B6D4,#3B82F6)" onclick="setGradient('#06B6D4','#3B82F6',this)"></div>
              <div class="gradient-preset" style="background:linear-gradient(135deg,#10B981,#059669)" onclick="setGradient('#10B981','#059669',this)"></div>
            </div>
            <div class="row-2" style="margin-top:8px"><div class="color-row" style="margin:0"><div class="color-preview"><input type="color" id="gradColor1" value="#2563EB" onchange="updateGradient()"></div><small>Start</small></div><div class="color-row" style="margin:0"><div class="color-preview"><input type="color" id="gradColor2" value="#F59E0B" onchange="updateGradient()"></div><small>End</small></div></div>
          </div>
          <div class="panel-section-title">3D Effect</div>
          <div class="toggle-row"><span>Enable 3D Shadow</span><div class="toggle-switch" id="shadow3dToggle" onclick="toggle3DShadow()"></div></div>
          <div id="shadow3d-controls" style="display:none"><div class="slider-container"><label><span>Depth</span></label><input type="range" class="slider" id="shadow3dDepth" min="0" max="20" value="5" oninput="update3DShadow()"></div><div class="color-row"><div class="color-preview"><input type="color" id="shadow3dColor" value="#0F172A" onchange="update3DShadow()"></div><span style="font-size:.85rem;font-weight:600">Shadow Color</span></div></div>
        </div>
      </div>
      <div class="panel-content" id="elements-panel" style="display:none">
        <div class="panel-section">
          <div class="panel-section-title">Basic Shapes</div>
          <div class="grid-3">
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('rectangle')"><i class="far fa-square" style="font-size:1.5rem"></i></button>
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('circle')"><i class="far fa-circle" style="font-size:1.5rem"></i></button>
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('triangle')"><i class="fas fa-play" style="font-size:1.3rem;transform:rotate(-90deg)"></i></button>
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('line')"><i class="fas fa-minus" style="font-size:1.5rem"></i></button>
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('star')"><i class="far fa-star" style="font-size:1.5rem"></i></button>
            <button class="ie-btn ie-btn-ghost shape-btn" onclick="addShape('heart')"><i class="far fa-heart" style="font-size:1.5rem"></i></button>
          </div>
        </div>
        <div id="shape-properties" style="display:none;border-top:1px dashed #E2E8F0;padding-top:1rem">
          <div class="panel-section-title">Shape Style</div>
          <div class="color-row"><div class="color-preview"><input type="color" id="shapeFill" value="#2563EB"></div><span style="font-size:.85rem;font-weight:600">Fill Color</span></div>
          <div class="color-row"><div class="color-preview"><input type="color" id="shapeStroke" value="#000000"></div><span style="font-size:.85rem;font-weight:600">Border Color</span></div>
          <div class="slider-container"><label><span>Corner Radius</span></label><input type="range" class="slider" id="borderRadiusSlider" min="0" max="100" value="0" oninput="updateShapeBorderRadius()"></div>
        </div>
      </div>
      <div class="panel-content" id="ai-panel" style="display:none">
        <div class="panel-section"><div class="panel-section-title">Background Remover</div><p style="font-size:.8rem;color:#64748B;margin-bottom:.75rem">Select an image layer first (add Remove.bg key in Settings).</p><button class="ie-btn ie-btn-secondary" style="width:100%" id="removeBgBtn" onclick="removeBackgroundAI()"><i class="fas fa-eraser"></i> Remove Background</button></div>
        <div class="panel-section" style="border-top:1px dashed #E2E8F0;padding-top:1rem"><div class="panel-section-title">AI Image Generator</div><textarea id="aiPrompt" style="min-height:80px;margin-bottom:10px" placeholder="A futuristic city at sunset with flying cars..."></textarea><button class="ie-btn ie-btn-primary" style="width:100%" id="generateAiBtn" onclick="generateImageAI()"><i class="fas fa-paint-brush"></i> Generate AI Image</button></div>
      </div>
      <div class="panel-content" id="layers-panel" style="display:none"><div class="panel-section-title">Canvas Layers</div><div id="layersContainer"></div></div>
      <div class="panel-content" id="adjust-panel" style="display:none">
        <div class="panel-section"><div class="panel-section-title">Image Filters</div><div class="slider-container"><label><span>Brightness</span></label><input type="range" class="slider" id="brightness" min="0" max="200" value="100"></div><div class="slider-container"><label><span>Contrast</span></label><input type="range" class="slider" id="contrast" min="0" max="200" value="100"></div><div class="slider-container"><label><span>Saturation</span></label><input type="range" class="slider" id="saturation" min="0" max="200" value="100"></div><div class="slider-container"><label><span>Blur (px)</span></label><input type="range" class="slider" id="blur" min="0" max="10" value="0" step="0.5"></div></div>
        <div class="panel-section" style="border-top:1px dashed #E2E8F0;padding-top:1rem"><div class="panel-section-title">Export Options</div><div class="toggle-row"><span>Transparent Background</span><div class="toggle-switch" id="transparentBgToggle"></div></div><label class="fl">Format</label><select id="exportFormat"><option value="png">PNG (High Quality)</option><option value="jpg">JPG (Compressed)</option><option value="webp">WebP (Modern)</option></select></div>
      </div>
    </div>
    <div class="canvas-area">
      <div class="canvas-toolbar">
        <div class="zoom-controls"><button class="ie-btn ie-btn-ghost ie-btn-icon" style="border:none" onclick="state.zoom=Math.max(0.1,state.zoom-0.1);updateZoom()"><i class="fas fa-minus"></i></button><button class="ie-btn ie-btn-ghost" style="border:none;font-weight:700" onclick="state.zoom=0.5;updateZoom()"><span id="zoomLevel">50%</span></button><button class="ie-btn ie-btn-ghost ie-btn-icon" style="border:none" onclick="state.zoom=Math.min(3,state.zoom+0.1);updateZoom()"><i class="fas fa-plus"></i></button></div>
        <div style="flex:1"></div>
        <button class="ie-btn ie-btn-ghost ie-btn-icon" style="color:#EF4444" onclick="deleteSelected()" title="Delete Layer"><i class="fas fa-trash-alt"></i></button>
      </div>
      <div class="canvas-container"><div class="canvas-wrapper" id="canvasWrapper"><canvas id="mainCanvas" width="1080" height="1080"></canvas><div class="text-editor-overlay" id="textEditor" contenteditable="true" spellcheck="false"></div><div class="transform-controls" id="transformControls"><div class="transform-handle handle-nw" data-handle="nw"></div><div class="transform-handle handle-ne" data-handle="ne"></div><div class="transform-handle handle-sw" data-handle="sw"></div><div class="transform-handle handle-se" data-handle="se"></div><div class="rotate-handle" id="rotateHandle"><i class="fas fa-sync-alt" style="font-size:.8rem"></i></div></div></div></div>
    </div>
  </div>
</div>

<div id="contextMenu" class="context-menu">
  <div class="context-item" onclick="layerAction('front')"><span><i class="fas fa-angle-double-up"></i> Bring to Front</span></div>
  <div class="context-item" onclick="layerAction('forward')"><span><i class="fas fa-angle-up"></i> Bring Forward</span></div>
  <div class="context-item" onclick="layerAction('backward')"><span><i class="fas fa-angle-down"></i> Send Backward</span></div>
  <div class="context-item" onclick="layerAction('back')"><span><i class="fas fa-angle-double-down"></i> Send to Back</span></div>
  <div class="context-separator"></div>
  <div class="context-item" onclick="duplicateObject()"><span><i class="fas fa-copy"></i> Duplicate</span></div>
  <div class="context-separator"></div>
  <div class="context-item" style="color:#EF4444" onclick="deleteSelected()"><span><i class="fas fa-trash"></i> Delete</span></div>
</div>

<div class="jg-modal-wrap" id="jgDialogWrap">
  <div class="jg-modal" id="jgDialogCard"></div>
</div>

<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>
const FB_CFG = {
  apiKey: "AIzaSyDI2Dx3QHjYIAX7JB8MaCKEYUTfidfthpg",
  authDomain: "postautomation-6fdf7.firebaseapp.com",
  databaseURL: "https://postautomation-6fdf7-default-rtdb.firebaseio.com",
  projectId: "postautomation-6fdf7",
  storageBucket: "postautomation-6fdf7.firebasestorage.app",
  messagingSenderId: "987124250289",
  appId: "1:987124250289:web:31dab166409f4d4c901490"
};
firebase.initializeApp(FB_CFG);
const auth = firebase.auth();

const PLATFORMS = {
  facebook:    { title:'Facebook Page', short:'Facebook', color:'#1877F2', desc:'Post to your Facebook Page with a System User token.', fields:[{k:'page',l:'Page ID',ph:'Numeric Page ID'},{k:'token',l:'System User token',ph:'EAA...',type:'password'}], steps:['Create a Business app at <b>developers.facebook.com</b>.','In <b>business.facebook.com &rarr; Settings &rarr; Users &rarr; System users</b>, add an Admin system user and assign your App and Page.','Generate a never-expiring token with <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code>.'] },
  instagram:   { title:'Instagram', short:'Instagram', color:'#E1306C', desc:'Business or Creator account through your Meta app.', fields:[{k:'ig',l:'Instagram Business ID',ph:'178414...'},{k:'token',l:'Access token',ph:'EAA...',type:'password'}], steps:['Link your Instagram Business/Creator account to a Facebook Page.','Use your Meta System User token with <code>instagram_basic</code> and <code>instagram_content_publish</code>. (Image required per post.)'] },
  twitter:     { title:'X (Twitter)', short:'X', color:'#14171A', desc:'Post via X API v2 using OAuth 1.0a keys.', fields:[{k:'api_key',l:'API Key',ph:'Consumer Key'},{k:'api_secret',l:'API Secret',ph:'Consumer Secret',type:'password'},{k:'access_token',l:'Access Token',ph:'Access Token'},{k:'access_secret',l:'Access Secret',ph:'Access Secret',type:'password'}], steps:['Create an app at <b>developer.x.com</b> with <b>Read and write</b> permissions.','Paste all 4 OAuth 1.0a keys from <b>Keys and tokens</b>.'] },
  threads:     { title:'Threads', short:'Threads', color:'#111111', desc:'Your Threads profile, through your own Meta app.', fields:[{k:'user_id',l:'Threads User ID',ph:'123456789...'},{k:'token',l:'Threads Access Token',ph:'THQ...',type:'password'}], steps:['Enable <b>Threads API</b> in your Meta app dashboard at <b>developers.facebook.com</b>.','Generate a token with <code>threads_basic</code> and <code>threads_content_publish</code> permissions.'] },
  pinterest:   { title:'Pinterest', short:'Pinterest', color:'#E60023', desc:'Publish Pins to a board via Pinterest API v5.', fields:[{k:'board_id',l:'Board ID',ph:'Board ID'},{k:'token',l:'Access token',ph:'pina_...',type:'password'}], steps:['Create an app at <b>developers.pinterest.com</b> with <code>boards:read</code> and <code>pins:write</code>.','Paste your Board ID and token. (Image required per Pin.)'] },
  telegram:    { title:'Telegram', short:'Telegram', color:'#26A5E4', desc:'Post to Telegram channels/groups via Bot API.', fields:[{k:'chat_id',l:'Channel / Chat ID',ph:'@channel or -100...'},{k:'bot_token',l:'Bot Token',ph:'123456:AA...',type:'password'}], steps:['Create a bot via <b>@BotFather</b> and add it as Admin to your channel.'] },
  tiktok:      { title:'TikTok', short:'TikTok', color:'#0f172a', desc:'Post straight to your TikTok profile with Content Posting API.', fields:[{k:'token',l:'OAuth Access Token',ph:'act.xxx...',type:'password'},{k:'privacy',l:'Privacy Level (optional)',ph:'PUBLIC_TO_EVERYONE or SELF_ONLY'}], steps:['Register your app on <b>developers.tiktok.com</b> with <b>Content Posting API</b> (<code>video.publish</code>, <code>user.info.basic</code>).','Paste your OAuth Access Token to send photos & videos directly.'] },
  youtube:     { title:'YouTube', short:'YouTube', color:'#FF0000', desc:'Your videos go to your YouTube channel as Shorts.', fields:[{k:'token',l:'OAuth2 Access Token',ph:'ya29....',type:'password'},{k:'privacy',l:'Privacy (public / unlisted / private)',ph:'public'}], steps:['Enable <b>YouTube Data API v3</b> in Google Cloud Console.','Authorize with <code>youtube.upload</code> and <code>youtube.readonly</code> scopes and paste your OAuth token.'] },
  dailymotion: { title:'Dailymotion', short:'Dailymotion', color:'#0066DC', desc:'Your videos go to your Dailymotion channel.', fields:[{k:'token',l:'OAuth Access Token',ph:'OAuth Token',type:'password'},{k:'channel',l:'Channel Category (optional)',ph:'news, tech, sport'}], steps:['Create an API key in <b>Dailymotion Studio &rarr; Partner HQ</b>.','Authenticate with <code>manage_videos</code> permission and paste your token.'] },
  bluesky:     { title:'Bluesky', short:'Bluesky', color:'#0285FF', desc:'Post with one app password. No developer app, no review.', fields:[{k:'handle',l:'Bluesky Handle',ph:'name.bsky.social'},{k:'app_password',l:'App Password',ph:'xxxx-xxxx-xxxx-xxxx',type:'password'}], steps:['Open Bluesky <b>Settings &rarr; Privacy and Security &rarr; App Passwords</b>.','Create a new App Password and paste it with your handle.'] },
  linkedin:    { title:'LinkedIn', short:'LinkedIn', color:'#0A66C2', desc:'Share updates and links to LinkedIn via UGC API.', fields:[{k:'author_urn',l:'Person ID or Organization URN',ph:'urn:li:person:xxxx'},{k:'token',l:'OAuth Access Token',ph:'AQ...',type:'password'}], steps:['Create an app in LinkedIn Developer Portal with <b>Share on LinkedIn</b>.','Paste your Author URN and OAuth token with <code>w_member_social</code>.'] }
};

function navSvg(name) {
  var icons = {
    home: {bg:'#f59e0b', svg:'<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/>'},
    new: {bg:'#2563eb', svg:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'},
    editor: {bg:'#7c3aed', svg:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'},
    auto: {bg:'#f97316', svg:'<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>'},
    news: {bg:'#dc2626', svg:'<path d="M4 5h16a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1z"/><path d="M7 9h6M7 13h10M7 17h10"/>'},
    website: {bg:'#16a34a', svg:'<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.5" fill="#fff"/>'},
    trending: {bg:'#e11d48', svg:'<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>'},
    gemini: {bg:'#0ea5e9', svg:'<path d="M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8L12 3z"/>'},
    branding: {bg:'#ec4899', svg:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'},
    learn_earn: {bg:'#dc2626', svg:'<polygon points="5 3 19 12 5 21 5 3"/>'},
    posts: {bg:'#3b82f6', svg:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'},
    accounts: {bg:'#475569', svg:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'},
    prompts_content: {bg:'#ea580c', svg:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z"/>'},
    faceless_studio: {bg:'#b91c1c', svg:'<rect x="2" y="4" width="20" height="16" rx="3"/><polygon points="10 9 16 12 10 15 10 9"/>'},
    shorts_generator: {bg:'#dc2626', svg:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M10 8l6 4-6 4V8z"/>'},
    threads_grow: {bg:'#18181b', svg:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 1 0 0 5v-2.5h-3"/>'},
    audio_maker: {bg:'#1d4ed8', svg:'<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>'},
    music_scripts: {bg:'#16a34a', svg:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'},
    video_automation: {bg:'#dc2626', svg:'<rect x="2" y="5" width="15" height="14" rx="2"/><polygon points="22 7 17 12 22 17 22 7"/>'},
    shorts_maker: {bg:'#f97316', svg:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>'},
    pin_affiliate: {bg:'#e11d48', svg:'<circle cx="12" cy="12" r="9"/><path d="M10 17l2-7m0 0a3 3 0 1 1 3-3"/>'},
    pin_maker: {bg:'#dc2626', svg:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M9 8h6M9 12h6"/>'},
    video_translator: {bg:'#0284c7', svg:'<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18"/>'},
    insta_carousel: {bg:'#db2777', svg:'<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/>'},
    fb_carousel: {bg:'#2563eb', svg:'<rect x="3" y="5" width="14" height="14" rx="3"/><path d="M21 8v8M11 10v6M9 13h4"/>'},
    blogger: {bg:'#ea580c', svg:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h5a2 2 0 0 1 0 4H9zm0 4h6a2 2 0 0 1 0 4H9z"/>'},
    news_maker: {bg:'#c026d3', svg:'<path d="M4 5h16v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5z"/><path d="M8 9h8M8 13h8M8 17h5"/>'},
    quiz_maker: {bg:'#2563eb', svg:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>'},
    bilibili: {bg:'#06b6d4', svg:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M8 3l2 3M16 3l-2 3M9 12v2M15 12v2"/>'},
    pin_blogger: {bg:'#e11d48', svg:'<path d="M12 20h9M4 4h7v16H4zM14 4h6v8h-6z"/>'},
    emulator_free: {bg:'#0d9488', svg:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'},
    bee_tiktok: {bg:'#18181b', svg:'<path d="M9 17a4 4 0 1 0 4-4V4a5 5 0 0 0 5 5"/>'},
    scripts_maker: {bg:'#d97706', svg:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'},
    voice_maker: {bg:'#0284c7', svg:'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>'},
    video_editor: {bg:'#dc2626', svg:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9l5 3-5 3V9z"/>'},
    wordpress: {bg:'#2563eb', svg:'<circle cx="12" cy="12" r="9"/><path d="M6.5 9.5l3 8 2.5-6 2.5 6 3-8"/>'},
    traffic_gainer: {bg:'#16a34a', svg:'<path d="M3 20h18M7 16v-4M12 16V8M17 16V5"/>'},
    pinterest_prompts: {bg:'#be123c', svg:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>'},
    alpha_blogging: {bg:'#f97316', svg:'<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>'},
    keyword_research: {bg:'#0284c7', svg:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>'},
    aeo_checker: {bg:'#10b981', svg:'<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>'},
    community: {bg:'#0f766e', svg:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'},
    notifications: {bg:'#d97706', svg:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'},
    settings: {bg:'#64748b', svg:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'}
  };
  var d = icons[name] || icons.home;
  return '<span class="nico" style="background:' + d.bg + '"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + d.svg + '</svg></span>';
}

function platformSvg(type, size) {
  size = size || 44;
  if (type === 'facebook') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#1877F2"/><path fill="#fff" d="M26.5 39V25.5h4.5l.7-5.2h-5.2v-3.3c0-1.5.4-2.5 2.6-2.5h2.8V9.8c-.5-.1-2.2-.2-4.1-.2-4 0-6.8 2.5-6.8 7v3.7h-4.6v5.2H21V39h5.5z"/></svg>';
  if (type === 'instagram') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><defs><linearGradient id="igG" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#feda75"/><stop offset="30%" stop-color="#fa7e1e"/><stop offset="65%" stop-color="#d62976"/><stop offset="100%" stop-color="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="13" fill="url(#igG)"/><rect x="11" y="11" width="26" height="26" rx="7.5" fill="none" stroke="#fff" stroke-width="2.8"/><circle cx="24" cy="24" r="6" fill="none" stroke="#fff" stroke-width="2.8"/><circle cx="32" cy="16" r="1.8" fill="#fff"/></svg>';
  if (type === 'twitter') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#14171A"/><path fill="#fff" d="M26.2 21.8L34.7 12h-2l-7.4 8.5L19.4 12h-6.8l8.9 12.8L12.6 35h2l7.8-9 6.2 9h6.8l-9.2-13.2zm-2.8 3.2l-.9-1.3-7.1-10.1h3.1l5.8 8.2.9 1.3 7.5 10.6h-3.1l-6.2-8.7z"/></svg>';
  if (type === 'threads') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#111111"/><path fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" d="M31.5 21.5c-.6-5.2-4.1-7.5-7.8-7.5-4.8 0-8.2 3.8-8.2 10s3.4 10 8.5 10c4 0 6.8-2 7.8-5.2M29.2 22.8c-1.1-1.3-2.9-2-4.9-2-2.9 0-4.8 1.6-4.8 3.8 0 2.3 1.9 3.7 4.5 3.7 3 0 5.2-2.1 5.2-5.5z"/></svg>';
  if (type === 'pinterest') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#E60023"/><path fill="#fff" d="M24.4 12.2c-6.8 0-10.3 4.8-10.3 8.9 0 2.4.9 4.6 2.9 5.4.3.1.6 0 .7-.4l.4-1.5c.1-.4 0-.5-.2-.8-.6-.7-1-1.6-1-2.9 0-3.7 2.8-7 7.2-7 3.9 0 6.1 2.4 6.1 5.6 0 4.2-1.9 7.8-4.7 7.8-1.5 0-2.7-1.3-2.3-2.9.4-1.8 1.3-3.8 1.3-5.1 0-1.2-.6-2.2-1.9-2.2-1.5 0-2.8 1.6-2.8 3.7 0 1.4.5 2.3.5 2.3l-1.9 8c-.5 2.1-.1 4.7 0 5 .1.2.3.2.4.1.2-.2 2.2-2.7 2.9-5.2l1.1-4.3c.5 1 2.1 1.9 3.8 1.9 5 0 8.4-4.5 8.4-10.6 0-4.6-3.9-8.8-10.6-8.8z"/></svg>';
  if (type === 'telegram') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#26A5E4"/><path fill="#fff" d="M34.2 14.5l-4.2 19.8c-.3 1.4-1.1 1.7-2.3 1.1l-6.3-4.7-3 2.9c-.3.3-.6.6-1.3.6l.5-6.4 11.7-10.6c.5-.5-.1-.7-.8-.3L14.1 26l-6.2-1.9c-1.4-.4-1.4-1.4.3-2l24.2-9.3c1.1-.4 2.1.3 1.8 1.7z"/></svg>';
  if (type === 'tiktok') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#0f172a"/><path fill="#25F4EE" d="M27.5 13h3.2c.3 2.4 1.8 4.2 4.3 4.5v3.2c-1.7 0-3.2-.5-4.4-1.4v7.6a6.6 6.6 0 1 1-6.6-6.6c.4 0 .8 0 1.2.1v3.3a3.4 3.4 0 1 0 2.3 3.2V13z"/><path fill="#FE2C55" d="M28.3 13.7h2.4c.3 2.4 1.8 4.2 4.3 4.5v2.4c-1.7 0-3.2-.5-4.4-1.4v7.6a6.2 6.2 0 1 1-5.8-6.2v2.5a3.4 3.4 0 1 0 2.7 3.3V13.7z"/><path fill="#fff" d="M27.9 13.4h2.6c.3 2.3 1.8 4.1 4.1 4.4v2.6c-1.7 0-3.1-.5-4.3-1.4v7.6a6.3 6.3 0 1 1-6.1-6.3c.3 0 .6 0 .9.1v2.7a3.4 3.4 0 1 0 2.8 3.4V13.4z"/></svg>';
  if (type === 'youtube') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#FF0000"/><rect x="11" y="15.5" width="26" height="17" rx="5" fill="#fff"/><polygon points="21,19.5 29.5,24 21,28.5" fill="#FF0000"/></svg>';
  if (type === 'dailymotion') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#0066DC"/><path fill="#fff" d="M27.6 13v8.4c-1-.9-2.4-1.4-4-1.4-3.7 0-6.6 3-6.6 7s2.8 7 6.5 7c1.7 0 3.1-.6 4.1-1.6V34h3.9V13h-3.9zm-3.4 17.6c-1.9 0-3.3-1.5-3.3-3.6s1.4-3.6 3.3-3.6c2 0 3.4 1.5 3.4 3.6s-1.4 3.6-3.4 3.6z"/></svg>';
  if (type === 'bluesky') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#0285FF"/><path fill="#fff" d="M16.4 15.8c2.9 2.2 6 6.6 7.6 9 1.6-2.4 4.7-6.8 7.6-9 2.1-1.6 5.4-2.8 5.4 1 0 .8-.4 6.5-.7 7.4-.9 3.1-4.1 3.9-7 3.4 5 .8 6.3 3.6 3.5 6.4-5.2 5.3-7.5-1.3-8.1-3-.1-.3-.2-.5-.2-.5s-.1.2-.2.5c-.6 1.7-2.9 8.3-8.1 3-2.8-2.8-1.5-5.6 3.5-6.4-2.9.5-6.1-.3-7-3.4-.3-.9-.7-6.6-.7-7.4 0-3.8 3.3-2.6 5.4-1z"/></svg>';
  if (type === 'linkedin') return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 48 48"><rect x="2" y="2" width="44" height="44" rx="12" fill="#0A66C2"/><path fill="#fff" d="M15.5 19.5h4.2V34h-4.2zm2.1-6.8a2.45 2.45 0 1 1 0 4.9 2.45 2.45 0 0 1 0-4.9zM22.4 19.5h4v2h.1c.6-1.1 2-2.3 4.1-2.3 4.4 0 5.2 2.9 5.2 6.7V34h-4.2v-6.9c0-1.6 0-3.7-2.3-3.7s-2.6 1.8-2.6 3.6V34h-4.3V19.5z"/></svg>';
  return '';
}

function accAvatar(a, size) {
  size = size || 32;
  var type = (a && a.type) || 'facebook', av = (a && a.avatar) || '', bs = Math.max(13, Math.round(size * 0.44));
  if (av) {
    return '<span class="av-wrap" style="width:'+size+'px;height:'+size+'px"><img src="'+esc(av)+'" class="av-img" alt="" onerror="this.style.display=\\'none\\'"><span class="av-bdg" style="width:'+bs+'px;height:'+bs+'px">'+platformSvg(type, bs)+'</span></span>';
  }
  return '<span class="av-wrap" style="width:'+size+'px;height:'+size+'px">' + platformSvg(type, size) + '</span>';
}

function swToggle(id, title, sub, checked, onChangeJs) {
  return '<label class="sw-row"><div><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><span class="jg-switch"><input type="checkbox" id="' + id + '" ' + (checked ? 'checked' : '') + (onChangeJs ? ' onchange="' + onChangeJs + '"' : '') + '><span class="jg-slider"></span></span></label>';
}

var APP = null, CUR_PAGE = 'home', AUTO_KIND = '', BULK_ROWS = [], LAST_NEWS = [], SINGLE_IMG_URL = '';

const NAV_ITEMS = [
  { id:'home', label:'Home' },
  { id:'new', label:'New post' },
  { id:'auto', label:'Auto post' },
  { id:'website', label:'My website' },
  { id:'trending', label:'Trending' },
  { id:'gemini', label:'Gemini' },
  { id:'branding', label:'Branding' },
  { id:'learn_earn', label:'Learn Earn' },
  { id:'posts', label:'Posts' },
  { id:'accounts', label:'Accounts' },
  { id:'prompts_content', label:'Prompts Content', badge:'NEW' },
  { id:'faceless_studio', label:'Faceless Studio', badge:'NEW' },
  { id:'shorts_generator', label:'Shorts Generator', badge:'NEW' },
  { id:'threads_grow', label:'Threads Grow', badge:'NEW' },
  { id:'audio_maker', label:'Audio Maker', badge:'NEW' },
  { id:'music_scripts', label:'Music Scripts', badge:'NEW' },
  { id:'video_automation', label:'Video automation' },
  { id:'shorts_maker', label:'Shorts Maker', badge:'NEW' },
  { id:'pin_affiliate', label:'Pin Affiliate', badge:'NEW' },
  { id:'pin_maker', label:'Pin Maker', badge:'NEW' },
  { id:'video_translator', label:'Video Translator', badge:'NEW' },
  { id:'insta_carousel', label:'Insta Carousel', badge:'NEW' },
  { id:'fb_carousel', label:'FB Carousel', badge:'NEW' },
  { id:'blogger', label:'Blogger', badge:'NEW' },
  { id:'news_maker', label:'News Maker', badge:'NEW' },
  { id:'quiz_maker', label:'Quiz Maker', badge:'NEW' },
  { id:'bilibili', label:'Bilibili', badge:'NEW' },
  { id:'pin_blogger', label:'Pin Blogger', badge:'NEW' },
  { id:'emulator_free', label:'Emulator Free', badge:'NEW' },
  { id:'bee_tiktok', label:'Bee TikTok', badge:'NEW' },
  { id:'scripts_maker', label:'Scripts Maker', badge:'NEW' },
  { id:'voice_maker', label:'Voice Maker', badge:'NEW' },
  { id:'video_editor', label:'Video Editor', badge:'NEW' },
  { id:'wordpress', label:'WordPress', badge:'NEW' },
  { id:'traffic_gainer', label:'Traffic Gainer', badge:'NEW' },
  { id:'pinterest_prompts', label:'Pinterest Prompts', badge:'NEW' },
  { id:'alpha_blogging', label:'Alpha Blogging', badge:'NEW' },
  { id:'keyword_research', label:'Keyword Research', badge:'NEW' },
  { id:'aeo_checker', label:'AEO Checker', badge:'NEW' },
  { id:'editor', label:'Image Editor' },
  { id:'community', label:'Community', badge:'GROW' },
  { id:'notifications', label:'Notifications' }
];

function toggleDarkMode() {
  var on = document.body.classList.toggle('dark');
  localStorage.setItem('jg_dark', on ? '1' : '0');
  var btn = document.getElementById('darkModeBtn');
  if (btn) btn.innerHTML = on ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}
if (localStorage.getItem('jg_dark') === '1') {
  document.body.classList.add('dark');
}

function esc(s) { return String(s||'').replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }
function flash(msg, isErr) {
  var el = document.getElementById('globalAlert');
  el.textContent = msg;
  el.className = 'alert show' + (isErr ? ' err' : '');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function apiCall(action, data) {
  var u = auth.currentUser;
  if (!u) throw new Error('Not signed in');
  var tok = await u.getIdToken();
  var payload = Object.assign({ action: action }, data || {});
  var r = await fetch('/api/app?action=' + encodeURIComponent(action), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
    body: JSON.stringify(payload)
  });
  return await r.json();
}

function authRun(m) {
  var em = document.getElementById('em').value.trim(), pw = document.getElementById('pw').value;
  (m === 'in' ? auth.signInWithEmailAndPassword(em, pw) : auth.createUserWithEmailAndPassword(em, pw))
    .catch(function(e){ document.getElementById('authErr').textContent = e.message; });
}
window.jgModal = function(opts) {
  return new Promise(function(resolve) {
    var wrap = document.getElementById('jgDialogWrap');
    var card = document.getElementById('jgDialogCard');
    if (!wrap || !card) { resolve(opts.input ? null : false); return; }
    var html = '<h3 style="margin:0 0 8px">' + esc(opts.title || 'Notice') + '</h3>'
      + (opts.message ? '<p class="mu" style="margin:0 0 14px;line-height:1.5;word-break:break-word">' + esc(opts.message) + '</p>' : '')
      + (opts.input ? '<input type="text" id="jgDialogInp" placeholder="' + esc(opts.placeholder || '') + '" value="' + esc(opts.defaultValue || '') + '" style="margin-bottom:14px">' : '')
      + '<div style="display:flex;gap:8px;justify-content:flex-end">'
      + (opts.cancelText !== false ? '<button type="button" class="btn sm ghost" id="jgDlgCancel">' + esc(opts.cancelText || 'Cancel') + '</button>' : '')
      + '<button type="button" class="btn sm ' + (opts.danger ? 'dark' : '') + '" id="jgDlgOk">' + esc(opts.confirmText || 'OK') + '</button>'
      + '</div>';
    card.innerHTML = html;
    wrap.classList.add('open');
    var inp = document.getElementById('jgDialogInp');
    if (inp) setTimeout(function(){ inp.focus(); }, 20);
    var close = function(val) { wrap.classList.remove('open'); resolve(val); };
    var cancelBtn = document.getElementById('jgDlgCancel');
    if (cancelBtn) cancelBtn.onclick = function() { close(opts.input ? null : false); };
    document.getElementById('jgDlgOk').onclick = function() { close(opts.input ? (inp ? inp.value : '') : true); };
  });
};
window.jgAlert = function(msg, title) { return jgModal({ title: title || 'Notice', message: msg, cancelText: false, confirmText: 'OK' }); };
window.jgConfirm = function(msg, title) { return jgModal({ title: title || 'Confirm', message: msg, confirmText: 'Yes, Continue', cancelText: 'Cancel', danger: true }); };
window.jgPrompt = function(label, ph) { return jgModal({ title: label, input: true, placeholder: ph || '', confirmText: 'Load', cancelText: 'Cancel' }); };

function googleBloggerProvider() {
  var prov = new firebase.auth.GoogleAuthProvider();
  prov.addScope('https://www.googleapis.com/auth/blogger');
  prov.setCustomParameters({ prompt: 'consent', include_granted_scopes: 'true' });
  return prov;
}
function getBloggerAuthInstance() {
  try {
    var existing = firebase.apps.find(function(a) { return a.name === 'bloggerConnect'; });
    var app2 = existing || firebase.initializeApp(FB_CFG, 'bloggerConnect');
    return app2.auth();
  } catch (e) {
    return auth;
  }
}
window.GMAIL_BLOGGER_TOKEN = '';
window.BLOGGER_DISABLED_URL = '';
window.syncBloggerAfterGoogleLogin = async function(accessToken, email) {
  if (!accessToken || !auth.currentUser) return null;
  try {
    var r = await apiCall('blogger_sync', { accessToken: accessToken, email: email || '' });
    if (r && r.apiDisabledUrl) {
      window.BLOGGER_DISABLED_URL = r.apiDisabledUrl;
      if (CUR_PAGE === 'blogger') renderPage();
    } else if (r.ok && r.count > 0) {
      window.BLOGGER_DISABLED_URL = '';
      flash(r.msg);
      await refreshApp();
    }
    return r;
  } catch (e) { return null; }
};
window.connectBloggerWithGoogle = async function() {
  var prov = googleBloggerProvider();
  try {
    flash('Opening Google Blogger sign-in...');
    var bAuth = getBloggerAuthInstance();
    var res = await bAuth.signInWithPopup(prov);
    var tok = res && res.credential && res.credential.accessToken;
    var email = (res && res.user && res.user.email) || '';
    if (bAuth !== auth) { try { bAuth.signOut(); } catch (e2) {} }
    if (!tok) {
      flash('Google did not return a Blogger access token. Use Instant Blog URL Connect right below instead.', true);
      return;
    }
    window.GMAIL_BLOGGER_TOKEN = tok;
    flash('Fetching every Blogger blog on ' + (email || 'your Google account') + '...');
    var r = await apiCall('blogger_sync', { accessToken: tok, email: email });
    if (r && r.apiDisabledUrl) {
      window.BLOGGER_DISABLED_URL = r.apiDisabledUrl;
      flash(r.err || 'Enable Blogger API v3 in Google Cloud or connect your blog URL below.', true);
      renderPage();
      return;
    }
    window.BLOGGER_DISABLED_URL = '';
    flash(r.msg || r.err, !r.ok);
    await refreshApp();
  } catch (e) {
    var msg = (e && e.message) || 'Could not open Google sign-in popup.';
    if (/popup-blocked|cancelled-popup|popup-closed/i.test(String(e && e.code || ''))) {
      msg = 'Popup blocked by browser. Allow popups or use Instant Connect by Blog URL right below!';
    }
    flash(msg, true);
  }
};
function authGoogle() {
  auth.signInWithPopup(googleBloggerProvider()).then(function(res) {
    var tok = res && res.credential && res.credential.accessToken;
    if (tok) window.GMAIL_BLOGGER_TOKEN = tok;
  }).catch(function(e){ document.getElementById('authErr').textContent = e.message; });
}
function authOut() { window.GMAIL_BLOGGER_TOKEN = ''; auth.signOut(); }

auth.onAuthStateChanged(async function(u) {
  if (!u) { document.getElementById('loginWrap').style.display = 'grid'; document.getElementById('appShell').classList.remove('on'); return; }
  document.getElementById('loginWrap').style.display = 'none';
  document.getElementById('appShell').classList.add('on');
  await refreshApp();
  if (window.GMAIL_BLOGGER_TOKEN) {
    var tok = window.GMAIL_BLOGGER_TOKEN;
    window.GMAIL_BLOGGER_TOKEN = '';
    await window.syncBloggerAfterGoogleLogin(tok, u.email || '');
  }
});

async function refreshApp() {
  try {
    var res = await apiCall('bootstrap');
    if (!res.ok) { flash(res.err || 'Set FIREBASE_SERVICE_ACCOUNT in Environment Variables.', true); return; }
    APP = res;
    var dn = APP.name || APP.email.split('@')[0] || 'User';
    document.getElementById('uName').textContent = dn;
    document.getElementById('uMail').textContent = APP.email;
    document.getElementById('uAvatar').textContent = dn[0].toUpperCase();
    var hAv = document.getElementById('hdrAvatar'), hNm = document.getElementById('hdrName'), hMl = document.getElementById('hdrMail'), hNb = document.getElementById('hdrNotifBadge');
    if (hAv) hAv.textContent = dn[0].toUpperCase();
    if (hNm) hNm.textContent = dn;
    if (hMl) hMl.textContent = APP.email;
    var nc = Object.keys(APP.notifications || {}).length;
    if (hNb) { hNb.textContent = nc > 9 ? '9+' : String(nc); hNb.style.display = nc > 0 ? 'inline-block' : 'none'; }
    renderNav();
    renderPage();
  } catch (e) { flash(e.message, true); }
}

function goPage(p) {
  if (p === 'editor') { openImageEditor(null); return; }
  CUR_PAGE = p;
  if (p === 'auto') AUTO_KIND = '';
  document.getElementById('globalAlert').className = 'alert';
  renderNav();
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAutoPage(kind) {
  CUR_PAGE = 'auto';
  AUTO_KIND = kind;
  document.getElementById('globalAlert').className = 'alert';
  renderNav();
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderNav() {
  var nc = Object.keys(APP && APP.notifications ? APP.notifications : {}).length;
  document.getElementById('navList').innerHTML = NAV_ITEMS.map(function(n) {
    return '<div class="nav-item' + (CUR_PAGE === n.id ? ' on' : '') + '" onclick="goPage(\\'' + n.id + '\\')">'
      + navSvg(n.id) + '<span>' + n.label + '</span>'
      + (n.badge ? '<span class="sbadge ' + (n.badge === 'GROW' ? 'grow' : 'new') + '">' + n.badge + '</span>' : '')
      + (n.id === 'notifications' && nc > 0 ? '<span class="nbadge">' + nc + '</span>' : '')
      + '</div>';
  }).join('');
}

async function retryPost(postId, btn) {
  if (btn) btn.disabled = true;
  flash('Retrying post...');
  var r = await apiCall('retry_post', { id: postId });
  flash(r.msg || r.err, !r.ok);
  await refreshApp();
}

function reusePostById(postId) {
  var p = APP && APP.posts && APP.posts[postId];
  if (!p) return;
  if (window.sendToNewPost) window.sendToNewPost(p.text || '', p.img || '');
}

function accCheckboxesHtml(prefix) {
  var accs = Object.entries(APP.accounts || {});
  if (!accs.length) return '<p class="mu" style="margin:6px 0">No accounts yet. <a href="javascript:goPage(\\'accounts\\')" class="lnk">Add one</a>.</p>';
  return '<div class="acc-picks">' + accs.map(function(pair) {
    var id = pair[0], a = pair[1];
    return '<label class="acc-pick"><input type="checkbox" name="' + prefix + '[]" value="' + esc(id) + '">' + accAvatar(a, 28) + '<span class="ap-meta"><b>' + esc(a.name) + '</b><small>' + esc((PLATFORMS[a.type] && PLATFORMS[a.type].short) || a.type) + '</small></span></label>';
  }).join('') + '</div>';
}

function renderAutoDedicatedPage(kind) {
  var title = kind === 'news' ? 'Current News + Branding' : (kind === 'rss' ? 'Share from my website' : 'AI writes for me');
  var sub = kind === 'news'
    ? 'Automatically fetches trending articles with photos across your chosen categories, edits them with your branding card, and posts 24/7.'
    : (kind === 'rss'
      ? 'Monitors your blog or website RSS/Atom feed and shares every new article with optional Gemini AI rewrite and image branding.'
      : 'Gemini writes fresh, original posts on your topic with fitting AI photos and your branding bars around the clock.');
  var ico = kind === 'news' ? 'news' : (kind === 'rss' ? 'website' : 'auto');

  var catChips = Object.entries(APP.categories).map(function(e){
    return '<label class="cat-chip"><input type="checkbox" name="jCats[]" value="' + esc(e[0]) + '" ' + (['world','sports','ai','tech'].indexOf(e[0])>=0?'checked':'') + '> ' + esc(e[1].label) + '</label>';
  }).join('');

  var styleMeta = {
    news_card: 'Category badge, dark scrim & cover headline',
    classic: 'Top account bar & bottom CTA bar',
    frame: 'Full color border frame + top/bottom bars',
    minimal_pill: 'Floating pill badges + bottom CTA bar'
  };
  var brandCards = Object.entries(APP.brandStyles).map(function(e) {
    var k = e[0], checked = (kind === 'news' && k === 'news_card') || (kind !== 'news' && (APP.branding.style || 'news_card') === k);
    return '<label class="bs-card"><input type="radio" name="jBrandStyle" value="' + esc(k) + '" ' + (checked ? 'checked' : '') + '><div><b>' + esc(k.replace('_',' ').toUpperCase()) + '</b><small>' + esc(styleMeta[k] || e[1]) + '</small></div></label>';
  }).join('') + '<label class="bs-card"><input type="radio" name="jBrandStyle" value="none"><div><b>NO BRANDING</b><small>Post raw image without overlay</small></div></label>';

  var hourOpts = function(defVal, maxH) {
    var out = '';
    for (var h = (maxH === 24 ? 1 : 0); h <= maxH; h++) {
      var lbl = (h < 10 ? '0' + h : h) + ':00';
      out += '<option value="' + h + '" ' + (h === defVal ? 'selected' : '') + '>' + lbl + '</option>';
    }
    return out;
  };

  var sourceBlock = '';
  if (kind === 'news') {
    sourceBlock = '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px"><label class="fl" style="margin:0">News Categories (auto-rotates)</label><div style="display:flex;gap:8px;font-size:12px"><a href="javascript:toggleAllCats(true)" class="lnk">All</a> · <a href="javascript:toggleAllCats(false)" class="lnk">Clear</a></div></div>'
      + '<div class="cat-chips">' + catChips + '</div>'
      + '<label class="fl">Custom Search Keywords (optional)</label>'
      + '<div style="display:flex;gap:8px"><input type="text" id="jQuery" placeholder="e.g. Champions League, OpenAI, Crypto..."><button type="button" class="btn ghost" onclick="previewAutoNewsPage()">Preview News</button></div>'
      + '<div id="autoNewsPrevBox" class="news-grid"></div>'
      + '<div style="margin-top:10px">'
      + swToggle('jUseAi', 'Rewrite with Gemini AI & create cover headline', 'Turns raw headlines into engaging posts + sharp image text', true)
      + swToggle('jIncLink', 'Include source article link', 'Appends the original article URL at the bottom', true)
      + '</div>';
  } else if (kind === 'rss') {
    sourceBlock = '<label class="fl">Website RSS / Atom Feed URL</label>'
      + '<div style="display:flex;gap:8px"><input type="url" id="jRssUrl" placeholder="https://yourblog.com/feed"><button type="button" class="btn ghost" onclick="testAutoRssPage()">Test Feed</button></div>'
      + '<div id="autoRssPrevBox" class="mu" style="font-size:12.5px;margin-top:8px"></div>'
      + '<div style="margin-top:10px">'
      + swToggle('jUseAi', 'Rewrite summary with Gemini AI', 'Creates a fresh social caption for every new article', true)
      + '</div>';
  } else {
    sourceBlock = '<label class="fl">What should Gemini write about?</label>'
      + '<textarea id="jTopic" rows="4" placeholder="Describe your niche, audience, and style (e.g. Daily practical tips on AI productivity and coding for creators)..."></textarea>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button type="button" class="btn sm ghost" onclick="previewAutoAiPage()">Preview Sample Post</button></div>'
      + '<div id="autoAiPrevBox" class="mu" style="font-size:12.5px;margin-top:8px"></div>';
  }

  return '<a class="back-link" onclick="goPage(\\'auto\\')">&larr; Back to Auto post</a>'
    + '<div class="top-bar"><div class="page-head">' + navSvg(ico) + '<div><h1>' + title + '</h1><div class="mu" style="max-width:680px;margin-top:3px">' + sub + '</div></div></div></div>'
    + '<div class="grid-2">'
    + '<div style="display:flex;flex-direction:column;gap:18px">'
    + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Content &amp; Source</h3><span class="sub">What gets posted</span></div>'
    + '<div class="row-2"><div><label class="fl" style="margin-top:0">Automation Name</label><input type="text" id="jName" value="' + (kind==='news'?'24/7 Multi-Category News':(kind==='rss'?'Website RSS Feed':'AI Daily Creator')) + '"></div><div><label class="fl" style="margin-top:0">Post Language</label><input type="text" id="jLang" value="English"></div></div>'
    + sourceBlock
    + '<label class="fl">Caption Length</label><div class="seg-group">'
    + '<label class="seg-opt"><input type="radio" name="jLen" value="30 to 60">Short (30–60w)</label>'
    + '<label class="seg-opt"><input type="radio" name="jLen" value="60 to 110" checked>Medium (60–110w)</label>'
    + '<label class="seg-opt"><input type="radio" name="jLen" value="120 to 180">Long (120–180w)</label>'
    + '</div>'
    + '<div class="row-2" style="margin-top:4px"><div><label class="fl">Text Before Link</label><input type="text" id="jPre" value="Read more:"></div><div><label class="fl">Extra Link (optional)</label><input type="url" id="jExtraLink" placeholder="https://..."></div></div>'
    + '</div>'
    + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">02</span><h3>Image &amp; Auto-Branding Studio</h3><span class="sub">Applied automatically</span></div>'
    + '<label class="fl" style="margin-top:0">Image Branding Layout</label>'
    + '<div class="brand-style-grid">' + brandCards + '</div>'
    + '<div style="margin-top:10px">'
    + swToggle('jPic', 'Include photo on every post', 'Uses news/RSS photo or generates a matching AI photo', true)
    + swToggle('jTags', 'Include 2–3 relevant hashtags', 'Automatically appended by Gemini AI', true)
    + '</div></div></div>'
    + '<div style="display:flex;flex-direction:column;gap:18px">'
    + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">03</span><h3>Target Accounts</h3><span class="sub">Post destinations</span></div>'
    + accCheckboxesHtml('jacc')
    + '</div>'
    + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">04</span><h3>24/7 Schedule &amp; Cadence</h3><span class="sub">' + esc(APP.tz) + '</span></div>'
    + '<div class="row-2">'
    + '<div><label class="fl" style="margin-top:0">Max Posts / Day</label><select id="jPerDay" onchange="updSchedSummary()">' + [1,2,3,4,5,6,8,10].map(function(n){ return '<option value="'+n+'" '+(n===4?'selected':'')+'>'+n+' post'+(n>1?'s':'')+'/day</option>'; }).join('') + '</select></div>'
    + '<div><label class="fl" style="margin-top:0">Minimum Gap</label><select id="jGap" onchange="updSchedSummary()">' + [1,2,3,4,6,8,12].map(function(n){ return '<option value="'+n+'" '+(n===3?'selected':'')+'>Every '+n+' hour'+(n>1?'s':'')+'</option>'; }).join('') + '</select></div>'
    + '<div><label class="fl">Active From</label><select id="jFrom" onchange="updSchedSummary()">' + hourOpts(7, 23) + '</select></div>'
    + '<div><label class="fl">Active Until</label><select id="jTo" onchange="updSchedSummary()">' + hourOpts(23, 24) + '</select></div>'
    + '</div>'
    + '<div class="sched-summary" id="schedSummaryPill">&#9889; Posts up to 4 times/day, every 3h between 07:00 and 23:00</div>'
    + '<button class="btn lg block" style="margin-top:16px" onclick="createJob(\\'' + kind + '\\')">&#9889; Start 24/7 Auto Post</button>'
    + '</div></div></div>';
}

function toggleAllCats(on) {
  document.querySelectorAll('input[name="jCats[]"]').forEach(function(el){ el.checked = on; });
}

function updSchedSummary() {
  var el = document.getElementById('schedSummaryPill');
  if (!el) return;
  var pd = document.getElementById('jPerDay').value;
  var gp = document.getElementById('jGap').value;
  var fr = String(document.getElementById('jFrom').value).padStart(2, '0') + ':00';
  var to = String(document.getElementById('jTo').value).padStart(2, '0') + ':00';
  el.innerHTML = '&#9889; Posts up to ' + pd + ' times/day, every ' + gp + 'h between ' + fr + ' and ' + to;
}

async function previewAutoNewsPage() {
  var cats = Array.from(document.querySelectorAll('input[name="jCats[]"]:checked')).map(function(x){ return x.value; });
  var cat = cats[0] || 'world', q = document.getElementById('jQuery').value.trim(), box = document.getElementById('autoNewsPrevBox');
  box.innerHTML = '<div class="mu" style="padding:8px">Searching live news...</div>';
  var r = await apiCall('search_news', { cat: cat, q: q });
  if (!r.ok || !r.items || !r.items.length) { box.innerHTML = '<div class="mu">No news found right now.</div>'; return; }
  box.innerHTML = r.items.slice(0, 4).map(function(it){
    return '<div class="news-item">' + (it.img ? '<img src="' + esc(it.img) + '" onerror="this.style.display=\\'none\\'">' : '') + '<div class="news-item-b"><span class="st-pill st-ok" style="align-self:flex-start">' + esc(it.category || cat) + '</span><h4>' + esc(it.title) + '</h4></div></div>';
  }).join('');
}

async function testAutoRssPage() {
  var url = document.getElementById('jRssUrl').value.trim(), box = document.getElementById('autoRssPrevBox');
  if (!url) return;
  box.textContent = 'Checking feed...';
  var r = await apiCall('test_rss', { url: url });
  box.innerHTML = r.ok ? ('<b>Found ' + r.items.length + ' articles:</b> ' + r.items.map(function(i){ return esc(i.title); }).join(' · ')) : '<span style="color:#b91c1c">Could not parse RSS feed.</span>';
}

async function previewAutoAiPage() {
  var topic = document.getElementById('jTopic').value.trim(), lang = document.getElementById('jLang').value.trim() || 'English', box = document.getElementById('autoAiPrevBox');
  if (!topic) { box.textContent = 'Enter a topic above first.'; return; }
  box.textContent = 'Generating sample with Gemini...';
  var r = await apiCall('gen_preview', { topic: topic, lang: lang, withImg: false, tags: document.getElementById('jTags').checked });
  box.innerHTML = r.ok ? ('<div style="background:#faf6ec;padding:12px;border-radius:10px;border:1px solid var(--border)"><b>Sample (' + esc(r.model) + '):</b><br>' + esc(r.caption).replace(/\\n/g, '<br>') + '</div>') : ('<span style="color:#b91c1c">' + esc(r.err) + '</span>');
}

function renderPage() {
  var root = document.getElementById('pageRoot');
  var accs = APP.accounts || {}, jobs = APP.jobs || {}, posts = Object.values(APP.posts || {}), postEntries = Object.entries(APP.posts || {}), queue = APP.queue || {}, keys = APP.gemini || {}, notifs = APP.notifications || {}, brand = APP.branding || {};
  if (window.renderStudioPage && window.renderStudioPage(CUR_PAGE)) return;

  var d30 = Math.floor(Date.now() / 1000) - 2592000;
  var sent = posts.filter(function(p){ return p.ok && p.ts > d30; }).length;
  var fail = posts.filter(function(p){ return !p.ok && p.ts > d30; }).length;
  var wait = Object.values(queue).filter(function(q){ return (q.status || 'waiting') === 'waiting'; }).length;
  var activeJobs = Object.values(jobs).filter(function(j){ return j.active; }).length;

  if (CUR_PAGE === 'home') {
    var dn = APP.name || APP.email.split('@')[0] || 'User';
    var badAcc = Object.values(accs).find(function(a){ return a.lastOk === false; });
    var latestFail = postEntries.slice().reverse().find(function(p){ return !p[1].ok; });
    var alertBanner = '';
    if (badAcc) {
      alertBanner = '<div class="health-banner"><div><i class="fas fa-exclamation-circle"></i> <b>' + esc(badAcc.name) + '</b> has a problem: ' + esc(badAcc.lastErr || 'Account needs attention') + '. <a href="javascript:goPage(\\'accounts\\')" class="lnk" style="color:#991b1b;text-decoration:underline">Open accounts</a></div></div>';
    } else if (latestFail) {
      alertBanner = '<div class="health-banner"><div><i class="fas fa-exclamation-circle"></i> <b>' + esc(latestFail[1].acc || 'Account') + '</b> failed a recent post: ' + esc(latestFail[1].err || 'Check credentials') + '. <a href="javascript:goPage(\\'accounts\\')" class="lnk" style="color:#991b1b;text-decoration:underline">Open accounts</a></div></div>';
    }

    var studiosHtml = (window.STUDIO_CARDS || []).map(function(c){
      return '<div class="studio-card" onclick="openStudioCard(\\'' + esc(c.id) + '\\')">'
        + (c.badge ? '<span class="st-badge ' + (c.badge === 'GROW' ? 'grow' : 'new') + '">' + c.badge + '</span>' : '')
        + navSvg(c.ico)
        + '<div><h3>' + esc(c.title) + '</h3><p>' + esc(c.desc) + '</p></div></div>';
    }).join('');

    var commList = Object.entries(APP.community || {}).sort(function(a,b){ return (b[1].ts||0)-(a[1].ts||0); }).slice(0, 3);
    var commHtml = commList.length ? '<div class="grid-3">' + commList.map(function(pair){
      var p = pair[1], repCnt = Object.keys(p.replies || {}).length;
      return '<div class="comm-mini-card" onclick="goPage(\\'community\\')">'
        + '<div style="display:flex;align-items:center;gap:8px"><span class="avatar" style="width:26px;height:26px;font-size:11px">' + esc((p.author||'U')[0].toUpperCase()) + '</span><div><b style="font-size:12.5px">' + esc(p.author||'Creator') + '</b><div class="mu" style="font-size:11px">' + (window.timeAgo ? window.timeAgo(p.ts) : '') + '</div></div></div>'
        + '<div style="font-weight:700;font-size:13.5px">' + esc((p.title||p.body||'').slice(0,60)) + '</div>'
        + '<div class="mu" style="font-size:11.5px;margin-top:auto;display:flex;justify-content:space-between"><span>&#128172; ' + repCnt + ' &nbsp; &#10084; ' + (p.likes||0) + '</span><span class="lnk">Read &rarr;</span></div></div>';
    }).join('') + '</div>' : '<p class="mu" style="margin:0;font-size:13px">No community discussions yet — start the first thread!</p>';

    var platHtml = Object.entries(PLATFORMS).map(function(e) {
      var t = e[0], info = e[1];
      var matching = Object.values(accs).filter(function(a){ return a.type === t; });
      var cnt = matching.length;
      var hasErr = matching.some(function(a){ return a.lastOk === false; });
      var pillCls = hasErr ? ' st-err' : (cnt ? ' ok' : '');
      var pillTxt = hasErr ? '&#9679; Fix needed' : (cnt ? '&#9679; ' + cnt + ' added' : 'Not added');
      return '<div class="card plat-card" style="--pc:' + info.color + '"><span class="plat-pill' + pillCls + '">' + pillTxt + '</span><div class="plat-top">' + platformSvg(t, 44) + '<div><h3>' + esc(info.title) + '</h3><p>' + esc(info.desc) + '</p></div></div><div class="plat-foot"><button class="btn sm" onclick="goPage(\\'accounts\\');setTimeout(function(){openAccForm(\\'' + t + '\\');},30)">' + (cnt ? 'Open &rarr;' : 'Add &rarr;') + '</button></div></div>';
    }).join('');

    var qItems = Object.entries(queue).filter(function(q){ return (q[1].status||'waiting')==='waiting'; }).slice(0, 3);
    var comingHtml = qItems.length ? qItems.map(function(q){
      return '<div class="card" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div><b>' + new Date((q[1].runAt||0)*1000).toLocaleString() + '</b><div class="mu" style="font-size:12.5px">' + esc((q[1].text||'').slice(0,95)) + '</div></div><button class="btn sm ghost" onclick="delItem(\\'queue\\',\\'' + esc(q[0]) + '\\')">Cancel</button></div>';
    }).join('') : '<div class="card" style="padding:14px 18px;font-size:13.5px">Nothing waiting. <a href="javascript:goPage(\\'new\\')" class="lnk" style="text-decoration:underline">Plan a post</a></div>';

    var revPosts = postEntries.slice().reverse().slice(0, 6);
    var latestHtml = revPosts.length ? revPosts.map(function(pair){
      var pid = pair[0], x = pair[1];
      return '<div class="latest-post-card">'
        + '<div class="lp-acc-pill">' + esc(x.acc || 'Account') + '</div>'
        + '<div style="display:flex;align-items:center;gap:12px">'
        + accAvatar(x, 38)
        + '<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc((x.text||'').split('\\n')[0].slice(0,90) || '(Photo/Media post)') + '</div>'
        + (!x.ok && x.err ? '<div style="font-size:11.5px;color:#b91c1c;margin-top:2px">' + esc(x.err.slice(0,110)) + '</div>' : '')
        + '</div>'
        + '<div style="display:flex;gap:6px;flex-shrink:0">'
        + (!x.ok ? '<button class="btn sm" onclick="retryPost(\\'' + esc(pid) + '\\',this)">Retry</button>' : '')
        + '<button class="btn sm ghost" title="Edit / Reuse in Composer" onclick="reusePostById(\\'' + esc(pid) + '\\')"><i class="fas fa-pen"></i></button>'
        + '</div></div>'
        + '<div style="margin-top:8px"><span class="st-pill ' + (x.ok ? 'st-ok' : 'st-err') + '">' + (x.ok ? 'Sent ' : 'Failed ') + (window.timeAgo ? window.timeAgo(x.ts) : '') + '</span></div></div>';
    }).join('') : '<div class="card empty-box"><p class="mu" style="margin:0">No posts published yet.</p></div>';

    var curGeo = (window.STUDIO_STATE_REF && window.STUDIO_STATE_REF.trendingGeo) || 'BD';
    root.innerHTML = '<div class="top-bar"><div><h1>Hi ' + esc(dn) + '</h1><div class="mu">Here is how your posts are doing.</div></div><button class="btn" onclick="goPage(\\'new\\')">+ New post</button></div>'
      + alertBanner
      + '<div class="grid-4">'
      + '<div class="card stat-card"><div class="stat-ico">&#128279;</div><div><div class="stat-num">' + Object.keys(accs).length + '</div><div class="stat-lbl">Accounts added</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico">&#9201;</div><div><div class="stat-num">' + wait + '</div><div class="stat-lbl">Posts waiting (' + activeJobs + ' auto)</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico">&#9992;</div><div><div class="stat-num">' + sent + '</div><div class="stat-lbl">Sent, last 30 days</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico">&#9888;</div><div><div class="stat-num">' + fail + '</div><div class="stat-lbl">Failed, last 30 days</div></div></div>'
      + '</div>'
      + '<div class="studio-grid">' + studiosHtml + '</div>'
      + '<div class="card" style="margin-bottom:20px"><div class="sec-head" style="margin-top:0"><div><h2 style="margin:0">From the community</h2><div class="mu" style="font-size:12.5px">What other creators are talking about</div></div><button class="btn sm ghost" onclick="goPage(\\'community\\')">Open community &rarr;</button></div>' + commHtml + '</div>'
      + '<div class="sec-head"><h2>Your social accounts</h2><a href="javascript:goPage(\\'accounts\\')" class="lnk" style="font-size:13.5px;text-decoration:none">See all &rarr;</a></div>'
      + '<div class="grid-3">' + platHtml + '</div>'
      + '<div class="card" style="margin:8px 0 20px"><div class="sec-head" style="margin-top:0"><div style="display:flex;align-items:center;gap:10px">' + navSvg('trending') + '<div><h2 style="margin:0">Trending now</h2><div class="mu" style="font-size:12px">What people search today — click any topic to write a post</div></div></div><div style="display:flex;align-items:center;gap:8px"><select id="homeTrGeo" style="width:auto;padding:5px 10px;font-size:12px" onchange="loadTrendingData(this.value,\\'homeTrendingBox\\')">'
      + [['BD','BD'],['US','US'],['IN','IN'],['GB','GB'],['PK','PK']].map(function(g){ return '<option value="' + g[0] + '" ' + (curGeo===g[0]?'selected':'') + '>' + g[1] + '</option>'; }).join('')
      + '</select><a href="javascript:goPage(\\'trending\\')" class="lnk" style="font-size:13px;text-decoration:none">See all &rarr;</a></div></div><div id="homeTrendingBox"></div></div>'
      + '<div class="sec-head"><h2>Coming up</h2><a href="javascript:goPage(\\'posts\\')" class="lnk" style="font-size:13.5px;text-decoration:none">All posts &rarr;</a></div>'
      + '<div style="margin-bottom:20px">' + comingHtml + '</div>'
      + '<div class="sec-head"><h2>Latest posts</h2><a href="javascript:goPage(\\'posts\\')" class="lnk" style="font-size:13.5px;text-decoration:none">All posts &rarr;</a></div>'
      + latestHtml;

    if (window.STUDIO_STATE_REF && window.STUDIO_STATE_REF.trendingItems && window.STUDIO_STATE_REF.trendingItems.length) {
      window.renderHomeTrendingBox();
    } else if (window.loadTrendingData) {
      window.loadTrendingData(curGeo, 'homeTrendingBox');
    }
    return;
  }

  if (CUR_PAGE === 'new') {
    var dt1h = fmtLocalDT(Date.now() + 3600000);
    var catOpts = Object.entries(APP.categories).map(function(e){ return '<option value="' + esc(e[0]) + '">' + esc(e[1].label) + '</option>'; }).join('');
    root.innerHTML = '<div class="top-bar"><div><h1>New post</h1><div class="mu">Design in the Image Editor, import live news, or bulk-schedule up to 10 posts.</div></div>'
      + '<div class="mode-tabs"><button class="mode-tab on" id="tabSingle" onclick="switchNewTab(\\'single\\')">Single Post</button><button class="mode-tab" id="tabBulk" onclick="switchNewTab(\\'bulk\\')">Bulk Schedule (up to 10)</button></div></div>'
      + '<div id="singleWrap"><div class="grid-2">'
      + '<div style="display:flex;flex-direction:column;gap:18px">'
      + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Post Caption &amp; AI Draft</h3><span class="sub" id="cc">0 chars</span></div>'
      + '<textarea id="postTxt" rows="5" placeholder="Write your engaging post text..." oninput="document.getElementById(\\'cc\\').textContent=this.value.length+\\' chars\\'"></textarea>'
      + '<div style="background:#faf6ec;border:1px solid var(--border);border-radius:14px;padding:14px;margin-top:12px"><b style="font-size:11.5px;color:var(--muted);letter-spacing:.4px">AI WRITING ASSISTANT</b><div class="row-2" style="margin-top:8px"><input type="text" id="aiTopic" placeholder="Topic (e.g. Morning mindset)"><input type="text" id="aiLang" value="English" placeholder="Language"></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><label class="ck" style="margin:0"><input type="checkbox" id="aiWithImg" checked> Also generate AI image</label><button class="btn sm" onclick="genSingleAi()">&#10024; Generate with AI</button></div><div id="aiStat" class="mu" style="font-size:12px;margin-top:6px"></div></div></div>'
      + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">02</span><h3>Photo &amp; Image Editor</h3><button class="btn sm dark" style="margin-left:auto" onclick="openEditorForSingle()">&#127912; Open Image Editor</button></div>'
      + '<div class="row-2"><div><label class="fl" style="margin-top:0">Upload Photo</label><input type="file" id="singleFile" accept="image/*" onchange="uploadSingleFile(this)"></div><div><label class="fl" style="margin-top:0">Or Picture URL</label><input type="url" id="singleImgUrl" value="' + esc(SINGLE_IMG_URL) + '" placeholder="https://..." oninput="SINGLE_IMG_URL=this.value;updateSinglePreview()"></div></div>'
      + '<div id="singlePrevBox" style="display:' + (SINGLE_IMG_URL ? 'block' : 'none') + ';margin-top:12px"><img id="singlePrevImg" src="' + esc(SINGLE_IMG_URL) + '" style="max-width:100%;max-height:220px;border-radius:12px;border:1px solid var(--border);display:block"><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" onclick="openEditorForSingle()">&#9998; Edit in Image Editor</button><button class="btn sm ghost" onclick="SINGLE_IMG_URL=\\'\\';document.getElementById(\\'singleImgUrl\\').value=\\'\\';updateSinglePreview()">Remove</button></div></div>'
      + '<div style="margin-top:10px">' + swToggle('singleBrandCk', 'Apply Branding bar on publish', 'Adds your account header & CTA footer bar automatically', Boolean(brand.onManual)) + '</div></div></div>'
      + '<div style="display:flex;flex-direction:column;gap:18px">'
      + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">03</span><h3>Publish &amp; Schedule</h3><span class="sub">' + esc(APP.tz) + '</span></div>'
      + '<label class="fl" style="margin-top:0">Post to Accounts</label>' + accCheckboxesHtml('sacc')
      + '<label class="fl">When to Publish</label><select id="singleWhen" onchange="document.getElementById(\\'schedBox\\').style.display=this.value===\\'later\\'?\\'block\\':\\'none\\'"><option value="now">Post immediately</option><option value="later">Schedule for later (24/7 Cloud)</option></select>'
      + '<div id="schedBox" style="display:none;margin-top:8px"><label class="fl">Schedule Date &amp; Time</label><input type="datetime-local" id="singleSchedAt" value="' + dt1h + '"></div>'
      + '<button class="btn lg block" style="margin-top:16px" onclick="submitSinglePost()">&#128640; Publish / Schedule Post</button></div>'
      + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">04</span><h3>Import Live News</h3><span class="sub">Search &amp; edit</span></div>'
      + '<div style="display:flex;gap:6px"><select id="sNewsCat" style="flex:1">' + catOpts + '</select><input type="text" id="sNewsQ" placeholder="Keyword" style="flex:1"><button class="btn sm" onclick="searchNewsSingle()">Search</button></div><div id="sNewsRes" class="news-grid"></div></div></div></div></div>'
      + '<div id="bulkWrap" class="card" style="display:none"><div class="form-sec-head"><span class="form-sec-num">10</span><h3>Bulk Upload &amp; Schedule (Up to 10 Posts)</h3><div style="margin-left:auto;display:flex;gap:8px"><label class="btn sm" style="cursor:pointer">&#128247; Upload up to 10 Photos<input type="file" multiple accept="image/*" style="display:none" onchange="handleBulkFiles(this)"></label><button class="btn sm ghost" onclick="addBulkRow()">+ Add Empty Post</button></div></div>'
      + '<label class="fl">Post all scheduled posts to</label>' + accCheckboxesHtml('bacc')
      + '<div style="background:#faf6ec;border:1px solid var(--border);border-radius:14px;padding:14px;margin:14px 0"><b style="font-size:12px;color:var(--muted)">AUTO-STAGGER SCHEDULE &amp; AI CAPTION TOOLS</b><div class="grid-4" style="margin:8px 0 0;gap:10px"><div><label class="fl" style="margin-top:0">Start date & time</label><input type="datetime-local" id="bulkStartAt" value="' + dt1h + '"></div><div><label class="fl" style="margin-top:0">Gap</label><select id="bulkGapHrs"><option value="1">1 hr</option><option value="2">2 hrs</option><option value="4" selected>4 hrs</option><option value="8">8 hrs</option><option value="24">24 hrs</option></select></div><div><label class="fl" style="margin-top:0">AI Topic</label><input type="text" id="bulkAiTheme" placeholder="e.g. Tech & Productivity"></div><div style="display:flex;align-items:flex-end;gap:6px"><button class="btn sm" onclick="applyBulkStagger()">Auto-Set Times</button><button class="btn sm dark" onclick="bulkAiFill()">AI Fill</button></div></div><div id="bulkStatus" class="mu" style="font-size:12px;margin-top:6px"></div></div>'
      + '<div id="bulkRows"></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span class="mu" id="bulkCountLbl">0 of 10 posts</span><button class="btn lg" onclick="submitBulk()">&#128197; Schedule All Posts (24/7)</button></div></div>';
    renderBulkRows();
    return;
  }

  if (CUR_PAGE === 'auto') {
    if (AUTO_KIND === 'news' || AUTO_KIND === 'ai' || AUTO_KIND === 'rss') {
      root.innerHTML = renderAutoDedicatedPage(AUTO_KIND);
      return;
    }

    var jHtml = Object.entries(jobs).length ? Object.entries(jobs).map(function(pair) {
      var jid = pair[0], j = pair[1];
      return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><div><b>' + esc(j.name || 'Auto post') + '</b> <span class="st-pill st-wait">' + esc((j.kind || 'ai').toUpperCase()) + '</span> <span class="st-pill ' + (j.active ? 'st-ok' : 'st-wait') + '">' + (j.active ? '24/7 Active' : 'Paused') + '</span><div class="mu" style="font-size:12.5px;margin-top:4px">' + (j.perDay || 3) + '/day · every ' + (j.gap || 4) + 'h · ' + String(j.from ?? 8).padStart(2, '0') + ':00–' + String(j.to ?? 22).padStart(2, '0') + ':00' + (j.brandStyle && j.brandStyle !== 'none' ? ' · Style: ' + esc(j.brandStyle) : '') + '</div></div><div style="display:flex;gap:8px"><button class="btn sm" onclick="jobAction(\\'run_job_now\\',\\'' + esc(jid) + '\\')">Run now</button><button class="btn sm ghost" onclick="jobToggle(\\'' + esc(jid) + '\\',' + (!j.active) + ')">' + (j.active ? 'Pause' : 'Resume') + '</button><button class="btn sm ghost" onclick="delItem(\\'jobs\\',\\'' + esc(jid) + '\\')">Remove</button></div></div>';
    }).join('') : '<div class="card empty-box"><div class="empty-ico">&#9889;</div><h3 style="margin:0 0 6px">No auto posts yet</h3><p class="mu" style="margin:0">Click one of the 3 automation modes above to set up your first 24/7 pipeline.</p></div>';

    root.innerHTML = '<div class="top-bar"><div><h1>Auto post</h1><div class="mu">Choose an automation mode to open its configuration studio.</div></div></div>'
      + '<div class="grid-3" style="margin-bottom:26px">'
      + '<div class="card mode-card" onclick="openAutoPage(\\'news\\')"><div>' + navSvg('news') + '</div><h2 style="margin:4px 0 0;font-size:19px">Current News + Branding</h2><p class="mu" style="margin:0;line-height:1.5">Searches Sports, World, Health, Education, Business, AI &amp; Coding with images, edits with your branding card, and posts 24/7.</p><div class="mode-cta"><span>Configure News Auto-Poster</span><span>&rarr;</span></div></div>'
      + '<div class="card mode-card" onclick="openAutoPage(\\'ai\\')"><div>' + navSvg('auto') + '</div><h2 style="margin:4px 0 0;font-size:19px">AI writes for me</h2><p class="mu" style="margin:0;line-height:1.5">Gemini writes fresh posts on your topic around the clock with matching AI photos and automatic branding.</p><div class="mode-cta"><span>Configure AI Auto-Poster</span><span>&rarr;</span></div></div>'
      + '<div class="card mode-card" onclick="openAutoPage(\\'rss\\')"><div>' + navSvg('website') + '</div><h2 style="margin:4px 0 0;font-size:19px">Share from my website</h2><p class="mu" style="margin:0;line-height:1.5">Monitors your WordPress, Blogger, or custom RSS/Atom feed and automatically shares new articles with branding.</p><div class="mode-cta"><span>Configure Website RSS</span><span>&rarr;</span></div></div>'
      + '</div>'
      + '<div class="sec-head"><h2>Your 24/7 auto posts</h2></div>' + jHtml;
    return;
  }

  if (CUR_PAGE === 'website') {
    var rss = Object.entries(jobs).filter(function(p){ return p[1].kind === 'rss'; });
    root.innerHTML = '<div class="top-bar"><div><h1>My website</h1><div class="mu">Share new articles from WordPress, Blogger, or RSS.</div></div><button class="btn" onclick="openAutoPage(\\'rss\\')">+ Add website feed</button></div>'
      + (rss.length ? rss.map(function(p){ return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><b>' + esc(p[1].name) + '</b><div class="mu" style="font-size:12.5px">' + esc(p[1].rssUrl) + '</div></div><div style="display:flex;gap:8px"><button class="btn sm" onclick="jobAction(\\'run_job_now\\',\\'' + esc(p[0]) + '\\')">Check now</button><button class="btn sm ghost" onclick="delItem(\\'jobs\\',\\'' + esc(p[0]) + '\\')">Remove</button></div></div>'; }).join('') : '<div class="card empty-box"><div class="empty-ico">' + navSvg('website') + '</div><h3 style="margin:0">No feeds added</h3><button class="btn" style="margin-top:12px" onclick="openAutoPage(\\'rss\\')">+ Add website feed</button></div>');
    return;
  }

  if (CUR_PAGE === 'gemini') {
    root.innerHTML = '<div class="top-bar"><div class="page-head">' + navSvg('gemini') + '<div><h1>Gemini</h1><div class="mu">Your own Gemini keys write posts, news summaries &amp; headlines.</div></div></div><span class="card" style="padding:8px 14px;border-radius:99px;font-size:13px;font-weight:700">' + Object.keys(keys).length + ' of 10 keys</span></div>'
      + '<div class="grid-2" style="margin-bottom:16px"><div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Add Your Keys</h3></div><textarea id="gemKeysIn" rows="4" placeholder="Paste one key per line from aistudio.google.com/apikey"></textarea><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" onclick="saveGemKeys()">+ Add keys</button>' + (Object.keys(keys).length ? '<button class="btn ghost" onclick="testGem()">Test saved keys</button>' : '') + '</div><div id="gemOut" class="mu" style="font-size:12.5px;margin-top:8px"></div></div><div class="card"><div class="form-sec-head"><span class="form-sec-num">02</span><h3>Security &amp; Auto-Discovery</h3></div><p class="mu" style="line-height:1.7;margin:0">Keys are verified with Google, encrypted with AES-256-CBC, and automatically discover available Flash models.</p></div></div>'
      + (Object.keys(keys).length ? '<div class="grid-3">' + Object.entries(keys).map(function(p){ return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px"><code>' + esc(p[1]) + '</code><button class="btn sm ghost" onclick="delItem(\\'gemini\\',\\'' + esc(p[0]) + '\\')">Remove</button></div>'; }).join('') + '</div>' : '<div class="card empty-box"><div class="empty-ico">&#128273;</div><h3 style="margin:0">No keys yet</h3></div>');
    return;
  }

  if (CUR_PAGE === 'branding') {
    var barCols = ['#ffd23f','#ffffff','#1f1a10','#ef4444','#2563eb','#16a34a','#ec4899','#f97316'];
    var txtCols = ['#1f1a10','#ffffff','#ffd23f','#2563eb'];
    root.innerHTML = '<div class="top-bar"><div class="page-head">' + navSvg('branding') + '<div><h1>Branding</h1><div class="mu">Overlay account name &amp; bottom bar automatically on 24/7 auto-posts.</div></div></div></div>'
      + '<div class="grid-2"><div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Branding Settings</h3></div>'
      + swToggle('brOnAuto', 'On every 24/7 auto post picture', 'Applies automatically to News, AI & RSS posts', Boolean(brand.onAuto))
      + swToggle('brOnMan', 'Default ON for manual posts', 'Pre-checks Branding when creating new posts', Boolean(brand.onManual))
      + swToggle('brShowTop', 'Show account name at top', 'Displays your page/account name in top bar', Boolean(brand.showTop), 'updBrandPrev()')
      + '<label class="fl">Default Auto-Branding Layout</label><select id="brStyle" onchange="updBrandPrev()">' + Object.entries(APP.brandStyles).map(function(p){ return '<option value="' + esc(p[0]) + '" ' + (brand.style === p[0] ? 'selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>'
      + '<label class="fl">Bottom bar text</label><input type="text" id="brBot" value="' + esc(brand.bottomText || '') + '" oninput="updBrandPrev()">'
      + '<label class="fl">Bar colour</label><div class="swatches" id="brSw">' + barCols.map(function(c){ return '<button type="button" class="sw' + (brand.barColor===c?' on':'') + '" style="background:' + c + ';color:' + (['#ffd23f','#ffffff'].indexOf(c)>=0?'#1f1a10':'#fff') + ';border-color:' + (c==='#ffffff'?'#ddd':'transparent') + '" onclick="pickBrBar(\\'' + c + '\\',this)">Aa</button>'; }).join('') + '</div>'
      + '<label class="fl">Text colour</label><div class="swatches" id="txSw">' + txtCols.map(function(c){ return '<button type="button" class="sw' + (brand.textColor===c?' on':'') + '" style="background:' + (c==='#ffffff'?'#1f1a10':'#f3ecdc') + ';color:' + c + '" onclick="pickBrTxt(\\'' + c + '\\',this)">Aa</button>'; }).join('') + '</div>'
      + '<input type="hidden" id="brBarVal" value="' + esc(brand.barColor || '#ffd23f') + '"><input type="hidden" id="brTxtVal" value="' + esc(brand.textColor || '#1f1a10') + '"></div>'
      + '<div style="display:flex;flex-direction:column;gap:14px"><div class="card"><b style="font-size:11.5px;color:var(--muted)">LIVE SERVER PREVIEW</b><img id="brPrevImg" style="width:100%;border-radius:12px;margin-top:10px;border:1px solid var(--border)"></div><button class="btn lg block" onclick="saveBranding()">&#10003; Save branding</button></div></div>';
    updBrandPrev();
    return;
  }

  if (CUR_PAGE === 'posts') {
    var rev = postEntries.slice().reverse(), qList = Object.entries(queue);
    root.innerHTML = '<div class="top-bar"><div><h1>Posts</h1><div class="mu">24/7 Queue (' + qList.length + ' waiting) &amp; Published History.</div></div></div>'
      + '<div class="card tbl-wrap" style="margin-bottom:16px"><h3 style="margin-top:0">Waiting 24/7 Queue (' + qList.length + ')</h3>'
      + (qList.length ? '<table><tr><th>Scheduled</th><th>Post</th><th>Action</th></tr>' + qList.map(function(p){ return '<tr><td>' + new Date((p[1].runAt||0)*1000).toLocaleString() + '</td><td>' + (p[1].img ? '<img src="' + esc(p[1].img) + '" style="width:40px;height:40px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:8px">' : '') + esc((p[1].text||'').slice(0,110)) + '</td><td><button class="btn sm ghost" onclick="delItem(\\'queue\\',\\'' + esc(p[0]) + '\\')">Cancel</button></td></tr>'; }).join('') + '</table>' : '<p class="mu">No scheduled posts waiting.</p>') + '</div>'
      + '<div class="card tbl-wrap"><h3 style="margin-top:0">Published History</h3>'
      + (rev.length ? '<table><tr><th>When</th><th>Account</th><th>Post</th><th>Status</th><th>Action</th></tr>' + rev.slice(0,50).map(function(pair){ var pid = pair[0], x = pair[1]; return '<tr><td>' + new Date((x.ts||0)*1000).toLocaleString() + '</td><td><div style="display:flex;align-items:center;gap:8px">' + accAvatar(x, 24) + '<span>' + esc(x.acc) + '</span></div></td><td>' + esc((x.text||'').slice(0,110)) + (!x.ok && x.err ? '<div style="color:#b91c1c;font-size:12px">Error: ' + esc(x.err) + '</div>' : '') + '</td><td><span class="st-pill ' + (x.ok ? 'st-ok' : 'st-err') + '">' + (x.ok ? 'Sent' : 'Failed') + '</span></td><td><div style="display:flex;gap:6px">' + (!x.ok ? '<button class="btn sm" onclick="retryPost(\\'' + esc(pid) + '\\',this)">Retry</button>' : '') + '<button class="btn sm ghost" onclick="reusePostById(\\'' + esc(pid) + '\\')">Reuse</button></div></td></tr>'; }).join('') + '</table>' : '<p class="mu">No posts yet.</p>') + '</div>';
    return;
  }

  if (CUR_PAGE === 'accounts') {
    root.innerHTML = '<div class="top-bar"><div><h1>Accounts</h1><div class="mu">Pick from all 11 supported social platforms to connect.</div></div></div>'
      + '<div class="grid-3">' + Object.entries(PLATFORMS).map(function(p){
        var t = p[0], info = p[1];
        var matching = Object.values(accs).filter(function(a){ return a.type === t; });
        var cnt = matching.length, hasErr = matching.some(function(a){ return a.lastOk === false; });
        return '<div class="card plat-card" style="--pc:' + info.color + '"><span class="plat-pill' + (hasErr ? ' st-err' : (cnt ? ' ok' : '')) + '">' + (hasErr ? '&#9679; Fix needed' : (cnt ? cnt + ' added' : 'Not added')) + '</span><div class="plat-top">' + platformSvg(t, 44) + '<div><h3>' + esc(info.title) + '</h3><p>' + esc(info.desc) + '</p></div></div><div class="plat-foot"><button class="btn sm" onclick="openAccForm(\\'' + t + '\\')">' + (cnt ? 'Open &rarr;' : 'Add &rarr;') + '</button></div></div>';
      }).join('') + '</div>'
      + '<div id="accFormBox"></div><div class="sec-head"><h2>Connected accounts</h2></div><div class="grid-3">'
      + Object.entries(accs).map(function(p){
        var aid = p[0], a = p[1];
        return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="display:flex;align-items:center;gap:10px">' + accAvatar(a, 36) + '<div><b>' + esc(a.name) + '</b><div class="mu" style="font-size:12px">' + esc((PLATFORMS[a.type]&&PLATFORMS[a.type].title)||a.type) + (a.lastOk === false ? ' <span class="st-pill st-err">Fix needed</span>' : '') + '</div></div></div><div style="display:flex;gap:6px"><button class="btn sm" onclick="testAcc(\\'' + esc(aid) + '\\',this)">Test</button><button class="btn sm ghost" onclick="delItem(\\'accounts\\',\\'' + esc(aid) + '\\')">Remove</button></div></div>'
          + (a.lastOk === false && a.lastErr ? '<div style="color:#b91c1c;font-size:12px;margin-top:6px">' + esc(a.lastErr) + '</div>' : '')
          + '<div id="ta_' + esc(aid) + '" class="mu" style="font-size:12px;margin-top:6px"></div></div>';
      }).join('') + '</div>';
    return;
  }

  if (CUR_PAGE === 'notifications') {
    var rNotifs = Object.entries(notifs).reverse();
    root.innerHTML = '<div class="top-bar"><div><h1>Notifications</h1><div class="mu">API alerts and error reports.</div></div>' + (rNotifs.length ? '<button class="btn sm ghost" onclick="clearNotifs()">Clear all</button>' : '') + '</div>'
      + (rNotifs.length ? rNotifs.map(function(p){ return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><b>' + esc(p[1].title) + '</b><div class="mu" style="font-size:13px">' + esc(p[1].msg) + '</div></div><button class="btn sm ghost" onclick="delItem(\\'notifications\\',\\'' + esc(p[0]) + '\\')">Dismiss</button></div>'; }).join('') : '<div class="card empty-box"><div class="empty-ico">&#128276;</div><h3 style="margin:0">No notifications</h3></div>');
    return;
  }

  if (CUR_PAGE === 'settings') {
    var tzs = ['Asia/Kathmandu','UTC','Asia/Kolkata','Asia/Karachi','Asia/Dhaka','Asia/Dubai','Europe/London','America/New_York','America/Los_Angeles'];
    root.innerHTML = '<div class="top-bar"><div><h1>Settings &amp; 24/7 </h1><div class="mu">Timezone, Image Editor AI keys, and 24/7 cron schedule.</div></div></div><div class="grid-2-eq"><div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Timezone &amp; Editor Keys</h3></div><label class="fl" style="margin-top:0">Timezone</label><select id="tzSel">' + tzs.map(function(t){ return '<option value="' + t + '" ' + (APP.tz===t?'selected':'') + '>' + t + '</option>'; }).join('') + '</select><button class="btn" style="margin-top:12px" onclick="saveSettings()">Save Timezone</button>'
      + '<label class="fl" style="margin-top:20px">Hugging Face Token (Optional)</label><input type="password" id="hfTokIn" value="' + esc(localStorage.getItem('jg_hf_token')||'') + '" placeholder="hf_..."><label class="fl">Remove.bg API Key (Optional)</label><input type="password" id="rbgKeyIn" value="' + esc(localStorage.getItem('jg_rbg_key')||'') + '" placeholder="Remove.bg key"><button class="btn sm ghost" style="margin-top:10px" onclick="localStorage.setItem(\\'jg_hf_token\\',document.getElementById(\\'hfTokIn\\').value.trim());localStorage.setItem(\\'jg_rbg_key\\',document.getElementById(\\'rbgKeyIn\\').value.trim());flash(\\'Editor AI keys saved.\\')">Save Editor Keys</button></div>'
      + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">02</span><h3>24/7 Background Cron</h3></div><p class="mu" style="font-size:13px">Point free <b>cron-job.org</b> (every 5 minutes) to:</p><code style="display:block;padding:10px;word-break:break-all;margin:8px 0">' + esc(location.origin + '/api/cron?secret=YOUR_CRON_SECRET') + '</code><button class="btn" onclick="runCronNow()">Run My 24/7 Schedule Now</button><div id="cronOut" class="mu" style="font-size:13px;margin-top:10px"></div></div></div>';
  }
}

function switchNewTab(tab) {
  document.getElementById('tabSingle').classList.toggle('on', tab === 'single');
  document.getElementById('tabBulk').classList.toggle('on', tab === 'bulk');
  document.getElementById('singleWrap').style.display = tab === 'single' ? 'block' : 'none';
  document.getElementById('bulkWrap').style.display = tab === 'bulk' ? 'block' : 'none';
}
function updateSinglePreview() {
  var box = document.getElementById('singlePrevBox'), img = document.getElementById('singlePrevImg');
  if (SINGLE_IMG_URL) { img.src = SINGLE_IMG_URL; box.style.display = 'block'; } else box.style.display = 'none';
}
function fileToCompressedDataUrl(file) {
  return new Promise(function(resolve, reject) {
    var rd = new FileReader();
    rd.onload = function() {
      var im = new Image();
      im.onload = function() {
        var c = document.createElement('canvas'), max = 1400, w = im.width, h = im.height;
        if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
        c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      im.onerror = reject; im.src = rd.result;
    };
    rd.onerror = reject; rd.readAsDataURL(file);
  });
}
async function uploadSingleFile(input) {
  if (!input.files || !input.files[0]) return;
  flash('Uploading photo...');
  var dataUrl = await fileToCompressedDataUrl(input.files[0]);
  var r = await apiCall('upload_media', { dataUrl: dataUrl });
  if (r.ok) { SINGLE_IMG_URL = r.url; document.getElementById('singleImgUrl').value = r.url; updateSinglePreview(); flash('Photo uploaded!'); }
  else flash(r.err || 'Upload failed', true);
}
async function genSingleAi() {
  var topic = document.getElementById('aiTopic').value.trim(), lang = document.getElementById('aiLang').value.trim() || 'English', withImg = document.getElementById('aiWithImg').checked, st = document.getElementById('aiStat');
  if (!topic) { st.textContent = 'Enter a topic first.'; return; }
  st.textContent = 'Generating...';
  var r = await apiCall('gen_preview', { topic: topic, lang: lang, withImg: withImg });
  if (!r.ok) { st.textContent = r.err || 'Failed'; return; }
  document.getElementById('postTxt').value = r.caption;
  document.getElementById('cc').textContent = r.caption.length + ' chars';
  if (r.image_url) { SINGLE_IMG_URL = r.image_url; document.getElementById('singleImgUrl').value = r.image_url; updateSinglePreview(); }
  st.textContent = 'Generated using ' + (r.model || 'Gemini') + '.';
}
async function submitSinglePost() {
  var accIds = Array.from(document.querySelectorAll('input[name="sacc[]"]:checked')).map(function(x){ return x.value; });
  var res = await apiCall('publish_post', {
    text: document.getElementById('postTxt').value, img: SINGLE_IMG_URL, accIds: accIds,
    when: document.getElementById('singleWhen').value, schedAt: document.getElementById('singleSchedAt') ? document.getElementById('singleSchedAt').value : '',
    brand: document.getElementById('singleBrandCk').checked, topic: document.getElementById('aiTopic').value,
    lang: document.getElementById('aiLang').value, pic: document.getElementById('aiWithImg').checked
  });
  flash(res.msg || res.err, !res.ok);
  if (res.ok) await refreshApp();
}
async function searchNewsSingle() {
  var cat = document.getElementById('sNewsCat').value, q = document.getElementById('sNewsQ').value.trim(), box = document.getElementById('sNewsRes');
  box.innerHTML = '<div class="mu">Searching live news...</div>';
  var r = await apiCall('search_news', { cat: cat, q: q });
  if (!r.ok || !r.items || !r.items.length) { box.innerHTML = '<div class="mu">No news found.</div>'; return; }
  LAST_NEWS = r.items;
  box.innerHTML = r.items.map(function(it, i) {
    return '<div class="news-item">' + (it.img ? '<img src="' + esc(it.img) + '" onerror="this.style.display=\\'none\\'">' : '')
      + '<div class="news-item-b"><span class="st-pill st-wait" style="align-self:flex-start">' + esc(it.category || cat) + '</span><h4>' + esc(it.title) + '</h4>'
      + '<div style="margin-top:auto;display:flex;gap:6px"><button class="btn sm" onclick="useNews(' + i + ',false)">Use</button><button class="btn sm dark" onclick="useNews(' + i + ',true)">Image Editor</button></div></div></div>';
  }).join('');
}
function useNews(i, openEd) {
  var it = LAST_NEWS[i]; if (!it) return;
  var txt = it.title + '\\n\\n' + (it.desc || '').slice(0, 220) + '\\n\\nRead more: ' + it.link;
  document.getElementById('postTxt').value = txt;
  document.getElementById('cc').textContent = txt.length + ' chars';
  if (it.img) { SINGLE_IMG_URL = it.img; document.getElementById('singleImgUrl').value = it.img; updateSinglePreview(); }
  if (openEd) openImageEditor({ mode: 'single' }, it.img || '', it.title, 'news');
}
function fmtLocalDT(ms) {
  var d = new Date(ms), p = function(n){ return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function renderBulkRows() {
  var wrap = document.getElementById('bulkRows'), lbl = document.getElementById('bulkCountLbl');
  if (!wrap) return;
  lbl.textContent = BULK_ROWS.length + ' of 10 posts';
  if (!BULK_ROWS.length) { wrap.innerHTML = '<div class="mu" style="padding:18px;text-align:center">Upload up to 10 photos or click "+ Add Empty Post".</div>'; return; }
  wrap.innerHTML = BULK_ROWS.map(function(r, i) {
    return '<div class="bulk-row"><div><div class="bulk-thumb">' + (r.img ? '<img src="' + esc(r.img) + '">' : '<span class="mu" style="font-size:11px">No photo</span>') + '</div>'
      + '<div style="display:flex;flex-direction:column;gap:5px;margin-top:6px"><button class="btn sm dark" onclick="openEditorForBulk(' + i + ')">&#127912; Image Editor</button>'
      + '<label class="btn sm ghost" style="cursor:pointer">Replace<input type="file" accept="image/*" style="display:none" onchange="replaceBulkImg(' + i + ',this)"></label></div></div>'
      + '<div><label class="fl" style="margin-top:0">Post #' + (i+1) + ' Caption</label><textarea rows="4" oninput="BULK_ROWS[' + i + '].text=this.value">' + esc(r.text) + '</textarea><label class="ck"><input type="checkbox" ' + (r.brand?'checked':'') + ' onchange="BULK_ROWS[' + i + '].brand=this.checked"> Apply Branding bar</label></div>'
      + '<div><label class="fl" style="margin-top:0">Schedule Time</label><input type="datetime-local" value="' + esc(r.schedAt) + '" onchange="BULK_ROWS[' + i + '].schedAt=this.value"><button class="btn sm ghost" style="margin-top:10px" onclick="BULK_ROWS.splice(' + i + ',1);renderBulkRows()">Remove</button></div></div>';
  }).join('');
}
function addBulkRow(img, text) {
  if (BULK_ROWS.length >= 10) { flash('Maximum 10 posts per batch.', true); return; }
  var st = document.getElementById('bulkStartAt') ? document.getElementById('bulkStartAt').value : '';
  var gap = parseInt((document.getElementById('bulkGapHrs') && document.getElementById('bulkGapHrs').value) || '4', 10);
  var base = st ? new Date(st).getTime() : Date.now() + 3600000;
  BULK_ROWS.push({ img: img || '', text: text || '', schedAt: fmtLocalDT(base + BULK_ROWS.length * gap * 3600000), brand: Boolean(APP.branding && APP.branding.onManual) });
  renderBulkRows();
}
async function handleBulkFiles(input) {
  var files = Array.from(input.files || []).slice(0, 10 - BULK_ROWS.length), st = document.getElementById('bulkStatus');
  for (var i = 0; i < files.length; i++) {
    st.textContent = 'Uploading ' + (i+1) + ' of ' + files.length + '...';
    var r = await apiCall('upload_media', { dataUrl: await fileToCompressedDataUrl(files[i]) });
    if (r.ok) addBulkRow(r.url, '');
  }
  st.textContent = 'Uploaded ' + files.length + ' photo(s).'; input.value = '';
}
async function replaceBulkImg(idx, input) {
  if (!input.files || !input.files[0]) return;
  var r = await apiCall('upload_media', { dataUrl: await fileToCompressedDataUrl(input.files[0]) });
  if (r.ok) { BULK_ROWS[idx].img = r.url; renderBulkRows(); }
}
function applyBulkStagger() {
  var st = document.getElementById('bulkStartAt').value, gap = parseInt(document.getElementById('bulkGapHrs').value || '4', 10);
  if (!st) return;
  var base = new Date(st).getTime();
  BULK_ROWS.forEach(function(r, i){ r.schedAt = fmtLocalDT(base + i * gap * 3600000); });
  renderBulkRows();
}
async function bulkAiFill() {
  var theme = document.getElementById('bulkAiTheme').value.trim() || 'Engaging creator post', st = document.getElementById('bulkStatus');
  for (var i = 0; i < BULK_ROWS.length; i++) {
    if (BULK_ROWS[i].text.trim()) continue;
    st.textContent = 'Generating AI caption ' + (i+1) + '...';
    var r = await apiCall('gen_preview', { topic: theme + ' (#' + (i+1) + ')', lang: 'English', withImg: false });
    if (r.ok) { BULK_ROWS[i].text = r.caption; renderBulkRows(); }
  }
  st.textContent = 'Done.';
}
async function submitBulk() {
  var accIds = Array.from(document.querySelectorAll('input[name="bacc[]"]:checked')).map(function(x){ return x.value; });
  var r = await apiCall('bulk_schedule', { accIds: accIds, items: BULK_ROWS });
  flash(r.msg || r.err, !r.ok);
  if (r.ok) { BULK_ROWS = []; await refreshApp(); }
}
async function createJob(kind) {
  var accounts = Array.from(document.querySelectorAll('input[name="jacc[]"]:checked')).map(function(x){ return x.value; });
  var cats = Array.from(document.querySelectorAll('input[name="jCats[]"]:checked')).map(function(x){ return x.value; });
  var lenEl = document.querySelector('input[name="jLen"]:checked');
  var bsEl = document.querySelector('input[name="jBrandStyle"]:checked');
  var job = {
    kind: kind, name: document.getElementById('jName').value.trim(), lang: document.getElementById('jLang').value.trim() || 'English',
    topic: document.getElementById('jTopic') ? document.getElementById('jTopic').value.trim() : '',
    query: document.getElementById('jQuery') ? document.getElementById('jQuery').value.trim() : '',
    rssUrl: document.getElementById('jRssUrl') ? document.getElementById('jRssUrl').value.trim() : '',
    cats: cats, useAi: Boolean(document.getElementById('jUseAi') && document.getElementById('jUseAi').checked),
    includeLink: Boolean(document.getElementById('jIncLink') && document.getElementById('jIncLink').checked),
    brandStyle: bsEl ? bsEl.value : 'news_card', len: lenEl ? lenEl.value : '60 to 110',
    pre: document.getElementById('jPre').value, link: document.getElementById('jExtraLink') ? document.getElementById('jExtraLink').value.trim() : '',
    pic: document.getElementById('jPic').checked, tags: document.getElementById('jTags').checked, accounts: accounts,
    perDay: parseInt(document.getElementById('jPerDay').value || '4', 10), gap: parseInt(document.getElementById('jGap').value || '3', 10),
    from: parseInt(document.getElementById('jFrom').value || '7', 10), to: parseInt(document.getElementById('jTo').value || '23', 10)
  };
  var r = await apiCall('create_job', { job: job });
  flash(r.msg || r.err, !r.ok);
  if (r.ok) { AUTO_KIND = ''; await refreshApp(); }
}
async function jobAction(action, id) { flash('Running...'); var r = await apiCall(action, { id: id }); flash(r.msg || r.err, !r.ok); await refreshApp(); }
async function jobToggle(id, on) { var r = await apiCall('toggle_job', { id: id, on: on }); flash(r.msg || r.err, !r.ok); await refreshApp(); }
async function delItem(col, id) {
  var ok = await jgConfirm('Are you sure you want to remove this item?', 'Remove Item');
  if (!ok) return;
  var r = await apiCall('delete_item', { col: col, id: id });
  flash(r.msg || r.err, !r.ok);
  await refreshApp();
}
async function saveGemKeys() { var r = await apiCall('save_keys', { keys: document.getElementById('gemKeysIn').value }); flash(r.msg || r.err, !r.ok); if (r.ok) await refreshApp(); }
async function testGem() { document.getElementById('gemOut').textContent = 'Testing...'; var r = await apiCall('test_gemini'); document.getElementById('gemOut').textContent = r.ok ? ('Success (' + r.model + '): ' + r.caption) : ('Error: ' + r.err); }
function pickBrBar(c, b) { document.getElementById('brBarVal').value = c; document.querySelectorAll('#brSw .sw').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); updBrandPrev(); }
function pickBrTxt(c, b) { document.getElementById('brTxtVal').value = c; document.querySelectorAll('#txSw .sw').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); updBrandPrev(); }
function updBrandPrev() {
  var im = document.getElementById('brPrevImg'); if (!im) return;
  im.src = '/api/media?preview=1&style=' + encodeURIComponent(document.getElementById('brStyle').value) + '&bar=' + encodeURIComponent(document.getElementById('brBarVal').value) + '&txt=' + encodeURIComponent(document.getElementById('brTxtVal').value) + '&showTop=' + (document.getElementById('brShowTop').checked ? 1 : 0) + '&top=' + encodeURIComponent(APP.name || 'JavaGoat') + '&bot=' + encodeURIComponent(document.getElementById('brBot').value) + '&_=' + Date.now();
}
async function saveBranding() {
  var r = await apiCall('save_branding', { branding: { onAuto: document.getElementById('brOnAuto').checked, onManual: document.getElementById('brOnMan').checked, showTop: document.getElementById('brShowTop').checked, style: document.getElementById('brStyle').value, bottomText: document.getElementById('brBot').value, barColor: document.getElementById('brBarVal').value, textColor: document.getElementById('brTxtVal').value } });
  flash(r.msg || r.err, !r.ok); if (r.ok) await refreshApp();
}
function openAccForm(type) {
  var info = PLATFORMS[type];
  document.getElementById('accFormBox').innerHTML = '<div class="card" style="margin:16px 0"><div class="page-head" style="margin-bottom:10px">' + platformSvg(type, 40) + '<h3 style="margin:0">Connect ' + esc(info.title) + '</h3></div><div class="steps">' + info.steps.map(function(s, idx){ return '<div class="step"><span class="step-num">' + (idx+1) + '</span><div>' + s + '</div></div>'; }).join('') + '</div><label class="fl">Display Name (optional)</label><input type="text" id="accNameIn" placeholder="Auto-filled if blank">' + info.fields.map(function(f){ return '<label class="fl">' + esc(f.l) + '</label><input type="' + (f.type||'text') + '" id="af_' + f.k + '" placeholder="' + esc(f.ph) + '">'; }).join('') + '<div id="accFormErr" style="color:#b91c1c;font-size:13px;margin-top:10px;display:none"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="accSaveBtn" onclick="saveAcc(\\'' + type + '\\',false)">&#10003; Verify &amp; Add ' + esc(info.title) + '</button><button class="btn ghost" id="accSaveForceBtn" style="display:none" onclick="saveAcc(\\'' + type + '\\',true)">Save Anyway</button></div></div>';
  document.getElementById('accFormBox').scrollIntoView({ behavior: 'smooth' });
}
async function saveAcc(type, saveAnyway) {
  var creds = {}; PLATFORMS[type].fields.forEach(function(f){ creds[f.k] = document.getElementById('af_' + f.k).value.trim(); });
  var errBox = document.getElementById('accFormErr');
  var btn = document.getElementById('accSaveBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Checking...'; }
  var r = await apiCall('add_account', { type: type, name: document.getElementById('accNameIn').value.trim(), creds: creds, saveAnyway: Boolean(saveAnyway) });
  if (btn) { btn.disabled = false; btn.innerHTML = '&#10003; Verify &amp; Add ' + esc(PLATFORMS[type].title); }
  if (!r.ok) {
    if (errBox) { errBox.style.display = 'block'; errBox.textContent = r.err || r.msg || 'Verification failed'; }
    var fb = document.getElementById('accSaveForceBtn');
    if (fb) fb.style.display = 'inline-flex';
    flash(r.msg || r.err, true);
    return;
  }
  flash(r.msg, false);
  await refreshApp();
}
async function testAcc(id, btn) { btn.disabled = true; var r = await apiCall('test_account', { id: id }); document.getElementById('ta_' + id).textContent = r.info; btn.disabled = false; }
async function clearNotifs() { var r = await apiCall('clear_notifs'); flash(r.msg); await refreshApp(); }
async function saveSettings() { var r = await apiCall('save_settings', { tz: document.getElementById('tzSel').value }); flash(r.msg); await refreshApp(); }
async function runCronNow() { document.getElementById('cronOut').textContent = 'Running...'; var r = await apiCall('run_cron_user'); document.getElementById('cronOut').textContent = r.msg; await refreshApp(); }

// ==================== JAVAGOAT IMAGE EDITOR ====================
var EDITOR_TARGET = null;
var state = { canvas:null, ctx:null, objects:[], selectedObj:null, zoom:0.5, isDragging:false, isResizing:false, isRotating:false, isEditingText:false, lastClickTime:0, dragStartMouseX:0, dragStartMouseY:0, dragStartObjX:0, dragStartObjY:0, resizeHandle:null, backgroundImage:null, backgroundColor:'#ffffff', transparentBackground:false, history:[], historyStep:-1 };

function measureTextObj(obj) {
  state.ctx.font = obj.fontSize + 'px ' + obj.fontFamily;
  var maxW = 0, lines = obj.text.split('\\n');
  lines.forEach(function(ln){ var w = state.ctx.measureText(ln).width; if (w > maxW) maxW = w; });
  obj.width = Math.max(20, maxW + 10);
  obj.height = Math.max(obj.fontSize * 1.2, lines.length * obj.fontSize * 1.2);
}

class CanvasObject {
  constructor(type, props) {
    this.id = Date.now() + Math.random(); this.type = type;
    this.x = props.x || 0; this.y = props.y || 0; this.width = props.width || 100; this.height = props.height || 100;
    this.rotation = props.rotation || 0; this.opacity = props.opacity !== undefined ? props.opacity : 1;
    this.shadowColor = props.shadowColor || 'transparent'; this.shadowBlur = props.shadowBlur || 0; this.shadowOffX = props.shadowOffX || 0; this.shadowOffY = props.shadowOffY || 0;
    this.data = props.data || {}; this.fill = props.fill || '#2563EB'; this.stroke = props.stroke || 'transparent'; this.borderRadius = props.borderRadius || 0;
    this.text = props.text || ''; this.color = props.color || '#1E293B'; this.fontSize = props.fontSize || 40; this.fontFamily = props.fontFamily || 'DM Sans';
    this.useGradient = props.useGradient || false; this.gradientColor1 = props.gradientColor1 || '#2563EB'; this.gradientColor2 = props.gradientColor2 || '#F59E0B';
    this.use3D = props.use3D || false; this.shadow3dDepth = props.shadow3dDepth || 5; this.shadow3dColor = props.shadow3dColor || '#0F172A';
  }
  draw(ctx) {
    ctx.save(); ctx.globalAlpha = this.opacity;
    if (this.shadowColor !== 'transparent') { ctx.shadowColor = this.shadowColor; ctx.shadowBlur = this.shadowBlur; ctx.shadowOffsetX = this.shadowOffX; ctx.shadowOffsetY = this.shadowOffY; }
    ctx.translate(this.x, this.y); ctx.rotate(this.rotation);
    if (this.type === 'shape') {
      ctx.fillStyle = this.fill; ctx.strokeStyle = this.stroke; ctx.lineWidth = 5; ctx.beginPath();
      if (this.data.shape === 'rectangle') this.roundRect(ctx, -this.width/2, -this.height/2, this.width, this.height, this.borderRadius);
      else if (this.data.shape === 'circle') ctx.arc(0, 0, this.width/2, 0, Math.PI*2);
      else if (this.data.shape === 'triangle') { ctx.moveTo(0,-this.height/2); ctx.lineTo(this.width/2,this.height/2); ctx.lineTo(-this.width/2,this.height/2); ctx.closePath(); }
      else if (this.data.shape === 'line') { ctx.lineWidth = Math.max(2, this.height/10); ctx.moveTo(-this.width/2,0); ctx.lineTo(this.width/2,0); ctx.strokeStyle = this.fill; ctx.stroke(); }
      else if (this.data.shape === 'star') this.drawStar(ctx, 0, 0, 5, this.width/2, this.width/4);
      else if (this.data.shape === 'heart') this.drawHeart(ctx, 0, 0, this.width/2);
      if (this.data.shape !== 'line') { ctx.fill(); if (this.stroke !== 'transparent') ctx.stroke(); }
    } else if (this.type === 'text') this.drawText(ctx);
    else if (this.type === 'image' && this.data.img) ctx.drawImage(this.data.img, -this.width/2, -this.height/2, this.width, this.height);
    ctx.restore();
  }
  roundRect(ctx, x, y, w, h, r) {
    if (!r) { ctx.rect(x, y, w, h); return; }
    r = Math.min(r, w/2, h/2);
    ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
  }
  drawText(ctx) {
    ctx.font = this.fontSize + 'px ' + this.fontFamily; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var lines = this.text.split('\\n'), lh = this.fontSize * 1.2, self = this;
    lines.forEach(function(line, i) {
      var y = (i - (lines.length-1)/2) * lh;
      if (self.use3D && self.shadow3dDepth > 0) { ctx.fillStyle = self.shadow3dColor; for (var j=0; j<self.shadow3dDepth; j++) ctx.fillText(line, j*0.5, y + j*0.5); }
      if (self.useGradient) { var g = ctx.createLinearGradient(-self.width/2,0,self.width/2,0); g.addColorStop(0,self.gradientColor1); g.addColorStop(1,self.gradientColor2); ctx.fillStyle = g; }
      else ctx.fillStyle = self.color;
      ctx.fillText(line, 0, y);
    });
  }
  drawStar(ctx, cx, cy, sp, oR, iR) {
    var rot = Math.PI/2*3, step = Math.PI/sp; ctx.beginPath(); ctx.moveTo(cx, cy-oR);
    for (var i=0; i<sp; i++) { ctx.lineTo(cx+Math.cos(rot)*oR, cy+Math.sin(rot)*oR); rot+=step; ctx.lineTo(cx+Math.cos(rot)*iR, cy+Math.sin(rot)*iR); rot+=step; }
    ctx.lineTo(cx, cy-oR); ctx.closePath();
  }
  drawHeart(ctx, x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y+s/4); ctx.quadraticCurveTo(x,y,x+s/4,y); ctx.quadraticCurveTo(x+s/2,y,x+s/2,y+s/4);
    ctx.quadraticCurveTo(x+s/2,y+s/2,x,y+s*3/4); ctx.quadraticCurveTo(x-s/2,y+s/2,x-s/2,y+s/4); ctx.quadraticCurveTo(x-s/2,y,x-s/4,y); ctx.quadraticCurveTo(x,y,x,y+s/4); ctx.closePath();
  }
  contains(mx, my) {
    var dx = mx - this.x, dy = my - this.y;
    var rx = dx * Math.cos(-this.rotation) - dy * Math.sin(-this.rotation);
    var ry = dx * Math.sin(-this.rotation) + dy * Math.cos(-this.rotation);
    return rx >= -this.width/2 && rx <= this.width/2 && ry >= -this.height/2 && ry <= this.height/2;
  }
}

function corsSafeSrc(url) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/api/media')) return url;
  try { if (new URL(url, location.href).origin === location.origin) return url; } catch (e) {}
  return '/api/media?proxy=' + encodeURIComponent(url);
}
function openEditorForSingle() { openImageEditor({ mode: 'single' }, SINGLE_IMG_URL, (document.getElementById('postTxt') ? document.getElementById('postTxt').value.split('\\n')[0] : '').slice(0, 60)); }
function openEditorForBulk(idx) { var row = BULK_ROWS[idx]; openImageEditor({ mode: 'bulk', idx: idx }, row ? row.img : '', row ? (row.text || '').split('\\n')[0].slice(0, 60) : ''); }
function openImageEditor(target, imgUrl, headline, tpl) {
  EDITOR_TARGET = target;
  document.getElementById('ieUseInPostBtn').style.display = target ? 'inline-flex' : 'none';
  document.getElementById('ieModal').classList.add('open');
  state.objects = []; state.backgroundImage = null; state.backgroundColor = '#ffffff'; resizeCanvas(1080, 1080);
  var finish = function() { if (tpl === 'news') loadTemplate('news', headline); render(); saveHistory(); updateLayersList(); };
  if (imgUrl) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function(){ state.backgroundImage = im; finish(); }; im.onerror = finish; im.src = corsSafeSrc(imgUrl); }
  else finish();
}
function closeImageEditor() { document.getElementById('ieModal').classList.remove('open'); }
async function saveEditorToPost() {
  selectObject(null); render();
  var btn = document.getElementById('ieUseInPostBtn'); btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
  try {
    var r = await apiCall('upload_media', { dataUrl: state.canvas.toDataURL('image/jpeg', 0.9) });
    if (!r.ok) await jgAlert(r.err || 'Upload failed', 'Save Error');
    else {
      if (EDITOR_TARGET && EDITOR_TARGET.mode === 'bulk') { BULK_ROWS[EDITOR_TARGET.idx].img = r.url; renderBulkRows(); }
      else { SINGLE_IMG_URL = r.url; document.getElementById('singleImgUrl').value = r.url; updateSinglePreview(); }
      closeImageEditor(); flash('Edited image applied to post!');
    }
  } catch (e) { await jgAlert('Export error: ' + e.message, 'Export Error'); }
  btn.disabled = false; btn.innerHTML = '<i class="fas fa-check"></i> Save & Use in Post';
}
async function setBgImagePrompt() {
  var url = await jgPrompt('Load Background URL', 'https://example.com/photo.jpg');
  if (!url) return;
  var im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = function(){ state.backgroundImage = im; render(); saveHistory(); };
  im.onerror = function(){ jgAlert('Could not load image from URL.', 'Image Load Error'); };
  im.src = corsSafeSrc(url.trim());
}

window.addEventListener('DOMContentLoaded', function() {
  state.canvas = document.getElementById('mainCanvas'); state.ctx = state.canvas.getContext('2d');
  render(); setupEditorEvents(); updateZoom(); saveHistory();
});

function setupEditorEvents() {
  var wrapper = document.getElementById('canvasWrapper');
  wrapper.addEventListener('mousedown', handlePointerDown); window.addEventListener('mousemove', handlePointerMove); window.addEventListener('mouseup', handlePointerUp);
  wrapper.addEventListener('touchstart', function(e){ if (e.touches.length===1) handlePointerDown(new MouseEvent('mousedown',{clientX:e.touches[0].clientX,clientY:e.touches[0].clientY,button:0})); }, {passive:false});
  wrapper.addEventListener('touchmove', function(e){ if (e.touches.length===1){ e.preventDefault(); handlePointerMove(new MouseEvent('mousemove',{clientX:e.touches[0].clientX,clientY:e.touches[0].clientY})); } }, {passive:false});
  wrapper.addEventListener('touchend', handlePointerUp);
  wrapper.addEventListener('contextmenu', function(e){ e.preventDefault(); if (state.selectedObj) { var m = document.getElementById('contextMenu'); m.style.display='block'; m.style.left=Math.min(e.pageX,window.innerWidth-210)+'px'; m.style.top=Math.min(e.pageY,window.innerHeight-250)+'px'; } });
  window.addEventListener('click', function(e){ if (!e.target.closest('.context-menu')) document.getElementById('contextMenu').style.display='none'; });
  document.querySelectorAll('.tool-btn').forEach(function(btn){ btn.addEventListener('click', function(){ switchPanel(btn); }); });
  document.getElementById('uploadBtn').addEventListener('click', function(){ document.getElementById('imageUpload').click(); });
  document.getElementById('imageUpload').addEventListener('change', handleImageUpload);
  document.getElementById('fontSelect').addEventListener('change', updateSelectedText);
  document.getElementById('fontSizeSlider').addEventListener('input', updateSelectedText);
  document.getElementById('textColorInput').addEventListener('input', updateSelectedText);
  var te = document.getElementById('textEditor'); te.addEventListener('blur', finishTextEdit); te.addEventListener('keydown', function(e){ if (e.key==='Escape') finishTextEdit(); e.stopPropagation(); });
  document.getElementById('shapeFill').addEventListener('input', updateSelectedShape);
  document.getElementById('shapeStroke').addEventListener('input', updateSelectedShape);
  ['opacitySlider','shadowColorInput','shadowBlurInput','shadowOffXInput','shadowOffYInput'].forEach(function(id){ document.getElementById(id).addEventListener('input', updateCommonProps); });
  document.querySelectorAll('.transform-handle').forEach(function(h){ h.addEventListener('mousedown', function(e){ e.stopPropagation(); state.isResizing=true; state.resizeHandle=h.dataset.handle; state.dragStartMouseX=e.clientX; state.dragStartMouseY=e.clientY; if(state.selectedObj){state.dragStartObjX=state.selectedObj.width;state.dragStartObjY=state.selectedObj.height;} }); });
  document.getElementById('rotateHandle').addEventListener('mousedown', function(e){ e.stopPropagation(); state.isRotating = true; });
  ['brightness','contrast','saturation','blur'].forEach(function(id){ document.getElementById(id).addEventListener('input', render); });
  document.getElementById('transparentBgToggle').addEventListener('click', function(){ this.classList.toggle('active'); state.transparentBackground = this.classList.contains('active'); render(); });
  document.getElementById('undoBtn').onclick = function(){ if (state.historyStep > 0) { state.historyStep--; restoreHistory(); } };
  document.getElementById('redoBtn').onclick = function(){ if (state.historyStep < state.history.length - 1) { state.historyStep++; restoreHistory(); } };
  document.getElementById('downloadBtn').onclick = function(){
    selectObject(null); render();
    var fmt = document.getElementById('exportFormat').value, link = document.createElement('a');
    link.download = 'javagoat.' + fmt;
    link.href = state.canvas.toDataURL(fmt==='jpg'?'image/jpeg':(fmt==='webp'?'image/webp':'image/png'), 0.95);
    link.click();
  };
}

function getCanvasCoords(cx, cy) { var r = state.canvas.getBoundingClientRect(); return { x:(cx-r.left)*(state.canvas.width/r.width), y:(cy-r.top)*(state.canvas.height/r.height) }; }
function handlePointerDown(e) {
  if (e.button === 2 || state.isEditingText) return;
  var c = getCanvasCoords(e.clientX, e.clientY);
  if (state.selectedObj && state.selectedObj.type === 'text' && state.selectedObj.contains(c.x, c.y)) {
    if (state.lastClickTime && Date.now() - state.lastClickTime < 300) { startTextEdit(); state.lastClickTime = 0; return; }
    state.lastClickTime = Date.now();
  }
  var clicked = null;
  for (var i = state.objects.length - 1; i >= 0; i--) if (state.objects[i].contains(c.x, c.y)) { clicked = state.objects[i]; break; }
  selectObject(clicked);
  if (clicked) {
    state.isDragging = true; state.dragStartMouseX = c.x; state.dragStartMouseY = c.y; state.dragStartObjX = clicked.x; state.dragStartObjY = clicked.y;
    if (clicked.type === 'text') switchPanel(document.querySelector('[data-target="text-panel"]'));
    else if (clicked.type === 'shape') switchPanel(document.querySelector('[data-target="elements-panel"]'));
  }
}
function handlePointerMove(e) {
  if (state.isEditingText || !state.selectedObj) return;
  var c = getCanvasCoords(e.clientX, e.clientY);
  if (state.isDragging) { state.selectedObj.x = state.dragStartObjX + (c.x - state.dragStartMouseX); state.selectedObj.y = state.dragStartObjY + (c.y - state.dragStartMouseY); render(); updateSelectionOverlay(); }
  else if (state.isResizing) {
    var r = state.canvas.getBoundingClientRect(), dx = (e.clientX - state.dragStartMouseX) * (state.canvas.width / r.width), dy = (e.clientY - state.dragStartMouseY) * (state.canvas.height / r.height), o = state.selectedObj;
    if (state.resizeHandle==='se'){o.width=Math.max(10,state.dragStartObjX+dx);o.height=Math.max(10,state.dragStartObjY+dy);}
    else if (state.resizeHandle==='sw'){o.width=Math.max(10,state.dragStartObjX-dx);o.height=Math.max(10,state.dragStartObjY+dy);}
    else if (state.resizeHandle==='ne'){o.width=Math.max(10,state.dragStartObjX+dx);o.height=Math.max(10,state.dragStartObjY-dy);}
    else if (state.resizeHandle==='nw'){o.width=Math.max(10,state.dragStartObjX-dx);o.height=Math.max(10,state.dragStartObjY-dy);}
    render(); updateSelectionOverlay();
  } else if (state.isRotating) {
    var rc = state.canvas.getBoundingClientRect();
    state.selectedObj.rotation = Math.atan2(e.clientY - (rc.top + state.selectedObj.y*(rc.height/state.canvas.height)), e.clientX - (rc.left + state.selectedObj.x*(rc.width/state.canvas.width))) + Math.PI/2;
    render(); updateSelectionOverlay();
  }
}
function handlePointerUp() { if (state.isDragging || state.isResizing || state.isRotating) saveHistory(); state.isDragging = state.isResizing = state.isRotating = false; }

function render() {
  if (!state.ctx) return;
  state.ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
  state.ctx.filter = 'brightness(' + document.getElementById('brightness').value + '%) contrast(' + document.getElementById('contrast').value + '%) saturate(' + document.getElementById('saturation').value + '%) blur(' + document.getElementById('blur').value + 'px)';
  if (!state.transparentBackground) {
    state.ctx.fillStyle = state.backgroundColor; state.ctx.fillRect(0, 0, state.canvas.width, state.canvas.height);
    if (state.backgroundImage) state.ctx.drawImage(state.backgroundImage, 0, 0, state.canvas.width, state.canvas.height);
  }
  state.objects.forEach(function(o){ if (!(state.isEditingText && o === state.selectedObj)) o.draw(state.ctx); });
  state.ctx.filter = 'none';
}
function startTextEdit() {
  if (!state.selectedObj || state.selectedObj.type !== 'text') return;
  state.isEditingText = true;
  var ed = document.getElementById('textEditor'), o = state.selectedObj, sc = state.zoom;
  ed.innerText = o.text; ed.style.display = 'flex'; ed.style.left = (o.x*sc)+'px'; ed.style.top = (o.y*sc)+'px';
  ed.style.minWidth = (o.width*sc)+'px'; ed.style.minHeight = (o.height*sc)+'px'; ed.style.fontSize = (o.fontSize*sc)+'px';
  ed.style.fontFamily = o.fontFamily; ed.style.color = o.useGradient ? o.gradientColor1 : o.color;
  ed.style.transform = 'translate(-50%,-50%) rotate(' + o.rotation + 'rad)';
  document.getElementById('transformControls').style.display = 'none'; render(); ed.focus();
}
function finishTextEdit() {
  if (!state.isEditingText) return;
  var ed = document.getElementById('textEditor');
  if (state.selectedObj) { state.selectedObj.text = ed.innerText || ' '; measureTextObj(state.selectedObj); saveHistory(); }
  ed.style.display = 'none'; state.isEditingText = false; document.getElementById('transformControls').style.display = ''; render(); updateSelectionOverlay();
}
function updateSelectionOverlay() {
  var ov = document.getElementById('transformControls');
  if (!state.selectedObj || state.isEditingText) { ov.style.display='none'; ov.classList.remove('active'); return; }
  ov.style.display='block'; ov.classList.add('active');
  var sc = state.zoom;
  ov.style.left = (state.selectedObj.x*sc)+'px'; ov.style.top = (state.selectedObj.y*sc)+'px';
  ov.style.width = (state.selectedObj.width*sc)+'px'; ov.style.height = (state.selectedObj.height*sc)+'px';
  ov.style.transform = 'translate(-50%,-50%) rotate(' + state.selectedObj.rotation + 'rad)';
  updateInputValues(state.selectedObj);
}
function updateInputValues(o) {
  document.getElementById('opacitySlider').value = o.opacity; document.getElementById('opacityVal').innerText = Math.round(o.opacity*100)+'%';
  document.getElementById('shadowColorInput').value = o.shadowColor === 'transparent' ? '#0F172A' : o.shadowColor;
  document.getElementById('shadowBlurInput').value = o.shadowBlur; document.getElementById('shadowOffXInput').value = o.shadowOffX; document.getElementById('shadowOffYInput').value = o.shadowOffY;
  if (o.type === 'text') {
    document.getElementById('fontSizeSlider').value = o.fontSize; document.getElementById('textColorInput').value = o.color; document.getElementById('fontSelect').value = o.fontFamily;
    document.getElementById('gradientToggle').classList.toggle('active', o.useGradient); document.getElementById('gradient-controls').style.display = o.useGradient?'block':'none';
    document.getElementById('shadow3dToggle').classList.toggle('active', o.use3D); document.getElementById('shadow3d-controls').style.display = o.use3D?'block':'none';
  }
  if (o.type === 'shape') { document.getElementById('shapeFill').value = o.fill; document.getElementById('borderRadiusSlider').value = o.borderRadius || 0; }
}
function updateZoom() {
  state.canvas.style.width = (state.canvas.width*state.zoom)+'px'; state.canvas.style.height = (state.canvas.height*state.zoom)+'px';
  var w = document.getElementById('canvasWrapper'); w.style.width = (state.canvas.width*state.zoom)+'px'; w.style.height = (state.canvas.height*state.zoom)+'px';
  document.getElementById('zoomLevel').textContent = Math.round(state.zoom*100)+'%';
  if (state.selectedObj) updateSelectionOverlay();
}
async function removeBackgroundAI() {
  var key = localStorage.getItem('jg_rbg_key') || '';
  if (!state.selectedObj || state.selectedObj.type !== 'image') { await jgAlert('Select an image layer on the canvas first.'); return; }
  if (!key) { await jgAlert('Add your Remove.bg key in Settings (top-right gear icon) first.'); return; }
  var btn = document.getElementById('removeBgBtn'); btn.disabled = true; btn.textContent = 'Removing...';
  try {
    var img = state.selectedObj.data.img, tc = document.createElement('canvas'); tc.width = img.width; tc.height = img.height; tc.getContext('2d').drawImage(img, 0, 0);
    var blob = await new Promise(function(r){ tc.toBlob(r, 'image/png'); });
    var fd = new FormData(); fd.append('image_file', blob); fd.append('size', 'auto');
    var resp = await fetch('https://api.remove.bg/v1.0/removebg', { method:'POST', headers:{'X-Api-Key':key}, body:fd });
    if (!resp.ok) throw new Error('Remove.bg API error');
    var ni = new Image(); ni.onload = function(){ state.selectedObj.data.img = ni; render(); saveHistory(); }; ni.src = URL.createObjectURL(await resp.blob());
  } catch (e) { await jgAlert(e.message, 'Background Remover'); }
  btn.disabled = false; btn.innerHTML = '<i class="fas fa-eraser"></i> Remove Background';
}
async function generateImageAI() {
  var promptTxt = document.getElementById('aiPrompt').value.trim(); if (!promptTxt) { await jgAlert('Enter an image prompt first.'); return; }
  var btn = document.getElementById('generateAiBtn'); btn.disabled = true; btn.textContent = 'Generating...';
  try {
    var hf = localStorage.getItem('jg_hf_token') || '', url = '';
    if (hf) {
      var m = await import('https://cdn.jsdelivr.net/npm/@huggingface/inference/+esm');
      var Cls = m.InferenceClient || m.HfInference || m.default;
      var blob = await new Cls(hf).textToImage({ provider:'nscale', model:'stabilityai/stable-diffusion-xl-base-1.0', inputs:promptTxt, parameters:{num_inference_steps:5} });
      url = URL.createObjectURL(blob);
    } else {
      url = corsSafeSrc((await apiCall('ai_image', { prompt: promptTxt })).url);
    }
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function() {
      var w = im.width, h = im.height, max = 650; if (w > max) { h *= max/w; w = max; }
      var obj = new CanvasObject('image', { x:state.canvas.width/2, y:state.canvas.height/2, width:w, height:h, data:{img:im} });
      state.objects.push(obj); selectObject(obj); updateLayersList(); render(); saveHistory();
    };
    im.src = url;
  } catch (e) { await jgAlert('AI Error: ' + e.message, 'AI Image Generator'); }
  btn.disabled = false; btn.innerHTML = '<i class="fas fa-paint-brush"></i> Generate AI Image';
}
function addText(content, size, is3D) {
  var obj = new CanvasObject('text', { x:state.canvas.width/2, y:state.canvas.height/2, text:content, fontSize:size, color:'#1E293B', use3D:Boolean(is3D), shadow3dDepth:is3D?5:0 });
  measureTextObj(obj); state.objects.push(obj); selectObject(obj); updateLayersList(); render(); saveHistory();
  switchPanel(document.querySelector('[data-target="text-panel"]')); setTimeout(startTextEdit, 50);
}
function addShape(type) {
  var obj = new CanvasObject('shape', { x:state.canvas.width/2, y:state.canvas.height/2, width:220, height:type==='line'?40:220, fill:'#2563EB', data:{shape:type} });
  state.objects.push(obj); selectObject(obj); updateLayersList(); render(); saveHistory();
}
function handleImageUpload(e) {
  var f = e.target.files[0]; if (!f) return;
  var rd = new FileReader();
  rd.onload = function(ev) {
    var im = new Image();
    im.onload = function() {
      var w = im.width, h = im.height, max = Math.min(state.canvas.width, state.canvas.height)*0.8;
      if (w > max || h > max) { if (w > h) { h = (max/w)*h; w = max; } else { w = (max/h)*w; h = max; } }
      var obj = new CanvasObject('image', { x:state.canvas.width/2, y:state.canvas.height/2, width:w, height:h, data:{img:im} });
      state.objects.push(obj); selectObject(obj); updateLayersList(); render(); saveHistory();
    };
    im.src = ev.target.result;
  };
  rd.readAsDataURL(f); e.target.value = '';
}
function selectObject(obj) {
  if (state.isEditingText) finishTextEdit();
  state.selectedObj = obj; updateSelectionOverlay();
  document.getElementById('common-properties').style.display = obj ? 'block' : 'none';
  document.getElementById('text-properties').style.display = obj && obj.type === 'text' ? 'block' : 'none';
  document.getElementById('shape-properties').style.display = obj && obj.type === 'shape' ? 'block' : 'none';
}
function updateSelectedText() { if (!state.selectedObj || state.selectedObj.type !== 'text') return; state.selectedObj.fontSize = parseInt(document.getElementById('fontSizeSlider').value,10); state.selectedObj.fontFamily = document.getElementById('fontSelect').value; state.selectedObj.color = document.getElementById('textColorInput').value; measureTextObj(state.selectedObj); render(); updateSelectionOverlay(); }
function updateSelectedShape() { if (!state.selectedObj || state.selectedObj.type !== 'shape') return; state.selectedObj.fill = document.getElementById('shapeFill').value; state.selectedObj.stroke = document.getElementById('shapeStroke').value; render(); }
function updateShapeBorderRadius() { if (!state.selectedObj || state.selectedObj.type !== 'shape') return; state.selectedObj.borderRadius = parseInt(document.getElementById('borderRadiusSlider').value,10); render(); }
function updateCommonProps() { if (!state.selectedObj) return; state.selectedObj.opacity = +document.getElementById('opacitySlider').value; state.selectedObj.shadowColor = document.getElementById('shadowColorInput').value; state.selectedObj.shadowBlur = +document.getElementById('shadowBlurInput').value; state.selectedObj.shadowOffX = +document.getElementById('shadowOffXInput').value; state.selectedObj.shadowOffY = +document.getElementById('shadowOffYInput').value; render(); }
function toggleGradient() { if (!state.selectedObj || state.selectedObj.type !== 'text') return; var t = document.getElementById('gradientToggle'); t.classList.toggle('active'); state.selectedObj.useGradient = t.classList.contains('active'); document.getElementById('gradient-controls').style.display = state.selectedObj.useGradient?'block':'none'; render(); saveHistory(); }
function setGradient(c1,c2,el) { if (!state.selectedObj || state.selectedObj.type !== 'text') return; state.selectedObj.gradientColor1=c1; state.selectedObj.gradientColor2=c2; document.querySelectorAll('.gradient-preset').forEach(function(x){x.classList.remove('active');}); if(el)el.classList.add('active'); render(); saveHistory(); }
function updateGradient() { if (!state.selectedObj || state.selectedObj.type !== 'text') return; state.selectedObj.gradientColor1=document.getElementById('gradColor1').value; state.selectedObj.gradientColor2=document.getElementById('gradColor2').value; render(); }
function toggle3DShadow() { if (!state.selectedObj || state.selectedObj.type !== 'text') return; var t = document.getElementById('shadow3dToggle'); t.classList.toggle('active'); state.selectedObj.use3D = t.classList.contains('active'); document.getElementById('shadow3d-controls').style.display = state.selectedObj.use3D?'block':'none'; render(); saveHistory(); }
function update3DShadow() { if (!state.selectedObj || state.selectedObj.type !== 'text') return; state.selectedObj.shadow3dDepth=+document.getElementById('shadow3dDepth').value; state.selectedObj.shadow3dColor=document.getElementById('shadow3dColor').value; render(); }
function loadTemplate(name, customHeadline) {
  var keepBg = state.backgroundImage; state.objects = [];
  if (name === 'news') {
    state.backgroundImage = keepBg; if (!keepBg) state.backgroundColor = '#0F172A';
    state.objects.push(new CanvasObject('shape', { x:state.canvas.width/2, y:state.canvas.height-150, width:state.canvas.width, height:300, fill:'#0F172A', opacity:0.78, data:{shape:'rectangle'} }));
    state.objects.push(new CanvasObject('shape', { x:180, y:100, width:280, height:58, fill:'#EF4444', borderRadius:12, data:{shape:'rectangle'} }));
    var bTxt = new CanvasObject('text', { x:180, y:100, text:'BREAKING NEWS', fontSize:28, color:'#FFFFFF', fontFamily:'Impact' }); measureTextObj(bTxt); state.objects.push(bTxt);
    var hTxt = new CanvasObject('text', { x:state.canvas.width/2, y:state.canvas.height-160, text:(customHeadline||'Your Headline Here').replace(/(.{1,30})(\\s+|$)/g,'$1\\n').trim(), fontSize:48, color:'#FFFFFF', use3D:true, shadow3dDepth:4 }); measureTextObj(hTxt); state.objects.push(hTxt);
  } else if (name === 'javagoat_brand') {
    state.backgroundImage = keepBg; var br = (APP && APP.branding) || {}, barC = br.barColor || '#ffd23f', txtC = br.textColor || '#1f1a10';
    state.objects.push(new CanvasObject('shape', { x:state.canvas.width/2, y:45, width:state.canvas.width, height:90, fill:barC, data:{shape:'rectangle'} }));
    state.objects.push(new CanvasObject('shape', { x:state.canvas.width/2, y:state.canvas.height-45, width:state.canvas.width, height:90, fill:barC, data:{shape:'rectangle'} }));
    var t1 = new CanvasObject('text', { x:state.canvas.width/2, y:45, text:(APP&&APP.name)||'JavaGoat', fontSize:36, color:txtC }); measureTextObj(t1);
    var t2 = new CanvasObject('text', { x:state.canvas.width/2, y:state.canvas.height-45, text:br.bottomText||'For more content, Like and Share', fontSize:32, color:txtC }); measureTextObj(t2);
    state.objects.push(t1, t2);
  } else {
    state.backgroundImage = null;
    if (name==='youtube') { resizeCanvas(1280,720); state.backgroundColor='#EF4444'; addText('Your Title Here',80,true); state.selectedObj.color='#FFFFFF'; }
    else if (name==='instagram') { resizeCanvas(1080,1080); state.backgroundColor='#F59E0B'; addText('Instagram Post',72,true); }
    else if (name==='tiktok') { resizeCanvas(1080,1920); state.backgroundColor='#0F172A'; addText('TikTok Video',96,true); state.selectedObj.color='#06B6D4'; state.selectedObj.use3D=true; state.selectedObj.shadow3dColor='#E11D48'; state.selectedObj.shadow3dDepth=8; }
    else if (name==='business') { resizeCanvas(1200,630); state.backgroundColor='#2563EB'; addText('Your Business',64,true); state.selectedObj.color='#FFFFFF'; }
    else if (name==='gradient1') state.backgroundColor='#8B5CF6';
    else if (name==='gradient2') state.backgroundColor='#EF4444';
    else if (name==='gradient3') state.backgroundColor='#06B6D4';
    else if (name==='gradient4') state.backgroundColor='#10B981';
  }
  render(); saveHistory(); updateLayersList();
}
function layerAction(a) {
  if (!state.selectedObj) return;
  var i = state.objects.indexOf(state.selectedObj);
  if (a==='front'){state.objects.splice(i,1);state.objects.push(state.selectedObj);}
  else if (a==='back'){state.objects.splice(i,1);state.objects.unshift(state.selectedObj);}
  else if (a==='forward'&&i<state.objects.length-1){var t=state.objects[i];state.objects[i]=state.objects[i+1];state.objects[i+1]=t;}
  else if (a==='backward'&&i>0){var t2=state.objects[i];state.objects[i]=state.objects[i-1];state.objects[i-1]=t2;}
  render(); updateLayersList(); document.getElementById('contextMenu').style.display='none'; saveHistory();
}
function duplicateObject() { if (!state.selectedObj) return; var o = state.selectedObj; var c = new CanvasObject(o.type, Object.assign({}, o, {x:o.x+30, y:o.y+30, data:Object.assign({}, o.data)})); state.objects.push(c); selectObject(c); updateLayersList(); render(); saveHistory(); document.getElementById('contextMenu').style.display='none'; }
function deleteSelected() { if (!state.selectedObj) return; state.objects = state.objects.filter(function(o){ return o !== state.selectedObj; }); selectObject(null); updateLayersList(); render(); saveHistory(); document.getElementById('contextMenu').style.display='none'; }
function switchPanel(btn) {
  document.querySelectorAll('.tool-btn').forEach(function(b){b.classList.remove('active');}); btn.classList.add('active');
  var t = btn.dataset.target, titles = {'upload-panel':'Upload & Size','templates-panel':'Templates','text-panel':'Text Tools','elements-panel':'Shapes','ai-panel':'AI Designer','layers-panel':'Layers','adjust-panel':'Adjust & Export'};
  document.getElementById('panelTitle').innerText = titles[t] || 'Tools';
  document.querySelectorAll('.panel-content').forEach(function(p){p.style.display='none';});
  document.getElementById(t).style.display = 'block';
  if (window.innerWidth <= 740) document.getElementById('sidePanel').style.display='flex';
}
function closePanel() { document.getElementById('sidePanel').style.display='none'; }
function updateLayersList() {
  var c = document.getElementById('layersContainer');
  if (!state.objects.length) { c.innerHTML='<div style="text-align:center;padding:1.5rem;color:#64748B">No layers yet</div>'; return; }
  c.innerHTML = '';
  state.objects.slice().reverse().forEach(function(obj) {
    var d = document.createElement('div'); d.className = 'layer-item' + (state.selectedObj===obj?' active':'');
    d.innerHTML = '<i class="fas ' + (obj.type==='text'?'fa-font':(obj.type==='image'?'fa-image':'fa-square')) + '"></i><span>' + esc(obj.type==='text'?obj.text.slice(0,20):obj.type) + '</span>';
    d.onclick = function(){ selectObject(obj); }; c.appendChild(d);
  });
}
function resizeCanvas(w, h) { state.canvas.width = w; state.canvas.height = h; updateZoom(); render(); }
function saveHistory() {
  state.history = state.history.slice(0, state.historyStep + 1);
  state.history.push(JSON.stringify(state.objects.map(function(o){ return Object.assign({}, o, { data: o.type==='image' ? {img: o.data.img ? o.data.img.src : null} : o.data }); })));
  state.historyStep++;
  if (state.history.length > 20) { state.history.shift(); state.historyStep--; }
}
function restoreHistory() {
  var data = JSON.parse(state.history[state.historyStep]);
  state.objects = data.map(function(d){
    var o = new CanvasObject(d.type, d); Object.assign(o, d);
    if (d.type === 'image' && d.data.img) { var im = new Image(); im.src = d.data.img; o.data.img = im; }
    return o;
  });
  selectObject(null); updateLayersList(); render();
}
if (document.body.classList.contains('dark')) {
  var dbBtn = document.getElementById('darkModeBtn');
  if (dbBtn) dbBtn.innerHTML = '<i class="fas fa-sun"></i>';
}
</script>
<script src="/studios.js"></script>
</body>
</html>`;

app.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(HTML);
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => console.log(`JavaGoat running on http://0.0.0.0:${port}`));
}

module.exports = app;
