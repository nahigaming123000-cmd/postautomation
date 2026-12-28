/* JavaGoat All-in-One Creator Studios & Interactive Tools */
(function () {
  var STUDIO_STATE = {
    trendingGeo: 'BD',
    trendingItems: [],
    carouselSlides: [],
    carouselTheme: { bg: '#0f172a', accent: '#ffd23f', text: '#ffffff', layout: 'ig' },
    pinImgUrl: '',
    alphaBlogImgs: [],
    veScenes: [
      { id: 1, title: 'Opening Hook', subtitle: 'Stop scrolling — watch this!', bg: '#0f172a', imgUrl: '', imgObj: null, duration: 3 }
    ],
    veAudioBuffer: null,
    veAudioName: '',
    veAspect: '9:16',
    vePlaying: false,
    vePreviewTimer: null,
    lastScriptHooks: [],
    lastQuizData: null,
    lastArticle: null,
    lastBloggerHtml: '',
    openCommId: '',
  };

  window.STUDIO_CARDS = [
    { id: 'new', title: 'Post from my gallery', desc: 'Photo, video or text, now or later', ico: 'new', badge: '' },
    { id: 'auto_ai', title: 'AI writes for me', desc: 'Fresh posts all day by itself', ico: 'auto', badge: '' },
    { id: 'auto_rss', title: 'Share from my website', desc: 'Every new article goes out', ico: 'website', badge: '' },
    { id: 'link_to_post', title: 'Turn a link into posts', desc: 'Any article, many posts', ico: 'accounts', badge: '' },
    { id: 'shorts_generator', title: 'Shorts Generator', desc: 'Up to 5 shorts at once, for YouTube and Facebook', ico: 'video_automation', badge: 'NEW' },
    { id: 'prompts_content', title: 'Prompts Content', desc: 'Before and after prompts, blog posts and reels', ico: 'prompts_content', badge: 'NEW' },
    { id: 'faceless_studio', title: 'Faceless Studio', desc: 'Premium videos on any topic, no face needed', ico: 'faceless_studio', badge: 'NEW' },
    { id: 'bilibili', title: 'Bilibili', desc: 'Videos and clips for Bilibili, in Chinese', ico: 'bilibili', badge: 'NEW' },
    { id: 'quiz_maker', title: 'Quiz Maker', desc: 'Quiz games on your blog, every day', ico: 'quiz_maker', badge: 'NEW' },
    { id: 'threads_grow', title: 'Threads Grow', desc: 'A 14, 21 or 30 day plan and link posts', ico: 'threads_grow', badge: 'NEW' },
    { id: 'audio_maker', title: 'Audio Maker', desc: '9 minute audio stories with a Part 2 for your blog', ico: 'audio_maker', badge: 'NEW' },
    { id: 'music_scripts', title: 'Music Scripts Maker', desc: 'Phonk, Funk and BGM for acemusic.ai', ico: 'music_scripts', badge: 'NEW' },
    { id: 'alpha_blogging', title: 'Alpha Blogging', desc: 'Your pictures become articles', ico: 'alpha_blogging', badge: 'NEW' },
    { id: 'pinterest_prompts', title: 'Pinterest Prompts', desc: 'Nail art prompts for Google Flow', ico: 'pinterest_prompts', badge: 'NEW' },
    { id: 'traffic_gainer', title: 'Traffic Gainer', desc: 'Reels that bring readers to your blog', ico: 'traffic_gainer', badge: 'NEW' },
    { id: 'wordpress', title: 'WordPress', desc: 'Articles and animal videos on your site', ico: 'wordpress', badge: 'NEW' },
    { id: 'video_editor', title: 'Video Editor', desc: 'Pictures, voice, music and subtitles', ico: 'video_editor', badge: 'NEW' },
    { id: 'scripts_maker', title: 'Scripts Maker', desc: '5 hooks, then a full video script', ico: 'scripts_maker', badge: 'NEW' },
    { id: 'voice_maker', title: 'Voice Maker', desc: 'Script into a voice over', ico: 'voice_maker', badge: 'NEW' },
    { id: 'bee_tiktok', title: 'Bee TikTok', desc: 'Long video into TikTok shorts', ico: 'bee_tiktok', badge: 'NEW' },
    { id: 'emulator_free', title: 'Emulator Free', desc: 'Android emulators on your own PC', ico: 'emulator_free', badge: 'NEW' },
    { id: 'video_automation', title: 'Video automation', desc: 'Short videos made on your device', ico: 'video_automation', badge: '' },
    { id: 'shorts_maker', title: 'Shorts Maker', desc: 'Turn a long video into shorts', ico: 'shorts_maker', badge: 'NEW' },
    { id: 'video_translator', title: 'Video Translator', desc: 'Your video in any language', ico: 'video_translator', badge: 'NEW' },
    { id: 'insta_carousel', title: 'Insta Carousel', desc: 'Swipe posts that people save', ico: 'insta_carousel', badge: 'NEW' },
    { id: 'fb_carousel', title: 'FB Carousel', desc: 'Slide posts for your Page', ico: 'fb_carousel', badge: 'NEW' },
    { id: 'pin_affiliate', title: 'Pin Affiliate', desc: 'Earn from Pinterest pins', ico: 'pin_affiliate', badge: 'NEW' },
    { id: 'pin_maker', title: 'Pin Maker', desc: 'Product photo into a tall pin', ico: 'pin_maker', badge: 'NEW' },
    { id: 'pin_blogger', title: 'Pin Blogger', desc: 'Article on your blog, pin on Pinterest', ico: 'pin_blogger', badge: 'NEW' },
    { id: 'news_maker', title: 'News Maker', desc: "Today's news on your blog and Page", ico: 'news_maker', badge: 'NEW' },
    { id: 'blogger', title: 'Blogger', desc: 'Full articles on your own blog', ico: 'blogger', badge: 'NEW' },
    { id: 'keyword_research', title: 'Keyword Research', desc: 'What people search, and how hard it is', ico: 'keyword_research', badge: 'NEW' },
    { id: 'aeo_checker', title: 'AEO Checker', desc: 'Can ChatGPT and Google AI quote you', ico: 'aeo_checker', badge: 'NEW' },
    { id: 'editor', title: 'Image Editor', desc: 'Design thumbnails, templates & text graphics', ico: 'editor', badge: '' },
    { id: 'community', title: 'Community', desc: 'Ask and share with other users', ico: 'community', badge: 'GROW' }
  ];

  function copyTxt(text, label) {
    navigator.clipboard.writeText(String(text || '')).then(function () {
      flash((label || 'Text') + ' copied to clipboard!');
    }).catch(function () {
      flash('Could not copy automatically — select and copy manually.', true);
    });
  }
  window.studioCopy = copyTxt;

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }
  window.studioDownload = downloadFile;

  window.sendToNewPost = function (text, imgUrl) {
    window.PENDING_DRAFT = { text: text || '', img: imgUrl || '' };
    goPage('new');
    setTimeout(function () {
      var ta = document.getElementById('postTxt');
      if (ta && window.PENDING_DRAFT) {
        ta.value = window.PENDING_DRAFT.text;
        document.getElementById('cc').textContent = ta.value.length + ' chars';
      }
      if (window.PENDING_DRAFT && window.PENDING_DRAFT.img) {
        window.SINGLE_IMG_URL = window.PENDING_DRAFT.img;
        var inp = document.getElementById('singleImgUrl');
        if (inp) inp.value = window.PENDING_DRAFT.img;
        if (typeof updateSinglePreview === 'function') updateSinglePreview();
      }
      window.PENDING_DRAFT = null;
    }, 60);
  };

  window.openStudioCard = function (id) {
    if (id === 'auto_ai') return openAutoPage('ai');
    if (id === 'auto_rss') return openAutoPage('rss');
    if (id === 'link_to_post') return openLinkToPostModal();
    goPage(id);
  };

  // ==================== TURN A LINK INTO POSTS MODAL ====================
  window.openLinkToPostModal = function () {
    var existing = document.getElementById('linkPostModal');
    if (existing) existing.remove();
    var m = document.createElement('div');
    m.id = 'linkPostModal';
    m.style.cssText = 'position:fixed;inset:0;z-index:450;background:rgba(15,23,42,.55);display:grid;place-items:center;padding:16px';
    m.innerHTML = '<div class="card" style="width:min(620px,100%);max-height:90vh;overflow:auto">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 style="margin:0">Turn a link into posts</h2><button class="btn sm ghost" onclick="document.getElementById(\'linkPostModal\').remove()">Close</button></div>'
      + '<p class="mu" style="margin-top:0">Paste any article, blog, or product link. We extract the title, cover photo, and generate ready-to-publish social posts.</p>'
      + '<label class="fl">Article or Page URL</label><input type="url" id="l2pUrl" placeholder="https://example.com/article">'
      + '<label class="fl">Style / Tone</label><select id="l2pTone"><option value="Engaging summary with key takeaways">Engaging summary + takeaways</option><option value="Thread-style breakdown">Thread-style breakdown</option><option value="News alert with call to action">News alert + CTA</option><option value="Short punchy hook for X & Bluesky">Short punchy hook</option></select>'
      + '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn" id="l2pBtn" onclick="runLinkToPost()">Extract &amp; Generate Posts</button></div>'
      + '<div id="l2pOut" style="margin-top:14px"></div></div>';
    document.body.appendChild(m);
  };

  window.runLinkToPost = async function () {
    var url = document.getElementById('l2pUrl').value.trim();
    var tone = document.getElementById('l2pTone').value;
    var out = document.getElementById('l2pOut');
    if (!url) { out.innerHTML = '<div class="mu" style="color:#dc2626">Enter a URL first.</div>'; return; }
    out.innerHTML = '<div class="mu">Reading webpage and generating posts...</div>';
    var r = await apiCall('link_to_posts', { url: url, tone: tone });
    if (!r.ok) { out.innerHTML = '<div style="color:#dc2626">' + esc(r.err || 'Failed') + '</div>'; return; }
    window._lastL2P = r;
    out.innerHTML = '<div style="padding:12px;border:1px solid var(--border);border-radius:12px;background:#faf6ec">'
      + (r.img ? '<img src="' + esc(r.img) + '" style="width:100%;max-height:180px;object-fit:cover;border-radius:10px;margin-bottom:10px">' : '')
      + '<b>' + esc(r.title || url) + '</b>'
      + '<div style="margin-top:10px;display:flex;flex-direction:column;gap:10px">'
      + (r.posts || []).map(function (p, idx) {
        return '<div class="card" style="padding:12px"><div style="font-size:11px;font-weight:800;color:var(--muted);margin-bottom:4px">' + esc(p.platform || ('Post #' + (idx + 1))) + '</div><div style="white-space:pre-wrap;font-size:13.5px">' + esc(p.text) + '</div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" onclick="document.getElementById(\'linkPostModal\').remove();sendToNewPost(window._lastL2P.posts[' + idx + '].text, window._lastL2P.img)">Use in New Post</button><button class="btn sm ghost" onclick="studioCopy(window._lastL2P.posts[' + idx + '].text,\'Post\')">Copy</button></div></div>';
      }).join('')
      + '</div></div>';
  };

  // ==================== TRENDING PAGE & HOME WIDGET ====================
  window.loadTrendingData = async function (geo, targetBoxId) {
    STUDIO_STATE.trendingGeo = geo || STUDIO_STATE.trendingGeo || 'BD';
    var box = document.getElementById(targetBoxId);
    if (box) box.innerHTML = '<div class="mu">Loading live trends for ' + esc(STUDIO_STATE.trendingGeo) + '...</div>';
    var r = await apiCall('get_trending', { geo: STUDIO_STATE.trendingGeo });
    if (!r.ok || !r.items) {
      if (box) box.innerHTML = '<div class="mu">Could not load trends right now.</div>';
      return;
    }
    STUDIO_STATE.trendingItems = r.items;
    if (targetBoxId === 'homeTrendingBox') {
      renderHomeTrendingBox();
    } else if (targetBoxId === 'trendingPageGrid') {
      renderTrendingPageGrid();
    }
  };

  window.renderHomeTrendingBox = function () {
    var box = document.getElementById('homeTrendingBox');
    if (!box) return;
    if (!STUDIO_STATE.trendingItems.length) {
      box.innerHTML = '<div class="mu" style="font-size:13px">Loading live searches...</div>';
      return;
    }
    box.innerHTML = '<div class="trend-chips">' + STUDIO_STATE.trendingItems.slice(0, 8).map(function (it, idx) {
      return '<button type="button" class="trend-chip" onclick="useTrendTopic(' + idx + ')"><span>' + esc(it.title) + '</span><span class="tr-vol">' + esc(it.traffic || '100+') + '</span></button>';
    }).join('') + '</div>';
  };

  window.useTrendTopic = async function (idx) {
    var it = STUDIO_STATE.trendingItems[idx];
    if (!it) return;
    flash('Creating post draft for "' + it.title + '"...');
    var r = await apiCall('gen_preview', { topic: it.title + (it.newsTitle ? ' - ' + it.newsTitle : ''), lang: 'English', withImg: true });
    if (r.ok) {
      sendToNewPost(r.caption + (it.link ? '\n\nRead more: ' + it.link : ''), it.img || r.image_url || '');
    } else {
      sendToNewPost(it.title + (it.newsTitle ? '\n\n' + it.newsTitle : '') + (it.link ? '\n\n' + it.link : ''), it.img || '');
    }
  };

  function renderTrendingPageGrid() {
    var box = document.getElementById('trendingPageGrid');
    if (!box) return;
    if (!STUDIO_STATE.trendingItems.length) {
      box.innerHTML = '<div class="card empty-box"><p class="mu">No trends loaded.</p></div>';
      return;
    }
    box.innerHTML = '<div class="grid-3">' + STUDIO_STATE.trendingItems.map(function (it, idx) {
      return '<div class="card" style="display:flex;flex-direction:column;gap:10px">'
        + (it.img ? '<img src="' + esc(it.img) + '" style="width:100%;height:140px;object-fit:cover;border-radius:12px" onerror="this.style.display=\'none\'">' : '')
        + '<div style="display:flex;justify-content:space-between;align-items:center"><span class="st-pill st-err">' + esc(it.traffic || 'Hot') + '</span><span class="mu" style="font-size:11.5px">' + esc(it.source || 'Google Trends') + '</span></div>'
        + '<h3 style="margin:0;font-size:16px">' + esc(it.title) + '</h3>'
        + (it.newsTitle ? '<p class="mu" style="margin:0;font-size:12.5px">' + esc(it.newsTitle) + '</p>' : '')
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto">'
        + '<button class="btn sm" onclick="useTrendTopic(' + idx + ')">Write Post</button>'
        + '<button class="btn sm ghost" onclick="goStudioWithTopic(\'news_maker\', STUDIO_STATE_REF.trendingItems[' + idx + '].title)">News Article</button>'
        + '<button class="btn sm dark" onclick="goStudioWithTopic(\'faceless_studio\', STUDIO_STATE_REF.trendingItems[' + idx + '].title)">Video Script</button>'
        + '</div></div>';
    }).join('') + '</div>';
  }
  window.STUDIO_STATE_REF = STUDIO_STATE;

  window.goStudioWithTopic = function (page, topic) {
    window._prefillTopic = topic || '';
    goPage(page);
  };

  function getPrefill(def) {
    var v = window._prefillTopic || '';
    window._prefillTopic = '';
    return v || def || '';
  }

  // ==================== GENERIC GEMINI STUDIO RUNNER ====================
  window.runStudioPrompt = async function (studioKey, payload, renderResultFn) {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card"><div class="mu"><i class="fas fa-spinner fa-spin"></i> Working with Gemini AI...</div></div>';
    try {
      var r = await apiCall('run_studio', Object.assign({ studio: studioKey }, payload || {}));
      if (!r.ok) {
        out.innerHTML = '<div class="card" style="border-color:#fca5a5;background:#fef2f2;color:#991b1b"><b>Error:</b> ' + esc(r.err || 'Request failed') + '</div>';
        return null;
      }
      window._lastStudioResult = r;
      renderResultFn(r, out);
      return r;
    } catch (e) {
      out.innerHTML = '<div class="card" style="border-color:#fca5a5;background:#fef2f2;color:#991b1b">' + esc(e.message) + '</div>';
      return null;
    }
  };

  // ==================== INDIVIDUAL STUDIO RENDERERS ====================
  function studioHeader(id, title, subtitle) {
    return '<a class="back-link" onclick="goPage(\'home\')">&larr; Back to Home</a>'
      + '<div class="top-bar"><div class="page-head">' + navSvg(id) + '<div><h1>' + title + '</h1><div class="mu">' + subtitle + '</div></div></div></div>';
  }

  function wpSiteOptions() {
    var sites = Object.entries((APP && APP.wpSites) || {});
    if (!sites.length) return '<option value="">No WordPress site saved (add in WordPress page)</option>';
    return sites.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1].name || p[1].url) + '</option>'; }).join('');
  }

  function blgSiteOptions() {
    var blogs = Object.entries((APP && APP.bloggerBlogs) || {});
    if (!blogs.length) return '<option value="">No Blogger blog connected (connect in Blogger page)</option>';
    return blogs.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1].name || p[1].url || ('Blog ' + p[0])) + '</option>'; }).join('');
  }

  function renderArticleResult(r, out, defaultTitle) {
    var d = r.data || {};
    STUDIO_STATE.lastArticle = {
      title: d.title || defaultTitle || 'Article',
      html: d.html || ('<p>' + esc(d.content || d.raw || '') + '</p>'),
      excerpt: d.metaDescription || '',
      labels: d.tags || d.labels || [],
      imageUrl: r.imageUrl || d.imageUrl || '',
      socialPost: d.socialPost || d.caption || '',
    };
    var art = STUDIO_STATE.lastArticle;
    out.innerHTML = '<div class="card">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">'
      + '<h2 style="margin:0">' + esc(art.title) + '</h2>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<button class="btn sm" onclick="studioCopy(STUDIO_STATE_REF.lastArticle.html,\'HTML Article\')">Copy HTML</button>'
      + '<button class="btn sm ghost" onclick="studioDownload(\'article.html\', STUDIO_STATE_REF.lastArticle.html, \'text/html\')">Download .html</button>'
      + (art.socialPost ? '<button class="btn sm dark" onclick="sendToNewPost(STUDIO_STATE_REF.lastArticle.socialPost, STUDIO_STATE_REF.lastArticle.imageUrl)">Send to Social Post</button>' : '')
      + '</div></div>'
      + (art.imageUrl ? '<img src="' + esc(art.imageUrl) + '" style="max-width:100%;max-height:240px;border-radius:12px;margin-bottom:12px">' : '')
      + (art.labels && art.labels.length ? '<div style="margin-bottom:10px">' + art.labels.map(function (t) { return '<span class="st-pill st-wait" style="margin-right:5px">' + esc(t) + '</span>'; }).join('') + '</div>' : '')
      + '<div class="article-preview" style="background:#faf6ec;padding:16px;border-radius:14px;border:1px solid var(--border);line-height:1.6">' + art.html + '</div>'
      + '<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<select id="artWpSel" style="flex:1;min-width:190px">' + wpSiteOptions() + '</select>'
      + '<button class="btn sm" onclick="publishLastArticleToWp(\'draft\')">Save WP Draft</button>'
      + '<button class="btn sm dark" onclick="publishLastArticleToWp(\'publish\')">Publish to WordPress</button>'
      + '</div>'
      + '<div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<select id="artBlgSel" style="flex:1;min-width:190px">' + blgSiteOptions() + '</select>'
      + '<button class="btn sm ghost" onclick="publishLastArticleToBlogger()">Publish to Blogger</button>'
      + '</div></div>';
  }

  window.publishLastArticleToWp = async function (status) {
    if (!STUDIO_STATE.lastArticle) return;
    var siteId = document.getElementById('artWpSel') ? document.getElementById('artWpSel').value : '';
    if (!siteId) { flash('Save a WordPress site in the WordPress page first.', true); return; }
    flash('Publishing to WordPress...');
    var r = await apiCall('wp_publish', { siteId: siteId, status: status, post: STUDIO_STATE.lastArticle });
    flash(r.msg || r.err, !r.ok);
  };

  window.publishLastArticleToBlogger = async function () {
    if (!STUDIO_STATE.lastArticle) return;
    var blogKey = document.getElementById('artBlgSel') ? document.getElementById('artBlgSel').value : '';
    if (!blogKey) {
      flash('Connect your blog in the Blogger page first (or click Copy HTML above).', true);
      return;
    }
    flash('Publishing to Blogger...');
    var r = await apiCall('blogger_publish', { blogKey: blogKey, token: window.GMAIL_BLOGGER_TOKEN || '', post: STUDIO_STATE.lastArticle });
    if (r && r.apiDisabledUrl) window.BLOGGER_DISABLED_URL = r.apiDisabledUrl;
    flash(r.msg || r.err, !r.ok);
  };

  // ==================== CAROUSEL RENDERER (INSTA & FB) ====================
  function drawCarouselSlideCanvas(canvas, slide, idx, total, theme) {
    var ctx = canvas.getContext('2d');
    var w = 1080, h = 1080;
    canvas.width = w; canvas.height = h;
    var bg = theme.bg || '#0f172a';
    var acc = theme.accent || '#ffd23f';
    var txt = theme.text || '#ffffff';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle accent bar & corner decoration
    ctx.fillStyle = acc;
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(64, 72, 110, 12);

    // Slide pill
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.roundRect(w - 190, 56, 126, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 26px DM Sans, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((idx + 1) + ' / ' + total, w - 127, 89);

    // Title
    ctx.fillStyle = txt;
    ctx.textAlign = 'left';
    ctx.font = '900 62px DM Sans, Arial, sans-serif';
    var titleWords = String(slide.heading || '').split(/\s+/);
    var tLines = [], cur = '';
    titleWords.forEach(function (word) {
      var cand = cur ? cur + ' ' + word : word;
      if (ctx.measureText(cand).width < w - 140) cur = cand;
      else { if (cur) tLines.push(cur); cur = word; }
    });
    if (cur) tLines.push(cur);
    tLines.slice(0, 3).forEach(function (ln, i) {
      ctx.fillText(ln, 64, 210 + i * 78);
    });

    // Body
    ctx.font = '500 38px DM Sans, Arial, sans-serif';
    ctx.globalAlpha = 0.92;
    var bWords = String(slide.body || '').split(/\s+/);
    var bLines = [], bCur = '';
    bWords.forEach(function (word) {
      var cand = bCur ? bCur + ' ' + word : word;
      if (ctx.measureText(cand).width < w - 140) bCur = cand;
      else { if (bCur) bLines.push(bCur); bCur = word; }
    });
    if (bCur) bLines.push(bCur);
    var bodyStart = 230 + Math.min(3, tLines.length) * 82 + 40;
    bLines.slice(0, 6).forEach(function (ln, i) {
      ctx.fillText(ln, 64, bodyStart + i * 54);
    });
    ctx.globalAlpha = 1;

    // Footer CTA
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, h - 108, w, 108);
    ctx.fillStyle = acc;
    ctx.font = 'bold 28px DM Sans, Arial, sans-serif';
    ctx.fillText((APP && APP.name ? '@' + APP.name : 'JavaGoat') + '  •  ' + (idx === total - 1 ? 'Save & Share!' : 'Swipe →'), 64, h - 44);
  }

  window.renderCarouselCards = function () {
    var box = document.getElementById('carouselSlidesBox');
    if (!box) return;
    var slides = STUDIO_STATE.carouselSlides || [];
    if (!slides.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="grid-3">' + slides.map(function (sl, i) {
      return '<div class="card" style="padding:14px">'
        + '<canvas id="carCan_' + i + '" style="width:100%;border-radius:12px;border:1px solid var(--border)"></canvas>'
        + '<label class="fl">Slide #' + (i + 1) + ' Heading</label><input type="text" value="' + esc(sl.heading) + '" oninput="STUDIO_STATE_REF.carouselSlides[' + i + '].heading=this.value;redrawCarouselSlide(' + i + ')">'
        + '<label class="fl">Slide Body</label><textarea rows="3" oninput="STUDIO_STATE_REF.carouselSlides[' + i + '].body=this.value;redrawCarouselSlide(' + i + ')">' + esc(sl.body) + '</textarea>'
        + '<div style="display:flex;gap:6px;margin-top:8px"><button class="btn sm" onclick="downloadCarSlide(' + i + ')">Download PNG</button><button class="btn sm dark" onclick="useCarSlideInPost(' + i + ')">Use Slide in Post</button></div>'
        + '</div>';
    }).join('') + '</div>';
    slides.forEach(function (sl, i) { window.redrawCarouselSlide(i); });
  };

  window.redrawCarouselSlide = function (i) {
    var c = document.getElementById('carCan_' + i);
    if (!c) return;
    drawCarouselSlideCanvas(c, STUDIO_STATE.carouselSlides[i], i, STUDIO_STATE.carouselSlides.length, STUDIO_STATE.carouselTheme);
  };

  window.downloadCarSlide = function (i) {
    var c = document.getElementById('carCan_' + i);
    if (!c) return;
    var a = document.createElement('a');
    a.download = 'carousel-slide-' + (i + 1) + '.png';
    a.href = c.toDataURL('image/png');
    a.click();
  };

  window.downloadAllCarSlides = function () {
    (STUDIO_STATE.carouselSlides || []).forEach(function (_, i) {
      setTimeout(function () { window.downloadCarSlide(i); }, i * 250);
    });
  };

  window.useCarSlideInPost = async function (i) {
    var c = document.getElementById('carCan_' + i);
    if (!c) return;
    flash('Uploading slide #' + (i + 1) + '...');
    var r = await apiCall('upload_media', { dataUrl: c.toDataURL('image/jpeg', 0.9) });
    if (r.ok) sendToNewPost(window._carouselCaption || '', r.url);
    else flash(r.err || 'Upload failed', true);
  };

  // ==================== VOICE & AUDIO SYNTHESIS ====================
  window.speakText = function (text, rate, pitch, voiceIdx) {
    if (!('speechSynthesis' in window)) { flash('Browser speech synthesis not supported.', true); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(text || ''));
    var voices = window.speechSynthesis.getVoices();
    if (voices[voiceIdx]) u.voice = voices[voiceIdx];
    u.rate = Number(rate || 1);
    u.pitch = Number(pitch || 1);
    window.speechSynthesis.speak(u);
  };

  window.stopSpeak = function () {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  // ==================== ON-DEVICE CANVAS VIDEO ENGINE ====================
  function drawVideoFrame(canvas, scene, progress, totalScenes, sceneIndex) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.fillStyle = scene.bg || '#0f172a';
    ctx.fillRect(0, 0, w, h);

    if (scene.imgObj) {
      var zoom = 1 + 0.08 * progress;
      var iw = scene.imgObj.width || w, ih = scene.imgObj.height || h;
      var scale = Math.max(w / iw, h / ih) * zoom;
      var dw = iw * scale, dh = ih * scale;
      ctx.drawImage(scene.imgObj, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    // Cinematic dark gradient scrim
    var grd = ctx.createLinearGradient(0, h * 0.45, 0, h);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    // Top branding pill
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.roundRect(40, 44, 240, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#1e1a12';
    ctx.font = 'bold 24px DM Sans, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((APP && APP.name ? APP.name : 'JavaGoat').slice(0, 14), 160, 75);

    // Scene indicator
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(40, 16, w - 80, 6);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(40, 16, ((sceneIndex + progress) / Math.max(1, totalScenes)) * (w - 80), 6);

    // Title badge
    if (scene.title) {
      ctx.fillStyle = '#ffd23f';
      ctx.textAlign = 'center';
      ctx.font = '900 ' + Math.round(w * 0.048) + 'px DM Sans, Arial, sans-serif';
      ctx.fillText(String(scene.title).slice(0, 32), w / 2, h * 0.72);
    }

    // Subtitles
    if (scene.subtitle) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      var fSize = Math.round(w * 0.042);
      ctx.font = '800 ' + fSize + 'px DM Sans, Arial, sans-serif';
      var words = String(scene.subtitle).split(/\s+/), lines = [], cur = '';
      words.forEach(function (wd) {
        var cand = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(cand).width < w - 100) cur = cand;
        else { if (cur) lines.push(cur); cur = wd; }
      });
      if (cur) lines.push(cur);
      lines.slice(0, 3).forEach(function (ln, li) {
        ctx.fillText(ln, w / 2, h * 0.8 + li * (fSize * 1.28));
      });
    }
  }

  window.renderVeSceneList = function () {
    var box = document.getElementById('veScenesBox');
    if (!box) return;
    box.innerHTML = STUDIO_STATE.veScenes.map(function (sc, i) {
      return '<div class="card" style="padding:12px;margin-bottom:10px">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>Scene #' + (i + 1) + '</b><div style="display:flex;gap:6px"><button class="btn sm ghost" onclick="previewSingleVeScene(' + i + ')">Preview</button><button class="btn sm ghost" onclick="STUDIO_STATE_REF.veScenes.splice(' + i + ',1);renderVeSceneList()">Remove</button></div></div>'
        + '<div class="row-2"><div><label class="fl" style="margin-top:0">Headline</label><input type="text" value="' + esc(sc.title) + '" oninput="STUDIO_STATE_REF.veScenes[' + i + '].title=this.value"></div>'
        + '<div><label class="fl" style="margin-top:0">Duration (sec)</label><input type="number" min="1" max="20" value="' + (sc.duration || 3) + '" oninput="STUDIO_STATE_REF.veScenes[' + i + '].duration=Math.max(1,+this.value)"></div></div>'
        + '<label class="fl">Subtitle / Narration Text</label><input type="text" value="' + esc(sc.subtitle) + '" oninput="STUDIO_STATE_REF.veScenes[' + i + '].subtitle=this.value">'
        + '<div class="row-2" style="margin-top:8px"><div><label class="fl" style="margin-top:0">Picture Upload</label><input type="file" accept="image/*" onchange="loadVeSceneFile(' + i + ',this)"></div>'
        + '<div><label class="fl" style="margin-top:0">Or Image URL</label><input type="url" value="' + esc(sc.imgUrl || '') + '" placeholder="https://..." onchange="loadVeSceneUrl(' + i + ',this.value)"></div></div>'
        + '</div>';
    }).join('');
    previewSingleVeScene(0);
  };

  window.previewSingleVeScene = function (i) {
    var c = document.getElementById('vePreviewCanvas');
    if (!c || !STUDIO_STATE.veScenes[i]) return;
    var dims = STUDIO_STATE.veAspect === '16:9' ? [1280, 720] : (STUDIO_STATE.veAspect === '1:1' ? [1080, 1080] : [720, 1280]);
    c.width = dims[0]; c.height = dims[1];
    drawVideoFrame(c, STUDIO_STATE.veScenes[i], 0.5, STUDIO_STATE.veScenes.length, i);
  };

  window.loadVeSceneFile = function (i, inp) {
    if (!inp.files || !inp.files[0]) return;
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        STUDIO_STATE.veScenes[i].imgObj = im;
        STUDIO_STATE.veScenes[i].imgUrl = rd.result;
        previewSingleVeScene(i);
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(inp.files[0]);
  };

  window.loadVeSceneUrl = function (i, url) {
    STUDIO_STATE.veScenes[i].imgUrl = url;
    if (!url) { STUDIO_STATE.veScenes[i].imgObj = null; return; }
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () { STUDIO_STATE.veScenes[i].imgObj = im; previewSingleVeScene(i); };
    im.src = corsSafeSrc(url);
  };

  window.addVeScene = function (title, subtitle, imgUrl) {
    var sc = { id: Date.now() + Math.random(), title: title || 'New Scene', subtitle: subtitle || 'Key point here', bg: '#1e293b', imgUrl: imgUrl || '', imgObj: null, duration: 3 };
    STUDIO_STATE.veScenes.push(sc);
    if (imgUrl) loadVeSceneUrl(STUDIO_STATE.veScenes.length - 1, imgUrl);
    renderVeSceneList();
  };

  window.loadVeAudioFile = function (inp) {
    if (!inp.files || !inp.files[0]) return;
    STUDIO_STATE.veAudioName = inp.files[0].name;
    var rd = new FileReader();
    rd.onload = async function () {
      var ac = new (window.AudioContext || window.webkitAudioContext)();
      STUDIO_STATE.veAudioBuffer = await ac.decodeAudioData(rd.result.slice(0));
      var lbl = document.getElementById('veAudioLbl');
      if (lbl) lbl.textContent = 'Loaded audio: ' + STUDIO_STATE.veAudioName;
    };
    rd.readAsArrayBuffer(inp.files[0]);
  };

  window.exportVeVideo = async function (andUseInPost) {
    var c = document.getElementById('vePreviewCanvas');
    var st = document.getElementById('veStatus');
    if (!c || !STUDIO_STATE.veScenes.length) return;
    if (typeof MediaRecorder === 'undefined') { flash('MediaRecorder not supported in this browser.', true); return; }

    var dims = STUDIO_STATE.veAspect === '16:9' ? [1280, 720] : (STUDIO_STATE.veAspect === '1:1' ? [1080, 1080] : [720, 1280]);
    c.width = dims[0]; c.height = dims[1];

    // Preload any URL images that aren't loaded yet
    for (var k = 0; k < STUDIO_STATE.veScenes.length; k++) {
      var s = STUDIO_STATE.veScenes[k];
      if (s.imgUrl && !s.imgObj) {
        await new Promise(function (resolve) {
          var im = new Image(); im.crossOrigin = 'anonymous';
          im.onload = function () { s.imgObj = im; resolve(); };
          im.onerror = resolve;
          im.src = corsSafeSrc(s.imgUrl);
        });
      }
    }

    var stream = c.captureStream(30);
    var audioSrc = null;
    if (STUDIO_STATE.veAudioBuffer) {
      var ac = new (window.AudioContext || window.webkitAudioContext)();
      var dest = ac.createMediaStreamDestination();
      audioSrc = ac.createBufferSource();
      audioSrc.buffer = STUDIO_STATE.veAudioBuffer;
      audioSrc.connect(dest);
      dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      audioSrc.start(0);
    }

    var mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    var rec = new MediaRecorder(stream, { mimeType: mime });
    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size > 0) chunks.push(e.data); };
    rec.onstop = function () {
      if (audioSrc) try { audioSrc.stop(); } catch (e) {}
      var blob = new Blob(chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(blob);
      if (st) st.innerHTML = 'Video ready! <a class="btn sm" href="' + url + '" download="javagoat-video.webm">Download .webm Video</a>'
        + ' <video src="' + url + '" controls style="width:100%;max-height:300px;margin-top:10px;border-radius:12px"></video>';
      if (andUseInPost) {
        var a = document.createElement('a'); a.href = url; a.download = 'javagoat-video.webm'; a.click();
        flash('Video exported! You can upload the downloaded video or host it for YouTube/TikTok.');
      }
    };

    rec.start();
    var scenes = STUDIO_STATE.veScenes;
    for (var idx = 0; idx < scenes.length; idx++) {
      var durMs = Math.max(1000, (scenes[idx].duration || 3) * 1000);
      var start = performance.now();
      while (performance.now() - start < durMs) {
        var p = Math.min(1, (performance.now() - start) / durMs);
        drawVideoFrame(c, scenes[idx], p, scenes.length, idx);
        if (st) st.textContent = 'Rendering scene ' + (idx + 1) + ' of ' + scenes.length + '...';
        await new Promise(function (r) { setTimeout(r, 33); });
      }
    }
    rec.stop();
  };

  window.sendScenesToVideoEditor = function (scenesArr) {
    STUDIO_STATE.veScenes = (scenesArr || []).map(function (sc, i) {
      return {
        id: Date.now() + i,
        title: sc.title || sc.heading || ('Scene ' + (i + 1)),
        subtitle: sc.narration || sc.subtitle || sc.caption || '',
        bg: ['#0f172a', '#1e1b4b', '#312e81', '#14532d', '#7c2d12'][i % 5],
        imgUrl: sc.imgUrl || sc.imageUrl || '',
        imgObj: null,
        duration: Number(sc.duration || 4),
      };
    });
    goPage('video_editor');
  };

  // ==================== MAIN STUDIO PAGE ROUTER ====================
  window.renderStudioPage = function (page) {
    var root = document.getElementById('pageRoot');

    // 1. TRENDING
    if (page === 'trending') {
      root.innerHTML = studioHeader('trending', 'Trending now', 'Real-time Google Trends with instant social & blog content generation.')
        + '<div class="card" style="margin-bottom:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">'
        + '<label class="fl" style="margin:0">Country:</label>'
        + '<select id="trGeoSel" style="width:auto;min-width:190px" onchange="loadTrendingData(this.value,\'trendingPageGrid\')">'
        + [['BD','Bangladesh'],['US','United States'],['IN','India'],['GB','United Kingdom'],['PK','Pakistan'],['CA','Canada'],['AU','Australia']].map(function (c) {
          return '<option value="' + c[0] + '" ' + (STUDIO_STATE.trendingGeo === c[0] ? 'selected' : '') + '>' + c[1] + ' (' + c[0] + ')</option>';
        }).join('')
        + '</select><button class="btn sm" onclick="loadTrendingData(document.getElementById(\'trGeoSel\').value,\'trendingPageGrid\')">Refresh Trends</button></div>'
        + '<div id="trendingPageGrid"></div>';
      loadTrendingData(STUDIO_STATE.trendingGeo, 'trendingPageGrid');
      return true;
    }

    // 2. LEARN EARN
    if (page === 'learn_earn') {
      var doneMap = JSON.parse(localStorage.getItem('jg_learn_done') || '{}');
      var tracks = [
        { k: 'pin_aff', title: 'Pinterest Affiliate Engine', rev: '$300–$1,500/mo', steps: ['Connect Pinterest board in Accounts', 'Use Pin Affiliate to extract high-intent product pins', 'Render tall 1000x1500 pins & schedule 5/day'] },
        { k: 'blog_aeo', title: 'Blog + AEO Search Traffic', rev: '$500–$3,000/mo', steps: ['Find low-difficulty queries in Keyword Research', 'Publish SEO articles via WordPress / Blogger / News Maker', 'Verify FAQ Schema & AI citations in AEO Checker'] },
        { k: 'faceless', title: 'Faceless Shorts & Reels', rev: '$400–$2,500/mo', steps: ['Generate 5 hooks in Scripts Maker or Shorts Generator', 'Build narrated clips in Faceless Studio & Video Editor', 'Cross-post to YouTube Shorts, TikTok & Instagram'] },
        { k: 'threads', title: '30-Day Threads Funnel', rev: '$200–$1,000/mo', steps: ['Connect Threads & X in Accounts', 'Generate a 30-day growth plan in Threads Grow', 'Queue daily value + soft-link posts automatically'] }
      ];
      root.innerHTML = studioHeader('learn_earn', 'Learn &amp; Earn', 'Actionable creator playbooks connecting JavaGoat studios to real revenue streams.')
        + '<div class="grid-2-eq">' + tracks.map(function (tr) {
          return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">' + tr.title + '</h3><span class="st-pill st-ok">' + tr.rev + '</span></div>'
            + '<div style="margin-top:12px">' + tr.steps.map(function (st, i) {
              var key = tr.k + '_' + i;
              return '<label class="ck"><input type="checkbox" ' + (doneMap[key] ? 'checked' : '') + ' onchange="var m=JSON.parse(localStorage.getItem(\'jg_learn_done\')||\'{}\');m[\'' + key + '\']=this.checked;localStorage.setItem(\'jg_learn_done\',JSON.stringify(m))"> <span>' + st + '</span></label>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
      return true;
    }

    // 3. PROMPTS CONTENT
    if (page === 'prompts_content') {
      root.innerHTML = studioHeader('prompts_content', 'Prompts Content', 'Generate Before & After AI prompts, a matching blog post, and Reel captions.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Topic or Transformation Idea</label><input type="text" id="stTopic" value="' + esc(getPrefill('AI photo restoration & cinematic portrait')) + '">'
        + '<label class="fl">Target Platform</label><select id="stPlat"><option>Instagram Reels &amp; Blog</option><option>Facebook Reels &amp; WordPress</option><option>YouTube Shorts &amp; Pinterest</option></select>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'prompts_content\',{topic:val(\'stTopic\'),platform:val(\'stPlat\')},renderPromptsContentOut)">Generate Prompts Pack</button></div>'
        + '<div id="studioOut"><div class="card mu">Enter a visual transformation or AI prompt topic to generate Before/After prompts, blog post &amp; reel hook.</div></div></div>';
      return true;
    }

    // 4. FACELESS STUDIO
    if (page === 'faceless_studio') {
      root.innerHTML = studioHeader('faceless_studio', 'Faceless Studio', 'Create premium faceless video storyboards, AI scene images &amp; export video.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Video Topic</label><textarea id="stTopic" rows="3" placeholder="e.g. 5 Hidden AI Tools Changing Freelancing in 2026">' + esc(getPrefill('')) + '</textarea>'
        + '<div class="row-2"><div><label class="fl">Visual Style</label><select id="stStyle"><option>Dark Cinematic Documentary</option><option>Modern Tech Minimal</option><option>High-Energy Viral Facts</option><option>Calm Storytelling</option></select></div>'
        + '<div><label class="fl">Duration</label><select id="stDur"><option value="30">30 seconds (4 scenes)</option><option value="45" selected>45 seconds (5 scenes)</option><option value="60">60 seconds (6 scenes)</option></select></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'faceless_studio\',{topic:val(\'stTopic\'),style:val(\'stStyle\'),duration:val(\'stDur\')},renderFacelessOut)">Build Faceless Video</button></div>'
        + '<div id="studioOut"><div class="card mu">Generate a complete scene-by-scene script with visuals, then render directly to video.</div></div></div>';
      return true;
    }

    // 5. SHORTS GENERATOR
    if (page === 'shorts_generator') {
      root.innerHTML = studioHeader('shorts_generator', 'Shorts Generator', 'Generate up to 5 viral Shorts &amp; Reels scripts at once for YouTube and Facebook.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Niche or Topic</label><input type="text" id="stTopic" value="' + esc(getPrefill('')) + '" placeholder="e.g. Daily tech productivity hacks">'
        + '<div class="row-2"><div><label class="fl">Number of Shorts</label><select id="stCount"><option value="3">3 Shorts</option><option value="5" selected>5 Shorts</option></select></div>'
        + '<div><label class="fl">Language</label><input type="text" id="stLang" value="English"></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'shorts_generator\',{topic:val(\'stTopic\'),count:val(\'stCount\'),lang:val(\'stLang\')},renderShortsGenOut)">Generate 5 Shorts</button></div>'
        + '<div id="studioOut"><div class="card mu">Generate multiple ready-to-shoot Shorts with hooks, scripts, titles, and hashtags.</div></div></div>';
      return true;
    }

    // 6. THREADS GROW
    if (page === 'threads_grow') {
      root.innerHTML = studioHeader('threads_grow', 'Threads Grow', 'Create a 14, 21, or 30 day Threads growth &amp; link-posting plan — and auto-schedule it.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Your Niche / Offer</label><input type="text" id="stTopic" placeholder="e.g. AI automation tips &amp; SaaS growth">'
        + '<div class="row-2"><div><label class="fl">Plan Length</label><select id="stDays"><option value="14">14 Days</option><option value="21">21 Days</option><option value="30" selected>30 Days</option></select></div>'
        + '<div><label class="fl">Website / Link to Promote</label><input type="url" id="stLink" placeholder="https://yoursite.com"></div></div>'
        + '<label class="fl">Accounts to Auto-Schedule Plan (optional)</label>' + accCheckboxesHtml('tgacc')
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'threads_grow\',{topic:val(\'stTopic\'),days:val(\'stDays\'),link:val(\'stLink\')},renderThreadsGrowOut)">Generate Growth Plan</button></div>'
        + '<div id="studioOut"><div class="card mu">Build your multi-day Threads plan and queue every day automatically.</div></div></div>';
      return true;
    }

    // 7. AUDIO MAKER
    if (page === 'audio_maker') {
      root.innerHTML = studioHeader('audio_maker', 'Audio Maker', 'Create 9-minute audio stories with a Part 2 blog continuation &amp; live voice playback.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Story / Episode Topic</label><textarea id="stTopic" rows="3" placeholder="e.g. The untold story behind midnight coding startups..."></textarea>'
        + '<div class="row-2"><div><label class="fl">Genre / Style</label><select id="stStyle"><option>Mystery &amp; Storytelling</option><option>Documentary Narrative</option><option>Motivational Audio Essay</option><option>Tech Deep Dive</option></select></div>'
        + '<div><label class="fl">Language</label><input type="text" id="stLang" value="English"></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'audio_maker\',{topic:val(\'stTopic\'),style:val(\'stStyle\'),lang:val(\'stLang\')},renderAudioMakerOut)">Generate Audio Story + Part 2</button></div>'
        + '<div id="studioOut"><div class="card mu">Generates Part 1 audio narration + Part 2 blog continuation with instant speech playback.</div></div></div>';
      return true;
    }

    // 8. MUSIC SCRIPTS
    if (page === 'music_scripts') {
      root.innerHTML = studioHeader('music_scripts', 'Music Scripts Maker', 'Generate Phonk, Funk &amp; BGM prompts and structured arrangements for acemusic.ai.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Genre</label><select id="stGenre"><option>Brazilian Phonk</option><option>Aggressive Drift Phonk</option><option>Funk Automotivo</option><option>Chill Lo-Fi Study BGM</option><option>Epic Cinematic Trailer BGM</option></select>'
        + '<label class="fl">Mood / Theme</label><input type="text" id="stTopic" placeholder="e.g. Midnight Tokyo car edit, 145 BPM, heavy 808 cowbell">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'music_scripts\',{genre:val(\'stGenre\'),topic:val(\'stTopic\')},renderMusicScriptsOut)">Generate Music Script</button></div>'
        + '<div id="studioOut"><div class="card mu">Creates ready-to-paste style prompts, BPM/key specs, and arrangement tags for AI music tools.</div></div></div>';
      return true;
    }

    // 9. VIDEO AUTOMATION (ON-DEVICE)
    if (page === 'video_automation') {
      root.innerHTML = studioHeader('video_automation', 'Video automation', 'Create and render short branded videos directly on your device.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Video Topic or News Headline</label><input type="text" id="stTopic" value="' + esc(getPrefill('3 AI Habits That Save 2 Hours Daily')) + '">'
        + '<div class="row-2"><div><label class="fl">Aspect Ratio</label><select id="vaAspect"><option value="9:16" selected>9:16 (Reels / Shorts / TikTok)</option><option value="1:1">1:1 (Square Feed)</option><option value="16:9">16:9 (YouTube Landscape)</option></select></div>'
        + '<div><label class="fl">Language</label><input type="text" id="stLang" value="English"></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runVideoAutomation()">Generate &amp; Render Video on Device</button></div>'
        + '<div id="studioOut"><div class="card mu">Generates scenes, fetches visuals, renders animated subtitles &amp; branding onto canvas, and exports .webm video.</div></div></div>';
      return true;
    }

    // 10. SHORTS MAKER
    if (page === 'shorts_maker') {
      root.innerHTML = studioHeader('shorts_maker', 'Shorts Maker', 'Turn any long video transcript, script, or article URL into punchy short clips.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Paste Long Script / Transcript (or Article URL)</label><textarea id="stSource" rows="6" placeholder="Paste full transcript or https://..."></textarea>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'shorts_maker\',{source:val(\'stSource\')},renderShortsMakerOut)">Extract Short Clips</button></div>'
        + '<div id="studioOut"><div class="card mu">Finds the highest-retention moments and formats them into ready-to-publish short scripts.</div></div></div>';
      return true;
    }

    // 11. PIN AFFILIATE
    if (page === 'pin_affiliate') {
      root.innerHTML = studioHeader('pin_affiliate', 'Pin Affiliate', 'Turn affiliate product links into tall branded Pins &amp; high-converting Pin copy.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Affiliate Product URL (optional)</label><div style="display:flex;gap:8px"><input type="url" id="paUrl" placeholder="https://amazon.com/... or product page"><button class="btn ghost" onclick="fetchPinProduct()">Fetch</button></div>'
        + '<label class="fl">Product Name / Niche</label><input type="text" id="stTopic" placeholder="e.g. Minimalist Desk Lamp">'
        + '<label class="fl">Product Image URL (or upload below)</label><input type="url" id="paImg" placeholder="https://...">'
        + '<input type="file" accept="image/*" style="margin-top:8px" onchange="uploadPinImg(this,\'paImg\')">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runPinAffiliate()">Generate Affiliate Pin</button></div>'
        + '<div id="studioOut"><div class="card mu">Generates SEO Pin title, affiliate disclosure, tall 1000x1500 Pin graphic &amp; 1-click Pinterest publish.</div></div></div>';
      return true;
    }

    // 12. PIN MAKER
    if (page === 'pin_maker') {
      root.innerHTML = studioHeader('pin_maker', 'Pin Maker', 'Turn any product photo into a crisp 1000x1500 tall Pinterest Pin.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Pin Headline</label><input type="text" id="pmTitle" value="5 Minimalist Home Office Upgrades">'
        + '<div class="row-2"><div><label class="fl">Top Badge</label><input type="text" id="pmBadge" value="TOP PICK"></div><div><label class="fl">Bottom CTA</label><input type="text" id="pmCta" value="Save &amp; Shop Now"></div></div>'
        + '<label class="fl">Background Photo URL</label><input type="url" id="pmImg" placeholder="https://...">'
        + '<label class="fl">Or Upload Product Photo</label><input type="file" accept="image/*" onchange="uploadPinImg(this,\'pmImg\')">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="renderTallPinNow()">Render 1000x1500 Pin</button></div>'
        + '<div id="studioOut"><div class="card mu">Your rendered 1000x1500 Pinterest Pin will appear here ready to download or post.</div></div></div>';
      return true;
    }

    // 13. VIDEO TRANSLATOR
    if (page === 'video_translator') {
      root.innerHTML = studioHeader('video_translator', 'Video Translator', 'Translate video scripts, captions, or SRT subtitles into any language.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Target Language</label><input type="text" id="stLang" value="Bengali" placeholder="e.g. Spanish, Bengali, Hindi, Arabic, Japanese">'
        + '<label class="fl">Original Script or SRT Subtitles</label><textarea id="stSource" rows="6" placeholder="Paste script or SRT lines..."></textarea>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'video_translator\',{lang:val(\'stLang\'),source:val(\'stSource\')},renderTranslatorOut)">Translate Video Content</button></div>'
        + '<div id="studioOut"><div class="card mu">Outputs translated voiceover script, SRT subtitles, localized title &amp; hashtags.</div></div></div>';
      return true;
    }

    // 14 & 15. INSTA CAROUSEL & FB CAROUSEL
    if (page === 'insta_carousel' || page === 'fb_carousel') {
      var isFb = page === 'fb_carousel';
      root.innerHTML = studioHeader(page, isFb ? 'FB Carousel' : 'Insta Carousel', isFb ? 'Generate visual slide posts for your Facebook Page.' : 'Generate save-worthy Instagram swipe carousel slides.')
        + '<div class="card" style="margin-bottom:16px"><div class="row-3"><div><label class="fl" style="margin-top:0">Carousel Topic</label><input type="text" id="carTopic" placeholder="e.g. 7 Morning Habits of Top Creators"></div>'
        + '<div><label class="fl" style="margin-top:0">Slides</label><select id="carCount"><option value="5" selected>5 Slides</option><option value="7">7 Slides</option><option value="8">8 Slides</option></select></div>'
        + '<div><label class="fl" style="margin-top:0">Color Theme</label><select id="carTheme" onchange="updateCarTheme(this.value)"><option value="#0f172a|#ffd23f|#ffffff">Dark Navy &amp; Gold</option><option value="#1e1b4b|#38bdf8|#ffffff">Indigo &amp; Sky</option><option value="#fffdf9|#d97706|#1f1a10">Warm Cream &amp; Amber</option><option value="#111827|#ec4899|#ffffff">Charcoal &amp; Pink</option></select></div></div>'
        + '<div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn" onclick="generateCarouselNow()">Generate Carousel Slides</button><button class="btn ghost" onclick="downloadAllCarSlides()">Download All Slides</button></div></div>'
        + '<div id="carCapBox"></div><div id="carouselSlidesBox"></div>';
      if (STUDIO_STATE.carouselSlides.length) renderCarouselCards();
      return true;
    }

    // 16. BLOGGER
    if (page === 'blogger') {
      renderBloggerStudioPage();
      return true;
    }

    // 17. NEWS MAKER
    if (page === 'news_maker') {
      var catOpts = Object.entries(APP.categories || {}).map(function (e) { return '<option value="' + esc(e[0]) + '">' + esc(e[1].label) + '</option>'; }).join('');
      root.innerHTML = studioHeader('news_maker', 'News Maker', "Turn today's live breaking news into a full blog article AND branded social post.")
        + '<div class="grid-2"><div class="card"><div class="row-2"><div><label class="fl" style="margin-top:0">Category</label><select id="nmCat">' + catOpts + '</select></div><div><label class="fl" style="margin-top:0">Keyword (optional)</label><input type="text" id="nmQ" value="' + esc(getPrefill('')) + '" placeholder="Topic..."></div></div>'
        + '<button class="btn sm" style="margin-top:10px" onclick="searchNewsMaker()">Fetch Live News</button>'
        + '<div id="nmList" class="news-grid"></div></div>'
        + '<div id="studioOut"><div class="card mu">Click "Fetch Live News", then pick any article to generate a full blog post + social caption.</div></div></div>';
      return true;
    }

    // 18. QUIZ MAKER
    if (page === 'quiz_maker') {
      root.innerHTML = studioHeader('quiz_maker', 'Quiz Maker', 'Create interactive HTML quiz games for your blog &amp; daily quiz posts.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Quiz Topic</label><input type="text" id="stTopic" placeholder="e.g. World Football Trivia / AI Knowledge Test">'
        + '<div class="row-2"><div><label class="fl">Questions</label><select id="stCount"><option value="5" selected>5 Questions</option><option value="8">8 Questions</option></select></div>'
        + '<div><label class="fl">Difficulty</label><select id="stDiff"><option>Fun &amp; Easy</option><option selected>Medium</option><option>Hard Challenge</option></select></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'quiz_maker\',{topic:val(\'stTopic\'),count:val(\'stCount\'),difficulty:val(\'stDiff\')},renderQuizMakerOut)">Generate Interactive Quiz</button></div>'
        + '<div id="studioOut"><div class="card mu">Builds a live playable quiz + embeddable HTML game code for Blogger/WordPress + social teaser.</div></div></div>';
      return true;
    }

    // 19. BILIBILI
    if (page === 'bilibili') {
      root.innerHTML = studioHeader('bilibili', 'Bilibili', 'Create Simplified Chinese titles, tags, danmaku hooks &amp; scripts for Bilibili.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Video Topic (English or Chinese)</label><textarea id="stTopic" rows="3" placeholder="e.g. AI coding workflow tutorial or tech review"></textarea>'
        + '<label class="fl">Bilibili Zone (分区)</label><select id="stZone"><option>科技数码 (Tech &amp; Digital)</option><option>知识科普 (Knowledge &amp; Science)</option><option>游戏 (Gaming)</option><option>生活日常 (Lifestyle)</option><option>AI人工智能 (AI)</option></select>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'bilibili\',{topic:val(\'stTopic\'),zone:val(\'stZone\')},renderBilibiliOut)">Generate Bilibili Pack (中文)</button></div>'
        + '<div id="studioOut"><div class="card mu">Outputs Bilibili Chinese title, description, tags, and bilingual video script.</div></div></div>';
      return true;
    }

    // 20. PIN BLOGGER
    if (page === 'pin_blogger') {
      root.innerHTML = studioHeader('pin_blogger', 'Pin Blogger', 'Generate a full blog article AND a matching 1000x1500 Pinterest Pin in one click.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Topic / Niche</label><input type="text" id="stTopic" placeholder="e.g. 10 Cozy Small Bedroom Ideas">'
        + '<label class="fl">Destination Blog Link (optional)</label><input type="url" id="stLink" placeholder="https://yourblog.com/...">'
        + '<label class="fl">Background Photo URL (optional)</label><input type="url" id="pbImg" placeholder="Leave blank for AI cover photo">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runPinBlogger()">Generate Blog + Tall Pin</button></div>'
        + '<div id="studioOut"><div class="card mu">Generates both your SEO blog article and tall Pinterest Pin graphic together.</div></div></div>';
      return true;
    }

    // 21. EMULATOR FREE
    if (page === 'emulator_free') {
      root.innerHTML = studioHeader('emulator_free', 'Emulator Free', 'Run Android social &amp; automation apps on your own PC — advisor &amp; ADB setup.')
        + '<div class="grid-2"><div class="card"><h3 style="margin-top:0">PC Hardware Optimizer</h3>'
        + '<label class="fl">Your PC RAM</label><select id="emRam" onchange="updateEmulatorRec()"><option value="4">4 GB RAM (Low-spec)</option><option value="8" selected>8 GB RAM (Standard)</option><option value="16">16+ GB RAM (High-spec)</option></select>'
        + '<label class="fl">Operating System</label><select id="emOs" onchange="updateEmulatorRec()"><option value="win11">Windows 11</option><option value="win10">Windows 10</option><option value="linux">Linux / Ubuntu</option><option value="mac">macOS</option></select>'
        + '<label class="fl">Primary Use</label><select id="emUse" onchange="updateEmulatorRec()"><option value="tiktok">TikTok / Reels Upload &amp; Editing</option><option value="multi">Multi-account Social Apps</option><option value="dev">Testing &amp; ADB Automation</option></select>'
        + '</div><div id="emRecOut"></div></div>';
      setTimeout(updateEmulatorRec, 20);
      return true;
    }

    // 22. BEE TIKTOK
    if (page === 'bee_tiktok') {
      root.innerHTML = studioHeader('bee_tiktok', 'Bee TikTok', 'Turn long videos or topics into high-retention TikTok shorts scripts &amp; slides.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Long Video URL, Transcript, or Topic</label><textarea id="stTopic" rows="4" placeholder="Paste script, link, or topic..."></textarea>'
        + '<label class="fl">TikTok Angle</label><select id="stAngle"><option>Storytime + Cliffhanger</option><option>3 Fast Tips</option><option>Controversial Hot Take</option><option>Before &amp; After Reveal</option></select>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'bee_tiktok\',{topic:val(\'stTopic\'),angle:val(\'stAngle\')},renderBeeTiktokOut)">Create TikTok Shorts</button></div>'
        + '<div id="studioOut"><div class="card mu">Extracts TikTok hooks, 9:16 scene slides, captions, and trending tags.</div></div></div>';
      return true;
    }

    // 23. SCRIPTS MAKER
    if (page === 'scripts_maker') {
      root.innerHTML = studioHeader('scripts_maker', 'Scripts Maker', 'First generate 5 viral hooks, pick the winner, then expand into a full video script.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Video Topic</label><input type="text" id="stTopic" value="' + esc(getPrefill('')) + '" placeholder="e.g. Why most people fail at passive income">'
        + '<label class="fl">Format</label><select id="stFmt"><option>YouTube Video (5-8 min)</option><option>Short / Reel (45-60 sec)</option><option>Explainer Tutorial</option></select>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'scripts_hooks\',{topic:val(\'stTopic\'),format:val(\'stFmt\')},renderHooksOut)">Step 1: Generate 5 Hooks</button></div>'
        + '<div id="studioOut"><div class="card mu">Step 1 creates 5 hooks. Click any hook to generate Step 2 (full timestamped script).</div></div></div>';
      return true;
    }

    // 24. VOICE MAKER
    if (page === 'voice_maker') {
      var voices = ('speechSynthesis' in window) ? window.speechSynthesis.getVoices() : [];
      root.innerHTML = studioHeader('voice_maker', 'Voice Maker', 'Turn any script into a spoken voiceover, polish pacing, and export timed .srt subtitles.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Voiceover Script</label><textarea id="vmTxt" rows="6" placeholder="Paste your narration script here...">Welcome back! In the next 45 seconds, you will learn three simple workflows that automate your entire content calendar.</textarea>'
        + '<div class="row-3" style="margin-top:8px"><div><label class="fl" style="margin-top:0">Voice</label><select id="vmVoice">' + (voices.length ? voices.map(function (v, i) { return '<option value="' + i + '">' + esc(v.name + ' (' + v.lang + ')') + '</option>'; }).join('') : '<option value="0">Default System Voice</option>') + '</select></div>'
        + '<div><label class="fl" style="margin-top:0">Speed</label><input type="number" id="vmRate" step="0.1" min="0.6" max="1.8" value="1.0"></div>'
        + '<div><label class="fl" style="margin-top:0">Pitch</label><input type="number" id="vmPitch" step="0.1" min="0.6" max="1.6" value="1.0"></div></div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" onclick="speakText(val(\'vmTxt\'),val(\'vmRate\'),val(\'vmPitch\'),val(\'vmVoice\'))">&#9654; Play Voiceover</button><button class="btn ghost" onclick="stopSpeak()">Stop</button><button class="btn dark" onclick="exportVoiceSrt()">Download .srt Subtitles</button><button class="btn ghost" onclick="polishVoiceScript()">AI Polish Script</button></div></div>'
        + '<div id="studioOut"><div class="card mu">Preview voiceover live, export timed SRT captions, or send lines straight to Video Editor.</div></div></div>';
      return true;
    }

    // 25. VIDEO EDITOR
    if (page === 'video_editor') {
      root.innerHTML = studioHeader('video_editor', 'Video Editor', 'Combine pictures, animated subtitles, voice/music audio &amp; export real .webm videos.')
        + '<div class="grid-2"><div><div class="card" style="margin-bottom:14px"><div class="row-2"><div><label class="fl" style="margin-top:0">Aspect Ratio</label><select id="veAspSel" onchange="STUDIO_STATE_REF.veAspect=this.value;previewSingleVeScene(0)"><option value="9:16" ' + (STUDIO_STATE.veAspect === '9:16' ? 'selected' : '') + '>9:16 Vertical (Reels/Shorts/TikTok)</option><option value="1:1" ' + (STUDIO_STATE.veAspect === '1:1' ? 'selected' : '') + '>1:1 Square</option><option value="16:9" ' + (STUDIO_STATE.veAspect === '16:9' ? 'selected' : '') + '>16:9 Landscape</option></select></div>'
        + '<div><label class="fl" style="margin-top:0">Music / Voiceover File</label><input type="file" accept="audio/*" onchange="loadVeAudioFile(this)"><div id="veAudioLbl" class="mu" style="font-size:11px;margin-top:4px">' + esc(STUDIO_STATE.veAudioName || 'No audio selected') + '</div></div></div>'
        + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm" onclick="addVeScene()">+ Add Scene</button><button class="btn sm dark" onclick="exportVeVideo(false)">Export .webm Video</button></div></div>'
        + '<div id="veScenesBox"></div></div>'
        + '<div class="card"><b style="font-size:12px;color:var(--muted)">LIVE CANVAS PREVIEW &amp; EXPORT</b><canvas id="vePreviewCanvas" style="width:100%;max-height:480px;object-fit:contain;background:#0f172a;border-radius:12px;margin-top:10px"></canvas><div id="veStatus" class="mu" style="margin-top:10px;font-size:13px"></div></div></div>';
      setTimeout(renderVeSceneList, 20);
      return true;
    }

    // 26. WORDPRESS
    if (page === 'wordpress') {
      var wpSites = Object.entries((APP && APP.wpSites) || {});
      root.innerHTML = studioHeader('wordpress', 'WordPress', 'Connect your WordPress sites &amp; publish AI articles and animal/niche video posts.')
        + '<div class="grid-2"><div class="card"><div class="form-sec-head"><span class="form-sec-num">01</span><h3>Connect WordPress Site</h3></div>'
        + '<label class="fl" style="margin-top:0">WordPress Site URL</label><input type="url" id="wpUrl" placeholder="https://yourblog.com">'
        + '<div class="row-2"><div><label class="fl">Username</label><input type="text" id="wpUser" placeholder="admin"></div><div><label class="fl">Application Password</label><input type="password" id="wpPass" placeholder="xxxx xxxx xxxx xxxx"></div></div>'
        + '<button class="btn" style="margin-top:12px" onclick="saveWpSite()">Test &amp; Save WordPress Site</button>'
        + '<div style="margin-top:14px">' + (wpSites.length ? wpSites.map(function (p) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#faf6ec;border-radius:10px;margin-bottom:6px"><div><b>' + esc(p[1].name || p[1].url) + '</b><div class="mu" style="font-size:11.5px">' + esc(p[1].url) + '</div></div><button class="btn sm ghost" onclick="delWpSite(\'' + esc(p[0]) + '\')">Remove</button></div>';
        }).join('') : '<div class="mu" style="font-size:12.5px">No WordPress sites connected yet.</div>') + '</div></div>'
        + '<div class="card"><div class="form-sec-head"><span class="form-sec-num">02</span><h3>Generate &amp; Publish Post</h3></div>'
        + '<label class="fl" style="margin-top:0">Article / Animal Video Post Topic</label><input type="text" id="stTopic" placeholder="e.g. Funny Golden Retriever Moments + Care Tips">'
        + '<div class="row-2"><div><label class="fl">Language</label><input type="text" id="stLang" value="English"></div><div><label class="fl">Optional Embed Video URL</label><input type="url" id="stVid" placeholder="YouTube / MP4 link (optional)"></div></div>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'wordpress\',{topic:val(\'stTopic\'),lang:val(\'stLang\'),videoUrl:val(\'stVid\')},renderArticleResult)">Generate WordPress Post</button></div></div>'
        + '<div id="studioOut" style="margin-top:16px"></div>';
      return true;
    }

    // 27. TRAFFIC GAINER
    if (page === 'traffic_gainer') {
      root.innerHTML = studioHeader('traffic_gainer', 'Traffic Gainer', 'Generate Reels &amp; Shorts scripts engineered to send readers to your blog.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Blog Post URL (or Topic)</label><input type="text" id="stTopic" placeholder="https://yourblog.com/article or topic">'
        + '<label class="fl">Call-to-Action Keyword (e.g. "GUIDE" or "LINK")</label><input type="text" id="stCta" value="LINK">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'traffic_gainer\',{topic:val(\'stTopic\'),cta:val(\'stCta\')},renderTrafficGainerOut)">Generate Traffic Reels</button></div>'
        + '<div id="studioOut"><div class="card mu">Creates 3 curiosity-driven Reel scripts + hook cards that drive clicks back to your blog.</div></div></div>';
      return true;
    }

    // 28. PINTEREST PROMPTS
    if (page === 'pinterest_prompts') {
      root.innerHTML = studioHeader('pinterest_prompts', 'Pinterest Prompts', 'Generate nail art &amp; aesthetic image prompts ready for Google Flow &amp; AI generators.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Category</label><select id="stCat"><option>Nail Art (Chrome, French, Floral)</option><option>Cozy Room &amp; Aesthetic Decor</option><option>Luxury Minimalist Fashion</option><option>Aesthetic Food &amp; Cafe Photography</option><option>Product Studio Mockups</option></select>'
        + '<label class="fl">Custom Details / Colors</label><input type="text" id="stTopic" placeholder="e.g. Pastel lavender glazed donut nails, soft daylight">'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runStudioPrompt(\'pinterest_prompts\',{category:val(\'stCat\'),topic:val(\'stTopic\')},renderPinPromptsOut)">Generate Prompts + Previews</button></div>'
        + '<div id="studioOut"><div class="card mu">Creates 6 detailed Google Flow prompts with one-click image preview &amp; Pin titles.</div></div></div>';
      return true;
    }

    // 29. ALPHA BLOGGING
    if (page === 'alpha_blogging') {
      root.innerHTML = studioHeader('alpha_blogging', 'Alpha Blogging', 'Upload your pictures and let AI write a complete illustrated blog article.')
        + '<div class="grid-2"><div class="card"><label class="fl" style="margin-top:0">Upload 1–4 Pictures</label><input type="file" multiple accept="image/*" onchange="handleAlphaBlogImgs(this)">'
        + '<div id="abImgPrev" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"></div>'
        + '<label class="fl">Article Angle / Notes (optional)</label><textarea id="stTopic" rows="3" placeholder="Describe what these photos show or the story you want..."></textarea>'
        + '<button class="btn lg block" style="margin-top:14px" onclick="runAlphaBlogging()">Turn Pictures Into Article</button></div>'
        + '<div id="studioOut"><div class="card mu">Upload pictures — Gemini Vision inspects your photos and writes a formatted blog article around them.</div></div></div>';
      return true;
    }

    // 30. KEYWORD RESEARCH
    if (page === 'keyword_research') {
      root.innerHTML = studioHeader('keyword_research', 'Keyword Research', 'Live search suggestions, search intent &amp; difficulty estimation.')
        + '<div class="card" style="margin-bottom:16px"><div class="row-3"><div><label class="fl" style="margin-top:0">Seed Keyword</label><input type="text" id="kwSeed" placeholder="e.g. ai video editor"></div>'
        + '<div><label class="fl" style="margin-top:0">Country</label><select id="kwGeo"><option value="US">United States (US)</option><option value="BD">Bangladesh (BD)</option><option value="GB">United Kingdom (GB)</option><option value="IN">India (IN)</option></select></div>'
        + '<div style="display:flex;align-items:flex-end"><button class="btn block" onclick="runKeywordSearch()">Research Keywords</button></div></div></div>'
        + '<div id="studioOut"><div class="card mu">Enter any seed keyword to pull live Google Autocomplete queries &amp; SEO difficulty analysis.</div></div>';
      return true;
    }

    // 31. AEO CHECKER
    if (page === 'aeo_checker') {
      root.innerHTML = studioHeader('aeo_checker', 'AEO Checker', 'Check whether ChatGPT, Perplexity, and Google AI Overviews can quote your page.')
        + '<div class="card" style="margin-bottom:16px"><div style="display:flex;gap:10px;flex-wrap:wrap"><input type="url" id="aeoUrl" style="flex:1;min-width:240px" placeholder="https://yourwebsite.com/article"><button class="btn" onclick="runAeoCheckNow()">Run AEO Audit</button></div></div>'
        + '<div id="studioOut"><div class="card mu">Analyzes AI crawler robots.txt access, JSON-LD Schema, question headings, and direct-answer readiness.</div></div>';
      return true;
    }

    // 32. COMMUNITY
    if (page === 'community') {
      renderCommunityFull();
      return true;
    }

    return false;
  };

  window.val = function (id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  };

  // ==================== RESULT RENDERERS FOR STUDIOS ====================
  window.renderPromptsContentOut = function (r, out) {
    var d = r.data || {};
    window._pcData = d;
    out.innerHTML = '<div class="card">'
      + '<h3>Before Prompt</h3><div class="code-box">' + esc(d.beforePrompt || '') + '</div>'
      + '<h3>After Prompt</h3><div class="code-box">' + esc(d.afterPrompt || '') + '</div>'
      + '<h3>Reel Hook &amp; Caption</h3><div class="code-box">' + esc(d.reelCaption || '') + '</div>'
      + '<h3>Blog Post Draft</h3><div class="code-box">' + esc(d.blogOutline || '') + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm" onclick="sendToNewPost(window._pcData.reelCaption,\'\')">Send Reel to Post</button><button class="btn sm ghost" onclick="studioCopy(window._pcData.afterPrompt,\'Prompt\')">Copy After Prompt</button></div></div>';
  };

  window.renderFacelessOut = function (r, out) {
    var d = r.data || {};
    var scenes = (d.scenes || []).map(function (s, i) {
      return Object.assign({}, s, { imgUrl: r.sceneImgs && r.sceneImgs[i] ? r.sceneImgs[i] : '' });
    });
    window._faceScenes = scenes;
    out.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">' + esc(d.title || 'Faceless Storyboard') + '</h3><button class="btn sm dark" onclick="sendScenesToVideoEditor(window._faceScenes)">Open in Video Editor &amp; Render</button></div>'
      + '<div style="margin-top:12px;display:flex;flex-direction:column;gap:10px">' + scenes.map(function (s, i) {
        return '<div style="padding:10px;border:1px solid var(--border);border-radius:12px;background:#faf6ec">'
          + '<b>Scene ' + (i + 1) + ': ' + esc(s.title || '') + ' (' + (s.duration || 5) + 's)</b>'
          + (s.imgUrl ? '<img src="' + esc(s.imgUrl) + '" style="width:100%;max-height:140px;object-fit:cover;border-radius:8px;margin:6px 0">' : '')
          + '<div style="font-size:13px"><b>Narration:</b> ' + esc(s.narration || '') + '</div>'
          + '<div class="mu" style="font-size:12px"><b>Visual Prompt:</b> ' + esc(s.visualPrompt || '') + '</div></div>';
      }).join('') + '</div></div>';
  };

  window.renderShortsGenOut = function (r, out) {
    var shorts = (r.data && r.data.shorts) || [];
    window._genShorts = shorts;
    out.innerHTML = '<div style="display:flex;flex-direction:column;gap:12px">' + shorts.map(function (s, i) {
      return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="st-pill st-ok">Short #' + (i + 1) + '</span><div style="display:flex;gap:6px"><button class="btn sm" onclick="sendToNewPost(window._genShorts[' + i + '].title + \'\\n\\n\' + window._genShorts[' + i + '].script + \'\\n\\n\' + (window._genShorts[' + i + '].hashtags||\'\'),\'\')">Use in Post</button><button class="btn sm dark" onclick="sendScenesToVideoEditor([{title:window._genShorts[' + i + '].hook,subtitle:window._genShorts[' + i + '].script,duration:6}])">Video Editor</button></div></div>'
        + '<h3 style="margin:8px 0 4px">' + esc(s.title || '') + '</h3>'
        + '<div style="font-size:13px;color:#b45309;font-weight:700;margin-bottom:6px">Hook: ' + esc(s.hook || '') + '</div>'
        + '<div style="font-size:13.5px;white-space:pre-wrap">' + esc(s.script || '') + '</div>'
        + '<div class="mu" style="font-size:12px;margin-top:6px">' + esc(s.hashtags || '') + '</div></div>';
    }).join('') + '</div>';
  };

  window.renderThreadsGrowOut = function (r, out) {
    var plan = (r.data && r.data.days) || [];
    window._tgPlan = plan;
    out.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px"><h3 style="margin:0">' + plan.length + '-Day Threads Plan</h3><button class="btn sm dark" onclick="queueThreadsPlan()">Schedule Entire Plan (1/day)</button></div>'
      + '<div style="max-height:460px;overflow:auto;display:flex;flex-direction:column;gap:8px">' + plan.map(function (d, i) {
        return '<div style="padding:10px;border:1px solid var(--border);border-radius:10px;background:#faf6ec"><b>Day ' + (d.day || (i + 1)) + ' · ' + esc(d.type || 'Value') + '</b><div style="font-size:13px;margin-top:4px;white-space:pre-wrap">' + esc(d.post || '') + '</div><button class="btn sm ghost" style="margin-top:6px" onclick="sendToNewPost(window._tgPlan[' + i + '].post,\'\')">Open in Composer</button></div>';
      }).join('') + '</div></div>';
  };

  window.queueThreadsPlan = async function () {
    var accIds = Array.from(document.querySelectorAll('input[name="tgacc[]"]:checked')).map(function (x) { return x.value; });
    if (!accIds.length) { flash('Select at least one account under Target Accounts first.', true); return; }
    var items = (window._tgPlan || []).slice(0, 10).map(function (d, i) {
      return { text: d.post, img: '', brand: false, schedAt: new Date(Date.now() + (i + 1) * 86400000).toISOString() };
    });
    var r = await apiCall('bulk_schedule', { accIds: accIds, items: items });
    flash(r.msg || r.err, !r.ok);
    if (r.ok) await refreshApp();
  };

  window.renderAudioMakerOut = function (r, out) {
    var d = r.data || {};
    window._amData = d;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">' + esc(d.title || 'Audio Story') + '</h3>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn sm" onclick="speakText(window._amData.part1Narration,1,1,0)">&#9654; Listen Part 1</button><button class="btn sm ghost" onclick="stopSpeak()">Stop Audio</button><button class="btn sm dark" onclick="studioDownload(\'audio-story-part2.html\', window._amData.part2BlogHtml || window._amData.part1Narration, \'text/html\')">Download Part 2 Blog</button></div>'
      + '<label class="fl">Part 1 — Audio Narration (~9 min pacing)</label><div class="code-box" style="max-height:220px;overflow:auto">' + esc(d.part1Narration || '') + '</div>'
      + '<label class="fl">Part 2 — Blog Continuation</label><div class="code-box" style="max-height:220px;overflow:auto">' + esc(d.part2BlogText || d.part2BlogHtml || '') + '</div></div>';
  };

  window.renderMusicScriptsOut = function (r, out) {
    var d = r.data || {};
    window._msData = d;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">' + esc(d.title || 'AI Music Script') + '</h3>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><span class="st-pill st-ok">' + esc(d.bpm || '140 BPM') + '</span><span class="st-pill st-wait">' + esc(d.key || 'C Minor') + '</span></div>'
      + '<label class="fl">Prompt for acemusic.ai / Suno / Udio</label><div class="code-box">' + esc(d.prompt || '') + '</div>'
      + '<label class="fl">Track Structure Script</label><div class="code-box">' + esc(d.arrangement || '') + '</div>'
      + '<button class="btn sm" style="margin-top:10px" onclick="studioCopy(window._msData.prompt + \'\\n\\n\' + window._msData.arrangement,\'Music Script\')">Copy Full Script</button></div>';
  };

  window.runVideoAutomation = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu"><i class="fas fa-spinner fa-spin"></i> Generating automated scenes &amp; images...</div>';
    var r = await apiCall('run_studio', { studio: 'faceless_studio', topic: val('stTopic'), style: 'High-Energy Viral Facts', duration: '30' });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    STUDIO_STATE.veAspect = val('vaAspect') || '9:16';
    var scenes = (r.data.scenes || []).map(function (s, i) {
      return { id: i, title: s.title, subtitle: s.narration, bg: '#0f172a', imgUrl: r.sceneImgs?.[i] || '', imgObj: null, duration: 3 };
    });
    STUDIO_STATE.veScenes = scenes;
    out.innerHTML = '<div class="card"><b style="font-size:12px;color:var(--muted)">AUTO-RENDERING ON DEVICE</b><canvas id="vePreviewCanvas" style="width:100%;max-height:420px;object-fit:contain;border-radius:12px;margin-top:8px"></canvas><div id="veStatus" class="mu" style="margin-top:8px">Starting render...</div></div>';
    setTimeout(function () { exportVeVideo(false); }, 100);
  };

  window.renderShortsMakerOut = function (r, out) {
    var clips = (r.data && r.data.clips) || [];
    window._smClips = clips;
    out.innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + clips.map(function (c, i) {
      return '<div class="card"><b>Clip #' + (i + 1) + ': ' + esc(c.title || '') + '</b><div class="mu" style="font-size:12px;margin:4px 0">Hook: ' + esc(c.hook || '') + '</div><div style="font-size:13px;white-space:pre-wrap">' + esc(c.script || '') + '</div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" onclick="sendToNewPost(window._smClips[' + i + '].script,\'\')">Post</button><button class="btn sm dark" onclick="sendScenesToVideoEditor([{title:window._smClips[' + i + '].hook,subtitle:window._smClips[' + i + '].script,duration:5}])">Render in Video Editor</button></div></div>';
    }).join('') + '</div>';
  };

  window.fetchPinProduct = async function () {
    var url = val('paUrl').trim();
    if (!url) return;
    flash('Extracting product details...');
    var r = await apiCall('extract_link', { url: url });
    if (r.ok) {
      if (r.title) document.getElementById('stTopic').value = r.title;
      if (r.img) document.getElementById('paImg').value = r.img;
      flash('Product info loaded!');
    } else flash(r.err || 'Could not extract URL', true);
  };

  window.uploadPinImg = async function (inp, targetId) {
    if (!inp.files || !inp.files[0]) return;
    var r = await apiCall('upload_media', { dataUrl: await fileToCompressedDataUrl(inp.files[0]) });
    if (r.ok) { document.getElementById(targetId).value = r.url; flash('Photo ready!'); }
  };

  window.runPinAffiliate = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu">Creating affiliate Pin copy &amp; rendering 1000x1500 Pin...</div>';
    var r = await apiCall('run_studio', { studio: 'pin_affiliate', topic: val('stTopic'), url: val('paUrl'), imgUrl: val('paImg') });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    var d = r.data || {};
    window._pinAff = { text: (d.pinTitle || '') + '\n\n' + (d.pinDescription || '') + '\n\n' + (val('paUrl') || ''), img: r.pinUrl || val('paImg') };
    out.innerHTML = '<div class="card"><div class="row-2"><div>' + (r.pinUrl ? '<img src="' + esc(r.pinUrl) + '" style="width:100%;border-radius:12px;border:1px solid var(--border)">' : '') + '</div>'
      + '<div><h3 style="margin-top:0">' + esc(d.pinTitle || '') + '</h3><p style="font-size:13.5px">' + esc(d.pinDescription || '') + '</p>'
      + '<button class="btn sm" onclick="sendToNewPost(window._pinAff.text, window._pinAff.img)">Publish / Schedule Pin</button></div></div></div>';
  };

  window.renderTallPinNow = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu">Rendering 1000x1500 Pin on server...</div>';
    var r = await apiCall('render_pin', { title: val('pmTitle'), badge: val('pmBadge'), cta: val('pmCta'), imgUrl: val('pmImg') });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    window._pmUrl = r.url;
    out.innerHTML = '<div class="card" style="text-align:center"><img src="' + esc(r.url) + '" style="max-width:340px;width:100%;border-radius:14px;border:1px solid var(--border)"><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><a class="btn sm" href="' + esc(r.url) + '" download="pinterest-pin.jpg">Download Pin</a><button class="btn sm dark" onclick="sendToNewPost(val(\'pmTitle\'), window._pmUrl)">Post to Pinterest</button></div></div>';
  };

  window.renderTranslatorOut = function (r, out) {
    var d = r.data || {};
    window._vtData = d;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">' + esc(d.title || 'Translated Video') + '</h3>'
      + '<div class="code-box" style="white-space:pre-wrap;max-height:260px;overflow:auto">' + esc(d.translatedText || d.srt || '') + '</div>'
      + '<p style="font-size:13px"><b>Caption:</b> ' + esc(d.caption || '') + '</p>'
      + '<div style="display:flex;gap:8px"><button class="btn sm" onclick="studioCopy(window._vtData.translatedText || window._vtData.srt,\'Translation\')">Copy</button><button class="btn sm ghost" onclick="studioDownload(\'subtitles.srt\', window._vtData.srt || window._vtData.translatedText)">Download .srt</button></div></div>';
  };

  window.updateCarTheme = function (valStr) {
    var p = valStr.split('|');
    STUDIO_STATE.carouselTheme = { bg: p[0], accent: p[1], text: p[2] };
    renderCarouselCards();
  };

  window.generateCarouselNow = async function () {
    var box = document.getElementById('carouselSlidesBox');
    box.innerHTML = '<div class="card mu">Generating slides with Gemini...</div>';
    var r = await apiCall('run_studio', { studio: 'carousel', topic: val('carTopic'), count: val('carCount') });
    if (!r.ok) { box.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    STUDIO_STATE.carouselSlides = r.data.slides || [];
    window._carouselCaption = r.data.caption || '';
    document.getElementById('carCapBox').innerHTML = window._carouselCaption ? '<div class="card" style="margin-bottom:14px"><b>Post Caption:</b> <span style="font-size:13.5px">' + esc(window._carouselCaption) + '</span> <button class="btn sm ghost" style="margin-left:8px" onclick="studioCopy(window._carouselCaption,\'Caption\')">Copy</button></div>' : '';
    renderCarouselCards();
  };

  window.searchNewsMaker = async function () {
    var box = document.getElementById('nmList');
    box.innerHTML = '<div class="mu">Fetching live news...</div>';
    var r = await apiCall('search_news', { cat: val('nmCat'), q: val('nmQ') });
    if (!r.ok || !r.items) { box.innerHTML = '<div class="mu">No news found.</div>'; return; }
    window._nmItems = r.items;
    box.innerHTML = r.items.slice(0, 6).map(function (it, i) {
      return '<div class="news-item">' + (it.img ? '<img src="' + esc(it.img) + '" onerror="this.style.display=\'none\'">' : '') + '<div class="news-item-b"><h4>' + esc(it.title) + '</h4><button class="btn sm" onclick="makeNewsArticle(' + i + ')">Create Blog + Social Post</button></div></div>';
    }).join('');
  };

  window.makeNewsArticle = async function (i) {
    var it = window._nmItems[i];
    if (!it) return;
    runStudioPrompt('news_maker', { title: it.title, desc: it.desc, link: it.link, imgUrl: it.img }, renderArticleResult);
  };

  window.renderQuizMakerOut = function (r, out) {
    var d = r.data || {};
    var qs = d.questions || [];
    var widgetHtml = '<div id="jg-quiz" style="font-family:sans-serif;max-width:600px;padding:18px;border:1px solid #e5e7eb;border-radius:14px"><h2>' + esc(d.title || 'Quiz') + '</h2>'
      + qs.map(function (q, qi) {
        return '<div style="margin:12px 0"><p><b>' + (qi + 1) + '. ' + esc(q.q) + '</b></p>' + (q.options || []).map(function (op, oi) {
          return '<label style="display:block;margin:4px 0"><input type="radio" name="q' + qi + '" value="' + oi + '"> ' + esc(op) + '</label>';
        }).join('') + '</div>';
      }).join('')
      + '<button onclick="var s=0;' + qs.map(function (q, qi) { return 'if((document.querySelector(\'input[name=q' + qi + ']:checked\')||{}).value==\'' + q.answerIndex + '\')s++;'; }).join('') + 'document.getElementById(\'jg-qres\').innerText=\'Score: \'+s+\'/' + qs.length + '\'" style="padding:10px 18px;background:#ffd23f;border:0;border-radius:8px;font-weight:bold;cursor:pointer">Check Score</button><p id="jg-qres" style="font-weight:bold"></p></div>';
    STUDIO_STATE.lastArticle = { title: d.title || 'Interactive Quiz', html: widgetHtml, socialPost: d.socialTeaser || '' };
    out.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px"><h3 style="margin:0">' + esc(d.title || 'Interactive Quiz') + '</h3><div style="display:flex;gap:6px"><button class="btn sm" onclick="studioCopy(STUDIO_STATE_REF.lastArticle.html,\'Quiz HTML\')">Copy Embed HTML</button><button class="btn sm dark" onclick="sendToNewPost(STUDIO_STATE_REF.lastArticle.socialPost,\'\')">Post Quiz Teaser</button></div></div>' + widgetHtml + '</div>';
  };

  window.renderBilibiliOut = function (r, out) {
    var d = r.data || {};
    window._biliData = d;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">' + esc(d.chineseTitle || '') + '</h3>'
      + '<div class="mu" style="margin-bottom:8px">Tags: ' + esc((d.tags || []).join(' · ')) + '</div>'
      + '<div class="code-box">' + esc(d.description || '') + '</div>'
      + '<label class="fl">Script / Storyboard</label><div class="code-box" style="white-space:pre-wrap">' + esc(d.script || '') + '</div>'
      + '<button class="btn sm" style="margin-top:10px" onclick="studioCopy(window._biliData.chineseTitle + \'\\n\\n\' + window._biliData.description + \'\\n\\n\' + window._biliData.script,\'Bilibili Pack\')">Copy All</button></div>';
  };

  window.runPinBlogger = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu">Generating blog article &amp; rendering 1000x1500 tall Pin...</div>';
    var r = await apiCall('run_studio', { studio: 'pin_blogger', topic: val('stTopic'), link: val('stLink'), imgUrl: val('pbImg') });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    r.imageUrl = r.pinUrl;
    renderArticleResult(r, out, val('stTopic'));
  };

  window.updateEmulatorRec = function () {
    var ram = parseInt(val('emRam') || '8', 10), os = val('emOs'), use = val('emUse');
    var box = document.getElementById('emRecOut');
    if (!box) return;
    var rec = os === 'linux' ? 'Waydroid (Native Android Container)' : (ram <= 4 ? 'LDPlayer 9 Lite (2 Cores, 2GB RAM)' : (use === 'dev' ? 'Android Studio AVD / WSA' : 'BlueStacks 5 / MuMu Player 12'));
    box.innerHTML = '<div class="card"><span class="st-pill st-ok">Recommended Setup</span><h2 style="margin:8px 0">' + rec + '</h2>'
      + '<ul style="padding-left:18px;line-height:1.7;font-size:13.5px"><li><b>CPU Cores:</b> ' + (ram >= 16 ? '4 Cores' : '2 Cores') + ' · <b>RAM Allocation:</b> ' + Math.min(4, Math.floor(ram / 2)) + ' GB</li>'
      + '<li><b>Resolution:</b> 1080×1920 (Portrait 9:16 for Shorts/TikTok/Reels)</li>'
      + '<li><b>Performance Tip:</b> Enable Virtualization (VT-x / AMD-V) in BIOS for 3× smoother video playback.</li></ul>'
      + '<label class="fl">Quick ADB Screenshot &amp; Push Commands</label>'
      + '<div class="code-box">adb devices\nadb push video.mp4 /sdcard/DCIM/Camera/\nadb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/DCIM/Camera/video.mp4</div></div>';
  };

  window.renderBeeTiktokOut = function (r, out) {
    var d = r.data || {};
    window._btData = d;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">' + esc(d.title || 'TikTok Script') + '</h3>'
      + '<div style="font-weight:700;color:#dc2626;margin-bottom:6px">3-Sec Hook: ' + esc(d.hook || '') + '</div>'
      + '<div class="code-box" style="white-space:pre-wrap">' + esc(d.script || '') + '</div>'
      + '<p style="font-size:13px"><b>Caption &amp; Tags:</b> ' + esc(d.caption || '') + '</p>'
      + '<div style="display:flex;gap:8px"><button class="btn sm" onclick="sendToNewPost(window._btData.caption,\'\')">Use Caption</button><button class="btn sm dark" onclick="sendScenesToVideoEditor([{title:window._btData.hook,subtitle:window._btData.script,duration:6}])">Build 9:16 Video</button></div></div>';
  };

  window.renderHooksOut = function (r, out) {
    var hooks = (r.data && r.data.hooks) || [];
    STUDIO_STATE.lastScriptHooks = hooks;
    out.innerHTML = '<div class="card"><h3 style="margin-top:0">Step 1: Pick Your Favorite Hook</h3><div style="display:flex;flex-direction:column;gap:8px">'
      + hooks.map(function (h, i) {
        return '<div style="padding:10px;border:1px solid var(--border);border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>#' + (i + 1) + '</b> ' + esc(h) + '</span><button class="btn sm" onclick="expandHookScript(' + i + ')">Expand Script &rarr;</button></div>';
      }).join('') + '</div><div id="fullScriptOut" style="margin-top:14px"></div></div>';
  };

  window.expandHookScript = async function (i) {
    var hook = STUDIO_STATE.lastScriptHooks[i];
    var box = document.getElementById('fullScriptOut');
    box.innerHTML = '<div class="mu">Writing full timestamped script...</div>';
    var r = await apiCall('run_studio', { studio: 'scripts_full', topic: val('stTopic'), format: val('stFmt'), hook: hook });
    if (!r.ok) { box.innerHTML = '<div style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    window._fullScriptTxt = r.data.script || '';
    box.innerHTML = '<hr style="border:0;border-top:1px solid var(--border);margin:14px 0"><h4>Full Video Script</h4><div class="code-box" style="white-space:pre-wrap">' + esc(window._fullScriptTxt) + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" onclick="studioCopy(window._fullScriptTxt,\'Script\')">Copy Script</button><button class="btn sm dark" onclick="sendScenesToVideoEditor([{title:\'Full Script\',subtitle:window._fullScriptTxt.slice(0,180),duration:6}])">Send to Video Editor</button></div>';
  };

  window.exportVoiceSrt = function () {
    var lines = val('vmTxt').split(/(?<=[.!?])\s+/).filter(Boolean);
    var t = 0, out = '';
    var fmt = function (s) {
      var h = String(Math.floor(s / 3600)).padStart(2, '0'), m = String(Math.floor((s % 3600) / 60)).padStart(2, '0'), sec = String(Math.floor(s % 60)).padStart(2, '0');
      return h + ':' + m + ':' + sec + ',000';
    };
    lines.forEach(function (ln, i) {
      var dur = Math.max(2, Math.ceil(ln.split(/\s+/).length / 2.5));
      out += (i + 1) + '\n' + fmt(t) + ' --> ' + fmt(t + dur) + '\n' + ln + '\n\n';
      t += dur;
    });
    downloadFile('voiceover.srt', out);
  };

  window.polishVoiceScript = async function () {
    var r = await apiCall('run_studio', { studio: 'voice_polish', script: val('vmTxt') });
    if (r.ok && r.data.polished) {
      document.getElementById('vmTxt').value = r.data.polished;
      flash('Script polished for natural voiceover!');
    } else flash(r.err || 'Could not polish', true);
  };

  window.saveWpSite = async function () {
    flash('Testing WordPress REST API...');
    var r = await apiCall('wp_save_site', { url: val('wpUrl'), username: val('wpUser'), appPassword: val('wpPass') });
    flash(r.msg || r.err, !r.ok);
    if (r.ok) await refreshApp();
  };

  window.delWpSite = async function (id) {
    if (!(await jgConfirm('Remove this WordPress site?', 'Remove WordPress Site'))) return;
    await apiCall('delete_item', { col: 'wpSites', id: id });
    await refreshApp();
  };

  window.renderTrafficGainerOut = function (r, out) {
    var reels = (r.data && r.data.reels) || [];
    window._tgReels = reels;
    out.innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + reels.map(function (rl, i) {
      return '<div class="card"><b>Reel #' + (i + 1) + ': ' + esc(rl.hook || '') + '</b><div style="font-size:13px;margin:6px 0;white-space:pre-wrap">' + esc(rl.script || '') + '</div><div class="mu" style="font-size:12px">Caption: ' + esc(rl.caption || '') + '</div><button class="btn sm" style="margin-top:8px" onclick="sendToNewPost(window._tgReels[' + i + '].caption,\'\')">Use Caption</button></div>';
    }).join('') + '</div>';
  };

  window.renderPinPromptsOut = function (r, out) {
    var prompts = (r.data && r.data.prompts) || [];
    out.innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + prompts.map(function (p, i) {
      var img = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(p.prompt || '') + '?width=800&height=1200&nologo=true';
      return '<div class="card"><div class="row-2"><img src="' + esc(img) + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:10px"><div><b>' + esc(p.title || ('Prompt #' + (i + 1))) + '</b><div class="code-box" style="margin:6px 0;font-size:12px">' + esc(p.prompt || '') + '</div><button class="btn sm" onclick="studioCopy(' + JSON.stringify(p.prompt || '') + ',\'Prompt\')">Copy Flow Prompt</button></div></div></div>';
    }).join('') + '</div>';
  };

  window.handleAlphaBlogImgs = async function (inp) {
    STUDIO_STATE.alphaBlogImgs = [];
    var files = Array.from(inp.files || []).slice(0, 4);
    var box = document.getElementById('abImgPrev');
    box.innerHTML = '';
    for (var i = 0; i < files.length; i++) {
      var durl = await fileToCompressedDataUrl(files[i]);
      STUDIO_STATE.alphaBlogImgs.push(durl);
      box.innerHTML += '<img src="' + durl + '" style="width:76px;height:76px;object-fit:cover;border-radius:10px;border:1px solid var(--border)">';
    }
  };

  window.runAlphaBlogging = async function () {
    if (!STUDIO_STATE.alphaBlogImgs.length) { flash('Upload at least 1 picture first.', true); return; }
    runStudioPrompt('alpha_blogging', { topic: val('stTopic'), images: STUDIO_STATE.alphaBlogImgs }, renderArticleResult);
  };

  window.runKeywordSearch = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu">Fetching Google search suggestions &amp; analyzing intent...</div>';
    var r = await apiCall('keyword_research', { seed: val('kwSeed'), geo: val('kwGeo') });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    var a = r.analysis || {};
    window._lastKwRows = a.keywords || [];
    out.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px"><h3 style="margin:0">Keywords for "' + esc(r.seed) + '"</h3><button class="btn sm" onclick="exportKwCsv()">Export CSV</button></div>'
      + '<p class="mu">' + esc(a.summary || '') + '</p>'
      + '<div class="tbl-wrap"><table><tr><th>Keyword</th><th>Intent</th><th>Difficulty</th><th>Angle</th><th>Action</th></tr>'
      + (a.keywords || []).map(function (k) {
        return '<tr><td><b>' + esc(k.keyword) + '</b></td><td><span class="st-pill st-wait">' + esc(k.intent) + '</span></td><td><span class="st-pill ' + (k.difficulty === 'Low' ? 'st-ok' : 'st-err') + '">' + esc(k.difficulty) + '</span></td><td>' + esc(k.contentAngle || '') + '</td><td><button class="btn sm ghost" onclick="goStudioWithTopic(\'blogger\',' + JSON.stringify(k.keyword) + ')">Write Article</button></td></tr>';
      }).join('')
      + '</table></div></div>';
  };

  window.exportKwCsv = function () {
    var csv = 'Keyword,Intent,Difficulty,Angle\n' + (window._lastKwRows || []).map(function (k) {
      return [k.keyword, k.intent, k.difficulty, k.contentAngle].map(function (v) { return '"' + String(v || '').replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    downloadFile('keywords.csv', csv, 'text/csv');
  };

  window.runAeoCheckNow = async function () {
    var out = document.getElementById('studioOut');
    out.innerHTML = '<div class="card mu">Auditing URL for AI Answer Engines (ChatGPT, Perplexity, Google AI)...</div>';
    var r = await apiCall('aeo_check', { url: val('aeoUrl') });
    if (!r.ok) { out.innerHTML = '<div class="card" style="color:#b91c1c">' + esc(r.err) + '</div>'; return; }
    var v = r.aiVerdict;
    var faqSchemaJson = v && v.faqSchema ? JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: v.faqSchema.map(function (f) { return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }; }) }, null, 2) : '';
    window._lastFaqJson = faqSchemaJson;
    out.innerHTML = '<div class="card"><div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:14px">'
      + '<div style="width:74px;height:74px;border-radius:50%;display:grid;place-items:center;font-size:24px;font-weight:900;background:' + (r.score >= 70 ? '#dcfce7;color:#166534' : '#fef3c7;color:#92400e') + '">' + r.score + '</div>'
      + '<div><h2 style="margin:0">' + esc(r.title || r.url) + '</h2><div class="mu">' + r.wordCount + ' words · Schemas: ' + esc(r.schemaTypes.join(', ') || 'None') + '</div></div></div>'
      + '<div class="grid-2-eq">' + r.checks.map(function (c) {
        return '<div style="padding:10px;border-radius:10px;border:1px solid var(--border);background:' + (c.ok ? '#f0fdf4' : '#fef2f2') + '"><b>' + (c.ok ? '✓ ' : '✕ ') + esc(c.label) + '</b><div class="mu" style="font-size:12px">' + esc(c.detail) + '</div></div>';
      }).join('') + '</div>'
      + (v ? '<div style="margin-top:14px;padding:14px;background:#faf6ec;border-radius:12px;border:1px solid var(--border)"><b>AI Engine Verdict:</b> ' + esc(v.verdict || '') + (v.sampleCitation ? '<div style="margin-top:8px"><b>Sample AI Citation:</b> <i>"' + esc(v.sampleCitation) + '"</i></div>' : '') + (faqSchemaJson ? '<div style="margin-top:10px"><button class="btn sm" onclick="studioCopy(window._lastFaqJson,\'FAQ JSON-LD\')">Copy Recommended FAQ Schema</button></div>' : '') + '</div>' : '')
      + '</div>';
  };

  // ==================== COMMUNITY PAGE ====================
  window.renderCommunityFull = function () {
    var root = document.getElementById('pageRoot');
    var list = Object.entries((APP && APP.community) || {}).sort(function (a, b) { return (b[1].ts || 0) - (a[1].ts || 0); });
    root.innerHTML = studioHeader('community', 'Community', 'Ask questions, share results, and connect with other creators.')
      + '<div class="grid-2"><div class="card"><div class="form-sec-head"><span class="form-sec-num">+</span><h3>Start a Discussion</h3></div>'
      + '<label class="fl" style="margin-top:0">Title</label><input type="text" id="cmTitle" placeholder="e.g. Best posting schedule for Reels?">'
      + '<label class="fl">Topic Tag</label><select id="cmTag"><option>Question</option><option>Showcase</option><option>Tips</option><option>Help</option></select>'
      + '<label class="fl">Message</label><textarea id="cmBody" rows="4" placeholder="Write your question or tip..."></textarea>'
      + '<button class="btn lg block" style="margin-top:12px" onclick="postCommunity()">Publish to Community</button></div>'
      + '<div style="display:flex;flex-direction:column;gap:12px">'
      + (list.length ? list.map(function (pair) {
        var cid = pair[0], p = pair[1];
        var replies = Object.values(p.replies || {});
        var isOpen = STUDIO_STATE.openCommId === cid;
        return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="display:flex;align-items:center;gap:8px"><span class="avatar" style="width:28px;height:28px;font-size:12px">' + esc((p.author || 'U')[0].toUpperCase()) + '</span><div><b>' + esc(p.author || 'User') + '</b><div class="mu" style="font-size:11px">' + timeAgo(p.ts) + '</div></div></div><span class="st-pill st-wait">' + esc(p.tag || 'Discussion') + '</span></div>'
          + '<h3 style="margin:10px 0 4px">' + esc(p.title || '') + '</h3><p style="margin:0 0 10px;font-size:13.5px;white-space:pre-wrap">' + esc(p.body || '') + '</p>'
          + '<div style="display:flex;gap:10px;align-items:center"><button class="btn sm ghost" onclick="likeCommunity(\'' + esc(cid) + '\')">&#10084; ' + (p.likes || 0) + '</button><button class="btn sm ghost" onclick="STUDIO_STATE_REF.openCommId=STUDIO_STATE_REF.openCommId===\'' + esc(cid) + '\'?\'\':\'' + esc(cid) + '\';renderCommunityFull()">&#128172; ' + replies.length + ' Replies</button></div>'
          + (isOpen ? '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' + replies.map(function (rp) { return '<div style="padding:7px 10px;background:#faf6ec;border-radius:8px;margin-bottom:6px;font-size:13px"><b>' + esc(rp.author) + ':</b> ' + esc(rp.text) + '</div>'; }).join('') + '<div style="display:flex;gap:6px;margin-top:8px"><input type="text" id="rep_' + esc(cid) + '" placeholder="Write a reply..."><button class="btn sm" onclick="replyCommunity(\'' + esc(cid) + '\')">Reply</button></div></div>' : '')
          + '</div>';
      }).join('') : '<div class="card empty-box"><h3 style="margin:0 0 6px">No community posts yet</h3><p class="mu" style="margin:0">Be the first creator to post a question or tip!</p></div>')
      + '</div></div>';
  };

  window.postCommunity = async function () {
    var r = await apiCall('community_post', { title: val('cmTitle'), tag: val('cmTag'), body: val('cmBody') });
    flash(r.msg || r.err, !r.ok);
    if (r.ok) await refreshApp();
  };
  window.likeCommunity = async function (id) {
    await apiCall('community_like', { id: id });
    await refreshApp();
  };
  window.replyCommunity = async function (id) {
    var inp = document.getElementById('rep_' + id);
    if (!inp || !inp.value.trim()) return;
    await apiCall('community_reply', { id: id, text: inp.value.trim() });
    await refreshApp();
  };

  window.timeAgo = function (tsSec) {
    var diff = Math.max(1, Math.floor(Date.now() / 1000) - Number(tsSec || 0));
    if (diff < 60) return diff + 's ago';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  };

  // ==================== FULL BLOGGER STUDIO (BLOGGER + WORDPRESS + 54 CATEGORIES + FAQ) ====================
  var BLOGGER_CATEGORIES = [
    'Stories', 'Gym & Fitness', 'Recipes & Cooking', 'Personal Finance & Money',
    'AI & Tech Tools', 'Digital Marketing', 'Health & Wellness', 'Travel Guides',
    'Parenting', 'Study & Education', 'Crypto & Investing', 'Small Business',
    'Beauty & Skincare', 'Home Decor', 'Gardening', 'Productivity',
    'Gaming', 'Movies & Anime', 'Football & Sports', 'Cars & EVs',
    'Career & Jobs', 'Mental Health', 'Photography', 'Pets & Animals',
    'Fashion & Style', 'Books & Reviews', 'Food & Nutrition', 'Real Estate',
    'DIY Crafts', 'Yoga & Meditation', 'E-commerce', 'Cybersecurity',
    'Coding & Web Dev', 'Minimalism', 'Sustainable Living', 'Relationships',
    'Wedding Planning', 'Pregnancy & Baby', 'Coffee & Tea', 'Street Food',
    'Smartphones & Gadgets', 'SaaS & Startups', 'Freelancing', 'Investing for Beginners',
    'History Mysteries', 'Space & Science', 'Wildlife & Nature', 'Interior Design',
    'Weight Loss', 'Muscle Building', 'Motivation & Mindset', 'Side Hustles',
    'Solar & Green Energy', 'Local Business SEO'
  ];

  var BLOGGER_FAQS = [
    { q: 'Can I use WordPress?', a: 'Yes. Press Connect WordPress, write your site address and username, and paste an Application Password. You make it in WordPress under Users, Profile, Application Passwords. It works on WordPress with your own domain. Free WordPress.com blogs do not allow it.' },
    { q: 'How many blogs can I connect?', a: 'You can connect all the Blogger blogs from your Google/Gmail accounts as well as your self-hosted WordPress sites right from this page.' },
    { q: 'Who is this for?', a: 'Anyone running a Blogger or WordPress blog who wants fresh, helpful SEO articles published automatically every day without spending hours writing or sharing manually.' },
    { q: 'How do I start?', a: 'Sign in with Gmail or press Connect Blogger above to import all your blogs in one click (or press Connect WordPress), pick a blog, choose a category or custom prompt, and press Start 24/7 Blog Automation.' },
    { q: 'Category or my own prompt, which one?', a: 'Choose from more than 50 ready categories when you want fast variety around a niche (stories, gym, recipes, money, tech), or pick Custom Prompt to give exact instructions, tone, keywords, or structure.' },
    { q: 'Is the writing good for Google?', a: 'Yes. Every article is structured with clear H2/H3 headings, scannable sections, an FAQ block, meta description, tags/labels, and unique titles that avoid repeating your recent posts.' },
    { q: 'Are the outside links real?', a: 'Yes. When "Include real outside links" is turned on, the writer adds verified links to trusted authoritative sources (such as Wikipedia, NIH, MDN, Harvard, or official documentation) naturally inside the article.' },
    { q: 'Where do the pictures come from?', a: 'When "Include pictures" is enabled, a unique cover picture matching your article topic is generated and embedded into your Blogger or WordPress post (and included when sharing to social accounts).' },
    { q: 'What goes on X and the other accounts?', a: 'After your article goes live, your selected Facebook, Instagram, Pinterest, Threads, X, Bluesky, or LinkedIn accounts receive an engaging teaser post with the article link and picture.' },
    { q: 'How many articles a day can I get?', a: 'You can schedule 1 to 5 fresh articles per day with custom active hours and minimum hour gaps between posts, or click Write & Publish 1 Article Now anytime.' },
    { q: 'It says Google paused new posts. What is that?', a: 'Google OAuth tokens expire periodically or if permissions are revoked. If Google pauses new posts on a blog, simply click Connect Blogger once to refresh your Google authorization.' },
    { q: 'Do I need to pay for anything?', a: 'Everything uses your own connected Blogger/WordPress blog and your saved Gemini API key from the Gemini page.' },
    { q: 'Can I stop it or change it later?', a: 'Yes. Under Active Blog Automations you can pause, resume, trigger an immediate run, or remove any blog automation at any time.' }
  ];

  window.toggleBlgFaq = function (idx) {
    STUDIO_STATE.openFaqIdx = STUDIO_STATE.openFaqIdx === idx ? -1 : idx;
    var items = document.querySelectorAll('.blg-faq-item');
    items.forEach(function (el, i) {
      var ans = el.querySelector('.blg-faq-a');
      var arr = el.querySelector('.blg-faq-arr');
      var isOpen = i === STUDIO_STATE.openFaqIdx;
      if (ans) ans.style.display = isOpen ? 'block' : 'none';
      if (arr) arr.innerHTML = isOpen ? '&#8595;' : '&rarr;';
    });
  };

  window.toggleWpConnectBox = function () {
    var el = document.getElementById('blgWpBox');
    if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
  };

  window.toggleManualBloggerBox = function () {
    var el = document.getElementById('blgManualBox');
    if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
  };

  window.connectBloggerByUrl = async function () {
    var url = val('blgUrlIn').trim();
    if (!url) { flash('Enter your Blogspot or Blogger URL (e.g. https://myblog.blogspot.com).', true); return; }
    flash('Connecting blog URL...');
    var r = await apiCall('blogger_connect_url', { url: url, token: window.GMAIL_BLOGGER_TOKEN || '' });
    flash(r.msg || r.err, !r.ok);
    if (r.ok) {
      var inp = document.getElementById('blgUrlIn');
      if (inp) inp.value = '';
      await refreshApp();
    }
  };

  window.connectManualBlogger = async function () {
    var urlOrId = val('blgManId').trim();
    var token = val('blgManTok').trim();
    if (!urlOrId) { flash('Enter your Blogspot URL (e.g. https://myblog.blogspot.com) or numeric Blog ID.', true); return; }
    flash('Connecting Blogger blog...');
    var r = await apiCall('blogger_connect_manual', { urlOrId: urlOrId, token: token });
    if (r && r.apiDisabledUrl) window.BLOGGER_DISABLED_URL = r.apiDisabledUrl;
    flash(r.msg || r.err, !r.ok);
    if (r.ok) await refreshApp();
    else if (r && r.apiDisabledUrl) renderPage();
  };

  window.setBlgMode = function (mode) {
    STUDIO_STATE.blgMode = mode;
    var cTab = document.getElementById('blgTabCat');
    var pTab = document.getElementById('blgTabPrompt');
    var cBox = document.getElementById('blgCatWrap');
    var pBox = document.getElementById('blgPromptWrap');
    if (cTab) cTab.classList.toggle('on', mode === 'category');
    if (pTab) pTab.classList.toggle('on', mode === 'prompt');
    if (cBox) cBox.style.display = mode === 'category' ? 'block' : 'none';
    if (pBox) pBox.style.display = mode === 'prompt' ? 'block' : 'none';
  };

  window.pickBlgCat = function (cat) {
    STUDIO_STATE.blgCategory = cat;
    var inp = document.getElementById('blgSelectedCat');
    if (inp) inp.value = cat;
    document.querySelectorAll('.blg-cat-chip').forEach(function (ch) {
      ch.classList.toggle('on', ch.getAttribute('data-cat') === cat);
    });
  };

  window.filterBlgCats = function (q) {
    var term = String(q || '').toLowerCase().trim();
    document.querySelectorAll('.blg-cat-chip').forEach(function (ch) {
      var cat = (ch.getAttribute('data-cat') || '').toLowerCase();
      ch.style.display = (!term || cat.indexOf(term) >= 0) ? 'inline-block' : 'none';
    });
  };

  window.openBlogAutomation = function (blogVal) {
    var sel = document.getElementById('blgTargetSel');
    if (sel && blogVal) sel.value = blogVal;
    var builder = document.getElementById('blgAutoBuilder');
    if (builder) {
      builder.scrollIntoView({ behavior: 'smooth', block: 'start' });
      builder.style.boxShadow = '0 0 0 3px #f97316';
      setTimeout(function () { builder.style.boxShadow = ''; }, 1400);
    }
  };

  window.startBlogAutomation = async function () {
    var targetVal = val('blgTargetSel');
    if (!targetVal) { flash('Connect and select a Blogger or WordPress blog first.', true); return; }
    var parts = targetVal.split(':');
    var blogKind = parts[0], blogKey = parts.slice(1).join(':');
    var selEl = document.getElementById('blgTargetSel');
    var blogName = selEl && selEl.selectedOptions && selEl.selectedOptions[0] ? selEl.selectedOptions[0].textContent : 'Blog';
    var mode = STUDIO_STATE.blgMode || 'category';
    var category = val('blgSelectedCat') || STUDIO_STATE.blgCategory || 'AI & Tech Tools';
    var customPrompt = val('blgCustomPrompt').trim();
    if (mode === 'prompt' && !customPrompt) { flash('Write your custom prompt first.', true); return; }

    var shareAccounts = Array.from(document.querySelectorAll('input[name="blgShareAcc[]"]:checked')).map(function (x) { return x.value; });
    var job = {
      kind: 'blog_auto',
      name: blogName + ' · ' + (mode === 'prompt' ? 'Custom prompt' : category),
      blogKind: blogKind,
      blogKey: blogKey,
      blogName: blogName,
      category: mode === 'prompt' ? '' : category,
      customPrompt: mode === 'prompt' ? customPrompt : '',
      lang: val('blgLang').trim() || 'English',
      words: parseInt(val('blgWords') || '1200', 10),
      pic: document.getElementById('blgIncPic').checked,
      includeLinks: document.getElementById('blgIncLinks').checked,
      accounts: shareAccounts,
      perDay: parseInt(val('blgPerDay') || '2', 10),
      gap: parseInt(val('blgGap') || '6', 10),
      from: parseInt(val('blgFrom') || '8', 10),
      to: parseInt(val('blgTo') || '22', 10),
    };
    flash('Starting 24/7 blog automation...');
    var r = await apiCall('create_job', { job: job });
    flash(r.msg || r.err, !r.ok);
    if (r.ok) await refreshApp();
  };

  window.writePublishBlogNow = async function () {
    var targetVal = val('blgTargetSel');
    if (!targetVal) { flash('Connect and select a Blogger or WordPress blog first.', true); return; }
    var parts = targetVal.split(':');
    var blogKind = parts[0], blogKey = parts.slice(1).join(':');
    var mode = STUDIO_STATE.blgMode || 'category';
    var category = val('blgSelectedCat') || STUDIO_STATE.blgCategory || 'AI & Tech Tools';
    var customPrompt = val('blgCustomPrompt').trim();
    if (mode === 'prompt' && !customPrompt) { flash('Write your custom prompt first.', true); return; }

    var shareAccIds = Array.from(document.querySelectorAll('input[name="blgShareAcc[]"]:checked')).map(function (x) { return x.value; });
    var out = document.getElementById('blgWriteOut');
    out.innerHTML = '<div class="card"><i class="fas fa-spinner fa-spin"></i> Writing SEO article with Gemini &amp; publishing to your blog...</div>';
    var r = await apiCall('blogger_publish_article', {
      blogKind: blogKind,
      blogKey: blogKey,
      category: mode === 'prompt' ? '' : category,
      customPrompt: mode === 'prompt' ? customPrompt : '',
      language: val('blgLang').trim() || 'English',
      words: parseInt(val('blgWords') || '1200', 10),
      includePictures: document.getElementById('blgIncPic').checked,
      includeLinks: document.getElementById('blgIncLinks').checked,
      shareAccIds: shareAccIds,
      status: 'publish',
      bloggerAccessToken: window.GMAIL_BLOGGER_TOKEN || '',
    });
    var art = r.article || {};
    if (art.html) window._lastBlgDraftHtml = art.html;
    if (r.apiDisabledUrl) window.BLOGGER_DISABLED_URL = r.apiDisabledUrl;
    if (!r.ok) {
      out.innerHTML = '<div class="card" style="border-color:#fca5a5;background:#fef2f2;color:#991b1b">'
        + '<div style="margin-bottom:8px"><b>Auto-publish note:</b> ' + esc(r.err || 'Error') + '</div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:' + (art.html ? '12px' : '0') + '">'
        + (r.apiDisabledUrl ? '<a href="' + esc(r.apiDisabledUrl) + '" target="_blank" rel="noopener" class="btn sm">Enable Blogger API v3 &rarr;</a>' : '')
        + (r.needsAuth ? '<button type="button" class="btn sm dark" onclick="connectBloggerWithGoogle()">Connect Blogger with Google</button>' : '')
        + (art.html ? '<button type="button" class="btn sm" onclick="studioCopy(window._lastBlgDraftHtml,\'Article HTML\')">Copy HTML Article</button>' : '')
        + (r.bloggerComposeUrl ? '<a href="' + esc(r.bloggerComposeUrl) + '" target="_blank" rel="noopener" class="btn sm ghost">Open Blogger Dashboard &rarr;</a>' : '')
        + '</div>'
        + (art.title ? '<h3 style="margin:6px 0;color:#111827">' + esc(art.title) + '</h3>' : '')
        + (art.html ? '<div class="article-preview" style="background:#fff;color:#111827;padding:12px;border-radius:12px;border:1px solid var(--border);max-height:280px;overflow:auto">' + art.html + '</div>' : '')
        + '</div>';
      flash(r.err || 'Auto-publish needs Blogger API/token — your article HTML is ready below!', true);
      await refreshApp();
      return;
    }
    out.innerHTML = '<div class="card" style="border-color:#bbf7d0;background:#f0fdf4">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">'
      + '<b style="color:#166534">&#10003; ' + esc(r.msg || 'Published!') + '</b>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + (art.html ? '<button type="button" class="btn sm ghost" onclick="studioCopy(window._lastBlgDraftHtml,\'Article HTML\')">Copy HTML</button>' : '')
      + (r.link ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener" class="btn sm">View Live Article &rarr;</a>' : '')
      + '</div></div>'
      + (art.title ? '<h3 style="margin:10px 0 6px">' + esc(art.title) + '</h3>' : '')
      + (art.html ? '<div class="article-preview" style="background:#fff;padding:12px;border-radius:12px;border:1px solid var(--border);max-height:280px;overflow:auto">' + art.html + '</div>' : '')
      + '</div>';
    flash(r.msg || 'Article published!');
    await refreshApp();
  };

  window.renderBloggerStudioPage = function () {
    var root = document.getElementById('pageRoot');
    var bBlogs = Object.entries((APP && APP.bloggerBlogs) || {});
    var wpSites = Object.entries((APP && APP.wpSites) || {});
    var allBlogPosts = Object.entries((APP && APP.blogPosts) || {});
    var allJobs = Object.entries((APP && APP.jobs) || {}).filter(function (p) { return p[1].kind === 'blog_auto'; });

    var nowSec = Math.floor(Date.now() / 1000);
    var d7 = nowSec - 7 * 86400;
    var postedCnt = allBlogPosts.filter(function (p) { return p[1].ok; }).length;
    var weekCnt = allBlogPosts.filter(function (p) { return p[1].ok && Number(p[1].ts || 0) >= d7; }).length;
    var failCnt = allBlogPosts.filter(function (p) { return !p[1].ok; }).length;
    var blogsConnected = bBlogs.length + wpSites.length;

    if (typeof STUDIO_STATE.openFaqIdx === 'undefined') STUDIO_STATE.openFaqIdx = 0;
    if (!STUDIO_STATE.blgCategory) STUDIO_STATE.blgCategory = BLOGGER_CATEGORIES[0];
    if (!STUDIO_STATE.blgMode) STUDIO_STATE.blgMode = 'category';

    var targetOptions = bBlogs.map(function (pair) {
      return '<option value="blogger:' + esc(pair[0]) + '">[Blogger] ' + esc(pair[1].name || pair[1].url) + '</option>';
    }).concat(wpSites.map(function (pair) {
      return '<option value="wordpress:' + esc(pair[0]) + '">[WordPress] ' + esc(pair[1].name || pair[1].url) + '</option>';
    })).join('');

    var yourBlogsHtml = '';
    bBlogs.forEach(function (pair) {
      var bid = pair[0], b = pair[1];
      var hasTok = Boolean(b.tokEnc || b.hasToken);
      var isUrlOnly = b.status === 'URL_ONLY' || (!hasTok && b.status !== 'PAUSED');
      var isPaused = b.status === 'PAUSED';
      var pillHtml = isPaused
        ? '<span class="st-pill st-err">Paused</span>'
        : (isUrlOnly ? '<span class="st-pill st-wait">URL Connected</span>' : '<span class="st-pill st-ok">Live</span>');
      yourBlogsHtml += '<div class="blg-blog-card">'
        + '<div style="display:flex;align-items:center;gap:12px">'
        + navSvg('blogger')
        + '<div style="min-width:0;flex:1"><div style="font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(b.name) + '</div>'
        + '<div class="mu" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><a href="' + esc(b.url) + '" target="_blank" rel="noopener">' + esc(b.url || ('Blog ID: ' + bid)) + '</a></div></div>'
        + pillHtml
        + '</div>'
        + '<div class="blg-meta-box">'
        + '<div class="blg-meta-row"><span class="mu">Articles</span><b>' + Number(b.postsCount || 0) + '</b></div>'
        + '<div class="blg-meta-row"><span class="mu">Google account</span><b style="max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(b.email || (APP && APP.email) || '') + '</b></div>'
        + (b.lastErr ? '<div style="color:' + (isPaused ? '#b91c1c' : '#92400e') + ';font-size:11.5px;margin-top:2px;overflow-wrap:anywhere">' + esc(b.lastErr) + '</div>' : '')
        + '</div>'
        + '<div style="display:flex;gap:8px;margin-top:auto">'
        + '<button type="button" class="btn" style="flex:1" onclick="openBlogAutomation(\'blogger:' + esc(bid) + '\')">&#9889; Create automation</button>'
        + '<button type="button" class="btn ghost" onclick="delItem(\'bloggerBlogs\',\'' + esc(bid) + '\')">Remove</button>'
        + '</div></div>';
    });
    wpSites.forEach(function (pair) {
      var sid = pair[0], s = pair[1];
      yourBlogsHtml += '<div class="blg-blog-card">'
        + '<div style="display:flex;align-items:center;gap:12px">'
        + navSvg('wordpress')
        + '<div style="min-width:0;flex:1"><div style="font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(s.name || s.url) + '</div>'
        + '<div class="mu" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + '</a></div></div>'
        + '<span class="st-pill st-ok">WordPress</span>'
        + '</div>'
        + '<div class="blg-meta-box">'
        + '<div class="blg-meta-row"><span class="mu">Platform</span><b>WordPress REST</b></div>'
        + '<div class="blg-meta-row"><span class="mu">Username</span><b>' + esc(s.username || '') + '</b></div>'
        + '</div>'
        + '<div style="display:flex;gap:8px;margin-top:auto">'
        + '<button type="button" class="btn" style="flex:1" onclick="openBlogAutomation(\'wordpress:' + esc(sid) + '\')">&#9889; Create automation</button>'
        + '<button type="button" class="btn ghost" onclick="delItem(\'wpSites\',\'' + esc(sid) + '\')">Remove</button>'
        + '</div></div>';
    });

    root.innerHTML = '<a class="back-link" onclick="goPage(\'home\')">&larr; Back to Home</a>'
      + '<div class="top-bar" style="margin-bottom:10px"><div class="page-head">' + navSvg('blogger') + '<div><h1>Blogger</h1><div class="mu">Your blog writes itself. Full articles on your own Blogger or WordPress blog.</div></div></div></div>'

      + '<div class="card" style="margin-bottom:16px">'
      + '<h2 style="margin:0 0 8px;font-size:21px">What Blogger does</h2>'
      + '<p class="mu" style="margin:0;font-size:14.5px;line-height:1.55">Your Blogger or WordPress blog keeps growing while you do other things. You set it up once, and AI writes full articles, puts them on your blog and shares them for you.</p>'
      + '<div class="blg-step-grid">'
      + '<div class="blg-step-card"><span class="blg-step-num">1</span><div class="blg-step-ico">&#128279;</div><h3 style="margin:0 0 6px;font-size:16px">Connect your blog</h3><p class="mu" style="margin:0;font-size:13px;line-height:1.5">Press Connect Blogger and every blog on that Google account comes in, or connect immediately with your Blogspot URL or WordPress Application Password.</p></div>'
      + '<div class="blg-step-card"><span class="blg-step-num">2</span><div class="blg-step-ico">&#127942;</div><h3 style="margin:0 0 6px;font-size:16px">Pick a category or write a prompt</h3><p class="mu" style="margin:0;font-size:13px;line-height:1.5">Choose from more than fifty ready categories, like stories, gym, recipes or money, or tell the AI exactly what to write.</p></div>'
      + '<div class="blg-step-card"><span class="blg-step-num">3</span><div class="blg-step-ico">&#128228;</div><h3 style="margin:0 0 6px;font-size:16px">It writes, posts and shares</h3><p class="mu" style="margin:0;font-size:13px;line-height:1.5">A full SEO article with pictures and real links goes on your blog, then to Facebook, Instagram, Pinterest or X if you want.</p></div>'
      + '</div></div>'

      + '<div class="grid-4">'
      + '<div class="card stat-card"><div class="stat-ico" style="background:#dcfce7;border-color:#bbf7d0;color:#166534">&#10003;</div><div><div class="stat-num">' + postedCnt + '</div><div class="stat-lbl">Articles posted</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico">&#9201;</div><div><div class="stat-num">' + weekCnt + '</div><div class="stat-lbl">This week</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico" style="background:#fee2e2;border-color:#fecaca;color:#b91c1c">&#9888;</div><div><div class="stat-num">' + failCnt + '</div><div class="stat-lbl">Failed</div></div></div>'
      + '<div class="card stat-card"><div class="stat-ico" style="background:#ffedd5;border-color:#fed7aa;color:#c2410c">B</div><div><div class="stat-num">' + blogsConnected + '</div><div class="stat-lbl">' + (blogsConnected === 1 ? 'Blog connected' : 'Blogs connected') + '</div></div></div>'
      + '</div>'

      + '<div class="blg-connect-banner">'
      + '<div class="blg-connect-top"><div class="blg-b-badge">B</div><div><div style="font-weight:800;font-size:17px">Connect your blog</div><div style="font-size:13px;opacity:.92">One-click Google Blogger sync, Blogspot URL import, or WordPress Application Password.</div></div></div>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<button type="button" class="blg-btn-white" onclick="connectBloggerWithGoogle()"><span style="font-weight:900;color:#ea580c">B</span> Connect Blogger</button>'
      + '<button type="button" class="blg-btn-wp" onclick="toggleWpConnectBox()"><span style="font-weight:900">W</span> Connect WordPress</button>'
      + '<button type="button" style="background:transparent;border:1px solid rgba(255,255,255,.45);color:#fff;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;cursor:pointer" onclick="toggleManualBloggerBox()">Manual Token</button>'
      + '</div>'
      + '</div>'

      + (window.BLOGGER_DISABLED_URL
        ? '<div class="card" style="border-color:#f59e0b;background:#fffbeb;margin-bottom:14px">'
          + '<div style="font-weight:800;font-size:15px;color:#92400e;margin-bottom:6px">Google Cloud Setup Needed for 1-Click Google Sync (10 seconds)</div>'
          + '<p class="mu" style="margin:0 0 10px;font-size:13px;color:#78350f">Google blocked the automatic sync only because <b>Blogger API v3</b> is not enabled yet in this Firebase project. Click Enable below, wait 10 seconds, then press Retry — or connect immediately using your Blog URL right below.</p>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
          + '<a class="btn sm" href="' + esc(window.BLOGGER_DISABLED_URL) + '" target="_blank" rel="noopener">1. Enable Blogger API v3 &rarr;</a>'
          + '<button type="button" class="btn sm dark" onclick="connectBloggerWithGoogle()">2. Retry Connect Blogger</button>'
          + '</div></div>'
        : '')

      + '<div class="card" style="margin-bottom:14px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">'
      + '<div><b>Instant Connect by Blog URL</b> <span class="mu" style="font-size:12.5px">&middot; Works immediately without Google Cloud setup</span></div>'
      + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<input type="url" id="blgUrlIn" placeholder="Paste your Blogspot URL (e.g. https://yourblog.blogspot.com)" style="flex:1;min-width:220px">'
      + '<button type="button" class="btn" onclick="connectBloggerByUrl()">Connect Blog URL</button>'
      + '</div></div>'

      + '<div id="blgWpBox" class="card" style="display:none;margin-bottom:16px">'
      + '<div class="form-sec-head"><span class="form-sec-num">WP</span><h3>Connect WordPress Site</h3></div>'
      + '<label class="fl" style="margin-top:0">WordPress Site URL (own domain)</label><input type="url" id="wpUrl" placeholder="https://yourblog.com">'
      + '<div class="row-2"><div><label class="fl">Username</label><input type="text" id="wpUser" placeholder="admin"></div><div><label class="fl">Application Password</label><input type="password" id="wpPass" placeholder="xxxx xxxx xxxx xxxx"></div></div>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn" onclick="saveWpSite()">Test &amp; Connect WordPress</button><button type="button" class="btn ghost" onclick="toggleWpConnectBox()">Close</button></div>'
      + '</div>'

      + '<div id="blgManualBox" class="card" style="display:none;margin-bottom:16px">'
      + '<div class="form-sec-head"><span class="form-sec-num">B</span><h3>Connect Blogger Manually</h3></div>'
      + '<div class="row-2"><div><label class="fl" style="margin-top:0">Blog ID or Blogspot URL</label><input type="text" id="blgManId" placeholder="e.g. https://myblog.blogspot.com or 1234567890"></div>'
      + '<div><label class="fl" style="margin-top:0">Google OAuth Access Token (optional for URL)</label><input type="password" id="blgManTok" placeholder="ya29...."></div></div>'
      + '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn" onclick="connectManualBlogger()">Connect Blog</button><button type="button" class="btn ghost" onclick="toggleManualBloggerBox()">Close</button></div>'
      + '</div>'

      + '<div class="sec-head"><h2>Your blogs</h2><span class="mu" style="font-size:13px">' + blogsConnected + ' connected</span></div>'
      + (blogsConnected
        ? '<div class="grid-3" id="blgYourBlogs">' + yourBlogsHtml + '</div>'
        : '<div class="card empty-box" style="margin-bottom:18px"><h3 style="margin:0 0 6px">No blogs connected yet</h3><p class="mu" style="margin:0 0 12px">Press <b>Connect Blogger</b> above, or paste your Blogspot URL above to connect right away.</p><button type="button" class="btn" onclick="connectBloggerWithGoogle()">Connect Blogger with Google</button></div>')

      + '<div class="card" id="blgAutoBuilder" style="margin:18px 0">'
      + '<div class="form-sec-head"><span class="form-sec-num">&#9889;</span><h3>Blog Automation &amp; Article Writer</h3></div>'
      + '<label class="fl" style="margin-top:0">Target Blog</label>'
      + '<select id="blgTargetSel">' + (targetOptions || '<option value="">Connect a Blogger or WordPress blog above first</option>') + '</select>'
      + '<div class="mode-tabs" style="margin:14px 0 10px">'
      + '<button type="button" class="mode-tab ' + (STUDIO_STATE.blgMode === 'category' ? 'on' : '') + '" id="blgTabCat" onclick="setBlgMode(\'category\')">50+ Ready Categories (' + BLOGGER_CATEGORIES.length + ')</button>'
      + '<button type="button" class="mode-tab ' + (STUDIO_STATE.blgMode === 'prompt' ? 'on' : '') + '" id="blgTabPrompt" onclick="setBlgMode(\'prompt\')">Write My Own Prompt</button>'
      + '</div>'
      + '<div id="blgCatWrap" style="display:' + (STUDIO_STATE.blgMode === 'category' ? 'block' : 'none') + '">'
      + '<div class="row-2" style="margin-bottom:8px"><div><label class="fl" style="margin-top:0">Filter categories</label><input type="text" placeholder="Search stories, gym, recipes, money..." oninput="filterBlgCats(this.value)"></div>'
      + '<div><label class="fl" style="margin-top:0">Selected category</label><input type="text" id="blgSelectedCat" value="' + esc(STUDIO_STATE.blgCategory) + '" readonly></div></div>'
      + '<div class="blg-cat-wrap">' + BLOGGER_CATEGORIES.map(function (c) {
        return '<button type="button" class="blg-cat-chip ' + (STUDIO_STATE.blgCategory === c ? 'on' : '') + '" data-cat="' + esc(c) + '" onclick="pickBlgCat(' + JSON.stringify(c) + ')">' + esc(c) + '</button>';
      }).join('') + '</div></div>'
      + '<div id="blgPromptWrap" style="display:' + (STUDIO_STATE.blgMode === 'prompt' ? 'block' : 'none') + '">'
      + '<label class="fl" style="margin-top:0">Custom AI Writing Prompt</label>'
      + '<textarea id="blgCustomPrompt" rows="3" placeholder="Tell the AI exactly what topic, style, target audience, or structure to write..."></textarea></div>'

      + '<div class="row-2" style="margin-top:12px"><div><label class="fl" style="margin-top:0">Language</label><input type="text" id="blgLang" value="English"></div>'
      + '<div><label class="fl" style="margin-top:0">Article Length</label><select id="blgWords"><option value="700">700 words</option><option value="1200" selected>1,200 words (SEO standard)</option><option value="1800">1,800 words (Long-form)</option></select></div></div>'

      + '<div class="grid-2-eq" style="margin-top:10px;gap:10px">'
      + swToggle('blgIncPic', 'Include pictures', 'Generates & embeds a fitting cover image', true)
      + swToggle('blgIncLinks', 'Include real outside links', 'Adds 2–3 reputable authoritative references', true)
      + '</div>'

      + '<label class="fl">Also share new articles to social accounts (optional)</label>'
      + accCheckboxesHtml('blgShareAcc')

      + '<div class="grid-4" style="margin-top:12px;gap:10px">'
      + '<div><label class="fl" style="margin-top:0">Articles per day</label><select id="blgPerDay"><option value="1">1 / day</option><option value="2" selected>2 / day</option><option value="3">3 / day</option><option value="5">5 / day</option></select></div>'
      + '<div><label class="fl" style="margin-top:0">Min gap (hours)</label><select id="blgGap"><option value="2">2 hrs</option><option value="4">4 hrs</option><option value="6" selected>6 hrs</option><option value="12">12 hrs</option></select></div>'
      + '<div><label class="fl" style="margin-top:0">From hour</label><input type="number" id="blgFrom" min="0" max="23" value="8"></div>'
      + '<div><label class="fl" style="margin-top:0">To hour</label><input type="number" id="blgTo" min="1" max="24" value="22"></div>'
      + '</div>'

      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">'
      + '<button type="button" class="btn lg" onclick="startBlogAutomation()">&#9889; Start 24/7 Blog Automation</button>'
      + '<button type="button" class="btn lg dark" onclick="writePublishBlogNow()">&#9998; Write &amp; Publish 1 Article Now</button>'
      + '</div>'
      + '<div id="blgWriteOut" style="margin-top:14px"></div>'
      + '</div>'

      + (allJobs.length ? '<div class="sec-head"><h2>Active blog automations</h2></div>' + allJobs.map(function (pair) {
        var jid = pair[0], j = pair[1];
        return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><div><b>' + esc(j.name || 'Blog Automation') + '</b> <span class="st-pill ' + (j.active ? 'st-ok' : 'st-wait') + '">' + (j.active ? '24/7 Active' : 'Paused') + '</span><div class="mu" style="font-size:12.5px;margin-top:4px">' + (j.perDay || 2) + '/day · every ' + (j.gap || 6) + 'h · ' + esc(j.lang || 'English') + ' · ' + ((j.accounts && j.accounts.length) ? (j.accounts.length + ' social account(s)') : 'Blog only') + '</div></div><div style="display:flex;gap:8px"><button class="btn sm" onclick="jobAction(\'run_job_now\',\'' + esc(jid) + '\')">Run now</button><button class="btn sm ghost" onclick="jobToggle(\'' + esc(jid) + '\',' + (!j.active) + ')">' + (j.active ? 'Pause' : 'Resume') + '</button><button class="btn sm ghost" onclick="delItem(\'jobs\',\'' + esc(jid) + '\')">Remove</button></div></div>';
      }).join('') : '')

      + (allBlogPosts.length ? '<div class="card tbl-wrap" style="margin:18px 0"><h3 style="margin-top:0">Recent Blog Articles</h3><table><tr><th>When</th><th>Blog</th><th>Title</th><th>Status</th><th>Link</th></tr>'
        + allBlogPosts.slice().reverse().slice(0, 20).map(function (pair) {
          var x = pair[1];
          return '<tr><td>' + new Date((x.ts || 0) * 1000).toLocaleString() + '</td><td>' + esc(x.blogName || '') + '</td><td><b>' + esc(x.title || '') + '</b>' + (!x.ok && x.err ? '<div style="color:#b91c1c;font-size:11.5px">' + esc(x.err) + '</div>' : '') + '</td><td><span class="st-pill ' + (x.ok ? 'st-ok' : 'st-err') + '">' + (x.ok ? 'Posted' : 'Failed') + '</span></td><td>' + (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener" class="lnk">Open &rarr;</a>' : '—') + '</td></tr>';
        }).join('') + '</table></div>' : '')

      + '<div class="sec-head" style="margin-top:24px"><h2>Questions people ask</h2></div>'
      + '<div id="blgFaqList">' + BLOGGER_FAQS.map(function (f, idx) {
        var open = idx === STUDIO_STATE.openFaqIdx;
        return '<div class="blg-faq-item"><button type="button" class="blg-faq-q" onclick="toggleBlgFaq(' + idx + ')"><span>' + esc(f.q) + '</span><span class="blg-faq-arr">' + (open ? '&#8595;' : '&rarr;') + '</span></button><div class="blg-faq-a" style="display:' + (open ? 'block' : 'none') + '">' + esc(f.a) + '</div></div>';
      }).join('') + '</div>';
  };
})();

