/* Kids World News 柔和護眼主題：放大字體、活潑配色、左上角「回首頁」按鈕。
   用法：在每週新聞頁 </head> 前加上 <script src="../theme.js"></script> */
(function () {
  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500..700&family=Nunito:wght@400..800&family=Noto+Sans+TC:wght@400;700&display=swap';
  document.head.appendChild(font);

  var PINK = '#C9577F', PINK_D = '#A9446C', PINK_L = '#F8EAF0', LAV = '#8573C9', LAV_L = '#F3F0F8',
      INK = '#2E2A33', SUB = '#5B5563', LINE = '#E9E1E6', BG = '#FBF8F3';
  var css = [
    /* 字體整體放大約 20%（Tailwind 用 rem，會跟著一起變大） */
    'html{font-size:120%!important}',
    /* 護眼：溫和米白底、深灰字、不用花紋和漸層 */
    'body{font-family:"Nunito","Noto Sans TC",sans-serif!important;color:' + INK + '!important;background:' + BG + '!important}',
    'h1,h2,h3{font-family:"Fredoka","Noto Sans TC",sans-serif!important}',
    '.text-\\[10px\\]{font-size:.75rem!important}.text-\\[11px\\]{font-size:.8rem!important}',
    '.text-slate-800,.text-slate-900{color:' + INK + '!important}.text-slate-500,.text-slate-600{color:' + SUB + '!important}',
    /* 頂部標題列：白底、細邊線 */
    'body header{background:#fff!important;border:0!important;border-bottom:2px solid ' + LINE + '!important;' +
      'box-shadow:0 2px 8px rgba(46,42,51,.05)!important;padding-left:8.2rem!important;color:' + INK + '!important}',
    'body header h1,body header p,body header label,body header span:not([class*="bg-"]){color:' + INK + '!important}',
    'body header .text-slate-500,body header .text-slate-400,body header .text-slate-300{color:' + SUB + '!important}',
    'body header .bg-slate-800,body header .bg-slate-900,body header select{background-color:' + LAV_L + '!important;color:' + INK + '!important}',
    'body header .bg-slate-800 *{color:' + INK + '!important}',
    /* 可愛色只留在按鈕與小標籤（顏色調柔和） */
    '.bg-sky-600,.bg-sky-500,.bg-blue-600,.bg-indigo-600,.bg-sky-500\\/90{background-color:' + PINK + '!important}',
    '.hover\\:bg-sky-700:hover,.hover\\:bg-blue-700:hover{background-color:' + PINK_D + '!important}',
    '.bg-emerald-600{background-color:' + LAV + '!important}.hover\\:bg-emerald-700:hover{background-color:#7262B8!important}',
    '.bg-sky-50,.bg-sky-100,.bg-blue-50,.bg-indigo-50{background-color:' + PINK_L + '!important}',
    '.text-sky-600,.text-sky-700,.text-sky-800,.text-blue-600,.text-blue-700,.text-indigo-700{color:' + PINK_D + '!important}',
    '.bg-slate-100{background-color:#F4F1F3!important}',
    /* 卡片：白底、圓角、淡邊線 */
    '.rounded-2xl{border-radius:1.4rem!important}.rounded-xl{border-radius:1rem!important}.rounded-lg{border-radius:.75rem!important}',
    '.border-slate-200,.border-slate-100,.border-slate-200\\/80{border-color:' + LINE + '!important}',
    'section .bg-white.rounded-2xl,main .bg-white.rounded-2xl{box-shadow:0 2px 10px rgba(46,42,51,.05)!important}',
    /* 思辨口說區：深色底改成淺紫底、深色字 */
    '.bg-gradient-to-br.from-slate-800{background:' + LAV_L + '!important;border:2px solid #E2DBF0!important}',
    '.bg-gradient-to-br.from-slate-800 *{color:' + INK + '!important}',
    '.bg-gradient-to-br.from-slate-800 .text-sky-300{color:' + LAV + '!important}.bg-gradient-to-br.from-slate-800 .text-amber-300{color:' + PINK_D + '!important}',
    '.bg-gradient-to-br.from-slate-800 .bg-white\\/10,.bg-gradient-to-br.from-slate-800 .bg-white\\/15{background:#fff!important}',
    /* 測驗選項按鈕大一點、好按 */
    '#quiz-container button{padding:.65rem .9rem!important;border-width:2px!important}',
    /* 單字卡改一欄，字放大後才不會擠 */
    '#vocab-drawer-body{grid-template-columns:1fr!important}',
    /* iPad 橫向兩欄：標題列變高，內容區跟著調整 */
    '@media (min-width:900px){.ipad-workspace{height:calc(100vh - 112px)!important}}',
    /* 錄音清單 */
    '#krs-fab{background:' + PINK + '!important}#krs-panel{border-color:' + PINK + '!important;background:#fff!important}#krs-panel .krs-d{background:' + PINK + '!important}',
    /* 左上角回首頁按鈕 */
    '#kwn-home{position:fixed;top:10px;left:10px;z-index:70;display:flex;align-items:center;gap:6px;' +
      'background:#fff;color:' + PINK_D + ';border:2px solid ' + PINK + ';border-radius:999px;padding:9px 16px 9px 12px;' +
      'font:800 17px/1 "Fredoka","Noto Sans TC",sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(46,42,51,.12)}',
    '#kwn-home:active{transform:scale(.95)}',
    '@media print{#kwn-home{display:none!important}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'kwn-theme';
  st.textContent = css;
  document.head.appendChild(st);

  function addHome() {
    if (document.getElementById('kwn-home')) return;
    var a = document.createElement('a');
    a.id = 'kwn-home';
    a.href = '../';
    a.setAttribute('aria-label', '回新聞首頁');
    a.innerHTML = '<span style="font-size:20px">←</span>回首頁';
    document.body.appendChild(a);
  }
  if (document.body) addHome(); else document.addEventListener('DOMContentLoaded', addHome);
})();
