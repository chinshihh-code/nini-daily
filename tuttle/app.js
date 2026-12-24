/* Tuttle Twins 英文讀本
   書頁、文字、音檔都加密放在 enc/（AES-GCM），密碼只在這台裝置解開。
   輸入一次密碼後，金鑰存在這台裝置（localStorage），之後不用再打。
   每天：① 生字 → ② 讀＋聽（原版有聲書，點句子重聽）→ ③ 測驗 → ④ 完成 +2⭐
   四天都完成＋思辨題寫完 → 再 +3⭐（存進打卡城堡的星星銀行） */
(function () {
  'use strict';
  var KEYSTORE = 'tuttleKey_v1', SKEY = 'tuttleState_v1', BANK = 'magicCastleRoutine_v2_oct';
  var PER = 2, BONUS = 3, NEED_REC = 5;   // 每天至少跟讀 5 句
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#app'), navbar = $('#navbar');

  /* ---------- storage ---------- */
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var ST = lsGet(SKEY, {});
  function BS(bid) { return ST[bid] = ST[bid] || { days: {}, disc: { a: ['', ''] } }; }
  function DS(bid, d) { var b = BS(bid); return b.days[d] = b.days[d] || { step: 0, spread: 0, quiz: {}, read: false, words: false }; }
  function persist() { lsSet(SKEY, ST); }

  function bank() { return lsGet(BANK, null); }
  function rec(s, bid) { s.newsRecords = s.newsRecords || {}; var r = s.newsRecords['tuttle-' + bid] = s.newsRecords['tuttle-' + bid] || { done: {}, bonus: false }; r.done = r.done || {}; return r; }
  function recOf(bid) { var s = bank(); return (s && s.newsRecords && s.newsRecords['tuttle-' + bid]) || { done: {}, bonus: false }; }
  function showStars() { var s = bank(); $('#stars').textContent = '⭐ ' + ((s && s.stars) || 0); }

  /* ---------- helpers ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(function () { el.style.display = 'none'; }, 2800); }
  function loading(t) {
    var el = $('#loading');
    if (!t) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'loading'; el.className = 'loading'; document.body.appendChild(el); }
    el.textContent = t;
  }

  /* ---------- crypto ---------- */
  var KEY = null, SALT = null;
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function getSalt() {
    if (SALT) return Promise.resolve(SALT);
    return fetch('enc/salt.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { SALT = j; return j; });
  }
  function derive(pw) {
    return getSalt().then(function (s) {
      return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(s.salt), iterations: s.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
      });
    });
  }
  function fetchBuf(url, onProg) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var total = +r.headers.get('content-length') || 0;
      if (!onProg || !r.body || !r.body.getReader) return r.arrayBuffer();
      var reader = r.body.getReader(), chunks = [], got = 0;
      return (function pump() {
        return reader.read().then(function (x) {
          if (x.done) { var out = new Uint8Array(got), o = 0; chunks.forEach(function (c) { out.set(c, o); o += c.length; }); return out.buffer; }
          chunks.push(x.value); got += x.value.length; if (total) onProg(got / total);
          return pump();
        });
      })();
    });
  }
  function dec(buf, key) { var a = new Uint8Array(buf); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, key || KEY, a.slice(12)); }
  function getEnc(url, onProg) { return fetchBuf('enc/' + url, onProg).then(function (b) { return dec(b); }); }
  function isArt() { return BOOK && BOOK.plain; }
  function asset(url, onProg) {   // 主題文章不加密，直接讀；Tuttle 書要解密
    return isArt() ? fetchBuf('articles/' + BID + '/' + url, onProg) : getEnc(BID + '/' + url, onProg);
  }
  function getJSON(url) { return getEnc(url).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }

  function savedKey() {
    var k = lsGet(KEYSTORE, null);
    if (!k) return Promise.resolve(null);
    return getSalt().then(function (s) {
      if (k.salt !== s.salt) return null;   // 換過密碼了
      return crypto.subtle.importKey('raw', unb64(k.raw), { name: 'AES-GCM' }, true, ['decrypt']);
    }).catch(function () { return null; });
  }

  /* ---------- speech (words) ---------- */
  var voice = null;
  function pickVoice() {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var pref = ['Samantha', 'Ava', 'Allison', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny'];
    for (var p = 0; p < pref.length; p++) for (var i = 0; i < vs.length; i++) if (vs[i].name.indexOf(pref[p]) >= 0 && /en[-_]US/i.test(vs[i].lang)) return (voice = vs[i]);
    for (var j = 0; j < vs.length; j++) if (/en[-_]US/i.test(vs[j].lang)) return (voice = vs[j]);
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  var SND = {}, clip = null;   // 預先錄好的單字、例句、題目語音（靜音模式也會響）
  function say(text, r) {
    stopAudio();
    if (window.speechSynthesis) speechSynthesis.cancel();
    var u0 = SND[text];
    if (u0) {
      if (!clip) clip = new Audio();
      clip.pause(); clip.src = u0; clip.currentTime = 0;
      var p = clip.play(); if (p && p.catch) p.catch(function () { toast('請再按一次 🔊'); });
      return;
    }
    if (!window.speechSynthesis) { toast('這個瀏覽器不支援朗讀'); return; }
    setTimeout(function () {   // iPhone：cancel 之後馬上 speak 會被吃掉，等一下再念
      var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = r || 0.85; if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    }, 120);
  }
  function loadSnd() {
    SND = {};
    if (!BOOK.snd) return;
    var my = BID;
    asset(BOOK.snd).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }).then(function (m) {
      if (BID !== my) return;
      Object.keys(m).forEach(function (t) {
        var b = atob(m[t]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
        SND[t] = URL.createObjectURL(new Blob([a], { type: 'audio/mpeg' }));
      });
    }).catch(function () {});
  }

  /* ---------- state ---------- */
  var LIB = null, BOOK = null, BID = null, DAY = 0, imgCache = {}, audio = null, audioUrl = null, SENTS = [];

  /* ---------- router ---------- */
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  window.addEventListener('hashchange', route);
  function route() {
    stopAudio(); closePop(); if (typeof stopRec === 'function') stopRec(true); SEL = -1;
    var m = location.hash.match(/^#\/([ab]\d\d)(?:\/(d\d|discuss))?/);
    if (!m) return renderLibrary();
    if (m[1][0] === 'b' && !KEY) return renderLibrary();
    openBook(m[1]).then(function () {
      if (!BOOK) return;
      if (m[2] === 'discuss') return renderDiscuss();
      DAY = m[2] ? Math.min(BOOK.days.length - 1, Math.max(0, +m[2].slice(1) - 1)) : firstOpenDay();
      renderDay();
    });
  }
  function firstOpenDay() { var r = recOf(BID); for (var i = 0; i < BOOK.days.length; i++) if (!r.done[i + 1]) return i; return BOOK.days.length - 1; }

  /* ---------- lock ---------- */
  function header(title, sub, back, showRate) {
    $('#ttl').innerHTML = esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '');
    var b = $('#back'); b.textContent = back[0]; b.setAttribute('href', back[1]);
    $('#rate').classList.toggle('hide', !showRate);
    showStars();
  }
  function lockFormHTML() {
    return '<div class="lockcard"><div class="lk-ico">🔐</div><div class="lk-body"><b>Tuttle Twins 書架需要密碼</b>' +
      '<div class="muted" style="font-size:15px">這台裝置輸入一次就會記住，之後不用再打。</div>' +
      '<form id="lf" class="lk-form"><input id="pw" type="password" autocomplete="current-password" placeholder="密碼" aria-label="密碼">' +
      '<button class="btn" type="submit">解鎖 🔓</button></form><div class="err" id="err"></div></div></div>';
  }
  function bindLockForm() {
    var f = $('#lf'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = $('#pw').value; if (!pw) return;
      $('#err').textContent = '解鎖中…';
      derive(pw).then(function (k) {
        return fetchBuf('enc/lib.bin').then(function (b) { return dec(b, k); }).then(function (lib) {
          KEY = k; LIB = JSON.parse(new TextDecoder().decode(lib));
          return crypto.subtle.exportKey('raw', k).then(function (raw) { lsSet(KEYSTORE, { raw: b64(raw), salt: SALT.salt }); });
        });
      }).then(function () { toast('🔓 解鎖成功！'); route(); })
        .catch(function () { $('#err').textContent = '密碼不對，再試一次'; $('#pw').select(); });
    });
  }
  function renderLock() { renderLibrary(); }

  /* ---------- library ---------- */
  function loadLib() { return LIB ? Promise.resolve(LIB) : getJSON('lib.bin').then(function (l) { LIB = l; return l; }); }
  function progText(id, total) {
    var r = recOf(id), n = 0; for (var k in r.done) if (r.done[k]) n++;
    return { r: r, n: n };
  }
  function renderLibrary() {
    document.body.classList.remove('reading');
    header('📚 英文讀本', 'Tuttle Twins · 主題文章', ['← 英文', '../english/'], false);
    navbar.classList.add('hide');
    BOOK = null; BID = null;
    app.innerHTML = '<div class="hero"><h2>📚 Tuttle Twins 書架</h2><p>一本書分 4 天讀：先學生字，再聽原版有聲書讀故事，最後做測驗。每天完成 +' + PER + '⭐，整本讀完寫好思辨題再 +' + BONUS + '⭐！</p></div>' +
      '<div id="tshelf"></div>' +
      '<div class="hero"><h2>🌍 主題文章</h2><p>一篇一次讀完：生字、讀＋聽、跟讀、測驗，完成 +' + PER + '⭐。</p></div><div class="shelf" id="ashelf"></div>' +
      '<div class="foot">Tuttle Twins 的故事與插圖來自 Connor Boyack《The Tuttle Twins》系列，只供家裡自己學習使用。<br>' +
      (KEY ? '<button class="linkbtn" id="lockdev">🔒 鎖上這台裝置（之後要重新輸入密碼）</button>' : '') + '</div>';
    // 主題文章（不用密碼）
    loadArts().then(function (arts) {
      var h = '';
      arts.forEach(function (a) {
        var p = progText(a.id);
        h += '<a class="bk" href="#/' + a.id + '" style="--c:' + a.color + '"><div class="cv"><img alt="" src="articles/' + a.cover + '"><span class="no">🌍 ' + a.no + '</span></div>' +
          '<div class="info"><div class="t">' + esc(a.title) + '</div><div class="z">' + esc(a.zh) + '</div><div class="pr">' + (p.r.done[1] ? '✅ 已完成' : '開始讀 →') + '</div></div></a>';
      });
      $('#ashelf').innerHTML = h || '<p class="muted">即將推出</p>';
    }).catch(function () { $('#ashelf').innerHTML = '<p class="muted">文章載入失敗，請檢查網路</p>'; });
    var ld = $('#lockdev');
    if (ld) ld.addEventListener('click', function (e) {
      var b = e.currentTarget;
      if (!b._sure) { b._sure = true; b.textContent = '確定要鎖上嗎？再按一次'; return; }
      try { localStorage.removeItem(KEYSTORE); } catch (x) {}
      KEY = null; LIB = null; route();
    });
    if (!KEY) { $('#tshelf').innerHTML = lockFormHTML(); bindLockForm(); return; }
    loadLib().then(function (lib) {
      var h = '<div class="shelf">';
      lib.forEach(function (b) {
        var p = progText(b.id), r = p.r, n = p.n;
        var pr = !b.ready ? '即將推出' : (r.bonus ? '🏆 整本完成！' : (n ? '已完成 ' + n + ' / 4 天' : '開始讀 →'));
        h += '<a class="bk' + (b.ready ? '' : ' soon') + '" ' + (b.ready ? 'href="#/' + b.id + '"' : '') + ' style="--c:' + b.color + '">' +
          '<div class="cv" data-cover="' + (b.ready ? b.id + ':' + b.v : '') + '"><span class="no">Book ' + b.no + '</span><span class="big">' + b.no + '</span></div>' +
          '<div class="info"><div class="t">' + esc(b.title.replace('The Tuttle Twins ', '')) + '</div><div class="z">' + esc(b.zh) + '</div><div class="pr">' + pr + '</div></div></a>';
      });
      $('#tshelf').innerHTML = h + '</div>';
      app.querySelectorAll('[data-cover]').forEach(function (el) {
        var v = el.getAttribute('data-cover'); if (!v) return;
        var bid = v.split(':')[0];
        coverURL(bid).then(function (u) { if (u) el.innerHTML = '<img alt="" src="' + u + '"><span class="no">Book ' + bid.slice(1).replace(/^0/, '') + '</span>'; });
      });
    }).catch(function () { lockAgain(); });
  }
  function lockAgain() { try { localStorage.removeItem(KEYSTORE); } catch (x) {} KEY = null; LIB = null; toast('需要重新輸入密碼'); renderLibrary(); }
  var covers = {};
  function coverURL(bid) {
    if (covers[bid]) return Promise.resolve(covers[bid]);
    return getJSON(bid + '/book.bin?v=' + (LIB.filter(function (b) { return b.id === bid; })[0] || {}).v).then(function (bk) {
      return getEnc(bid + '/' + bk.pageData[1].img);
    }).then(function (buf) { return (covers[bid] = URL.createObjectURL(new Blob([buf], { type: 'image/webp' }))); }).catch(function () { return null; });
  }

  /* ---------- book ---------- */
  function openBook(bid) {
    if (BID === bid && BOOK) return Promise.resolve();
    loading('📖 打開書本中…');
    if (bid[0] === 'a') return loadArts().then(function (arts) {
      var meta = arts.filter(function (b) { return b.id === bid; })[0];
      if (!meta) { loading(); go('#/'); return; }
      return fetch('articles/' + bid + '/article.json?v=' + meta.v).then(function (r) { return r.json(); }).then(function (bk) { setBook(bk, bid); });
    }).catch(function () { loading(); toast('打不開文章，請檢查網路'); go('#/'); });
    return loadLib().then(function (lib) {
      var meta = lib.filter(function (b) { return b.id === bid; })[0];
      if (!meta || !meta.ready) { loading(); go('#/'); return; }
      return getJSON(bid + '/book.bin?v=' + meta.v).then(function (bk) { setBook(bk, bid); });
    }).catch(function () { loading(); lockAgain(); });
  }
  function setBook(bk, bid) {
    (function () {
        BOOK = bk; BID = bid; imgCache = {};
        document.documentElement.style.setProperty('--book', bk.color);
        document.documentElement.style.setProperty('--bookL', mix(bk.color, 0.82));
        if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; } audio = null;
        loading();
        loadSnd();
        prefetchPages();
        setTimeout(function () { if (BID === bid) ensureAudio().catch(function () {}); }, 1500);   // 先把有聲書下載好，按了就能馬上播
    })();
  }
  var ARTS = null;
  function loadArts() { return ARTS ? Promise.resolve(ARTS) : fetch('articles/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (a) { ARTS = a; return a; }); }
  function mix(hex, t) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; var f = function (c, w) { return Math.round(c + (w - c) * t); }; return 'rgb(' + f(r, 251) + ',' + f(g, 246) + ',' + f(b, 238) + ')'; }
  function pageImg(n) {
    var p = BOOK.pageData[n]; if (!p) return Promise.resolve(null);
    if (imgCache[n]) return imgCache[n];
    if (isArt()) return (imgCache[n] = Promise.resolve('articles/' + BID + '/' + p.img));
    return (imgCache[n] = getEnc(BID + '/' + p.img).then(function (buf) { return URL.createObjectURL(new Blob([buf], { type: 'image/webp' })); }).catch(function () { delete imgCache[n]; return null; }));
  }
  function prefetchPages() {   // 背景把整本書頁下載好（之後沒網路也能讀）
    var ns = Object.keys(BOOK.pageData).map(Number).sort(function (a, b) { return a - b; }), i = 0, my = BID;
    (function next() { if (BID !== my || i >= ns.length) return; pageImg(ns[i++]).then(function () { setTimeout(next, 60); }); })();
  }
  function ensureAudio() {
    if (audio) return Promise.resolve(audio);
    if (ensureAudio._p) return ensureAudio._p;
    loading('🎧 下載有聲書中… 0%');
    return (ensureAudio._p = asset(BOOK.audio, function (f) { loading('🎧 下載有聲書中… ' + Math.round(f * 100) + '%'); }).then(function (buf) {
      audioUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
      audio = new Audio(audioUrl); audio.preload = 'auto';
      audio.playbackRate = rate();
      audio.addEventListener('timeupdate', onTime);
      audio.addEventListener('pause', function () { playUI(); });
      audio.addEventListener('play', function () { playUI(); });
      loading(); ensureAudio._p = null; return audio;
    }).catch(function () { loading(); ensureAudio._p = null; toast('有聲書下載失敗，請檢查網路'); throw new Error('audio'); }));
  }
  function rate() { return parseFloat(lsGet('tuttleRate', 0.9)) || 0.9; }
  $('#rate').value = String(rate());
  $('#rate').addEventListener('change', function () { lsSet('tuttleRate', parseFloat(this.value)); if (audio) audio.playbackRate = rate(); });

  /* ---------- day shell ---------- */
  var STEPS = ['① 生字', '② 讀＋聽', '③ 測驗', '④ 完成'];
  function day() { return BOOK.days[DAY]; }
  function allDaysDone() { var r = recOf(BID); for (var i = 1; i <= BOOK.days.length; i++) if (!r.done[i]) return false; return true; }
  function tabsHTML(active) {
    var r = recOf(BID), h = '<nav class="tabs">';
    BOOK.days.forEach(function (d, i) {
      h += '<button class="tab' + (active === i ? ' on' : '') + '" data-day="' + i + '"><span class="n">Day ' + (i + 1) + '</span>' +
        (r.done[i + 1] ? '<span class="ok">✅</span>' : '') + '<span class="t">' + esc(d.zh) + '</span></button>';
    });
    var dd = BS(BID).disc.done;
    h += '<button class="tab' + (active === 'disc' ? ' on' : '') + (allDaysDone() ? '' : ' lockd') + '" data-day="disc"><span class="n">' + (allDaysDone() ? '思辨' : '🔒') + '</span>' +
      (dd ? '<span class="ok">✅</span>' : '') + '<span class="t">想一想</span></button></nav>';
    return h;
  }
  function bindTabs() {
    app.querySelectorAll('[data-day]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = b.getAttribute('data-day');
        go(d === 'disc' ? '#/' + BID + '/discuss' : '#/' + BID + '/d' + (+d + 1));
      });
    });
  }
  function renderDay() {
    var d = day(), s = DS(BID, DAY);
    if (isArt()) header('🌍 ' + BOOK.title, BOOK.zh + ' · 主題文章', ['← 書架', '#/'], true);
    else header('Book ' + BOOK.no + ' · Day ' + (DAY + 1) + '：' + d.title, BOOK.title + ' · 第 ' + d.from + '–' + d.to + ' 頁', ['← 書架', '#/'], true);
    var done = [s.words, s.read && recN() >= NEED_REC, quizDone(), !!recOf(BID).done[DAY + 1]];
    var steps = '<div class="steps">' + STEPS.map(function (t, i) { return '<button class="step' + (s.step === i ? ' on' : '') + (done[i] ? ' dn' : '') + '" data-step="' + i + '">' + t + (done[i] && s.step !== i ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
    var pct = done.filter(Boolean).length * 25;
    app.innerHTML = (isArt() ? '' : tabsHTML(DAY)) + steps + '<div class="bar"><i style="width:' + pct + '%"></i></div><div id="body"></div>';
    bindTabs();
    app.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.getAttribute('data-step')); }); });
    navbar.classList.add('hide');
    document.body.classList.toggle('reading', s.step === 1);
    [renderWords, renderRead, renderQuiz, renderDone][s.step]();
    window.scrollTo(0, 0);
  }
  function setStep(i) { stopAudio(); closePop(); stopRec(true); SEL = -1; DS(BID, DAY).step = i; persist(); renderDay(); }
  function nextBtn(label, step) { return '<div class="next"><button class="btn" data-go="' + step + '">' + label + '</button></div>'; }
  function bindNext() { app.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.getAttribute('data-go')); }); }); }

  /* sentences of current day, in order */
  function daySents() {
    var d = day(), out = [];
    for (var n = d.from; n <= d.to; n++) { var p = BOOK.pageData[n]; if (!p) continue; p.s.forEach(function (s, i) { out.push({ n: n, i: i, en: s.en, pi: s.pi, t: s.t }); }); }
    return out;
  }

  /* ---------- ① words ---------- */
  function wordRe(w) { return new RegExp('\\b(' + w.m + ')\\b', 'i'); }
  function renderWords() {
    var d = day(), s = DS(BID, DAY), ss = daySents();
    var h = '<div class="card warm">💭 ' + esc(d.warm) + '</div><div class="words">';
    d.words.forEach(function (w, i) {
      var hit = null; for (var k = 0; k < ss.length; k++) if (wordRe(w).test(ss[k].en)) { hit = ss[k]; break; }
      h += '<div class="wc"><div class="wh"><button class="say" data-say="' + esc(w.w) + '" aria-label="唸 ' + esc(w.w) + '">🔊</button><span class="w">' + esc(w.w) + '</span><span class="pos">' + esc(w.pos) + '</span></div>' +
        '<div class="zh">' + esc(w.zh) + '</div>' +
        '<div class="ex">' + esc(w.ex) + ' <button class="say sm" data-say="' + esc(w.ex) + '" aria-label="唸例句">🔊</button></div><div class="exzh">' + esc(w.exzh) + '</div>' +
        (hit ? '<div class="inbook">📖 ' + (isArt() ? '文章第 ' + hit.n + ' 段：' : '書中第 ' + hit.n + ' 頁：') + markWord(esc(hit.en), w) + '<br><button class="mini" data-hear="' + hit.n + ':' + hit.i + '">▶ 聽原版朗讀</button></div>' : '') + '</div>';
    });
    h += '</div>';
    if ((d.gloss || []).length) h += '<div class="card glos"><h3>📖 小字典 <small class="muted" style="font-size:15px">今天故事裡的其他難字，不用背，讀的時候點灰色虛線的字也看得到</small></h3><div class="chips">' +
      d.gloss.map(function (g) { return '<button class="chip" data-say="' + esc(g.w) + '">🔊 <b>' + esc(g.w) + '</b> ' + esc(g.zh) + '</button>'; }).join('') + '</div></div>';
    h += nextBtn('下一步：讀＋聽 →', 1);
    $('#body').innerHTML = h;
    s.words = true; persist();
    $('#body').querySelectorAll('[data-say]').forEach(function (b) { b.addEventListener('click', function () { say(b.getAttribute('data-say'), b.classList.contains('sm') ? 0.85 : 0.75); }); });
    $('#body').querySelectorAll('[data-hear]').forEach(function (b) {
      b.addEventListener('click', function () { var x = b.getAttribute('data-hear').split(':'); var st = BOOK.pageData[x[0]].s[+x[1]]; playRange(st.t[0], st.t[1] + 0.3, null); });
    });
    bindNext();
  }
  function markWord(html, w) { return html.replace(new RegExp('\\b(' + w.m + ')\\b', 'i'), '<b>$1</b>'); }

  /* ---------- ② read + listen ---------- */
  var mode = null, stopAt = null, curSent = -1;
  function spreads() {
    var d = day(), out = [];
    if (isArt()) { for (var k = d.from; k <= d.to; k++) out.push([k]); return out; }
    var even = BOOK.pair === 'even';   // 跨頁從偶數頁開始（例如第 2 冊）
    for (var n = d.from; n <= d.to;) {
      var alone = even ? (n % 2 === 1) : (n % 2 === 0);
      if (alone || n + 1 > d.to) { out.push([n]); n += 1; } else { out.push([n, n + 1]); n += 2; }
    }
    return out;
  }
  /* ⭐ 建議跟讀：挑 5 句短一點、含當天生字的句子（任選 5 句一樣算） */
  var PICKS = {};
  function picks() {
    var key = BID + DAY; if (PICKS[key]) return PICKS[key];
    var words = day().words, ss = daySents();
    var sc = ss.map(function (x, k) {
      var n = (x.en.match(/[A-Za-z']+/g) || []).length, v = 0;
      words.forEach(function (w) { if (wordRe(w).test(x.en)) v += 1; });
      var score = v * 4 + (n >= 5 && n <= 13 ? 3 : n <= 4 ? 0.5 : n <= 18 ? 1 : -3) - Math.abs(n - 9) * 0.1;
      return { k: k, s: score, n: x.n };
    }).sort(function (a, b) { return b.s - a.s || a.k - b.k; });
    var out = [], usedPg = {};
    sc.forEach(function (c) { if (out.length < NEED_REC && !usedPg[c.n]) { out.push(c.k); usedPg[c.n] = 1; } });
    sc.forEach(function (c) { if (out.length < NEED_REC && out.indexOf(c.k) < 0) out.push(c.k); });
    var set = {}; out.forEach(function (k) { set[ss[k].n + ':' + ss[k].i] = 1; });
    return (PICKS[key] = set);
  }
  function renderRead() {
    var s = DS(BID, DAY), sp = spreads();
    if (s.spread >= sp.length) s.spread = 0;
    SENTS = daySents();
    var pg = sp[s.spread];
    var art = isArt();
    var h = '<div class="rd"><div class="lft"><div class="spread' + (art ? ' photo' : (pg.length === 1 ? ' one' : '')) + '" id="spr">' + pg.map(function (n) { return '<div class="ph" data-n="' + n + '"></div>'; }).join('') + '</div>' +
      (art ? '<div class="credit">' + esc(BOOK.pageData[pg[0]].credit) + '</div><div class="pgno">第 ' + (s.spread + 1) + ' / ' + sp.length + ' 段</div></div>'
           : '<div class="pgno">第 ' + pg.join('–') + ' 頁　·　' + (s.spread + 1) + ' / ' + sp.length + '</div></div>') + '<div class="rgt"><div class="rechint" id="rechint">' + recHint() + '</div><div class="text" id="txt">';
    var any = false;
    pg.forEach(function (n) {
      var p = BOOK.pageData[n]; if (!p || !p.s.length) return;
      any = true;
      h += art ? '<h4 class="ph4">' + esc(p.h) + ' <small>' + esc(p.hz) + '</small></h4>' : '<span class="pl">p.' + n + '</span>';
      var lastPi = -1, open = false;
      p.s.forEach(function (st, i) {
        if (st.pi !== lastPi) { if (open) h += '</p>'; h += '<p>'; open = true; lastPi = st.pi; }
        var gi = SENTS.findIndex(function (x) { return x.n === n && x.i === i; });
        var pk = picks()[n + ':' + i];
        h += '<span class="sent' + (hasRec(n, i) ? ' rec' : '') + (pk ? ' pick' : '') + (gi === SEL ? ' sel' : '') + '" data-g="' + gi + '">' + (pk ? '<i class="pk">⭐</i>' : '') + vocabMark(esc(st.en)) + '</span> ';
      });
      if (open) h += '</p>';
    });
    if (!any) h += '<p class="illu">（' + (pg.length === 1 ? '這頁' : '這兩頁') + '是插圖，看看圖裡發生了什麼事 👀）</p>';
    h += '</div>';
    if (s.spread === sp.length - 1) h += '<div class="card" style="text-align:center">' + (art ? '🎉 整篇讀完了！' : '🎉 今天的故事讀完了！') + nextBtn('下一步：測驗 →', 2).replace('class="next"', 'class="next" style="justify-content:center"') + '</div>';
    h += '</div></div>';
    $('#body').innerHTML = h;
    if (s.spread === sp.length - 1 && !s.read) { s.read = true; persist(); }
    bindNext();
    pg.forEach(function (n) {
      pageImg(n).then(function (u) {
        var ph = $('#spr .ph[data-n="' + n + '"]'); if (!ph || !u) return;
        var img = new Image(); img.src = u; img.alt = '第 ' + n + ' 頁'; img.setAttribute('data-n', n); ph.replaceWith(img);
        img.addEventListener('click', function () { zoom(pg); });
      });
    });
    if (sp[s.spread + 1]) sp[s.spread + 1].forEach(pageImg);
    $('#txt').addEventListener('click', function (e) {
      var v = e.target.closest('.vw');
      if (v) { e.stopPropagation(); showPop(v); return; }
      var sEl = e.target.closest('.sent'); if (!sEl) return;
      closePop();
      var g = +sEl.getAttribute('data-g'); selectSent(g); playSentence(g);
    });
    loadRecs();
    renderNav();
    if (mode === 'cont' && audio && !audio.paused) markSent(curSent, false);
  }
  /* 生字（橘色）＋小字典（灰色虛線）一次標好，點了看中文、聽發音 */
  function vocabMark(html) {
    var list = day().words.map(function (w) { return { e: w, c: 'vw' }; })
      .concat((day().gloss || []).map(function (g) { return { e: g, c: 'vw gw' }; }));
    list.sort(function (x, y) { return y.e.m.length - x.e.m.length; });   // 長的片語先比對（例如 profit margin 先於 profit）
    if (!list.length) return html;
    var re = new RegExp('\\b(?:' + list.map(function (x) { return '(' + x.e.m.replace(/\((?!\?)/g, '(?:') + ')'; }).join('|') + ')\\b', 'gi');
    return html.replace(re, function (m) {
      for (var k = 1; k < arguments.length - 2; k++) if (arguments[k] !== undefined) {
        var x = list[k - 1]; return '<b class="' + x.c + '" data-w="' + esc(x.e.w) + '">' + m + '</b>';
      }
      return m;
    });
  }
  function renderNav() {
    var s = DS(BID, DAY), n = spreads().length;
    navbar.classList.remove('hide');
    navbar.innerHTML = recRowHTML() + '<div class="in"><button class="nb" id="prv"' + (s.spread ? '' : ' disabled style="opacity:.4"') + '>◀</button>' +
      '<button class="play" id="ply">▶ 播放這頁</button>' +
      '<button class="nb" id="nxt"' + (s.spread < n - 1 ? '' : ' disabled style="opacity:.4"') + '>▶</button>' +
      '<label class="auto"><input type="checkbox" id="auto"' + (lsGet('tuttleAuto', true) ? ' checked' : '') + '><span>自動翻頁</span></label></div>';
    $('#prv').onclick = function () { turn(-1, true); };
    $('#nxt').onclick = function () { turn(1, true); };
    $('#ply').onclick = function () { if (audio && !audio.paused) { stopAudio(); } else playSpread(); };
    $('#auto').onchange = function () { lsSet('tuttleAuto', this.checked); };
    bindRecRow();
    playUI();
  }
  function playUI() {
    var b = $('#ply'); if (!b) return;
    var on = audio && !audio.paused;
    b.classList.toggle('on', !!on);
    b.textContent = on ? '⏸ 暫停' : (mode === 'cont' && audio && curSent >= 0 ? '▶ 繼續播放' : '▶ 播放這頁');
  }
  function turn(dir, manual) {
    var s = DS(BID, DAY), n = spreads().length, t = s.spread + dir;
    if (t < 0 || t >= n) return;
    if (manual) stopAudio();
    SEL = -1; stopRec(true);
    s.spread = t; persist(); renderRead();
    if (manual) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function spreadOf(n) { var sp = spreads(); for (var i = 0; i < sp.length; i++) if (sp[i].indexOf(n) >= 0) return i; return 0; }
  function playSpread() {
    var s = DS(BID, DAY), pg = spreads()[s.spread];
    var g = -1;
    if (mode === 'cont' && curSent >= 0 && SENTS[curSent] && pg.indexOf(SENTS[curSent].n) >= 0) g = curSent;
    if (g < 0) for (var i = 0; i < SENTS.length; i++) if (SENTS[i].n >= pg[0]) { g = i; break; }
    if (g < 0) { toast('今天的故事已經播完了'); return; }
    var start = (s.spread === 0 && DAY === 0 && g === 0) ? 0 : SENTS[g].t[0] - 0.15;
    if (mode === 'cont' && g === curSent && audio && audio.currentTime > SENTS[g].t[0] && audio.currentTime < SENTS[g].t[1]) start = audio.currentTime;
    mode = 'cont';
    var last = SENTS[SENTS.length - 1];
    playRange(start, last.t[1] + 0.6, 'cont');
  }
  function playSentence(g) {
    var st = SENTS[g]; if (!st) return;
    var nx = SENTS[g + 1];
    var end = Math.min(st.t[1] + 0.35, nx ? nx.t[0] : st.t[1] + 0.35);
    mode = 'one'; curSent = -1;
    playRange(st.t[0] - 0.1, end, 'one', g);
  }
  function playRange(a, b, m, g) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (clip && !clip.paused) clip.pause();
    if (audio) return go2(audio);
    ensureAudio().then(go2).catch(function () {});
    function go2(au) {
      stopAt = b; mode = m;
      au.playbackRate = rate();
      try { au.currentTime = Math.max(0, a); } catch (e) {}
      var p = au.play(); if (p && p.catch) p.catch(function () { toast('請再按一次播放'); });
      if (m === 'one' && g != null) markSent(g, false);
    }
  }
  function onTime() {
    if (!audio) return;
    var t = audio.currentTime;
    if (stopAt != null && t >= stopAt) {
      audio.pause(); stopAt = null;
      if (mode === 'cont') { var s = DS(BID, DAY); s.read = true; persist(); toast(isArt() ? '🎉 整篇聽完了！可以去做測驗' : '🎉 今天的故事聽完了！可以去做測驗'); mode = null; curSent = -1; renderRead(); }
      else { clearHL(); }
      return;
    }
    if (mode !== 'cont') return;
    var g = -1;
    for (var i = SENTS.length - 1; i >= 0; i--) if (t >= SENTS[i].t[0] - 0.05) { g = i; break; }
    if (g < 0 || g === curSent) return;
    curSent = g;
    var st = SENTS[g], s = DS(BID, DAY), si = spreadOf(st.n);
    if (si !== s.spread) {
      if (lsGet('tuttleAuto', true)) { s.spread = si; persist(); renderRead(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      else { audio.pause(); toast('這頁播完了，按 ▶ 翻到下一頁'); return; }
    }
    markSent(g, true);
  }
  function clearHL() { document.querySelectorAll('.sent.hl').forEach(function (e) { e.classList.remove('hl'); }); }
  function markSent(g, scroll) {
    clearHL();
    var el = document.querySelector('.sent[data-g="' + g + '"]'); if (!el) return;
    el.classList.add('hl');
    if (!scroll) return;
    var box = $('#txt'), r = el.getBoundingClientRect();
    if (box && box.scrollHeight > box.clientHeight + 4) {
      var b = box.getBoundingClientRect();
      if (r.top < b.top + 10 || r.bottom > b.bottom - 10) box.scrollTo({ top: box.scrollTop + (r.top - b.top) - box.clientHeight / 3, behavior: 'smooth' });
    } else if (r.top < 70 || r.bottom > innerHeight - 110) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function stopAudio() { if (myClip && !myClip.paused) myClip.pause(); if (clip && !clip.paused) clip.pause(); if (audio && !audio.paused) audio.pause(); stopAt = null; if (mode === 'one') mode = null; clearHL(); playUI(); }


  /* ---------- 🎙️ 跟讀錄音（存在這台裝置的 IndexedDB） ---------- */
  var SEL = -1, recState = null, myClip = null, RECURL = {};   // 錄音先準備好成網址，按了才能馬上播（iPhone 規定）
  function audioSession(t) { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} }
  var DBP = null;
  function db() {
    if (DBP) return DBP;
    return (DBP = new Promise(function (ok, no) {
      if (!window.indexedDB) return no(new Error('no idb'));
      var r = indexedDB.open('tuttleRec', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('rec'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { DBP = null; no(r.error); };
    }));
  }
  function idb(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('rec', mode), st = t.objectStore('rec'), q = fn(st); t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { no(t.error); }; }); }); }
  function recKey(n, i) { return BID + '|' + n + '|' + i; }
  function recMap() { var d = DS(BID, DAY); return d.rec = d.rec || {}; }
  function hasRec(n, i) { return !!recMap()[n + ':' + i]; }
  function recN() { return Object.keys(recMap()).length; }
  function loadRecs() {
    var m = recMap(), keys = Object.keys(m), my = BID + DAY;
    keys.forEach(function (k) {
      var p = k.split(':'), rk = recKey(+p[0], +p[1]);
      if (RECURL[rk]) return;
      idb('readonly', function (s) { return s.get(rk); }).then(function (blob) {
        if (blob && BID + DAY === my && !RECURL[rk]) { RECURL[rk] = URL.createObjectURL(blob); var b = $('#r-mine'); if (b && SEL >= 0 && recKey(SENTS[SEL].n, SENTS[SEL].i) === rk) b.disabled = false; }
      }).catch(function () {});
    });
  }
  function recHint() {
    var n = recN();
    return n >= NEED_REC ? '🎙️ 今天跟讀 ' + n + ' 句 ✅ 已達成！想多練幾句也可以' : '🎙️ 任選 ' + NEED_REC + ' 句跟讀（⭐ 是建議的句子）：點一句聽原聲，再按「錄音」。今天 <b>' + n + ' / ' + NEED_REC + '</b> 句' + pickWhere();
  }
  function pickWhere() {   // 告訴孩子 ⭐ 在哪幾頁
    var pg = {}; Object.keys(picks()).forEach(function (k) { if (!recMap()[k]) pg[k.split(':')[0]] = 1; });
    var ns = Object.keys(pg).map(Number).sort(function (a, b) { return a - b; });
    if (!ns.length) return '';
    return '<br><span style="font-weight:700;font-size:14px">⭐ 在' + (isArt() ? '第 ' + ns.join('、') + ' 段' : '第 ' + ns.join('、') + ' 頁') + '</span>';
  }
  function recRowHTML() {
    if (SEL < 0 || !SENTS[SEL]) return '';
    var st = SENTS[SEL], rec = recState && recState.g === SEL;
    return '<div class="in recrow"><span class="rs">第 ' + st.n + ' 頁</span>' +
      '<button class="rb" id="r-orig">▶ 原聲</button>' +
      '<button class="rb mic' + (rec ? ' on' : '') + '" id="r-rec">' + (rec ? '⏹ 停止' : '🎙️ 錄音') + '</button>' +
      '<button class="rb' + (recState === null && SEL === justRec ? ' blink' : '') + '" id="r-mine"' + (RECURL[recKey(st.n, st.i)] ? '' : ' disabled') + '>▶ 我的</button>' +
      '<button class="rb x" id="r-x" aria-label="關閉">✕</button></div>';
  }
  function bindRecRow() {
    if (!$('#r-orig')) return;
    $('#r-orig').onclick = function () { stopRec(true); playSentence(SEL); };
    $('#r-rec').onclick = function () { if (recState) stopRec(false); else startRec(SEL); };
    $('#r-mine').onclick = function () { stopRec(true); playMine(SEL); };
    $('#r-x').onclick = function () { stopRec(true); SEL = -1; document.querySelectorAll('.sent.sel').forEach(function (e) { e.classList.remove('sel'); }); renderNav(); };
  }
  function selectSent(g) {
    if (recState && recState.g !== g) stopRec(true);
    SEL = g;
    document.querySelectorAll('.sent.sel').forEach(function (e) { e.classList.remove('sel'); });
    var el = document.querySelector('.sent[data-g="' + g + '"]'); if (el) el.classList.add('sel');
    renderNav();
  }
  function pickMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
    for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  var justRec = -1;
  function startRec(g) {
    justRec = -1;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('這個瀏覽器不能錄音，請用 Safari 或 Chrome'); return; }
    stopAudio();
    var st = SENTS[g];
    audioSession('play-and-record');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var mime = pickMime(), mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream), chunks = [];
      recState = { g: g, mr: mr, stream: stream, discard: false };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        audioSession('playback');   // 錄完把聲音切回喇叭
        var discard = recState && recState.discard; recState = null; clearTimeout(startRec._t);
        if (discard || !chunks.length) { renderNav(); return; }
        var blob = new Blob(chunks, { type: mr.mimeType || mime || 'audio/mp4' });
        var rk = recKey(st.n, st.i);
        if (RECURL[rk]) URL.revokeObjectURL(RECURL[rk]);
        RECURL[rk] = URL.createObjectURL(blob);
        idb('readwrite', function (s) { return s.put(blob, rk); }).then(function () {
          var first = !hasRec(st.n, st.i);
          recMap()[st.n + ':' + st.i] = Date.now(); persist();
          var el = document.querySelector('.sent[data-g="' + g + '"]'); if (el) el.classList.add('rec');
          var h = $('#rechint'); if (h) h.innerHTML = recHint();
          justRec = g; renderNav();
          toast(first && recN() === NEED_REC ? '🎉 今天跟讀 ' + NEED_REC + ' 句達成！按「▶ 我的」聽聽看' : '✅ 錄好了！按「▶ 我的」聽聽看');
        }).catch(function () { toast('錄音存不進去（可能是無痕模式）'); renderNav(); });
      };
      mr.start();
      startRec._t = setTimeout(function () { stopRec(false); }, 20000);   // 最長 20 秒
      renderNav();
    }).catch(function () { audioSession('playback'); toast('沒有麥克風權限：請到「設定 › Safari › 麥克風」允許'); });
  }
  function stopRec(discard) {
    if (!recState) return;
    recState.discard = !!discard;
    try { if (recState.mr.state !== 'inactive') recState.mr.stop(); } catch (e) {}
  }
  function playMine(g) {
    var st = SENTS[g]; if (!st) return;
    stopAudio(); justRec = -1;
    var b = $('#r-mine'); if (b) b.classList.remove('blink');
    var u = RECURL[recKey(st.n, st.i)];
    if (!u) { toast('這句還沒有錄音'); return; }
    if (!myClip) myClip = new Audio();
    myClip.src = u;
    var p = myClip.play(); if (p && p.catch) p.catch(function () { toast('播放失敗，請再按一次「▶ 我的」'); });
  }


  /* vocab popup */
  var popEl = null;
  function showPop(v) {
    closePop();
    var key = v.getAttribute('data-w'), gl = v.classList.contains('gw');
    var w = (gl ? (day().gloss || []) : day().words).filter(function (x) { return x.w === key; })[0]; if (!w) return;
    popEl = document.createElement('div'); popEl.className = 'pop' + (gl ? ' gpop' : '');
    popEl.innerHTML = '<div class="pw">' + esc(w.w) + ' <button class="say sm" aria-label="唸">🔊</button></div><div class="pz">' + (w.pos ? esc(w.pos) + ' ' : '') + esc(w.zh) + '</div>' +
      (gl ? '<div class="gtag">📖 小字典（不用背）</div>' : '<div class="gtag">⭐ 今天的生字</div>');
    document.body.appendChild(popEl);
    var r = v.getBoundingClientRect(), pw = popEl.offsetWidth, ph = popEl.offsetHeight;
    var left = Math.min(innerWidth - pw - 10, Math.max(10, r.left + r.width / 2 - pw / 2));
    var top = r.top - ph - 10; if (top < 70) top = r.bottom + 10;
    popEl.style.left = left + 'px'; popEl.style.top = top + 'px';
    popEl.querySelector('button').onclick = function (e) { e.stopPropagation(); say(w.w, 0.75); };
    say(w.w, 0.75);
  }
  function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
  document.addEventListener('click', function (e) { if (popEl && !popEl.contains(e.target) && !e.target.closest('.vw')) closePop(); });
  window.addEventListener('scroll', closePop, { passive: true });

  function zoom(pg) {
    var z = document.createElement('div'); z.className = 'zoom' + (pg.length === 1 ? ' one' : '');
    z.innerHTML = '<div class="zi"></div><button class="x" aria-label="關閉">✕</button>';
    document.body.appendChild(z);
    pg.forEach(function (n) { pageImg(n).then(function (u) { if (u) { var i = new Image(); i.src = u; z.querySelector('.zi').appendChild(i); } }); });
    z.addEventListener('click', function (e) { if (e.target === z || e.target.classList.contains('x')) z.remove(); });
  }

  /* ---------- ③ quiz ---------- */
  function quizDone() {
    var d = day(), q = DS(BID, DAY).quiz;
    for (var i = 0; i < d.quiz.length; i++) { var a = q[i]; if (!a || a.pick == null) return false; if (a.pick !== d.quiz[i].a && !a.ack) return false; }
    return true;
  }
  function renderQuiz() {
    var d = day(), s = DS(BID, DAY), h = '<div class="card muted" style="font-size:17px">選出正確答案。答錯沒關係，看懂解析、按「我看懂了」就算完成。</div>';
    d.quiz.forEach(function (q, i) {
      var a = s.quiz[i] || {}, answered = a.pick != null;
      h += '<div class="q"><div class="qt"><span class="qn">' + (i + 1) + '</span>' + esc(q.q) + ' <button class="say sm" data-say="' + esc(q.q) + '">🔊</button></div>';
      q.o.forEach(function (o, j) {
        var cls = answered ? (j === q.a ? ' right' : (j === a.pick ? ' wrong' : '')) : '';
        h += '<button class="opt' + cls + '" data-q="' + i + '" data-o="' + j + '"' + (answered ? ' disabled' : '') + '>' + 'ABCD'[j] + '. ' + esc(o) + '</button>';
      });
      if (answered) {
        var ok = a.pick === q.a;
        h += '<div class="exp ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✅ 答對了！' : '❌ 正確答案是 ' + 'ABCD'[q.a] + '。') + '<br>' + esc(q.ex) +
          (!ok ? (a.ack ? '<div style="margin-top:6px;font-weight:800">👍 已看懂</div>' : '<br><button class="mini" data-ack="' + i + '">我看懂了 👍</button>') : '') + '</div>';
      }
      h += '</div>';
    });
    if (quizDone()) h += nextBtn('下一步：完成 →', 3);
    $('#body').innerHTML = h;
    $('#body').querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-q'); s.quiz[i] = { pick: +b.getAttribute('data-o') }; persist();
        if (s.quiz[i].pick === d.quiz[i].a) toast('✅ 答對了！');
        var y = window.scrollY; renderDay(); window.scrollTo(0, y);
      });
    });
    $('#body').querySelectorAll('[data-ack]').forEach(function (b) {
      b.addEventListener('click', function () { s.quiz[+b.getAttribute('data-ack')].ack = true; persist(); var y = window.scrollY; renderDay(); window.scrollTo(0, y); });
    });
    $('#body').querySelectorAll('[data-say]').forEach(function (b) { b.addEventListener('click', function () { say(b.getAttribute('data-say'), 0.85); }); });
    bindNext();
  }

  /* ---------- ④ done ---------- */
  function renderDone() {
    var s = DS(BID, DAY), r = recOf(BID), got = !!r.done[DAY + 1], qd = quizDone();
    var h = '<div class="card done"><div class="big">' + (got ? '🌟' : '📘') + '</div><h3>' + (isArt() ? esc(BOOK.zh) : 'Day ' + (DAY + 1) + '：' + esc(day().zh)) + '</h3><ul class="chk">' +
      '<li>' + (s.words ? '✅' : '⬜') + ' ① 認識 ' + day().words.length + ' 個生字</li><li>' + (s.read ? '✅' : '⬜') + (isArt() ? ' ② 讀完整篇文章' : ' ② 讀完今天的故事') + '</li><li>' + (recN() >= NEED_REC ? '✅' : '⬜') + ' 🎙️ 跟讀 ' + NEED_REC + ' 句（目前 ' + Math.min(recN(), NEED_REC) + ' / ' + NEED_REC + '）</li><li>' + (qd ? '✅' : '⬜') + ' ③ 測驗完成</li></ul>';
    if (got) h += '<p>已經領過 +' + PER + '⭐ 了，好棒！</p>';
    else if (s.read && qd && recN() >= NEED_REC) h += '<button class="btn or" id="claim">領取 +' + PER + '⭐</button>';
    else h += '<p class="muted">還有步驟沒完成，回到上面打勾還沒完成的地方喔！</p>';
    h += '</div><div class="next">';
    if (isArt()) h += '<a class="btn ghost" href="#/" style="text-decoration:none">回書架 →</a>';
    else if (DAY < BOOK.days.length - 1) h += '<button class="btn ghost" data-nd="' + (DAY + 2) + '">去 Day ' + (DAY + 2) + ' →</button>';
    else h += '<button class="btn ghost" data-disc>去思辨題 →</button>';
    h += '</div>';
    if (isArt() && BOOK.discuss && BOOK.discuss[0]) h += artDiscussHTML();
    $('#body').innerHTML = h;
    if (isArt()) bindArtDiscuss();
    var c = $('#claim'); if (c) c.addEventListener('click', claimDay);
    var nd = $('[data-nd]'); if (nd) nd.addEventListener('click', function () { go('#/' + BID + '/d' + nd.getAttribute('data-nd')); });
    var dc = $('[data-disc]'); if (dc) dc.addEventListener('click', function () { go('#/' + BID + '/discuss'); });
  }
  function artDiscussHTML() {
    var q = BOOK.discuss[0], b = BS(BID);
    return '<div class="q"><div class="muted" style="font-size:15px;font-weight:800">💬 加分練習：想一想（不寫也能領星星）</div>' +
      '<div class="qt">' + esc(q.q) + ' <button class="say sm" data-say="' + esc(q.q) + '">🔊</button></div>' +
      '<div class="muted" style="font-size:18px;margin-bottom:6px">' + esc(q.qzh) + '</div>' +
      '<div class="view a"><b>💛 一種看法</b>' + esc(q.book) + '</div><div class="view b"><b>🌏 另一種看法</b>' + esc(q.other) + '</div>' +
      '<div class="view c"><b>🤔 想一想</b>' + esc(q.think) + '</div>' +
      '<div class="chips">' + q.starters.map(function (t, k) { return '<button class="chip" data-stk="' + k + '">' + esc(t.trim()) + '…</button>'; }).join('') + '</div>' +
      '<textarea id="artA" placeholder="Write in English…" autocapitalize="sentences">' + esc(b.disc.a[0] || '') + '</textarea><div class="wcnt" id="artW"></div></div>';
  }
  function bindArtDiscuss() {
    var t = $('#artA'); if (!t) return;
    var b = BS(BID), q = BOOK.discuss[0];
    function upd() { var n = wc(t.value); $('#artW').textContent = n ? n + ' 個英文字 · 已自動存好 ✅' : '寫 1–2 句英文，會自動存在這台裝置'; }
    t.addEventListener('input', function () { b.disc.a[0] = t.value; persist(); upd(); });
    app.querySelectorAll('[data-stk]').forEach(function (c) {
      c.addEventListener('click', function () { var add = q.starters[+c.getAttribute('data-stk')]; t.value = (t.value && !/\s$/.test(t.value) ? t.value + ' ' : t.value) + add; b.disc.a[0] = t.value; persist(); upd(); t.focus(); });
    });
    app.querySelectorAll('#body [data-say]').forEach(function (x) { x.addEventListener('click', function () { say(x.getAttribute('data-say'), 0.85); }); });
    upd();
  }
  function claimDay() {
    var s = bank(); if (s === null) { toast('這個瀏覽器存不了星星（可能是無痕模式）'); return; }
    var r = rec(s, BID); if (r.done[DAY + 1]) return;
    r.done[DAY + 1] = true; s.stars = (s.stars || 0) + PER;
    var msg = isArt() ? '🌟 文章完成！+' + PER + '⭐' : '🌟 Day ' + (DAY + 1) + ' 完成！+' + PER + '⭐';
    msg += maybeBonus(s, r);
    if (!lsSet(BANK, s)) { toast('存不進去，請關掉無痕模式'); return; }
    if (window.confetti) try { confetti(); } catch (e) {}
    toast(msg); renderDay();
  }
  function maybeBonus(s, r) {
    if (isArt() || r.bonus || !BS(BID).disc.done) return '';
    for (var i = 1; i <= BOOK.days.length; i++) if (!r.done[i]) return '';
    r.bonus = true; s.stars += BONUS; return '　🏆 整本完成，再加 +' + BONUS + '⭐！';
  }

  /* ---------- discussion ---------- */
  function wc(t) { return (t.match(/[A-Za-z']+/g) || []).length; }
  function renderDiscuss() {
    var b = BS(BID);
    document.body.classList.remove('reading');
    header('Book ' + BOOK.no + ' · 想一想', BOOK.title, ['← 書架', '#/'], false);
    navbar.classList.add('hide');
    var h = tabsHTML('disc');
    if (!allDaysDone()) {
      h += '<div class="card" style="text-align:center"><div style="font-size:48px">🔒</div><h3>四天都讀完才會打開</h3><p class="muted">完成 Day 1–4 之後，再來這裡寫兩題思辨題，寫完再拿 +' + BONUS + '⭐。</p></div>';
      app.innerHTML = h; bindTabs(); return;
    }
    h += '<div class="card muted" style="font-size:17px">這兩題沒有標準答案。先看看書裡的看法和另一種看法，再用英文寫 1–2 句你的想法（每題至少 6 個英文字）。</div>';
    BOOK.discuss.forEach(function (q, i) {
      h += '<div class="q"><div class="qt"><span class="qn">' + (i + 1) + '</span>' + esc(q.q) + ' <button class="say sm" data-say="' + esc(q.q) + '">🔊</button></div>' +
        '<div class="muted" style="font-size:18px;margin-bottom:6px">' + esc(q.qzh) + '</div>' +
        '<div class="view a"><b>📖 書裡的看法</b>' + esc(q.book) + '</div>' +
        '<div class="view b"><b>🌏 另一種看法</b>' + esc(q.other) + '</div>' +
        '<div class="view c"><b>🤔 想一想</b>' + esc(q.think) + '</div>' +
        '<div class="chips">' + q.starters.map(function (t) { return '<button class="chip" data-st="' + i + '">' + esc(t.trim()) + '…</button>'; }).join('') + '</div>' +
        '<textarea data-a="' + i + '" placeholder="Write in English…" autocapitalize="sentences">' + esc(b.disc.a[i] || '') + '</textarea><div class="wcnt" id="wc' + i + '"></div></div>';
    });
    h += '<div class="next" style="justify-content:center"><button class="btn or" id="dsub">' + (b.disc.done ? '✅ 已完成（可以繼續修改）' : '我寫完了 ✍️') + '</button></div>';
    app.innerHTML = h; bindTabs();
    function upd() {
      var ok = true;
      app.querySelectorAll('textarea').forEach(function (t) { var i = +t.getAttribute('data-a'), n = wc(t.value); $('#wc' + i).textContent = n + ' 個英文字' + (n >= 6 ? ' ✅' : '（至少 6 個）'); if (n < 6) ok = false; });
      $('#dsub').disabled = !ok && !b.disc.done;
    }
    app.querySelectorAll('textarea').forEach(function (t) {
      t.addEventListener('input', function () { b.disc.a[+t.getAttribute('data-a')] = t.value; persist(); upd(); });
    });
    app.querySelectorAll('[data-st]').forEach(function (c) {
      c.addEventListener('click', function () {
        var i = +c.getAttribute('data-st'), t = app.querySelector('textarea[data-a="' + i + '"]'), add = BOOK.discuss[i].starters[[].indexOf.call(c.parentNode.children, c)];
        t.value = (t.value && !/\s$/.test(t.value) ? t.value + ' ' : t.value) + add; b.disc.a[i] = t.value; persist(); upd(); t.focus();
      });
    });
    app.querySelectorAll('[data-say]').forEach(function (x) { x.addEventListener('click', function () { say(x.getAttribute('data-say'), 0.85); }); });
    $('#dsub').addEventListener('click', function () {
      if (b.disc.done) { toast('已經存好了 👍'); return; }
      b.disc.done = true; persist();
      var s = bank(), msg = '✍️ 思辨題完成！';
      if (s !== null) { var r = rec(s, BID); var bm = maybeBonus(s, r); if (bm) { lsSet(BANK, s); msg += bm; } }
      toast(msg); renderDiscuss();
    });
    upd();
    window.scrollTo(0, 0);
  }

  /* ---------- start ---------- */
  window.addEventListener('storage', function (e) { if (e.key === BANK) showStars(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') showStars(); else stopAudio(); });
  showStars();
  if (!window.crypto || !crypto.subtle) { app.innerHTML = '<div class="lock"><h1>這個瀏覽器不能開</h1><p>請用 iPad / iPhone 的 Safari 或 Chrome 開啟。</p></div>'; return; }
  savedKey().then(function (k) {
    if (!k) { route(); return; }
    KEY = k;
    loadLib().then(route).catch(function () { lockAgain(); });
  });
})();
