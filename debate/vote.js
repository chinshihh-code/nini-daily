/* The Big Debate：正反方理由 + 「我的立場」投票（YES / NO + 一句理由）
   投票只存在這台裝置（localStorage），不會上傳。
   用法：每組辯論頁 </body> 前加上 <script src="../vote.js"></script> */
(function () {
  var KEY = 'bigDebateVotes';
  var C = { ink: '#4A4642', sub: '#78716A', line: '#DDD6CD', card: '#F7F5F1', bg2: '#F1EEE9',
            yes: '#74866F', yesL: '#E3E7DF', no: '#B08A84', noL: '#EFE3E0', mist: '#61727F', mistL: '#E2E7EB' };

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css =
    '#bd-box{background:' + C.card + ';border:2px solid ' + C.line + ';border-radius:1.4rem;padding:1rem;color:' + C.ink + '}' +
    '#bd-box h3{margin:0 0 .25rem;font-weight:800;font-size:.95rem}#bd-box .bd-hint{color:' + C.sub + ';font-size:.75rem;margin-bottom:.7rem}' +
    '#bd-box .bd-cols{display:grid;grid-template-columns:1fr;gap:.6rem}@media(min-width:560px){#bd-box .bd-cols{grid-template-columns:1fr 1fr}}' +
    '#bd-box .bd-side{border-radius:1rem;padding:.7rem}#bd-box .bd-side.y{background:' + C.yesL + '}#bd-box .bd-side.n{background:' + C.noL + '}' +
    '#bd-box .bd-side b{display:block;font-size:.8rem;margin-bottom:.35rem}' +
    '#bd-box .bd-r{display:flex;gap:.4rem;align-items:flex-start;margin:.35rem 0;font-size:.78rem;line-height:1.45}' +
    '#bd-box .bd-r small{display:block;color:' + C.sub + ';font-size:.7rem}' +
    '#bd-box .bd-r button{flex:0 0 auto;border:0;border-radius:.6rem;background:' + C.card + ';padding:.2rem .4rem;cursor:pointer;font-size:.75rem}' +
    '#bd-box .bd-pick{display:flex;gap:.5rem;margin:.8rem 0 .5rem}' +
    '#bd-box .bd-pick button{flex:1;border:2px solid ' + C.line + ';background:' + C.card + ';color:' + C.ink + ';border-radius:1rem;padding:.6rem;font-weight:800;font-size:.85rem;cursor:pointer}' +
    '#bd-box .bd-pick button.on.y{background:' + C.yes + ';border-color:' + C.yes + ';color:#fff}#bd-box .bd-pick button.on.n{background:' + C.no + ';border-color:' + C.no + ';color:#fff}' +
    '#bd-box .bd-starts{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.4rem}' +
    '#bd-box .bd-starts button{border:1px solid #CBD4DB;background:' + C.mistL + ';color:' + C.mist + ';border-radius:99px;padding:.2rem .6rem;font-size:.72rem;font-weight:700;cursor:pointer}' +
    '#bd-box textarea{width:100%;min-height:4.2rem;border:2px solid ' + C.line + ';border-radius:.9rem;padding:.55rem .7rem;font:inherit;font-size:.85rem;background:#fff;color:' + C.ink + ';resize:vertical}' +
    '#bd-box .bd-act{display:flex;gap:.5rem;align-items:center;margin-top:.5rem;flex-wrap:wrap}' +
    '#bd-box .bd-act button{border:0;border-radius:.8rem;padding:.5rem .9rem;font-weight:800;font-size:.8rem;cursor:pointer}' +
    '#bd-box .bd-save{background:' + C.mist + ';color:#fff}#bd-box .bd-say{background:' + C.mistL + ';color:' + C.mist + '}' +
    '#bd-box .bd-msg{font-size:.75rem;color:' + C.sub + '}' +
    '#bd-box .bd-saved{margin-top:.6rem;background:' + C.bg2 + ';border-radius:.9rem;padding:.55rem .7rem;font-size:.8rem}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box = document.createElement('div'); box.id = 'bd-box';
  function mount() {
    var disc = document.getElementById('discussion-prompt');
    var card = disc && disc.closest('.rounded-2xl');
    if (card && card.parentNode) card.parentNode.insertBefore(box, card);
    else document.body.appendChild(box);
  }

  var cur = { side: null };
  function story() { try { return stories[currentStoryIdx]; } catch (e) { return null; } }

  function say(t) { try { speakText(t, getRate()); } catch (e) {} }

  function render() {
    var s = story(); if (!s) return;
    var all = load(), mine = all[s.key] || null;
    cur.side = mine ? mine.side : cur.side;
    function list(arr, cls) {
      return arr.map(function (r, i) {
        return '<div class="bd-r"><button type="button" data-say="' + cls + i + '" aria-label="朗讀">🔊</button><div>' + esc(r.en) + '<small>' + esc(r.zh) + '</small></div></div>';
      }).join('');
    }
    box.innerHTML =
      '<h3>🗳️ Yes or No? · 正反方理由與我的立場</h3>' +
      '<div class="bd-hint">先讀兩邊的理由，再選你的立場，用英文寫一句「為什麼」。</div>' +
      '<div class="bd-cols"><div class="bd-side y"><b>👍 YES · 支持的理由</b>' + list(s.yes, 'y') + '</div>' +
      '<div class="bd-side n"><b>👎 NO · 反對的理由</b>' + list(s.no, 'n') + '</div></div>' +
      '<div class="bd-pick"><button type="button" class="y' + (cur.side === 'yes' ? ' on' : '') + '" data-side="yes">👍 I say YES</button>' +
      '<button type="button" class="n' + (cur.side === 'no' ? ' on' : '') + '" data-side="no">👎 I say NO</button></div>' +
      '<div class="bd-starts"><button type="button" data-start="I think ">I think …</button><button type="button" data-start="I agree because ">I agree because …</button>' +
      '<button type="button" data-start="I disagree because ">I disagree because …</button><button type="button" data-start="In my opinion, ">In my opinion, …</button></div>' +
      '<textarea id="bd-text" placeholder="I think ... because ...">' + esc(mine ? mine.reason : '') + '</textarea>' +
      '<div class="bd-act"><button type="button" class="bd-save">💾 儲存我的立場</button><button type="button" class="bd-say">🔊 唸我寫的句子</button><span class="bd-msg" id="bd-msg"></span></div>' +
      (mine ? '<div class="bd-saved">✅ 已儲存：<b>' + (mine.side === 'yes' ? '👍 YES' : '👎 NO') + '</b> — ' + esc(mine.reason || '（還沒寫理由）') + '</div>' : '');
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    var s = story(); if (!s) return;
    var k = b.getAttribute('data-say');
    if (k) { say((k[0] === 'y' ? s.yes : s.no)[+k.slice(1)].en); return; }
    var side = b.getAttribute('data-side');
    if (side) {
      cur.side = side;
      box.querySelectorAll('.bd-pick button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-side') === side); });
      return;
    }
    var start = b.getAttribute('data-start'), ta = document.getElementById('bd-text');
    if (start) { if (!ta.value.trim()) ta.value = start; else if (ta.value.indexOf(start) < 0) ta.value = start + ta.value; ta.focus(); return; }
    if (b.classList.contains('bd-say')) { if (ta.value.trim()) say(ta.value); return; }
    if (b.classList.contains('bd-save')) {
      var msg = document.getElementById('bd-msg');
      if (!cur.side) { msg.textContent = '先選 YES 或 NO 喔！'; return; }
      var all = load();
      all[s.key] = { side: cur.side, reason: ta.value.trim(), at: new Date().toISOString().slice(0, 10) };
      if (!save(all)) { msg.textContent = '存不進去，請關掉無痕模式'; return; }
      render(); document.getElementById('bd-msg').textContent = '已儲存 👍';
    }
  });

  function hook() {
    mount();
    var orig = window.loadStory;
    if (typeof orig === 'function') {
      window.loadStory = function (i) { var r = orig.apply(this, arguments); cur.side = null; render(); return r; };
    }
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(hook, 0); });
  else setTimeout(hook, 0);
})();
