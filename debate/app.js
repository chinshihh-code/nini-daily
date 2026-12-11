/* The Big Debate v2：分步驟學習頁
   ① 熱身 → ② 單字 → ③ 先聽 → ④ 讀＋跟讀 → ⑤ 測驗 → ⑥ 我的立場
   資料：window.DEBATE_SET（debate/data/<組>.js）
   紀錄只存在這台裝置（localStorage）。星星存進打卡城堡的星星銀行。 */
(function () {
  'use strict';
  var SET = window.DEBATE_SET;
  var ITEMS = SET.items;
  var STEPS = [['熱身', 'Warm-up'], ['單字', 'Words'], ['先聽', 'Listen'], ['讀＋跟讀', 'Read'], ['測驗', 'Check'], ['我的立場', 'Speak']];
  var SKEY = 'bdState_v2', BANK = 'magicCastleRoutine_v2_oct', REC_WEEK = 'debate-' + SET.tag, PER = 2, BONUS = 2;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- storage ---------- */
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var ST = lsGet(SKEY, {});
  function S(key) { return ST[key] = ST[key] || { step: 0, max: 0, quiz: {}, fo: {}, sort: {}, oreo: ['', '', '', ''] }; }
  function persist() { lsSet(SKEY, ST); }

  function bank() { return lsGet(BANK, null); }
  function bankRec(s) { s.newsRecords = s.newsRecords || {}; var r = s.newsRecords[REC_WEEK] = s.newsRecords[REC_WEEK] || { done: {}, bonus: false }; r.done = r.done || {}; return r; }
  function doneCount(r) { var c = 0; for (var i = 1; i <= ITEMS.length; i++) if (r.done[i]) c++; return c; }
  function isDone(i) { var s = bank(); return !!(s && s.newsRecords && s.newsRecords[REC_WEEK] && s.newsRecords[REC_WEEK].done && s.newsRecords[REC_WEEK].done[i + 1]); }

  /* ---------- helpers ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(function () { el.style.display = 'none'; }, 2600); }
  function shuffle(a, seed) { a = a.slice(); var x = 0; for (var i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) >>> 0; for (var j = a.length - 1; j > 0; j--) { x = (x * 1103515245 + 12345) >>> 0; var k = x % (j + 1); var t = a[j]; a[j] = a[k]; a[k] = t; } return a; }

  /* ---------- speech ---------- */
  var voice = null;
  function pickVoice() {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var pref = ['Samantha', 'Ava', 'Allison', 'Susan', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny'];
    for (var p = 0; p < pref.length; p++) for (var i = 0; i < vs.length; i++) if (vs[i].name.indexOf(pref[p]) >= 0 && /en[-_]US/i.test(vs[i].lang)) return (voice = vs[i]);
    for (var j = 0; j < vs.length; j++) if (/en[-_]US/i.test(vs[j].lang)) return (voice = vs[j]);
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function rate() { return parseFloat(lsGet('bdRate', 0.9)) || 0.9; }
  var chain = null;
  function stop() { chain = null; try { speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.sent.hl').forEach(function (e) { e.classList.remove('hl'); }); listenUI(-1); }
  function speak(text, r, onend) {
    if (!window.speechSynthesis) { toast('這個瀏覽器不支援朗讀'); return; }
    var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = r || rate(); if (voice) u.voice = voice;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
  }
  function say(text, r) { stop(); speak(text, r); }
  function playAll(onEach, onDone) {
    stop(); var my = chain = {}; var sents = ITEMS[cur].sentences;
    (function go(i) {
      if (chain !== my) return;
      if (i >= sents.length) { chain = null; onEach(-1); if (onDone) onDone(); return; }
      onEach(i);
      speak(sents[i].en, null, function () { if (chain === my) setTimeout(function () { go(i + 1); }, 450); });
    })(0);
  }

  /* ---------- recording ---------- */
  var recState = { mr: null, id: null, stream: null }, recUrls = {};
  function recLabelBtn(id) { return document.querySelector('[data-rec="' + id + '"]'); }
  function recToggle(id) {
    if (recState.mr && recState.id === id) { recState.mr.stop(); return; }
    if (recState.mr) recState.mr.stop();
    stop();
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('這台裝置不能錄音'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var chunks = [], mr = new MediaRecorder(stream);
      recState = { mr: mr, id: id, stream: stream };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        if (chunks.length) recUrls[ITEMS[cur].key + ':' + id] = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || chunks[0].type || 'audio/mp4' }));
        recState = { mr: null, id: null, stream: null };
        refreshRecButtons();
      };
      mr.start(); refreshRecButtons();
    }).catch(function () { toast('需要允許使用麥克風才能錄音'); });
  }
  function recPlay(id) { var u = recUrls[ITEMS[cur].key + ':' + id]; if (!u) return; stop(); var a = new Audio(u); a.play(); }
  function refreshRecButtons() {
    document.querySelectorAll('[data-rec]').forEach(function (b) {
      var id = b.getAttribute('data-rec'), on = recState.id === id;
      b.classList.toggle(b.classList.contains('btn') ? 'rec-on' : 'rec-on', on);
      if (b.hasAttribute('data-rec-label')) b.innerHTML = on ? '⏹ 停止錄音' : b.getAttribute('data-rec-label');
      else b.textContent = on ? '⏹' : '🎙️';
    });
    document.querySelectorAll('[data-play]').forEach(function (b) { b.disabled = !recUrls[ITEMS[cur].key + ':' + b.getAttribute('data-play')]; });
  }

  /* ---------- vocab highlight ---------- */
  function vocabRegex(item) {
    var parts = item.vocab.map(function (v, i) {
      var w = v.word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var alt = w + '(?:s|es|ed|d|ing)?';
      if (/y$/.test(w)) alt = '(?:' + alt + '|' + w.slice(0, -1) + 'ies)';
      if (/e$/.test(w)) alt = '(?:' + alt + '|' + w.slice(0, -1) + 'ing)';
      return '(' + alt + ')';
    });
    return new RegExp('\\b(?:' + parts.join('|') + ')\\b', 'gi');
  }
  function markVocab(text, item) {
    var re = vocabRegex(item), out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var vi = 0; for (var g = 1; g < m.length; g++) if (m[g] !== undefined) { vi = g - 1; break; }
      out += esc(text.slice(last, m.index)) + '<button type="button" class="vw" data-vw="' + vi + '">' + esc(m[0]) + '</button>';
      last = m.index + m[0].length;
    }
    return out + esc(text.slice(last));
  }

  /* ---------- render ---------- */
  var cur = 0;
  window.currentStoryIdx = 0;
  var app = $('#app');

  function renderTabs() {
    $('#tabs').innerHTML = ITEMS.map(function (it, i) {
      return '<button type="button" class="tab' + (i === cur ? ' on' : '') + '" data-tab="' + i + '"><span class="n">DEBATE ' + (i + 1) + '</span>' +
        (isDone(i) ? '<span class="ok">✅</span>' : '') + '<span class="t">' + esc(it.tab) + '</span></button>';
    }).join('');
  }
  function renderSteps() {
    var st = S(ITEMS[cur].key);
    $('#steps').innerHTML = STEPS.map(function (s, i) {
      return '<button type="button" class="step' + (i === st.step ? ' on' : (i <= st.max ? ' done' : '')) + '" data-step="' + i + '"><b>' + (i <= st.max && i !== st.step ? '✓ ' : '') + 'STEP ' + (i + 1) + '</b>' + s[0] + '</button>';
    }).join('');
    $('#bar').style.width = Math.round(((st.step + 1) / STEPS.length) * 100) + '%';
    /* 只左右捲動步驟列，不移動整頁 */
    var box = $('#steps'), on = $('#steps .step.on');
    if (box && on) box.scrollLeft = Math.max(0, on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2);
  }
  function renderNav() {
    var st = S(ITEMS[cur].key), last = st.step === STEPS.length - 1;
    var prev = st.step > 0 ? '<button type="button" class="btn prev" data-act="prev">← 上一步</button>' : '';
    var next;
    if (!last) next = '<button type="button" class="btn sage" data-act="next">下一步：' + STEPS[st.step + 1][0] + ' →</button>';
    else if (!isDone(cur)) next = '<button type="button" class="btn sand" data-act="finish">⭐ 完成這題 +' + PER + '⭐</button>';
    else if (cur < ITEMS.length - 1) next = '<button type="button" class="btn sage" data-act="nextDebate">下一題：Debate ' + (cur + 2) + ' →</button>';
    else next = '<a class="btn sage" href="../" style="text-decoration:none">🎉 這組完成了！回辯論首頁</a>';
    $('#navbar').innerHTML = '<div class="wrap">' + prev + next + '</div>';
  }

  function header(it) {
    return '<div class="chips"><span class="chip">' + esc(it.edition) + '</span><span class="chip">' + esc(it.cat) + '</span><span class="chip">' + esc(it.lex) + '</span></div>';
  }
  function zhPair(en, zh, id, speakable) {
    return '<div class="qline">' + (speakable === false ? '' : '<button type="button" class="say" data-say="' + esc(en) + '" aria-label="朗讀">🔊</button>') +
      '<div class="txt"><div>' + esc(en) + '</div><div class="zh" id="zh-' + id + '">' + esc(zh) + '</div></div>' +
      '<button type="button" class="zhbtn" data-zh="' + id + '">中</button></div>';
  }

  var R = [];
  /* STEP 1 熱身 */
  R[0] = function (it, st) {
    var p = it.photo;
    return '<div class="card">' + header(it) +
      '<img class="photo" src="' + esc(p.url) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
      '<div class="credit">Photo: <a href="' + esc(p.page) + '" target="_blank" rel="noopener">' + esc(p.by) + '</a> · ' + esc(p.lic) + ' · Wikimedia Commons</div>' +
      '<h3>❓ Today\'s debate</h3>' +
      '<h2>' + zhPair(it.title, it.sub, 'title') + '</h2>' +
      '<div class="box"><b>👀 Look and think 看圖想一想</b>' + zhPair(it.warm, '看看照片：你看到什麼？它跟今天的題目有什麼關係？', 'warm') + '</div>' +
      '<div class="box"><b>🤔 Before you read, what do you think? 讀之前，你的直覺是？</b>' +
      '<div class="choice"><button type="button" class="y' + (st.pre === 'yes' ? ' on' : '') + '" data-pre="yes">👍 Yes</button>' +
      '<button type="button" class="m' + (st.pre === 'unsure' ? ' on' : '') + '" data-pre="unsure">🤷 Not sure</button>' +
      '<button type="button" class="n' + (st.pre === 'no' ? ' on' : '') + '" data-pre="no">👎 No</button></div>' +
      '<p class="hint" style="margin:8px 0 0">讀完以後，看看你的想法有沒有改變。</p></div></div>';
  };
  /* STEP 2 單字 */
  R[1] = function (it) {
    return '<div class="card"><h3>📚 先學 4 個關鍵字 Key Words</h3><p class="hint">點 🔊 聽發音、🎙️ 跟著唸。等一下文章裡，這些字會用綠色標出來，點一下就能再聽。</p><div class="vgrid">' +
      it.vocab.map(function (v, i) {
        return '<div class="vcard"><div><span class="w">' + esc(v.word) + '</span><span class="ph">' + esc(v.phonetic) + '</span><span class="pos">' + esc(v.pos) + '</span></div>' +
          '<div class="m">' + esc(v.meaning) + '</div><div class="ex">"' + esc(v.example) + '"</div>' +
          '<div class="vrow"><button type="button" class="mini" data-say-r="0.75" data-say="' + esc(v.word) + '">🔊 單字</button>' +
          '<button type="button" class="mini" data-say="' + esc(v.example) + '">🔊 例句</button>' +
          '<button type="button" class="mini rec" data-rec="w' + i + '" id="rec-word-' + i + '">🎙️</button>' +
          '<button type="button" class="mini" data-play="w' + i + '" disabled>▶</button></div></div>';
      }).join('') + '</div></div>';
  };
  /* STEP 3 先聽 */
  R[2] = function (it, st) {
    var opts = shuffle(ITEMS.map(function (x) { return x.title; }), it.key);
    var ans = st.gist;
    return '<div class="card"><h3>🎧 先不看文字，用耳朵聽一遍</h3><p class="hint">聽不懂每個字沒關係，先抓大意。可以多聽幾次。</p>' +
      '<button type="button" class="big-play" id="listen-btn" data-act="listen">▶ 播放整篇</button>' +
      '<div class="dots" id="dots">' + it.sentences.map(function () { return '<i></i>'; }).join('') + '</div>' +
      '<div class="box"><b>Which question is this article about? 這篇文章在討論哪個問題？</b>' +
      opts.map(function (o) {
        var cls = ans == null ? '' : (o === it.title ? ' right' : (o === ans ? ' wrong' : ''));
        return '<button type="button" class="opt' + cls + '" data-gist="' + esc(o) + '">' + esc(o) + '</button>';
      }).join('') +
      (ans != null ? '<div class="expl">' + (ans === it.title ? '👍 答對了！下一步一起讀文章。' : '再聽一次看看，答案是：' + esc(it.title)) + '</div>' : '') +
      '</div></div>';
  };
  /* STEP 4 讀＋跟讀 */
  R[3] = function (it) {
    return '<div class="card"><h3>📖 讀文章＋逐句跟讀</h3>' +
      '<p class="hint">中文先藏起來：讀不懂的句子，點英文句子（或「中」）才看中文。綠色的字點一下會唸給你聽。</p>' +
      '<div class="toolbar"><button type="button" class="btn sage" id="playall" data-act="playall">▶ 整篇朗讀</button>' +
      '<button type="button" class="btn rose" data-rec="all" id="record-all" data-rec-label="🎙️ 整篇跟讀錄音">🎙️ 整篇跟讀錄音</button>' +
      '<button type="button" class="btn soft" data-play="all" disabled>🎧 回放</button></div>' +
      it.sentences.map(function (s, i) {
        return '<div class="sent" id="sent-' + i + '"><span class="no">' + (i + 1) + '</span>' +
          '<div class="en" data-zh="s' + i + '">' + markVocab(s.en, it) + '<div class="zh" id="zh-s' + i + '">' + esc(s.zh) + '</div></div>' +
          '<div class="acts"><button type="button" class="mini" data-say="' + esc(s.en) + '" data-hl="' + i + '">🔊</button>' +
          '<button type="button" class="mini rec" data-rec="s' + i + '" id="rec-btn-' + i + '">🎙️</button>' +
          '<button type="button" class="mini" data-play="s' + i + '" disabled>▶</button>' +
          '<button type="button" class="zhbtn" data-zh="s' + i + '">中</button></div></div>';
      }).join('') + '</div>';
  };
  /* STEP 5 測驗 */
  R[4] = function (it, st) {
    var html = '<div class="card"><h3>✅ Part A · 閱讀理解</h3>';
    it.quizzes.forEach(function (q, qi) {
      var a = st.quiz[qi];
      html += '<div class="q"><div class="qq">' + (qi + 1) + '. ' + esc(q.q.replace(/^\d+\.\s*/, '')) + '</div>' +
        q.options.map(function (o, oi) {
          var cls = a == null ? '' : (oi === q.answer ? ' right' : (oi === a ? ' wrong' : ''));
          return '<button type="button" class="opt' + cls + '" data-quiz="' + qi + ':' + oi + '">' + String.fromCharCode(65 + oi) + '. ' + esc(o) + '</button>';
        }).join('') + (a != null ? '<div class="expl">💡 ' + esc(q.explanation) + '</div>' : '') + '</div>';
    });
    html += '</div><div class="card"><h3>🔍 Part B · Fact or Opinion? 事實還是意見？</h3><p class="hint"><b>Fact 事實</b>：可以查證真假。<b>Opinion 意見</b>：個人的想法或感受，有人同意、有人不同意。</p>';
    it.fo.forEach(function (f, fi) {
      var a = st.fo[fi];
      function cls(v) { return a == null ? '' : (v === f.a ? ' right' : (v === a ? ' wrong' : '')); }
      html += '<div class="fo"><button type="button" class="say" data-say="' + esc(f.s) + '">🔊</button><span class="s">' + esc(f.s) + '</span>' +
        '<span class="bs"><button type="button" class="' + cls('fact') + '" data-fo="' + fi + ':fact">Fact</button><button type="button" class="' + cls('opinion') + '" data-fo="' + fi + ':opinion">Opinion</button></span>' +
        (a != null ? '<span class="why">' + (a === f.a ? '👍 ' : '再想想：') + esc(f.why) + '</span>' : '') + '</div>';
    });
    html += '</div><div class="card"><h3>🗂️ Part C · 理由分類：支持 YES 還是 NO？</h3><p class="hint">讀每個理由，判斷它是在支持還是反對題目：<b>' + esc(it.title) + '</b></p>';
    var reasons = it.yes.map(function (r, i) { return { r: r, side: 'yes', id: 'y' + i }; }).concat(it.no.map(function (r, i) { return { r: r, side: 'no', id: 'n' + i }; }));
    shuffle(reasons, it.key + 'sort').forEach(function (x) {
      var a = st.sort[x.id];
      function cls(v) { return a == null ? '' : (v === x.side ? ' right' : (v === a ? ' wrong' : '')); }
      html += '<div class="sort' + (a != null ? ' answered' : '') + '"><button type="button" class="say" data-say="' + esc(x.r.en) + '">🔊</button><span class="s">' + esc(x.r.en) + '<small>' + esc(x.r.zh) + '</small></span>' +
        '<span class="bs"><button type="button" class="' + cls('yes') + '" data-sort="' + x.id + ':yes">👍 YES</button><button type="button" class="' + cls('no') + '" data-sort="' + x.id + ':no">👎 NO</button></span></div>';
    });
    var tot = it.quizzes.length + it.fo.length + reasons.length, ok = 0, ans = 0;
    it.quizzes.forEach(function (q, i) { if (st.quiz[i] != null) { ans++; if (st.quiz[i] === q.answer) ok++; } });
    it.fo.forEach(function (f, i) { if (st.fo[i] != null) { ans++; if (st.fo[i] === f.a) ok++; } });
    reasons.forEach(function (x) { if (st.sort[x.id] != null) { ans++; if (st.sort[x.id] === x.side) ok++; } });
    html += (ans === tot ? '<div class="done-banner">🎯 第一次作答得分：' + ok + ' / ' + tot + (ok === tot ? '　全對，太厲害了！' : '　看一下紅色的題目，想想為什麼。') + '</div>' : '<span class="score">已作答 ' + ans + ' / ' + tot + '</span>') + '</div>';
    return html;
  };
  /* STEP 6 我的立場（O-R-E-O） */
  var OREO = [
    ['o1', 'O · Opinion 我的立場', '先說你支持還是反對', ['I think ', 'In my opinion, ', 'I believe ']],
    ['r', 'R · Reason 理由', '為什麼？', ['One reason is that ', 'This is because ', 'The main reason is that ']],
    ['e', 'E · Example 例子', '舉文章裡的事實或你的生活例子', ['For example, ', 'For instance, ', 'In the article, ']],
    ['o2', 'O · Opinion 再說一次立場', '用不同的話總結', ["That's why ", 'So I believe ', 'In conclusion, ']]
  ];
  R[5] = function (it, st) {
    var preTxt = { yes: '👍 Yes', no: '👎 No', unsure: '🤷 Not sure' }[st.pre];
    var html = '<div class="card"><h3>🗳️ 兩邊的理由</h3><div class="cols"><div class="side y"><b>👍 YES</b>' +
      it.yes.map(function (r) { return '<div class="r"><button type="button" class="mini" data-say="' + esc(r.en) + '">🔊</button><span>' + esc(r.en) + '</span></div>'; }).join('') +
      '</div><div class="side n"><b>👎 NO</b>' +
      it.no.map(function (r) { return '<div class="r"><button type="button" class="mini" data-say="' + esc(r.en) + '">🔊</button><span>' + esc(r.en) + '</span></div>'; }).join('') +
      '</div></div>' +
      '<div class="box"><b>' + esc(it.title) + '</b>' + (preTxt ? '<div class="hint" style="margin:4px 0 0">讀之前你選了：' + preTxt + '。現在呢？</div>' : '') +
      '<div class="choice"><button type="button" class="y' + (st.side === 'yes' ? ' on' : '') + '" data-side="yes">👍 I say YES</button>' +
      '<button type="button" class="n' + (st.side === 'no' ? ' on' : '') + '" data-side="no">👎 I say NO</button></div></div></div>' +
      '<div class="card"><h3>✍️ 用 O-R-E-O 寫出你的看法</h3><p class="hint">像夾心餅乾一樣：上下兩片是立場，中間夾理由和例子。每格寫一句英文，點藍色句型可以直接開頭。</p>' +
      '<div class="links">🔗 連接詞：' + ['because', 'also', 'however', 'on the other hand', 'so'].map(function (w) { return '<button type="button" data-link="' + w + '">' + w + '</button>'; }).join('') + '</div>';
    OREO.forEach(function (o, i) {
      html += '<div class="oreo ' + o[0] + '"><div class="lab">' + o[1] + '<span>' + o[2] + '</span></div>' +
        '<div class="starts">' + o[3].map(function (s) { return '<button type="button" data-start="' + i + '" data-text="' + esc(s) + '">' + esc(s.trim()) + ' …</button>'; }).join('') + '</div>' +
        '<textarea id="oreo-' + i + '" data-oreo="' + i + '" placeholder="Write one sentence...">' + esc(st.oreo[i] || '') + '</textarea></div>';
    });
    html += '<div class="toolbar"><button type="button" class="btn soft" data-act="sayMine">🔊 唸我寫的段落</button>' +
      '<button type="button" class="btn rose" data-rec="me" id="rec-opinion" data-rec-label="🎙️ 錄下我說的立場">🎙️ 錄下我說的立場</button>' +
      '<button type="button" class="btn soft" data-play="me" disabled>🎧 回放</button>' +
      '<button type="button" class="btn sand" data-act="model">💡 看範例</button><span class="saved" id="saved">' + (st.side ? '已自動儲存' : '') + '</span></div>' +
      '<p class="hint" style="margin:0">🔊 讓 iPad 唸你寫的英文，檢查順不順；🎙️ 是自己大聲說出來，再回放聽聽看。</p>' +
      '<div class="model" id="model"><b>💡 範例（先自己寫，再對照）</b>' + it.oreo.map(function (s) { return '<p><button type="button" class="mini" data-say="' + esc(s) + '">🔊</button> ' + esc(s) + '</p>'; }).join('') + '</div>' +
      (isDone(cur) ? '<div class="done-banner">✅ 這題已完成，+' + PER + '⭐ 已存進星星銀行。</div>' : '') + '</div>';
    return html;
  };

  function render(keepScroll) {
    var y = window.pageYOffset;   // 答題時記住目前位置
    stop();
    var it = ITEMS[cur], st = S(it.key);
    window.currentStoryIdx = cur;
    renderTabs(); renderSteps();
    app.innerHTML = R[st.step](it, st);
    renderNav(); refreshRecButtons();
    if (!keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo(0, y);   // 停在原位
  }
  function goStep(n) {
    var st = S(ITEMS[cur].key);
    st.step = Math.max(0, Math.min(STEPS.length - 1, n)); st.max = Math.max(st.max, st.step); persist(); render();
  }

  /* listen dots */
  function listenUI(i) {
    var dots = document.querySelectorAll('#dots i');
    dots.forEach(function (d, k) { d.className = k === i ? 'on' : (i >= 0 && k < i ? 'past' : ''); });
    var lb = $('#listen-btn'); if (lb) { lb.textContent = i >= 0 ? '⏹ 停止' : '▶ 播放整篇'; lb.classList.toggle('stop', i >= 0); }
    var pa = $('#playall'); if (pa) pa.textContent = i >= 0 && chain ? '⏹ 停止朗讀' : '▶ 整篇朗讀';
  }
  function hlSent(i) {
    document.querySelectorAll('.sent.hl').forEach(function (e) { e.classList.remove('hl'); });
    var el = document.getElementById('sent-' + i);
    if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  /* star bank */
  function finish() {
    var s = bank();
    if (s === null) { toast('這個瀏覽器不能存星星（可能是無痕模式）'); return; }
    var r = bankRec(s), n = cur + 1;
    if (r.done[n]) return;
    r.done[n] = true; s.stars = (s.stars || 0) + PER;
    var msg = '🎉 完成！+' + PER + '⭐';
    if (!r.bonus && doneCount(r) >= ITEMS.length) { r.bonus = true; s.stars += BONUS; msg = '🏆 三題全部完成！+' + PER + '⭐ 再加碼 +' + BONUS + '⭐'; }
    if (!lsSet(BANK, s)) { toast('存不進去，請關掉無痕模式'); return; }
    toast(msg + '（星星銀行：' + s.stars + '⭐）');
    render(true);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, [data-zh]'); if (!b) return;
    var d = b.dataset, it = ITEMS[cur], st = S(it.key);
    if (d.tab != null) { cur = +d.tab; render(); return; }
    if (d.step != null) { goStep(+d.step); return; }
    if (d.vw != null) { e.stopPropagation(); var v = it.vocab[+d.vw]; say(v.word, 0.75); toast(v.word + '：' + v.meaning); return; }
    if (d.say != null) { if (d.hl != null) hlSent(+d.hl); say(d.say, d.sayR ? +d.sayR : null); return; }
    if (d.zh != null) { var z = document.getElementById('zh-' + d.zh); if (z) { z.classList.toggle('show'); document.querySelectorAll('[data-zh="' + d.zh + '"].zhbtn').forEach(function (x) { x.classList.toggle('on', z.classList.contains('show')); }); } return; }
    if (d.rec != null) { recToggle(d.rec); return; }
    if (d.play != null) { recPlay(d.play); return; }
    if (d.pre != null) { st.pre = d.pre; persist(); render(true); return; }
    if (d.gist != null) { if (st.gist == null) { st.gist = d.gist; persist(); render(true); } return; }
    if (d.quiz != null) { var p = d.quiz.split(':'); if (st.quiz[p[0]] == null) { st.quiz[p[0]] = +p[1]; persist(); render(true); } return; }
    if (d.fo != null) { var f = d.fo.split(':'); if (st.fo[f[0]] == null) { st.fo[f[0]] = f[1]; persist(); render(true); } return; }
    if (d.sort != null) { var so = d.sort.split(':'); if (st.sort[so[0]] == null) { st.sort[so[0]] = so[1]; persist(); render(true); } return; }
    if (d.side != null) { st.side = d.side; persist(); document.querySelectorAll('[data-side]').forEach(function (x) { x.classList.toggle('on', x.dataset.side === d.side); }); $('#saved').textContent = '已自動儲存'; return; }
    if (d.start != null) { var ta = document.getElementById('oreo-' + d.start); if (!ta.value.trim()) ta.value = d.text; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); saveOreo(ta); return; }
    if (d.link != null) { var t = lastTA || document.getElementById('oreo-1'); var pos = t.selectionStart != null ? t.selectionStart : t.value.length; var ins = (pos > 0 && !/\s$/.test(t.value.slice(0, pos)) ? ' ' : '') + d.link + ' '; t.value = t.value.slice(0, pos) + ins + t.value.slice(pos); t.focus(); t.setSelectionRange(pos + ins.length, pos + ins.length); saveOreo(t); return; }
    switch (d.act) {
      case 'prev': goStep(st.step - 1); break;
      case 'next': goStep(st.step + 1); break;
      case 'nextDebate': cur = Math.min(ITEMS.length - 1, cur + 1); render(); break;
      case 'finish': finish(); break;
      case 'listen': if (chain) stop(); else playAll(listenUI); break;
      case 'playall': if (chain) stop(); else playAll(function (i) { if (i >= 0) hlSent(i); else document.querySelectorAll('.sent.hl').forEach(function (e) { e.classList.remove('hl'); }); listenUI(i); }); break;
      case 'sayMine': var txt = st.oreo.filter(Boolean).join(' '); if (txt.trim()) say(txt); else toast('先寫一句再按喔！'); break;
      case 'model': $('#model').classList.toggle('show'); break;
      case 'print': buildPrint(); window.print(); break;
    }
  });
  var lastTA = null;
  function saveOreo(ta) { var st = S(ITEMS[cur].key); st.oreo[+ta.dataset.oreo] = ta.value; persist(); var s = $('#saved'); if (s) s.textContent = '已自動儲存'; }
  document.addEventListener('input', function (e) { if (e.target.dataset && e.target.dataset.oreo != null) saveOreo(e.target); });
  document.addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.oreo != null) lastTA = e.target; });

  $('#rate').value = String(rate());
  $('#rate').addEventListener('change', function () { lsSet('bdRate', this.value); });

  /* ---------- print worksheet ---------- */
  function buildPrint() {
    var it = ITEMS[cur];
    $('#print').innerHTML = '<h1>The Big Debate · ' + esc(it.title) + '</h1><div>' + esc(it.sub) + '　｜　Name: ____________　Date: ________</div>' +
      '<h2>Key Words</h2><table>' + it.vocab.map(function (v) { return '<tr><td><b>' + esc(v.word) + '</b> ' + esc(v.phonetic) + '</td><td>' + esc(v.meaning) + '</td><td><i>' + esc(v.example) + '</i></td></tr>'; }).join('') + '</table>' +
      '<h2>Read</h2><ol>' + it.sentences.map(function (s) { return '<li>' + esc(s.en) + '</li>'; }).join('') + '</ol>' +
      '<h2>Check</h2><ol>' + it.quizzes.map(function (q) { return '<li>' + esc(q.q.replace(/^\d+\.\s*/, '')) + '<br>' + q.options.map(function (o, i) { return '( ) ' + String.fromCharCode(65 + i) + '. ' + esc(o); }).join('　') + '</li>'; }).join('') + '</ol>' +
      '<p><b>Fact or Opinion?</b></p><ol>' + it.fo.map(function (f) { return '<li>' + esc(f.s) + '　( Fact / Opinion )</li>'; }).join('') + '</ol>' +
      '<h2>My Opinion (O-R-E-O)　I say: YES / NO</h2>' + OREO.map(function (o) { return '<div><b>' + o[1] + '</b>　' + esc(o[3][0].trim()) + ' …</div><div class="ln"></div>'; }).join('');
  }

  render(true);
})();
