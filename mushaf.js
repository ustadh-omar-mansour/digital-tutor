(function(){
'use strict';
var D=window.DT,esc=D.esc,bi=D.bi;
var JUZ=[1,22,42,62,82,102,122,142,162,182,202,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
var CH=null,PC={},TC={},SEARCH=null;
var KINDS={hifz:['حفظ','Memorization','#dc2626'],tajweed:['تشكيل','Tashkeel','#2563eb'],pause:['تجويد','Tajweed','#d97706']};
var COVERS={purple:['بنفسجي','Purple','#7c5cc4'],sky:['سماوي','Sky','#4aa3d8'],mint:['نعناعي','Mint','#4cb88a'],sand:['رملي','Sand','#d9c08a']};
var st={sel:null,mode:'read',kind:'hifz',hidden:{},hideAll:false,mOnly:false,dim:false,showTf:false,playing:null,search:'',hl:null};
var audio=null;
function P(){var s=D.S();s.prefs=s.prefs||{};var m=s.prefs.m||{},d={page:1,zoom:1,tr:false,nums:true,color:true,cover:'purple',hmode:'word'};for(var k in d){if(!(k in m))m[k]=d[k];}s.prefs.m=m;return m;}
function ad(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});}
function pg(n){return D.fetchJSON('data/mushaf/p'+String(n).padStart(3,'0')+'.json');}
function loadPage(n){if(PC[n])return Promise.resolve(PC[n]);return pg(n).then(function(d){PC[n]=d;return d;});}
var LC={};
function loadLines(n){
  if(n in LC)return Promise.resolve(LC[n]);
  return D.fetchJSON('data/mushaf/lines/p'+String(n).padStart(3,'0')+'.json').then(function(d){LC[n]=d;return d;}).catch(function(){LC[n]=null;return null;});
}
var API='https://api.quran.com/api/v4/',TF={};
/* translation and tafsir are NOT shipped with the site: fetched live from Quran.com, like the reference does */
function loadTr(n){if(TC[n])return Promise.resolve(TC[n]);return D.fetchJSON(API+'verses/by_page/'+n+'?words=false&translations=20&per_page=300').then(function(d){var o={};d.verses.forEach(function(v){o[v.verse_key]=((v.translations||[])[0]||{text:''}).text.replace(/<sup[^>]*>.*?<\/sup>/g,'').replace(/<[^>]+>/g,'').trim();});TC[n]=o;return o;}).catch(function(){TC[n]={};D.trErr=1;return TC[n];});}
function loadTf(n){if(TF[n])return Promise.resolve(TF[n]);return D.fetchJSON(API+'tafsirs/16/by_page/'+n).then(function(d){var o={};d.tafsirs.forEach(function(t){o[t.verse_key]=t.text;});TF[n]=o;return o;});}
function chap(id){return CH[id-1];}
function clamp(n){return Math.max(1,Math.min(604,n|0||1));}
function stud(){return D.active();}
function marks(){var s=stud();return s?s.marks:[];}
function stopAudio(){if(audio){audio.pause();audio=null;}st.playing=null;}
/* tafsir: some verses share the entry of an earlier verse, so fall back to the previous ones */
function tafsirFor(page,idx){
  var d=PC[page];
  return loadTf(page).then(function(m){
    for(var i=idx;i>=0;i--){if(m[d.verses[i].k])return {t:m[d.verses[i].k],from:d.verses[i].k};}
    if(page>1)return loadPage(page-1).then(function(pd){return tafsirFor(page-1,pd.verses.length-1);});
    return null;});
}
function words(v){return v.u.trim().split(/\s+/);}
function render(q){
  var pr=P();
  if(q&&q.page)pr.page=clamp(q.page);
  st.hl=q&&q.v?q.v:null;
  var run=function(){return Promise.all([CH?1:D.fetchJSON('data/mushaf/chapters.json').then(function(c){CH=c;}),loadPage(pr.page),loadLines(pr.page),pr.page<604?loadLines(pr.page+1):1]).then(function(){return draw();});};
  D.setCleanup(function(){stopAudio();});
  return run();
}
function pageSurahs(d){var o=[],seen={};d.verses.forEach(function(v){var id=+v.k.split(':')[0];if(!seen[id]){seen[id]=1;o.push(id);}});return o;}
function wordHtml(v,i,w,pr){
  var k=v.k,cls='w',style='';
  var mk=marks().filter(function(m){return m.k===k&&m.i===i;})[0];
  var hid=false;
  if(st.mode==='memorize')hid=pr.hmode==='ayah'?!!st.hidden[k]:!!st.hidden[k+':'+i];
  if(st.mode==='mistakes'&&st.mOnly&&mk)hid=!st.hidden[k+':'+i+':peek'];
  if(hid)cls+=' hid c-'+pr.cover;
  else if(mk)style=' style="color:'+KINDS[mk.kind][2]+';border-bottom:3px solid '+KINDS[mk.kind][2]+'"',cls+=' mk';
  return '<span class="'+cls+'" data-k="'+k+'" data-i="'+i+'"'+style+'>'+esc(w)+'</span>';
}
function lineBlock(LN,d,sur,pr){
  var byN={},out='';
  LN.lines.forEach(function(l){byN[l.n]=l;});
  /* a surah that begins mid-page takes the blank rows reserved for its banner: name, then basmala */
  var banners={};
  LN.lines.forEach(function(l){
    var w0=l.w&&l.w[0];if(!w0)return;
    var m=/^(\d+):1$/.exec(String(w0.v||''));
    if(!m||w0.i!==0)return;
    var S=+m[1];if(S===1)return;
    if(byN[l.n-2]||byN[l.n-1])return;
    banners[l.n-2]={t:'name',s:S};banners[l.n-1]={t:'bsm',s:S};
  });
  /* QCF print: sura starting at the very top of a page with one empty row above its first word.
     If the sura has a basmala that row holds the basmala and the name sits on the last row of the
     previous page; suras 1 and 9 have no basmala, so their name takes that top row itself. */
  if(!byN[1]&&byN[2]){
    var w1=byN[2].w&&byN[2].w[0],m1=w1&&/^(\d+):1$/.exec(String(w1.v||''));
    if(m1&&w1.i===0){var S1=+m1[1];if(S1===1||S1===9)banners[1]={t:'name',s:S1};}
  }
  if(!byN[15]){
    var NX=LC[pr.page+1];
    if(NX&&NX.lines){
      var nr={};NX.lines.forEach(function(l){if(l.w&&l.w.length)nr[l.n]=l;});
      var keys=Object.keys(nr).map(Number),frow=keys.length?Math.min.apply(null,keys):0;
      if(frow===2){var w2=nr[2].w[0],m2=/^(\d+):1$/.exec(String(w2.v||''));if(m2&&w2.i===0)banners[15]={t:'name',s:+m2[1]};}
    }
  }
  for(var li=1;li<=15;li++){
    var l=byN[li],bn=banners[li];
    out+='<div class="mline'+(bn&&bn.t==='bsm'?' mid':'')+'">';
    if(!l){if(bn&&bn.t==='name'){out+='<span class="sname">'+esc(chap(bn.s).ar)+'</span>';}else if(bn&&bn.t==='bsm'&&bn.s!==9){out+='<span class="bsm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ</span>';}out+='</div>';continue;}
    out+=l.w.map(function(w){
      if(w.e)return '<span class="end">'+esc(w.t)+'</span> ';
      var cls='w';
      var mk=marks().filter(function(m){return m.k===w.v&&m.i===w.i;})[0];
      var hid=false;
      if(st.mode==='memorize')hid=pr.hmode==='ayah'?!!st.hidden[w.v]:!!st.hidden[w.v+':'+w.i];
      if(st.mode==='mistakes'&&st.mOnly&&mk)hid=!st.hidden[w.v+':'+w.i+':peek'];
      if(hid)cls+=' hid c-'+pr.cover;
      return '<span class="'+cls+'" data-k="'+w.v+'" data-i="'+w.i+'">'+esc(w.t)+'</span> ';
    }).join('');
    out+='</div>';
  }
  return out;
}
function lineW(l){var r=document.createRange();r.selectNodeContents(l);return r.getBoundingClientRect().width;}
function refitLater(){
  function step(){fitLines();applyZoom();}
  step();
  requestAnimationFrame(function(){step();requestAnimationFrame(step);});
  setTimeout(step,250);setTimeout(step,900);
  if(document.fonts&&document.fonts.load){
    document.fonts.load('1em "DT Uthmanic HAFS"').then(step).catch(function(){});
    if(document.fonts.ready)document.fonts.ready.then(step);
  }
}
function fitLines(){
  var mp=document.getElementById('mpage');
  if(!mp||!mp.classList.contains('lines'))return;
  /* measure untransformed: a page-level scale would corrupt every width we read */
  mp.style.transform='';mp.style.marginBottom='0px';
  var cs=getComputedStyle(mp),padL=parseFloat(cs.paddingLeft||0),padR=parseFloat(cs.paddingRight||0);
  var W=mp.clientWidth-padL-padR-7;
  var lines=[].slice.call(mp.querySelectorAll('.mline')).filter(function(l){return l.textContent.trim()&&l.querySelector('.w,.end');});
  if(!lines.length||W<=0)return;
  var base=parseFloat(cs.fontSize)||26;
  lines.forEach(function(l){
    l.style.transform='';l.style.width='';l.style.marginLeft='auto';l.style.marginRight='0';
    l.style.letterSpacing='0px';l.style.wordSpacing='0.08em';
    l.style.fontSize=base+'px';l.style.textAlign='right';l.style.textAlignLast='auto';
  });
  var fits=lines.map(function(l){var w=l.getBoundingClientRect().width;return w>0?base*W/w:base;});
  var minFit=Math.min.apply(null,fits),maxFit=Math.max.apply(null,fits);
  if(!(minFit>0))return;
  var pageFont=minFit;
  /* a page whose shortest line would need more than 1.25 takes its size from that line instead */
  if(maxFit/pageFont>1.25)pageFont=Math.min(maxFit/1.25,minFit/0.82);
  /* every page is a 15-row grid: a short page keeps the same size as a full one and leaves blank rows */
  var padT=parseFloat(cs.paddingTop||0),padB=parseFloat(cs.paddingBottom||0);
  var rowH=(mp.clientHeight-padT-padB)/15;
  var cap=rowH/1.55;
  if(cap>4&&pageFont>cap)pageFont=cap;
  /* one font size and one row height for every row, filled or blank: an even 15-row grid */
  var allRows=[].slice.call(mp.querySelectorAll('.mline'));
  allRows.forEach(function(l){l.style.fontSize=pageFont.toFixed(2)+'px';l.style.height=rowH.toFixed(2)+'px';l.style.lineHeight=rowH.toFixed(2)+'px';});
  lines.forEach(function(l){
    var w=l.getBoundingClientRect().width;
    if(w<=0)return;
    l.style.marginLeft='auto';l.style.marginRight='0';
    l.style.width=w.toFixed(2)+'px';
    var k=Math.min(1.25,Math.max(0.82,W/w));
    if(Math.abs(k-1)>0.002){
      l.style.transformOrigin='right center';
      l.style.transform='scaleX('+k.toFixed(4)+')';
    }
  });
  lines.forEach(function(l){l.style.textAlign='';l.style.textAlignLast='';});
}
function applyZoom(){
  var mp=document.getElementById('mpage');
  if(!mp)return;
  var z=parseFloat(P().zoom)||1;
  mp.style.transform='';mp.style.transformOrigin='top center';mp.style.marginBottom='0px';
  var h=mp.offsetHeight||1;
  var total=z;
  if(Math.abs(total-1)>0.002){
    mp.style.transform='scale('+total.toFixed(4)+')';
    mp.style.marginBottom=Math.round(h*(total-1))+'px';
  }
}
function draw(){
  var pr=P(),d=PC[pr.page],trp=pr.tr?TC[pr.page]:null;
  if(pr.tr&&!trp){return loadTr(pr.page).then(draw);}
  var trNote=pr.tr&&st.mode==='read'&&trp&&!Object.keys(trp).length;
  var sur=pageSurahs(d),first=chap(sur[0]);
  var juz=d.verses[0].juz;
  var h='<div class="wrap mushaf">';
  var foldMobile=window.innerWidth<=700&&!st.mtopOpen;
  h+='<div class="panel mtop'+(foldMobile?' fold':'')+'"><div class="row"><button class="btn alt" data-a="next" aria-label="next"><span lang="ar" dir="rtl">التالية</span><small>Next</small></button>'+
   '<div class="grow center"><b lang="ar" dir="rtl">صفحة '+ad(pr.page)+'</b> <small class="muted">/ 604 · '+esc(first.tr)+' · Juz '+juz+'</small></div>'+
   '<button class="btn alt" data-a="prev" aria-label="previous"><span lang="ar" dir="rtl">السابقة</span><small>Prev</small></button></div>';
  h+='<div class="row mnav"><label class="sm">السورة · Surah<select id="msur">'+CH.map(function(c){return '<option value="'+c.id+'"'+(c.id===sur[0]?' selected':'')+'>'+c.id+'. '+esc(c.tr)+' / '+esc(c.ar)+'</option>';}).join('')+'</select></label>'+
   '<label class="sm">الجزء · Juz<select id="mjuz">'+JUZ.map(function(p,i){return '<option value="'+p+'"'+(juz===i+1?' selected':'')+'>'+'Juz '+(i+1)+' / جزء '+ad(i+1)+'</option>';}).join('')+'</select></label>'+
   '<label class="sm">صفحة · Page<input id="mpg" type="number" min="1" max="604" value="'+pr.page+'"></label></div>';
  h+='<div class="row msearch"><input id="msq" class="grow" type="search" placeholder="بحث في القرآن · Search the Quran" dir="auto" value="'+esc(st.search)+'"><button class="btn" data-a="search"><span lang="ar" dir="rtl">بحث</span><small>Search</small></button></div><div id="mres"></div>';
  h+='<div class="tabs" role="tablist">'+[['read','قراءة','Read'],['memorize','تسميع','Recite'],['mistakes','أخطاء','Mistakes']].map(function(t){return '<button role="tab" class="tab'+(st.mode===t[0]?' on':'')+'" data-mode="'+t[0]+'"><span lang="ar" dir="rtl">'+t[1]+'</span><small>'+t[2]+'</small></button>';}).join('')+'<button class="mini mfoldb" data-a="mfold" aria-expanded="'+(foldMobile?'false':'true')+'"><span lang="ar" dir="rtl">'+(foldMobile?'خيارات':'إخفاء')+'</span> <small>'+(foldMobile?'Options':'Hide')+'</small></button></div>';
  h+='<div class="row mzoomrow"><button class="btn alt sq" data-a="zm" aria-label="smaller">A−</button><button class="btn alt sq" data-a="zp" aria-label="larger">A+</button><span class="muted small">'+Math.round(pr.zoom*100)+'%</span></div>';
  h+=optsBar(pr)+'</div>';
  if(trNote)h+='<div class="note" style="color:var(--bad)">تعذر تحميل الترجمة، تحتاج إنترنت. · Could not load the translation. Internet is needed.</div>';
  h+='<div class="note muted">'+(LC[pr.page]?'صفحة المصحف المطبوع: 15 سطرًا لكل صفحة بنفس تقسيم مصحف المدينة، بخط KFGQPC حفص. · Printed Madinah layout: 15 lines per page with the same line breaks, in the KFGQPC HAFS face.':'تعذر تحميل تقسيم الأسطر، عرض النص حسب الآيات. · Line layout unavailable, showing ayah text.')+'</div>';
  var LN=LC[pr.page];
  var useLines=!!(LN&&LN.lines&&LN.lines.length);
  h+='<div class="mpage'+(useLines?' lines':'')+'" id="mpage" style="font-size:'+((useLines?26:30))+'px" lang="ar" dir="rtl">';
  if(useLines){h+=lineBlock(LN,d,sur,pr);}
  else d.verses.forEach(function(v,idx){
    var n=+v.k.split(':')[1],sid=+v.k.split(':')[0];
    if(n===1){var c=chap(sid);h+='<div class="shead"><span>'+esc(c.ar)+'</span><small>'+esc(c.tr)+' · '+esc(c.en)+' · '+c.v+' ayahs · '+(c.place==='makkah'?'Makkah':'Madinah')+'</small></div>';
      if(sid!==1&&sid!==9)h+='<div class="bsm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ</div>';}
    var cls='v'+(st.sel===v.k?' sel':'')+(st.hl===v.k?' hl':'');
    if(st.mode==='mistakes'&&st.dim&&!marks().some(function(m){return m.k===v.k;}))cls+=' dim';
    h+='<span class="'+cls+'" data-v="'+v.k+'">';
    if(st.mode==='read'){
      h+=(pr.color?v.t.replace(/<span class=end>[^<]*<\/span>/,''):esc(v.u.replace(/\s*[٠-٩]+\s*$/,'')));
    }else{
      h+=words(v).filter(function(w){return !/^[٠-٩]+$/.test(w);}).map(function(w,i){return wordHtml(v,i,w,pr);}).join(' ');
    }
    if(pr.nums)h+=' <span class="end" data-end="'+v.k+'">'+ad(n)+'</span>';
    h+='</span> ';
    if(trp&&st.mode==='read')h+='<div class="trl" dir="ltr" lang="en"><b>'+v.k+'</b> '+esc(trp[v.k]||'')+'</div>';
  });
  h+='</div>';
  if(st.sel)h+='<div class="panel msel"><div class="row"><b>'+st.sel+'</b><button class="btn" data-a="play"><span lang="ar" dir="rtl">'+(st.playing?'إيقاف':'استماع')+'</span><small>'+(st.playing?'Stop':'Listen')+'</small></button><button class="btn alt" data-a="tafsir"><span lang="ar" dir="rtl">التفسير الميسر</span><small>Tafsir</small></button></div><div id="tf"></div></div>';
  if(st.mode==='mistakes')h+=mistakesPanel();
  h+='<p class="muted small">الصوت والترجمة والتفسير تُحمَّل مباشرة من Quran.com وتحتاج إنترنت. نص المصحف وألوان التجويد محفوظة في الموقع. · Audio, English translation (Sahih International) and tafsir are loaded live from Quran.com and need internet. Mushaf text and tajweed colours are stored in the site.</p>';
  h+='</div>';
  D.app.innerHTML=h;
  refitLater();
  bind();
  if(st.hl){var e=D.app.querySelector('.v.hl');if(e)e.scrollIntoView({block:'center'});}
}
function chk(id,on,ar,en){return '<label class="chk"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> <span lang="ar" dir="rtl">'+ar+'</span> <small>'+en+'</small></label>';}
function optsBar(pr){
  var h='<div class="row opts">'+
   chk('onum',pr.nums,'أرقام الآيات','Ayah numbers');
  if(st.mode==='read')h+=chk('otr',pr.tr,'الترجمة الإنجليزية','English translation')+chk('ocol',pr.color,'ألوان التجويد','Tajweed colours');
  if(st.mode==='memorize'){
    h+='</div><div class="row opts"><label class="sm">نمط الإخفاء · Hide mode<select id="hm"><option value="word"'+(pr.hmode==='word'?' selected':'')+'>كلمة كلمة · Word by word</option><option value="ayah"'+(pr.hmode==='ayah'?' selected':'')+'>آية آية · Ayah by ayah</option></select></label>'+
    '<button class="btn" data-a="hideall"><span lang="ar" dir="rtl">إخفاء الكل</span><small>Hide all</small></button><button class="btn alt" data-a="showall"><span lang="ar" dir="rtl">إظهار الكل</span><small>Show all</small></button>'+
    '<span class="covers">'+Object.keys(COVERS).map(function(c){return '<button class="cv c-'+c+(pr.cover===c?' on':'')+'" data-cover="'+c+'" title="'+COVERS[c][1]+'" aria-label="'+COVERS[c][1]+'"></button>';}).join('')+'</span>';
  }
  if(st.mode==='mistakes'){
    h+='</div><div class="row opts"><span class="kinds">'+Object.keys(KINDS).map(function(k){return '<button class="kd'+(st.kind===k?' on':'')+'" data-kind="'+k+'" style="--kc:'+KINDS[k][2]+'"><span lang="ar" dir="rtl">'+KINDS[k][0]+'</span><small>'+KINDS[k][1]+'</small></button>';}).join('')+'</span>'+
    chk('omo',st.mOnly,'إخفاء مواضع الأخطاء فقط','Hide mistakes only')+chk('odim',st.dim,'تعتيم الآيات','Dim verses');
    if(!stud())h+='<div class="muted small">اختر طالبًا أولًا لحفظ الأخطاء. · Pick a student first to save mistakes.</div>';
  }
  return h+'</div>';
}
function mistakesPanel(){
  var ms=marks().slice().sort(function(a,b){return a.page-b.page||(+a.k.split(':')[0])-(+b.k.split(':')[0])||a.n-b.n||a.i-b.i;});
  var h='<div class="panel"><div class="row"><b><span lang="ar" dir="rtl">الأخطاء</span> · Mistakes</b><span class="badge">'+ms.length+'</span><span class="grow"></span>'+
   '<button class="btn alt" data-a="copy"><span lang="ar" dir="rtl">نسخ التقرير</span><small>Copy report</small></button><button class="btn alt" data-a="print"><span lang="ar" dir="rtl">طباعة</span><small>Print</small></button><button class="btn alt" data-a="clear"><span lang="ar" dir="rtl">مسح الكل</span><small>Clear all</small></button></div>';
  if(!ms.length)h+='<p class="muted">لا أخطاء بعد. اضغط على كلمة في وضع الأخطاء. · No mistakes yet. Tap a word in Mistakes mode.</p>';
  ms.forEach(function(m){h+='<div class="mrow"><button class="mj" data-go="'+m.id+'"><span lang="ar" dir="rtl">'+esc(m.sname)+' '+ad(m.n)+' · ص'+ad(m.page)+'</span> <b lang="ar" dir="rtl" style="color:'+KINDS[m.kind][2]+'">'+esc(m.w)+'</b></button>'+
    Object.keys(KINDS).map(function(k){return '<button class="pill'+(m.kind===k?' on':'')+'" data-sw="'+m.id+'|'+k+'" style="--kc:'+KINDS[k][2]+'">'+KINDS[k][0]+'</button>';}).join('')+'<button class="pill del" data-del="'+m.id+'" aria-label="delete">×</button></div>';});
  return h+'</div>';
}
function reportItems(){
  var ms=marks().slice().sort(function(a,b){return a.page-b.page||(+a.k.split(':')[0])-(+b.k.split(':')[0])||a.n-b.n||a.i-b.i;});
  var by={};ms.forEach(function(m){(by[m.k]=by[m.k]||[]).push(m);});
  return Object.keys(by).map(function(k){var a=by[k],m=a[0];var ws=m.vw.slice();a.forEach(function(x){ws[x.i]='【'+x.w+' ('+KINDS[x.kind][0]+')】';});return {head:'سورة '+m.sname+' — آية '+m.n+' (صفحة '+m.page+'):',text:ws.join(' '),marks:a};});
}
function reportText(){var s=stud();var it=reportItems();return 'تقرير أخطاء التسميع'+(s?' — '+s.name:'')+'\n\n'+it.map(function(x,i){return (i+1)+'. '+x.head+'\n'+x.text;}).join('\n\n');}
function printReport(){
  var s=stud(),it=reportItems(),cnt={hifz:0,tajweed:0,pause:0};marks().forEach(function(m){cnt[m.kind]++;});
  var h='<!doctype html><meta charset="utf-8"><title>Report</title><style>body{font-family:Amiri,serif;direction:rtl;padding:20px}h1{font-size:22px}.it{break-inside:avoid;border-bottom:1px solid #ccc;padding:8px 0;font-size:20px}.pb{page-break-after:always}b{font-weight:700}small{font-family:sans-serif;color:#555}</style><h1>تقرير أخطاء التسميع'+(s?' — '+esc(s.name):'')+'</h1><p>'+Object.keys(KINDS).map(function(k){return '<span style="color:'+KINDS[k][2]+'">'+KINDS[k][0]+': '+cnt[k]+'</span>';}).join(' · ')+'</p>';
  it.forEach(function(x,i){h+='<div class="it"><small>'+(i+1)+'.</small> '+esc(x.head)+'<br>'+esc(x.text).replace(/【([^】]*)】/g,function(_,t){return '<b>【'+t+'】</b>';})+'</div>';if((i+1)%5===0)h+='<div class="pb"></div>';});
  var w=window.open('','_blank');if(!w){alert('Pop-up blocked');return;}w.document.write(h);w.document.close();w.focus();setTimeout(function(){w.print();},300);
}
function toggleMark(k,i){
  var s=stud();if(!s){alert('اختر طالبًا أولًا · Pick a student first');return;}
  var ex=s.marks.filter(function(m){return m.k===k&&m.i===i;})[0];
  if(ex){s.marks=s.marks.filter(function(m){return m!==ex;});}
  else{var pr=P(),v=PC[pr.page].verses.filter(function(x){return x.k===k;})[0],vw=words(v).filter(function(w){return !/^[٠-٩]+$/.test(w);});
    s.marks.push({id:D.uid('mk'),kind:st.kind,page:pr.page,k:k,sname:chap(+k.split(':')[0]).ar,n:+k.split(':')[1],i:i,w:vw[i],vw:vw,at:new Date().toISOString()});}
  D.save();draw();
}
function go(p){stopAudio();P().page=clamp(p);st.sel=null;st.hl=null;D.save();return Promise.all([loadPage(P().page),loadLines(P().page)]).then(function(){draw();});}
function play(){
  var pr=P(),d=PC[pr.page];if(st.playing){stopAudio();draw();return;}
  var idx=d.verses.map(function(v){return v.k;}).indexOf(st.sel);if(idx<0)return;
  function one(i){if(i>=d.verses.length){stopAudio();draw();return;}st.sel=d.verses[i].k;st.playing=1;
    audio=new Audio('https://verses.quran.com/'+d.verses[i].a);audio.onended=function(){one(i+1);};audio.onerror=function(){stopAudio();draw();alert('تعذر تحميل الصوت. تأكد من الاتصال بالإنترنت.\nAudio could not load. Check the internet connection.');};
    audio.play().catch(function(){});draw();}
  one(idx);
}
function bind(){
  var A=D.app,pr=P();
  A.onclick=function(e){
    var t=e.target,b;
    if(b=t.closest('[data-a]')){var a=b.dataset.a;
      if(a==='next')return go(pr.page+1);if(a==='prev')return go(pr.page-1);
      if(a==='zp'){pr.zoom=Math.min(2,+(pr.zoom+.1).toFixed(2));D.save();return draw();}
      if(a==='zm'){pr.zoom=Math.max(.7,+(pr.zoom-.1).toFixed(2));D.save();return draw();}
      if(a==='mfold'){st.mtopOpen=!st.mtopOpen;return draw();}
      if(a==='search')return doSearch();
      if(a==='play')return play();
      if(a==='tafsir'){var idx=PC[pr.page].verses.map(function(v){return v.k;}).indexOf(st.sel);var el=document.getElementById('tf');if(el.innerHTML){el.innerHTML='';return;}
        el.innerHTML='<p class="muted">...</p>';return tafsirFor(pr.page,idx).catch(function(){return 0;}).then(function(r){if(r===0){el.innerHTML='<p class="muted">تعذر تحميل التفسير، تحتاج إنترنت. · Could not load the tafsir. Internet is needed.</p>';return;}el.innerHTML=r?'<div class="tafsir" lang="ar" dir="rtl">'+r.t+(r.from!==st.sel?'<p class="muted small">هذا التفسير مشترك مع الآية '+ad(r.from.split(':')[1])+'. · Shared with ayah '+r.from+'.</p>':'')+'</div>':'<p class="muted">لا يوجد تفسير. · No tafsir.</p>';});}
      if(a==='hideall'){st.hideAll=true;st.hidden={};if(pr.hmode==='ayah')PC[pr.page].verses.forEach(function(v){st.hidden[v.k]=true;});else PC[pr.page].verses.forEach(function(v){words(v).forEach(function(w,i){st.hidden[v.k+':'+i]=true;});});st.hideAll=false;return draw();}
      if(a==='showall'){st.hidden={};st.hideAll=false;return draw();}
      if(a==='copy'){var tx=reportText();(navigator.clipboard?navigator.clipboard.writeText(tx):Promise.reject()).then(function(){alert('تم النسخ · Copied');},function(){prompt('Copy:',tx);});return;}
      if(a==='print')return printReport();
      if(a==='clear'){if(marks().length&&confirm('مسح كل الأخطاء لهذا الطالب؟\nClear all mistakes for this student?')){stud().marks=[];D.save();draw();}return;}
    }
    if(b=t.closest('[data-mode]')){st.mode=b.dataset.mode;stopAudio();return draw();}
    if(b=t.closest('[data-cover]')){pr.cover=b.dataset.cover;D.save();return draw();}
    if(b=t.closest('[data-kind]')){st.kind=b.dataset.kind;return draw();}
    if(b=t.closest('[data-del]')){var s=stud();s.marks=s.marks.filter(function(m){return m.id!==b.dataset.del;});D.save();return draw();}
    if(b=t.closest('[data-sw]')){var p=b.dataset.sw.split('|');marks().forEach(function(m){if(m.id===p[0])m.kind=p[1];});D.save();return draw();}
    if(b=t.closest('[data-go]')){var m2=marks().filter(function(m){return m.id===b.dataset.go;})[0];if(m2){pr.page=m2.page;D.save();return Promise.all([loadPage(m2.page),loadLines(m2.page)]).then(function(){st.hl=m2.k;draw();});}}
    if(b=t.closest('[data-sr]')){var r=b.dataset.sr.split('|');pr.page=clamp(r[1]);st.hl=r[0];st.sel=r[0];D.save();return Promise.all([loadPage(pr.page),loadLines(pr.page),pr.page<604?loadLines(pr.page+1):1]).then(function(){draw();});}
    if(b=t.closest('.w')){var k=b.dataset.k,i=+b.dataset.i;
      if(st.mode==='mistakes'){if(st.mOnly){st.hidden[k+':'+i+':peek']=!st.hidden[k+':'+i+':peek'];return draw();}return toggleMark(k,i);}
      if(st.mode==='memorize'){if(pr.hmode==='ayah'){st.hidden[k]=!st.hidden[k];}else{st.hidden[k+':'+i]=!st.hidden[k+':'+i];}return draw();}
    }
    if(b=t.closest('.v')){st.sel=b.dataset.v;return draw();}
  };
  A.onchange=function(e){var t=e.target;
    if(t.id==='msur')return go(chap(+t.value).p);
    if(t.id==='mjuz')return go(+t.value);
    if(t.id==='mpg')return go(+t.value);
    if(t.id==='onum'){pr.nums=t.checked;D.save();return draw();}
    if(t.id==='otr'){pr.tr=t.checked;D.save();return draw();}
    if(t.id==='ocol'){pr.color=t.checked;D.save();return draw();}
    if(t.id==='hm'){pr.hmode=t.value;st.hidden={};D.save();return draw();}
    if(t.id==='omo'){st.mOnly=t.checked;st.hidden={};return draw();}
    if(t.id==='odim'){st.dim=t.checked;return draw();}
  };
  var q=document.getElementById('msq');if(q)q.onkeydown=function(e){if(e.key==='Enter')doSearch();};
}
function norm(s){return String(s||'').replace(/\u0670/g,'\u0627').replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640\u200C\u200D\u200E\u200F]/g,'').replace(/[\u0671\u0622\u0623\u0625]/g,'\u0627').replace(/\u0624/g,'\u0648').replace(/[\u0626\u0649\u06CC]/g,'\u064A').replace(/\u06A9/g,'\u0643').replace(/\s+/g,' ').trim();}
function doSearch(){
  var q=document.getElementById('msq').value;st.search=q;var nq=norm(q.trim());var out=document.getElementById('mres');
  if(nq.length<2){out.innerHTML='';return;}
  (SEARCH?Promise.resolve(SEARCH):D.fetchJSON('data/mushaf/search.json').then(function(s){SEARCH=s;return s;})).then(function(S){
    var r=S.filter(function(x){return x[2].indexOf(nq)>-1;});
    out.innerHTML='<div class="sres"><div class="muted small">'+r.length+' · '+(r.length>50?'أول ٥٠ · first 50':'')+'</div>'+r.slice(0,50).map(function(x){var c=chap(+x[0].split(':')[0]);return '<button class="sr" data-sr="'+x[0]+'|'+x[1]+'"><b lang="ar" dir="rtl">'+esc(c.ar)+' '+ad(x[0].split(':')[1])+'</b> <small>p.'+x[1]+'</small> <span lang="ar" dir="rtl">'+esc(x[2].slice(0,70))+'</span></button>';}).join('')+'</div>';
  });
}
window.DTMushaf={render:render};
})();
