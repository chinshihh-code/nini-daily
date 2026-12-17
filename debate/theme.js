/* Kids World News 莫蘭迪色主題（灰豆綠＋霧藍）：放大字體、活潑配色、左上角「回首頁」按鈕。
   用法：在每週新聞頁 </head> 前加上 <script src="../theme.js"></script> */
(function () {
  /* 淡粉杏護眼配色：Tailwind 色系也一起換 */
  try { window.tailwind=window.tailwind||{};tailwind.config=Object.assign({},tailwind.config||{},{theme:Object.assign({},(tailwind.config||{}).theme||{},{extend:Object.assign({},((tailwind.config||{}).theme||{}).extend||{},{colors:{"slate":{"50":"#fef9f6","100":"#fbf3ef","200":"#f7e4db","300":"#e2d0ca","400":"#ba8e7e","500":"#8e5e4d","600":"#724c3e","700":"#583a30","800":"#3b261e","900":"#2a160f"},"gray":{"50":"#fef9f6","100":"#fbf2ee","200":"#f6e3da","300":"#e2d0ca","400":"#b9a092","500":"#8f6f5c","600":"#714b3d","700":"#583a30","800":"#38251e","900":"#271711"},"red":{"50":"#fdf6f3","100":"#f9ede7","200":"#f5e0d6","300":"#eabeb7","400":"#d9887c","500":"#cd6252","600":"#b84735","700":"#a54030","800":"#8b3628","900":"#792f23"},"orange":{"50":"#fcf4f0","100":"#f7e6dd","200":"#efdbb9","300":"#e0bc7c","400":"#c8785a","500":"#bc603f","600":"#a95638","700":"#9b4f33","800":"#81422b","900":"#6a3624"},"amber":{"50":"#fbf3ef","100":"#f5e0d6","200":"#e8cd9f","300":"#d9ab5c","400":"#d1993a","500":"#bf892d","600":"#b5822a","700":"#8e482f","800":"#783d28","900":"#653422"},"yellow":{"50":"#faf1ec","100":"#f5e0d6","200":"#e9ce9f","300":"#d8a958","400":"#cb9230","500":"#b3812a","600":"#a77827","700":"#886220","800":"#77561c","900":"#623221"},"lime":{"50":"#eef6f1","100":"#dbece1","200":"#badcc5","300":"#83bf97","400":"#5cab76","500":"#4d9565","600":"#3c744f","700":"#2f5c3e","800":"#274d34","900":"#23442e"},"green":{"50":"#f4f9f6","100":"#e6f2ea","200":"#cde5d5","300":"#97c9a8","400":"#64af7d","500":"#488b5e","600":"#3f7a53","700":"#336243","800":"#2a5137","900":"#23442e"},"emerald":{"50":"#f1f8f3","100":"#ddeee3","200":"#bdddc8","300":"#82bf96","400":"#52a06c","500":"#44855a","600":"#356645","700":"#2a5237","800":"#22432d","900":"#1d3726"},"teal":{"50":"#f4f9f6","100":"#dbece1","200":"#b6d9c2","300":"#79ba8f","400":"#509c6a","500":"#45875b","600":"#376a48","700":"#643321","800":"#532b1c","900":"#492518"},"cyan":{"50":"#fbf4f0","100":"#f6e1d7","200":"#e8c6b9","300":"#d29179","400":"#bd603f","500":"#a45437","600":"#8b472f","700":"#763d28","800":"#683522","900":"#5b2e1e"},"sky":{"50":"#fdf6f2","100":"#f9ece5","200":"#f5e0d6","300":"#d9a08c","400":"#c67355","500":"#aa5739","600":"#974d32","700":"#7b3f29","800":"#693623","900":"#5c2f1f"},"blue":{"50":"#fcf5f2","100":"#f8e9e1","200":"#f5e0d6","300":"#e3bbac","400":"#d18d75","500":"#c77456","600":"#bd603f","700":"#a85638","800":"#9a4f33","900":"#7e402a"},"indigo":{"50":"#fcf5f1","100":"#f9ece6","200":"#f5e0d6","300":"#e8c6b9","400":"#d9a08c","500":"#cf8a70","600":"#c57051","700":"#b25b3b","800":"#9e5135","900":"#81442e"},"violet":{"50":"#fef7f4","100":"#fbf1ec","200":"#f7e6dd","300":"#ecd0c6","400":"#e1b4a4","500":"#cf886f","600":"#c46e4e","700":"#b15b3b","800":"#a15236","900":"#86442d"},"purple":{"50":"#fef9f6","100":"#fbf1ec","200":"#f7e6dd","300":"#ecd0c6","400":"#e0b1a0","500":"#cd856a","600":"#c26847","700":"#a55437","800":"#974d32","900":"#7a3e29"},"fuchsia":{"50":"#fef8f5","100":"#fbf1ec","200":"#f6e2d8","300":"#e9c9be","400":"#d79c87","500":"#c87659","600":"#ab5839","700":"#984e33","800":"#7e402a","900":"#6b3724"},"pink":{"50":"#fdf6f2","100":"#faefe9","200":"#f5e0d6","300":"#e8c6b9","400":"#d4957e","500":"#c77658","600":"#b25b3b","700":"#a05236","800":"#87452d","900":"#743b27"},"rose":{"50":"#fdf6f3","100":"#faefe9","200":"#f5e0d6","300":"#eabeb7","400":"#da8a7e","500":"#cd6252","600":"#b54635","700":"#a13e2f","800":"#85442c","900":"#743b27"}}})})}); var _t=document.createElement('div'); _t.className='hidden bg-pink-50'; document.body&&document.body.appendChild(_t); } catch (e) {}

  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500..700&family=Nunito:wght@400..800&family=Noto+Sans+TC:wght@400;700&display=swap';
  document.head.appendChild(font);

  /* 莫蘭迪色：灰豆綠＋霧藍，暖灰米底、深灰褐字，不用純白純黑 */
  var SAGE = '#957360', SAGE_D = '#7b5f4e', SAGE_L = '#f5e0d6', MIST = '#92604e', MIST_L = '#f6e1d7',
      INK = '#554237', SUB = '#8a6a58', LINE = '#ddd7cd', BG = '#f7e4db', CARD = '#fbf2ed';
  var css = [
    /* 字體整體放大約 20%（Tailwind 用 rem，會跟著一起變大） */
    'html{font-size:120%!important}',
    'body{font-family:"Nunito","Noto Sans TC",sans-serif!important;color:' + INK + '!important;background:' + BG + '!important}',
    'h1,h2,h3{font-family:"Fredoka","Noto Sans TC",sans-serif!important}',
    '.text-\\[10px\\]{font-size:.75rem!important}.text-\\[11px\\]{font-size:.8rem!important}',
    '.text-slate-700,.text-slate-800,.text-slate-900{color:' + INK + '!important}.text-slate-400,.text-slate-500,.text-slate-600{color:' + SUB + '!important}',
    /* 卡片底色：米白，不用純白 */
    '.bg-white{background-color:' + CARD + '!important}.bg-slate-50,.bg-slate-50\\/70,.bg-slate-50\\/60{background-color:#f8e9e2!important}',
    '.bg-slate-100,.bg-slate-200{background-color:#f5e0d6!important}',
    /* 頂部標題列 */
    'body header{background:' + CARD + '!important;border:0!important;border-bottom:2px solid ' + LINE + '!important;' +
      'box-shadow:none!important;padding-left:8.2rem!important;color:' + INK + '!important}',
    'body header h1,body header p,body header label,body header span:not([class*="bg-"]){color:' + INK + '!important}',
    'body header .text-slate-500,body header .text-slate-400,body header .text-slate-300{color:' + SUB + '!important}',
    'body header .bg-slate-800,body header .bg-slate-900,body header select{background-color:#f5e0d6!important;color:' + INK + '!important}',
    'body header .bg-slate-800 *{color:' + INK + '!important}',
    /* 按鈕：灰豆綠；次要按鈕與標籤：霧藍 */
    '.bg-sky-600,.bg-sky-500,.bg-blue-600,.bg-indigo-600,.bg-sky-500\\/90{background-color:' + SAGE + '!important}',
    '.hover\\:bg-sky-700:hover,.hover\\:bg-blue-700:hover{background-color:' + SAGE_D + '!important}',
    '.bg-emerald-600{background-color:' + MIST + '!important}.hover\\:bg-emerald-700:hover{background-color:#7d5343!important}',
    '.bg-sky-50,.bg-sky-100,.bg-blue-50,.bg-indigo-50{background-color:' + MIST_L + '!important}',
    '.text-sky-600,.text-sky-700,.text-sky-800,.text-blue-600,.text-blue-700,.text-indigo-700{color:' + MIST + '!important}',
    /* 其他亮色改成低彩度 */
    '.bg-amber-50,.bg-amber-50\\/80,.bg-amber-100,.bg-amber-200\\/70{background-color:#f5e0d6!important}',
    '.text-amber-600,.text-amber-700,.text-amber-800{color:#857355!important}.border-amber-100{border-color:' + LINE + '!important}',
    '.bg-rose-50,.bg-rose-100{background-color:#f6e3d9!important}.text-rose-600,.text-rose-700{color:#885d57!important}.border-rose-200{border-color:#dec9c2!important}.bg-rose-500{background-color:#a87e78!important}',
    '.bg-emerald-50{background-color:' + SAGE_L + '!important}.text-emerald-700,.text-emerald-900{color:' + SAGE_D + '!important}.border-emerald-200,.border-emerald-500{border-color:#b69d8e!important}',
    '.border-rose-500{border-color:#b08983!important}.text-rose-900{color:#7e5650!important}',
    '.text-sky-300,.text-sky-400,.text-sky-500{color:' + MIST + '!important}[class*="bg-sky-500\\/"],[class*="bg-sky-400\\/"]{background-color:' + MIST_L + '!important}[class*="border-sky-"]{border-color:#e0cdc6!important}.bg-emerald-500{background-color:' + SAGE + '!important}',
    '.sentence-highlight{background-color:#e6dac4!important}',
    /* 圓角與淡邊線 */
    '.rounded-2xl{border-radius:1.4rem!important}.rounded-xl{border-radius:1rem!important}.rounded-lg{border-radius:.75rem!important}',
    '.border-slate-200,.border-slate-100,.border-slate-200\\/80,.border-slate-300{border-color:' + LINE + '!important}',
    '.shadow-sm,.shadow-md{box-shadow:none!important}',
    /* 思辨口說區：深色底改成淺霧藍、深色字 */
    '.bg-gradient-to-br.from-slate-800{background:' + MIST_L + '!important;border:2px solid #e0cdc6!important}',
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
      '#krs-panel .krs-row{background:#f8e9e2!important;border-color:' + LINE + '!important}#krs-panel .krs-d{background:' + SAGE + '!important}' +
      '#krs-panel .krs-p{background:' + SAGE_L + '!important;color:' + SAGE_D + '!important}#krs-panel .krs-x{background:#f6e3d9!important;color:#885d57!important}#krs-panel .krs-x.krs-confirm{background:#a87e78!important;color:#fff!important}',
    '#kwn-fab{background:#d8c9ae!important;color:' + INK + '!important;box-shadow:none!important}',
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
    a.innerHTML = '<span style="font-size:20px">←</span>回辯論';
    document.body.appendChild(a);
  }
  if (document.body) addHome(); else document.addEventListener('DOMContentLoaded', addHome);
})();
