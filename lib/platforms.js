const crypto = require('crypto');

const PLATFORM_META = {
  facebook: {
    title: 'Facebook Page',
    short: 'Facebook',
    color: '#1877F2',
    desc: 'Post to your Facebook Page with a System User token.',
    fields: [
      { k: 'page', l: 'Page ID', ph: 'Numeric Page ID' },
      { k: 'token', l: 'System User token', ph: 'EAA...', type: 'password' },
    ],
    steps: [
      'Create a Business app at <b>developers.facebook.com</b>.',
      'In <b>business.facebook.com &rarr; Settings &rarr; Users &rarr; System users</b>, add an Admin system user and assign your App and Page.',
      'Generate a never-expiring token with <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code>.',
    ],
  },
  instagram: {
    title: 'Instagram',
    short: 'Instagram',
    color: '#E1306C',
    desc: 'Business or Creator account through your Meta app.',
    fields: [
      { k: 'ig', l: 'Instagram Business ID', ph: '178414...' },
      { k: 'token', l: 'Access token', ph: 'EAA...', type: 'password' },
    ],
    steps: [
      'Link your Instagram Business/Creator account to a Facebook Page.',
      'Use your Meta System User token with <code>instagram_basic</code> and <code>instagram_content_publish</code>. (Image required per post.)',
    ],
  },
  twitter: {
    title: 'X (Twitter)',
    short: 'X',
    color: '#14171A',
    desc: 'Post via X API v2 using OAuth 1.0a keys.',
    fields: [
      { k: 'api_key', l: 'API Key', ph: 'Consumer Key' },
      { k: 'api_secret', l: 'API Secret', ph: 'Consumer Secret', type: 'password' },
      { k: 'access_token', l: 'Access Token', ph: 'Access Token' },
      { k: 'access_secret', l: 'Access Secret', ph: 'Access Secret', type: 'password' },
    ],
    steps: [
      'Create an app at <b>developer.x.com</b> with <b>Read and write</b> permissions.',
      'Paste all 4 OAuth 1.0a keys from <b>Keys and tokens</b>.',
    ],
  },
  threads: {
    title: 'Threads',
    short: 'Threads',
    color: '#111827',
    desc: 'Your Threads profile, through your own Meta app.',
    fields: [
      { k: 'user_id', l: 'Threads User ID', ph: 'Numeric Threads ID or me' },
      { k: 'token', l: 'Threads Access Token', ph: 'THAA...', type: 'password' },
    ],
    steps: [
      'Create a Meta app with the <b>Threads API</b> product enabled.',
      'Generate a token with <code>threads_basic</code> and <code>threads_content_publish</code>.',
    ],
  },
  pinterest: {
    title: 'Pinterest',
    short: 'Pinterest',
    color: '#E60023',
    desc: 'Publish Pins to a board via Pinterest API v5.',
    fields: [
      { k: 'board_id', l: 'Board ID', ph: 'Board ID' },
      { k: 'token', l: 'Access token', ph: 'pina_...', type: 'password' },
    ],
    steps: [
      'Create an app at <b>developers.pinterest.com</b> with <code>boards:read</code> and <code>pins:write</code>.',
      'Paste your Board ID and token. (Image required per Pin.)',
    ],
  },
  telegram: {
    title: 'Telegram',
    short: 'Telegram',
    color: '#26A5E4',
    desc: 'Post to Telegram channels/groups via Bot API.',
    fields: [
      { k: 'chat_id', l: 'Channel / Chat ID', ph: '@channel or -100...' },
      { k: 'bot_token', l: 'Bot Token', ph: '123456:AA...', type: 'password' },
    ],
    steps: ['Create a bot via <b>@BotFather</b> and add it as Admin to your channel.'],
  },
  tiktok: {
    title: 'TikTok',
    short: 'TikTok',
    color: '#111827',
    desc: 'Post straight to your TikTok profile, or send drafts and videos.',
    fields: [
      { k: 'token', l: 'OAuth Access Token', ph: 'act.xxx...', type: 'password' },
      { k: 'privacy', l: 'Privacy Level', ph: 'PUBLIC_TO_EVERYONE or SELF_ONLY' },
    ],
    steps: [
      'Create an app at <b>developers.tiktok.com</b> with <b>Content Posting API</b>.',
      'Authorize your TikTok account with <code>user.info.basic</code> and <code>video.publish</code>.',
    ],
  },
  youtube: {
    title: 'YouTube',
    short: 'YouTube',
    color: '#FF0000',
    desc: 'Your videos go to your YouTube channel as Shorts.',
    fields: [
      { k: 'token', l: 'OAuth2 Access Token', ph: 'ya29....', type: 'password' },
      { k: 'privacy', l: 'Privacy (public / unlisted / private)', ph: 'public' },
    ],
    steps: [
      'Enable <b>YouTube Data API v3</b> in Google Cloud Console.',
      'Generate an OAuth access token with <code>https://www.googleapis.com/auth/youtube.upload</code> and <code>youtube.readonly</code>.',
    ],
  },
  dailymotion: {
    title: 'Dailymotion',
    short: 'Dailymotion',
    color: '#0066DC',
    desc: 'Your videos go to your Dailymotion channel.',
    fields: [
      { k: 'token', l: 'OAuth Access Token', ph: 'Dailymotion Bearer token', type: 'password' },
      { k: 'channel', l: 'Channel Category (optional)', ph: 'news, tech, sport' },
    ],
    steps: [
      'Create API credentials in your Dailymotion Studio Partner Settings.',
      'Paste your OAuth Access Token with <code>manage_videos</code> scope.',
    ],
  },
  bluesky: {
    title: 'Bluesky',
    short: 'Bluesky',
    color: '#0085FF',
    desc: 'Post with one app password. No developer app, no review.',
    fields: [
      { k: 'handle', l: 'Bluesky Handle', ph: 'yourname.bsky.social' },
      { k: 'app_password', l: 'App Password', ph: 'xxxx-xxxx-xxxx-xxxx', type: 'password' },
    ],
    steps: [
      'Open Bluesky &rarr; <b>Settings &rarr; Privacy and security &rarr; App passwords</b>.',
      'Click <b>Add App Password</b> and paste your handle + generated app password here.',
    ],
  },
  linkedin: {
    title: 'LinkedIn',
    short: 'LinkedIn',
    color: '#0A66C2',
    desc: 'Share updates and links to LinkedIn via UGC API.',
    fields: [
      { k: 'author_urn', l: 'Person ID or Organization URN', ph: 'urn:li:person:xxxx' },
      { k: 'token', l: 'OAuth Access Token', ph: 'AQ...', type: 'password' },
    ],
    steps: [
      'Create an app in LinkedIn Developer Portal with <b>Share on LinkedIn</b>.',
      'Paste your Author URN and OAuth token with <code>w_member_social</code>.',
    ],
  },
};

function oauth1Header(method, fullUrl, creds) {
  const u = new URL(fullUrl);
  const baseUrl = `${u.protocol}//${u.host}${u.pathname}`;
  const oauth = {
    oauth_consumer_key: creds.api_key || '',
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: creds.access_token || '',
    oauth_version: '1.0',
  };
  const sigParams = { ...oauth };
  u.searchParams.forEach((v, k) => { sigParams[k] = v; });
  const encodedPairs = Object.keys(sigParams).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(sigParams[k])}`);
  const base = `${method.toUpperCase()}&${encodeURIComponent(baseUrl)}&${encodeURIComponent(encodedPairs.join('&'))}`;
  const sigKey = `${encodeURIComponent(creds.api_secret || '')}&${encodeURIComponent(creds.access_secret || '')}`;
  oauth.oauth_signature = crypto.createHmac('sha1', sigKey).update(base).digest('base64');
  return 'OAuth ' + Object.keys(oauth).map((k) => `${encodeURIComponent(k)}="${encodeURIComponent(oauth[k])}"`).join(', ');
}

function strCut(s, len) {
  return String(s || '').slice(0, len);
}

async function bskyLogin(handle, appPassword, fetchWithTimeout) {
  const identifier = String(handle || '').trim().replace(/^@/, '');
  const password = String(appPassword || '').trim();
  if (!identifier || !password) throw new Error('Bluesky handle and app password are required');
  const res = await fetchWithTimeout('https://bsky.social/xrpc/com.atproto.server.createSession', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  const data = await res.json();
  if (!res.ok || !data.accessJwt) {
    throw new Error(data.message || data.error || 'Bluesky login failed');
  }
  return data;
}

function extractBskyFacets(text) {
  const facets = [];
  const encoder = new TextEncoder();
  const str = String(text || '');
  const urlRe = /https?:\/\/[^\s)]+/g;
  let m;
  while ((m = urlRe.exec(str)) !== null) {
    const byteStart = encoder.encode(str.slice(0, m.index)).length;
    const byteEnd = byteStart + encoder.encode(m[0]).length;
    facets.push({
      index: { byteStart, byteEnd },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri: m[0] }],
    });
  }
  const tagRe = /(^|\s)#([a-zA-Z0-9_]+)/g;
  while ((m = tagRe.exec(str)) !== null) {
    const idx = m.index + m[1].length;
    const raw = '#' + m[2];
    const byteStart = encoder.encode(str.slice(0, idx)).length;
    const byteEnd = byteStart + encoder.encode(raw).length;
    facets.push({
      index: { byteStart, byteEnd },
      features: [{ $type: 'app.bsky.richtext.facet#tag', tag: m[2] }],
    });
  }
  return facets;
}

async function testAccountCreds(type, c, deps) {
  const { fetchWithTimeout } = deps;
  const g = 'https://graph.facebook.com/v21.0/';
  try {
    const meta = PLATFORM_META[type];
    if (!meta) return { ok: false, info: 'Unknown platform', avatar: '', remote_name: '' };
    const reqTokenPlatforms = ['facebook', 'instagram', 'threads', 'pinterest', 'tiktok', 'youtube', 'dailymotion', 'linkedin'];
    if (reqTokenPlatforms.includes(type) && !String(c.token || '').trim()) {
      return { ok: false, info: `${meta.title} token is required.`, avatar: '', remote_name: '' };
    }
    if (type === 'facebook') {
      if (!String(c.page || '').trim()) return { ok: false, info: 'Facebook Page ID is required.', avatar: '', remote_name: '' };
      const r = await (await fetchWithTimeout(`${g}${encodeURIComponent(c.page || '')}?fields=name,id,picture.width(200).height(200){url}&access_token=${encodeURIComponent(c.token || '')}`)).json();
      if (r.id) return { ok: true, info: `Connected: ${r.name || r.id}`, avatar: r.picture?.data?.url || '', remote_name: r.name || '' };
      return { ok: false, info: r.error?.message || 'Facebook failed', avatar: '', remote_name: '' };
    }
    if (type === 'instagram') {
      if (!String(c.ig || '').trim()) return { ok: false, info: 'Instagram Business ID is required.', avatar: '', remote_name: '' };
      const r = await (await fetchWithTimeout(`${g}${encodeURIComponent(c.ig || '')}?fields=username,name,profile_picture_url,id&access_token=${encodeURIComponent(c.token || '')}`)).json();
      if (r.id) return { ok: true, info: `Connected: ${r.username ? '@' + r.username : r.id}`, avatar: r.profile_picture_url || '', remote_name: r.name || r.username || '' };
      return { ok: false, info: r.error?.message || 'Instagram failed', avatar: '', remote_name: '' };
    }
    if (type === 'threads') {
      const uid = encodeURIComponent((c.user_id || 'me').trim() || 'me');
      const r = await (await fetchWithTimeout(`https://graph.threads.net/v1.0/${uid}?fields=id,username,threads_profile_picture_url&access_token=${encodeURIComponent((c.token || '').trim())}`)).json();
      if (r.id) return { ok: true, info: `Connected: @${r.username || r.id}`, avatar: r.threads_profile_picture_url || '', remote_name: r.username ? `@${r.username}` : r.id };
      return { ok: false, info: r.error?.message || 'Threads failed', avatar: '', remote_name: '' };
    }
    if (type === 'telegram') {
      if (!String(c.bot_token || '').trim() || !String(c.chat_id || '').trim()) return { ok: false, info: 'Telegram Chat ID and Bot Token are required.', avatar: '', remote_name: '' };
      const tg = `https://api.telegram.org/bot${(c.bot_token || '').trim()}/`;
      const me = await (await fetchWithTimeout(`${tg}getMe`)).json();
      if (!me.ok) return { ok: false, info: me.description || 'Invalid bot token', avatar: '', remote_name: '' };
      const ch = await (await fetchWithTimeout(`${tg}getChat?chat_id=${encodeURIComponent((c.chat_id || '').trim())}`)).json();
      const rName = ch.ok ? (ch.result?.title || ch.result?.username || `@${me.result?.username}`) : `@${me.result?.username || 'bot'}`;
      return { ok: true, info: `Connected: ${rName}`, avatar: '', remote_name: rName };
    }
    if (type === 'twitter') {
      if (!String(c.api_key || '').trim() || !String(c.api_secret || '').trim() || !String(c.access_token || '').trim() || !String(c.access_secret || '').trim()) {
        return { ok: false, info: 'All 4 X (Twitter) OAuth 1.0a keys are required.', avatar: '', remote_name: '' };
      }
      const ep = 'https://api.twitter.com/2/users/me?user.fields=profile_image_url,username,name';
      const r = await (await fetchWithTimeout(ep, { headers: { Authorization: oauth1Header('GET', ep, c) } })).json();
      if (r.data?.id) return { ok: true, info: `Connected: @${r.data.username}`, avatar: (r.data.profile_image_url || '').replace('_normal.', '_200x200.'), remote_name: r.data.name || `@${r.data.username}` };
      return { ok: false, info: r.detail || r.title || 'X API failed', avatar: '', remote_name: '' };
    }
    if (type === 'pinterest') {
      if (!String(c.board_id || '').trim()) return { ok: false, info: 'Pinterest Board ID is required.', avatar: '', remote_name: '' };
      const r = await (await fetchWithTimeout(`https://api.pinterest.com/v5/boards/${encodeURIComponent(c.board_id || '')}`, { headers: { Authorization: `Bearer ${(c.token || '').trim()}` } })).json();
      if (r.id) return { ok: true, info: `Board: ${r.name || r.id}`, avatar: r.media?.image_cover_url || '', remote_name: r.name || '' };
      return { ok: false, info: r.message || 'Pinterest failed', avatar: '', remote_name: '' };
    }
    if (type === 'tiktok') {
      const r = await (await fetchWithTimeout('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url', {
        headers: { Authorization: `Bearer ${(c.token || '').trim()}` },
      })).json();
      const u = r.data?.user;
      if (u?.open_id || u?.display_name) return { ok: true, info: `Connected: ${u.display_name || u.open_id}`, avatar: u.avatar_url || '', remote_name: u.display_name || 'TikTok' };
      return { ok: false, info: r.error?.message || 'TikTok auth failed', avatar: '', remote_name: '' };
    }
    if (type === 'youtube') {
      const r = await (await fetchWithTimeout('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
        headers: { Authorization: `Bearer ${(c.token || '').trim()}` },
      })).json();
      const ch = r.items?.[0];
      if (ch?.id) return { ok: true, info: `Connected: ${ch.snippet?.title || ch.id}`, avatar: ch.snippet?.thumbnails?.default?.url || '', remote_name: ch.snippet?.title || 'YouTube' };
      return { ok: false, info: r.error?.message || 'YouTube auth failed', avatar: '', remote_name: '' };
    }
    if (type === 'dailymotion') {
      const r = await (await fetchWithTimeout('https://api.dailymotion.com/me?fields=id,username,screenname,avatar_240_url', {
        headers: { Authorization: `Bearer ${(c.token || '').trim()}` },
      })).json();
      if (r.id) return { ok: true, info: `Connected: ${r.screenname || r.username}`, avatar: r.avatar_240_url || '', remote_name: r.screenname || r.username || 'Dailymotion' };
      return { ok: false, info: r.error?.message || 'Dailymotion auth failed', avatar: '', remote_name: '' };
    }
    if (type === 'bluesky') {
      const sess = await bskyLogin(c.handle, c.app_password, fetchWithTimeout);
      const profRes = await fetchWithTimeout(`https://bsky.social/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(sess.did)}`, {
        headers: { Authorization: `Bearer ${sess.accessJwt}` },
      });
      const prof = await profRes.json();
      const name = prof.displayName || `@${sess.handle}`;
      return { ok: true, info: `Connected: @${sess.handle}`, avatar: prof.avatar || '', remote_name: `@${sess.handle}` || name };
    }
    if (type === 'linkedin') {
      if (!String(c.author_urn || '').trim()) return { ok: false, info: 'LinkedIn Author URN / Person ID is required.', avatar: '', remote_name: '' };
      const r = await (await fetchWithTimeout('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${c.token || ''}` } })).json();
      if (r.sub) return { ok: true, info: `Connected: ${r.name || r.sub}`, avatar: r.picture || '', remote_name: r.name || '' };
      return { ok: false, info: r.message || 'LinkedIn failed', avatar: '', remote_name: '' };
    }
  } catch (e) {
    return { ok: false, info: e.message || 'Test error', avatar: '', remote_name: '' };
  }
  return { ok: false, info: 'Unknown platform', avatar: '', remote_name: '' };
}

async function publishAccount(acc, text, imgUrl, brand, applyBrand, link = '', baseUrl = '', brandCtx = {}, deps) {
  const { dec, rtdb, isSafePublicUrl, fetchWithTimeout, renderBrandedImage, savePublicMedia } = deps;
  const c = JSON.parse(dec(acc.c || '') || '{}');
  const g = 'https://graph.facebook.com/v21.0/';
  let effectiveImgUrl = imgUrl || '';
  let brandedBuffer = null;
  let mediaBuffer = null;
  let mediaMime = 'image/jpeg';

  async function ensureMediaBuffer() {
    if (mediaBuffer) return mediaBuffer;
    if (brandedBuffer) {
      mediaBuffer = brandedBuffer;
      return mediaBuffer;
    }
    if (!effectiveImgUrl) return null;
    const mediaMatch = effectiveImgUrl.match(/[?&]id=([a-z0-9_]+)/i);
    if (mediaMatch && effectiveImgUrl.includes('/api/media')) {
      const mSnap = await rtdb().ref(`publicMedia/${mediaMatch[1]}`).get();
      if (mSnap.exists() && mSnap.val()?.data) {
        mediaMime = mSnap.val().mime || 'image/jpeg';
        mediaBuffer = Buffer.from(mSnap.val().data, 'base64');
        return mediaBuffer;
      }
    } else if (isSafePublicUrl(effectiveImgUrl)) {
      const dl = await fetchWithTimeout(effectiveImgUrl, { headers: { 'User-Agent': 'Mozilla/5.0 JavaGoat/2.0' } }, 20000);
      if (dl.ok) {
        mediaMime = dl.headers.get('content-type') || 'image/jpeg';
        mediaBuffer = Buffer.from(await dl.arrayBuffer());
        return mediaBuffer;
      }
    }
    return null;
  }

  if (applyBrand && effectiveImgUrl && !effectiveImgUrl.includes('.webm') && !effectiveImgUrl.includes('.mp4')) {
    try {
      const srcBuf = await ensureMediaBuffer();
      if (srcBuf && !mediaMime.startsWith('video/')) {
        brandedBuffer = await renderBrandedImage(srcBuf, (brand.overrides?.[acc._id] || '').trim() || acc.name || '', (brand.bottomText || '').trim(), brand, brandCtx);
        if (brandedBuffer && baseUrl) {
          effectiveImgUrl = (await savePublicMedia(brandedBuffer, 'image/jpeg', true, baseUrl)).url;
          mediaBuffer = brandedBuffer;
          mediaMime = 'image/jpeg';
        }
      }
    } catch {}
  }

  try {
    if (acc.type === 'facebook') {
      const pageId = (c.page || '').trim(), token = (c.token || '').trim();
      if (!pageId || !token) return { ok: false, err: 'Missing Facebook Page ID or token. Remove and re-add this account in Accounts.' };
      const pt = await (await fetchWithTimeout(`${g}${encodeURIComponent(pageId)}?fields=access_token&access_token=${encodeURIComponent(token)}`)).json();
      if (pt.error && !pt.access_token) return { ok: false, err: pt.error.message || 'Could not fetch Facebook Page token' };
      const pageToken = pt.access_token || token;
      let r;
      if (brandedBuffer) {
        const fd = new FormData();
        fd.append('source', new Blob([brandedBuffer], { type: 'image/jpeg' }), 'post.jpg');
        fd.append('caption', text);
        fd.append('access_token', pageToken);
        r = await (await fetchWithTimeout(`${g}${encodeURIComponent(pageId)}/photos`, { method: 'POST', body: fd })).json();
      } else if (effectiveImgUrl) {
        r = await (await fetchWithTimeout(`${g}${encodeURIComponent(pageId)}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ url: effectiveImgUrl, caption: text, access_token: pageToken }).toString(),
        })).json();
      } else {
        const p = { message: text, access_token: pageToken };
        if (link) p.link = link;
        r = await (await fetchWithTimeout(`${g}${encodeURIComponent(pageId)}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(p).toString(),
        })).json();
      }
      return { ok: Boolean(r.id || r.post_id), err: (r.id || r.post_id) ? '' : (r.error?.message || 'Facebook error') };
    }
    if (acc.type === 'instagram') {
      if (!effectiveImgUrl) return { ok: false, err: 'Instagram requires an image URL' };
      const igId = (c.ig || '').trim(), tok = (c.token || '').trim();
      const m = await (await fetchWithTimeout(`${g}${encodeURIComponent(igId)}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ image_url: effectiveImgUrl, caption: text, access_token: tok }).toString(),
      })).json();
      if (!m.id) return { ok: false, err: m.error?.message || 'IG media error' };
      await new Promise((res) => setTimeout(res, 2500));
      const r = await (await fetchWithTimeout(`${g}${encodeURIComponent(igId)}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ creation_id: m.id, access_token: tok }).toString(),
      })).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.error?.message || 'IG publish error') };
    }
    if (acc.type === 'threads') {
      const uid = encodeURIComponent((c.user_id || 'me').trim() || 'me');
      const tok = (c.token || '').trim();
      const params = { text: strCut(text, 500), access_token: tok };
      if (effectiveImgUrl) {
        params.media_type = 'IMAGE';
        params.image_url = effectiveImgUrl;
      } else {
        params.media_type = 'TEXT';
      }
      const m = await (await fetchWithTimeout(`https://graph.threads.net/v1.0/${uid}/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params).toString(),
      })).json();
      if (!m.id) return { ok: false, err: m.error?.message || 'Threads container error' };
      await new Promise((res) => setTimeout(res, 2000));
      const r = await (await fetchWithTimeout(`https://graph.threads.net/v1.0/${uid}/threads_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ creation_id: m.id, access_token: tok }).toString(),
      })).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.error?.message || 'Threads publish error') };
    }
    if (acc.type === 'telegram') {
      const tg = `https://api.telegram.org/bot${(c.bot_token || '').trim()}/`, chat = (c.chat_id || '').trim();
      let r;
      if (brandedBuffer) {
        const fd = new FormData();
        fd.append('chat_id', chat);
        fd.append('photo', new Blob([brandedBuffer], { type: 'image/jpeg' }), 'post.jpg');
        fd.append('caption', strCut(text, 1024));
        r = await (await fetchWithTimeout(`${tg}sendPhoto`, { method: 'POST', body: fd })).json();
      } else if (effectiveImgUrl) {
        r = await (await fetchWithTimeout(`${tg}sendPhoto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ chat_id: chat, photo: effectiveImgUrl, caption: strCut(text, 1024) }).toString(),
        })).json();
      } else {
        r = await (await fetchWithTimeout(`${tg}sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ chat_id: chat, text: strCut(text, 4096) }).toString(),
        })).json();
      }
      return { ok: Boolean(r.ok), err: r.ok ? '' : (r.description || 'Telegram error') };
    }
    if (acc.type === 'twitter') {
      const ep = 'https://api.twitter.com/2/tweets';
      const r = await (await fetchWithTimeout(ep, { method: 'POST', headers: { Authorization: oauth1Header('POST', ep, c), 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.length > 280 ? text.slice(0, 277) + '...' : text }) })).json();
      return { ok: Boolean(r.data?.id), err: r.data?.id ? '' : (r.detail || r.title || 'X API error') };
    }
    if (acc.type === 'pinterest') {
      if (!effectiveImgUrl) return { ok: false, err: 'Pinterest requires an image URL' };
      const payload = { board_id: (c.board_id || '').trim(), title: strCut(text.split('\n')[0] || text, 100), description: strCut(text, 500), media_source: { source_type: 'image_url', url: effectiveImgUrl } };
      if (link) payload.link = link;
      const r = await (await fetchWithTimeout('https://api.pinterest.com/v5/pins', { method: 'POST', headers: { Authorization: `Bearer ${(c.token || '').trim()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.message || 'Pinterest error') };
    }
    if (acc.type === 'bluesky') {
      const sess = await bskyLogin(c.handle, c.app_password, fetchWithTimeout);
      const postText = strCut(text, 300);
      const record = {
        $type: 'app.bsky.feed.post',
        text: postText,
        createdAt: new Date().toISOString(),
      };
      const facets = extractBskyFacets(postText);
      if (facets.length) record.facets = facets;
      if (effectiveImgUrl) {
        const buf = await ensureMediaBuffer();
        if (buf && buf.length <= 950000) {
          const upRes = await fetchWithTimeout('https://bsky.social/xrpc/com.atproto.repo.uploadBlob', {
            method: 'POST',
            headers: { Authorization: `Bearer ${sess.accessJwt}`, 'Content-Type': mediaMime || 'image/jpeg' },
            body: buf,
          });
          const upData = await upRes.json();
          if (upData.blob) {
            record.embed = { $type: 'app.bsky.embed.images', images: [{ alt: strCut(postText, 120), image: upData.blob }] };
          }
        }
      }
      const r = await (await fetchWithTimeout('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sess.accessJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo: sess.did, collection: 'app.bsky.feed.post', record }),
      })).json();
      return { ok: Boolean(r.uri), err: r.uri ? '' : (r.message || r.error || 'Bluesky post error') };
    }
    if (acc.type === 'tiktok') {
      if (!effectiveImgUrl) return { ok: false, err: 'TikTok requires a public image or video URL' };
      const buf = await ensureMediaBuffer();
      const isVideo = (mediaMime || '').startsWith('video/') || /\.(mp4|webm|mov)(\?|$)/i.test(effectiveImgUrl);
      const endpoint = isVideo
        ? 'https://open.tiktokapis.com/v2/post/publish/video/init/'
        : 'https://open.tiktokapis.com/v2/post/publish/content/init/';
      const bodyPayload = isVideo
        ? {
            post_info: { title: strCut(text, 150), privacy_level: (c.privacy || 'PUBLIC_TO_EVERYONE').trim() },
            source_info: { source: 'PULL_FROM_URL', video_url: effectiveImgUrl },
          }
        : {
            post_info: { title: strCut(text, 90), description: strCut(text, 2200), privacy_level: (c.privacy || 'PUBLIC_TO_EVERYONE').trim() },
            source_info: { source: 'PULL_FROM_URL', photo_cover_index: 0, photo_images: [effectiveImgUrl] },
            post_mode: 'DIRECT_POST',
            media_type: 'PHOTO',
          };
      const r = await (await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${(c.token || '').trim()}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(bodyPayload),
      })).json();
      return { ok: Boolean(r.data?.publish_id), err: r.data?.publish_id ? '' : (r.error?.message || 'TikTok publish failed') };
    }
    if (acc.type === 'youtube') {
      if (!effectiveImgUrl) return { ok: false, err: 'YouTube Shorts requires a video upload or video URL' };
      const buf = await ensureMediaBuffer();
      if (!buf || !mediaMime.startsWith('video/')) {
        return { ok: false, err: 'YouTube requires a video file (use Video Editor or Video Automation to export video first).' };
      }
      const title = strCut(text.split('\n')[0] || text, 95) + ' #Shorts';
      const metadata = {
        snippet: { title, description: strCut(text, 4500), categoryId: '22' },
        status: { privacyStatus: (c.privacy || 'public').trim().toLowerCase() },
      };
      const boundary = 'jg_yt_' + crypto.randomBytes(8).toString('hex');
      const part1 = Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mediaMime}\r\n\r\n`);
      const part2 = Buffer.from(`\r\n--${boundary}--`);
      const payload = Buffer.concat([part1, buf, part2]);
      const r = await (await fetchWithTimeout('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status', {
        method: 'POST',
        headers: { Authorization: `Bearer ${(c.token || '').trim()}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
        body: payload,
      }, 45000)).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.error?.message || 'YouTube upload failed') };
    }
    if (acc.type === 'dailymotion') {
      if (!effectiveImgUrl) return { ok: false, err: 'Dailymotion requires a public video URL' };
      const r = await (await fetchWithTimeout('https://api.dailymotion.com/me/videos', {
        method: 'POST',
        headers: { Authorization: `Bearer ${(c.token || '').trim()}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          url: effectiveImgUrl,
          title: strCut(text.split('\n')[0] || text, 150),
          description: strCut(text, 2500),
          channel: (c.channel || 'news').trim(),
          published: 'true',
        }).toString(),
      })).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.error?.message || 'Dailymotion error') };
    }
    if (acc.type === 'linkedin') {
      let author = (c.author_urn || '').trim();
      if (!author.startsWith('urn:li:')) author = `urn:li:person:${author}`;
      const share = { shareCommentary: { text: strCut(text, 3000) }, shareMediaCategory: link ? 'ARTICLE' : 'NONE' };
      if (link) share.media = [{ status: 'READY', originalUrl: link }];
      const r = await (await fetchWithTimeout('https://api.linkedin.com/v2/ugcPosts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${(c.token || '').trim()}`, 'X-Restli-Protocol-Version': '2.0.0', 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, lifecycleState: 'PUBLISHED', specificContent: { 'com.linkedin.ugc.ShareContent': share }, visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' } }),
      })).json();
      return { ok: Boolean(r.id), err: r.id ? '' : (r.message || 'LinkedIn error') };
    }
  } catch (e) {
    return { ok: false, err: e.message || 'Publish error' };
  }
  return { ok: false, err: 'Unsupported platform' };
}

module.exports = {
  PLATFORM_META,
  testAccountCreds,
  publishAccount,
};
