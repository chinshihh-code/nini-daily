/* 離線模式：註冊 Service Worker，並在畫面角落顯示小提示 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var base = document.currentScript && document.currentScript.src
    ? document.currentScript.src.replace(/offline\.js(\?.*)?$/, '') : './';
  var FLAG = 'nini_offline_ready_v1';

  function pill(text, ms) {
    var el = document.getElementById('nini-offline-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nini-offline-pill';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
        'z-index:99999;background:rgba(40,40,60,.88);color:#fff;font:600 14px/1.4 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;' +
        'padding:8px 16px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.18);pointer-events:none;transition:opacity .4s;max-width:90vw;text-align:center';
      (document.body || document.documentElement).appendChild(el);
    }
    el.textContent = text; el.style.opacity = '1';
    clearTimeout(el._t);
    if (ms) el._t = setTimeout(function () { el.style.opacity = '0'; }, ms);
  }
  function ls(k, v) { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } }

  function start() {
    if (!navigator.onLine) pill('📴 目前沒有網路，使用離線版', 3500);
    window.addEventListener('offline', function () { pill('📴 網路斷了，可以繼續離線練習', 3500); });

    navigator.serviceWorker.register(base + 'sw.js', { scope: base }).then(function (reg) {
      var first = !navigator.serviceWorker.controller && !ls(FLAG);
      var sw = reg.installing;
      if (sw && first) {
        pill('⬇️ 正在下載離線資料（約 16 MB），請先保持網路…');
        sw.addEventListener('statechange', function () {
          if (sw.state === 'activated') { ls(FLAG, '1'); pill('✅ 已可離線使用！沒網路也能練習', 4000); }
          if (sw.state === 'redundant') pill('⚠️ 離線資料下載沒完成，下次開啟會再試', 4000);
        });
      } else if (!ls(FLAG) && navigator.serviceWorker.controller) {
        ls(FLAG, '1');
      }
      // 有網路時順便把新的每週新聞存起來
      if (navigator.onLine && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage('refresh-news');
      }
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
