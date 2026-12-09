/* Kids World News 莫蘭迪色主題（灰豆綠＋霧藍）：放大字體、活潑配色、左上角「回首頁」按鈕。
   用法：在每週新聞頁 </head> 前加上 <script src="../theme.js"></script> */
(function () {
  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500..700&family=Nunito:wght@400..800&family=Noto+Sans+TC:wght@400;700&display=swap';
  document.head.appendChild(font);

  /* 莫蘭迪色：灰豆綠＋霧藍，暖灰米底、深灰褐字，不用純白純黑 */
  var SAGE = '#74866F', SAGE_D = '#5E7059', SAGE_L = '#E3E7DF', MIST = '#61727F', MIST_L = '#E2E7EB',
      INK = '#4A4642', SUB = '#78716A', LINE = '#DDD6CD', BG = '#EEEAE4', CARD = '#F7F5F1';
  var css = [
    /* 字體整體放大約 20%（Tailwind 用 rem，會跟著一起變大） */
    'html{font-size:120%!important}',
    'body{font-family:"Nunito","Noto Sans TC",sans-serif!important;color:' + INK + '!important;background:' + BG + '!important}',
    'h1,h2,h3{font-family:"Fredoka","Noto Sans TC",sans-serif!important}',
    '.text-\\[10px\\]{font-size:.75rem!important}.text-\\[11px\\]{font-size:.8rem!important}',
    '.text-slate-700,.text-slate-800,.text-slate-900{color:' + INK + '!important}.text-slate-400,.text-slate-500,.text-slate-600{color:' + SUB + '!important}',
    /* 卡片底色：米白，不用純白 */
    '.bg-white{background-color:' + CARD + '!important}.bg-slate-50,.bg-slate-50\\/70,.bg-slate-50\\/60{background-color:#F1EEE9!important}',
    '.bg-slate-100,.bg-slate-200{background-color:#E8E4DE!important}',
    /* 頂部標題列 */
    'body header{background:' + CARD + '!important;border:0!important;border-bottom:2px solid ' + LINE + '!important;' +
      'box-shadow:none!important;padding-left:8.2rem!important;color:' + INK + '!important}',
    'body header h1,body header p,body header label,body header span:not([class*="bg-"]){color:' + INK + '!important}',
    'body header .text-slate-500,body header .text-slate-400,body header .text-slate-300{color:' + SUB + '!important}',
    'body header .bg-slate-800,body header .bg-slate-900,body header select{background-color:#E8E4DE!important;color:' + INK + '!important}',
    'body header .bg-slate-800 *{color:' + INK + '!important}',
    /* 按鈕：灰豆綠；次要按鈕與標籤：霧藍 */
    '.bg-sky-600,.bg-sky-500,.bg-blue-600,.bg-indigo-600,.bg-sky-500\\/90{background-color:' + SAGE + '!important}',
    '.hover\\:bg-sky-700:hover,.hover\\:bg-blue-700:hover{background-color:' + SAGE_D + '!important}',
    '.bg-emerald-600{background-color:' + MIST + '!important}.hover\\:bg-emerald-700:hover{background-color:#52626E!important}',
    '.bg-sky-50,.bg-sky-100,.bg-blue-50,.bg-indigo-50{background-color:' + MIST_L + '!important}',
    '.text-sky-600,.text-sky-700,.text-sky-800,.text-blue-600,.text-blue-700,.text-indigo-700{color:' + MIST + '!important}',
    /* 其他亮色改成低彩度 */
    '.bg-amber-50,.bg-amber-50\\/80,.bg-amber-100,.bg-amber-200\\/70{background-color:#EDE7DC!important}',
    '.text-amber-600,.text-amber-700,.text-amber-800{color:#857055!important}.border-amber-100{border-color:' + LINE + '!important}',
    '.bg-rose-50,.bg-rose-100{background-color:#EFE3E0!important}.text-rose-600,.text-rose-700{color:#94675F!important}.border-rose-200{border-color:#DCC9C4!important}.bg-rose-500{background-color:#B08A84!important}',
    '.bg-emerald-50{background-color:' + SAGE_L + '!important}.text-emerald-700,.text-emerald-900{color:' + SAGE_D + '!important}.border-emerald-200,.border-emerald-500{border-color:#9DAC98!important}',
    '.border-rose-500{border-color:#B8918F!important}.text-rose-900{color:#7E5650!important}',
    '.text-sky-300,.text-sky-400,.text-sky-500{color:' + MIST + '!important}[class*="bg-sky-500\\/"],[class*="bg-sky-400\\/"]{background-color:' + MIST_L + '!important}[class*="border-sky-"]{border-color:#CBD4DB!important}.bg-emerald-500{background-color:' + SAGE + '!important}',
    '.sentence-highlight{background-color:#E6DEC4!important}',
    /* 圓角與淡邊線 */
    '.rounded-2xl{border-radius:1.4rem!important}.rounded-xl{border-radius:1rem!important}.rounded-lg{border-radius:.75rem!important}',
    '.border-slate-200,.border-slate-100,.border-slate-200\\/80,.border-slate-300{border-color:' + LINE + '!important}',
    '.shadow-sm,.shadow-md{box-shadow:none!important}',
    /* 思辨口說區：深色底改成淺霧藍、深色字 */
    '.bg-gradient-to-br.from-slate-800{background:' + MIST_L + '!important;border:2px solid #CBD4DB!important}',
    '.bg-gradient-to-br.from-slate-800 *{color:' + INK + '!important}',
    '.bg-gradient-to-br.from-slate-800 .text-sky-300{color:' + MIST + '!important}.bg-gradient-to-br.from-slate-800 .text-amber-300{color:' + SAGE_D + '!important}',
    '.bg-gradient-to-br.from-slate-800 .bg-white\\/10,.bg-gradient-to-br.from-slate-800 .bg-white\\/15{background:' + CARD + '!important}',
    /* 測驗選項按鈕大一點、好按 */
    '#quiz-container button{padding:.65rem .9rem!important;border-width:2px!important}',
    /* 單字卡改一欄 */
    '#vocab-drawer-body{grid-template-columns:1fr!important}',
    '@media (min-width:900px){.ipad-workspace{height:calc(100vh - 112px)!important}}',
    /* 錄音清單、集點按鈕 */
    '#krs-fab{background:' + SAGE + '!important;box-shadow:none!important}#krs-panel{border-color:' + SAGE + '!important;background:' + CARD + '!important;color:' + INK + '!important}' +
      '#krs-panel .krs-row{background:#F1EEE9!important;border-color:' + LINE + '!important}#krs-panel .krs-d{background:' + SAGE + '!important}' +
      '#krs-panel .krs-p{background:' + SAGE_L + '!important;color:' + SAGE_D + '!important}#krs-panel .krs-x{background:#EFE3E0!important;color:#94675F!important}#krs-panel .krs-x.krs-confirm{background:#B08A84!important;color:#fff!important}',
    '#kwn-fab{background:#D8CBAE!important;color:' + INK + '!important;box-shadow:none!important}',
    /* 左上角回首頁按鈕 */
    '#kwn-home{position:fixed;top:10px;left:10px;z-index:70;display:flex;align-items:center;gap:6px;' +
      'background:' + CARD + ';color:' + SAGE_D + ';border:2px solid ' + SAGE + ';border-radius:999px;padding:9px 16px 9px 12px;' +
      'font:800 17px/1 "Fredoka","Noto Sans TC",sans-serif;text-decoration:none}',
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
