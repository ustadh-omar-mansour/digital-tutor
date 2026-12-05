(function(){
'use strict';
var D=window.DT,esc=D.esc,bi=D.bi;
var DB=null,Q='',F='all',BK=null,FORM=null;
function lib(){var s=D.S();s.extra=s.extra||{};s.extra.lib=s.extra.lib||{folders:[],items:[]};return s.extra.lib;}
function db(){if(DB)return DB;DB=new Promise(function(res,rej){var r=indexedDB.open('digital-tutor-lib',1);r.onupgradeneeded=function(){r.result.createObjectStore('pdf');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});return DB;}
function putPdf(id,file){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('pdf','readwrite');t.objectStore('pdf').put(file,id);t.oncomplete=res;t.onerror=function(){rej(t.error);};});});}
function getPdf(id){return db().then(function(d){return new Promise(function(res,rej){var q=d.transaction('pdf').objectStore('pdf').get(id);q.onsuccess=function(){res(q.result);};q.onerror=function(){rej(q.error);};});});}
function delPdf(id){return db().then(function(d){d.transaction('pdf','readwrite').objectStore('pdf').delete(id);});}
function safeUrl(u){if(!u)return null;try{var x=new URL(u,location.href);return /^https?:$/.test(x.protocol)?x.href:null;}catch(e){return null;}}
var HAVE={};
function keys(){return db().then(function(d){return new Promise(function(res){var q=d.transaction('pdf').objectStore('pdf').getAllKeys();q.onsuccess=function(){res(q.result||[]);};q.onerror=function(){res([]);};});}).catch(function(){return [];});}
/* cards that can be taught: an Arabic text is the only requirement */
function playable(){var L=lib();return L.items.filter(function(i){return i.kind==='card'&&i.card&&(i.card.text||'').trim();});}
function render(){return keys().then(function(k){HAVE={};k.forEach(function(x){HAVE[x]=1;});draw();});}
function field(id,labAr,labEn,val,ph,type){
  return '<label class="sm" for="'+id+'">'+labAr+' · '+labEn+'<input id="'+id+'" type="'+(type||'text')+'" dir="auto" value="'+esc(val||'')+'" placeholder="'+esc(ph||'')+'" autocomplete="off"></label>';
}
function formHtml(L){
  var f=FORM||{},c=f.card||{};
  var h='<div class="panel"><h2>'+bi(f.id?'تعديل البطاقة':'بطاقة جديدة',f.id?'Edit card':'New card')+'</h2>';
  h+='<div class="opts">';
  h+='<label class="sm" for="cf-text">النص العربي · Arabic text<input id="cf-text" type="text" dir="rtl" lang="ar" class="script" value="'+esc(c.text||'')+'" placeholder="مثال: بَ" autocomplete="off"></label>';
  h+='<div class="row">'+field('cf-title','العنوان','Title',f.title,'اختياري · optional')+field('cf-tr','النطق','Transliteration',c.translit,'ba')+'</div>';
  h+='<label class="sm" for="cf-meaning">المعنى أو الشرح · Meaning or note<input id="cf-meaning" type="text" dir="auto" value="'+esc(c.meaning||'')+'" autocomplete="off"></label>';
  h+='<label class="chk"><input type="checkbox" id="cf-quran"'+(c.face==='hafs'?' checked':'')+'> <span lang="ar" dir="rtl">نص قرآني (خط المصحف)</span> <small>Quran text (mushaf face)</small></label>';
  h+='<h3>'+bi('سؤال التحقق','The check')+'</h3>';
  h+='<p class="muted small">'+bi('لو سبت الإجابة فاضية، البطاقة تتدرّس من غير سؤال اختيار.','Leave the answer empty to teach the card without a multiple-choice question.')+'</p>';
  h+='<div class="row">'+field('cf-answer','الإجابة الصحيحة','Correct answer',c.answer,'ba')+field('cf-dist','إجابتان خاطئتان (بينهم فاصلة)','Two wrong answers (comma separated)',(c.distractors||[]).join(', '),'ta, lam')+'</div>';
  h+='<div class="row"><label class="sm">المجلد · Folder<select id="cf-folder"><option value="">—</option>'+L.folders.map(function(x){return '<option value="'+x.id+'"'+(f.folder===x.id?' selected':'')+'>'+esc(x.name)+'</option>';}).join('')+'</select></label></div>';
  h+='</div><div class="row">'+D.btn('حفظ','Save','data-cf="save"')+D.btn('إلغاء','Cancel','data-cf="cancel"','alt')+'</div></div>';
  return h;
}
function draw(){
  var L=lib(),q=Q.trim().toLowerCase();
  var items=L.items.filter(function(i){return (F==='all'||i.folder===F)&&(!q||(i.title+' '+(i.note||'')+' '+((i.card&&i.card.text)||'')+' '+((i.card&&i.card.translit)||'')+' '+(i.url||'')).toLowerCase().indexOf(q)>-1);});
  var pl=playable();
  var h='<div class="wrap lib"><h1>'+bi('المكتبة','Library')+'</h1>';
  h+='<div class="panel notice">'+bi('ملفات PDF تبقى على هذا الجهاز فقط، ومش داخلة في النسخة الاحتياطية (حجمها كبير). البطاقات والروابط والمجلدات داخلة في النسخة الاحتياطية.','PDF files stay on this device and are not in the backup file (they can be large). Cards, links and folders are in the backup.')+'</div>';
  h+='<div class="panel"><div class="row"><input id="lq" class="grow" type="search" placeholder="بحث في المكتبة · Search the library" value="'+esc(Q)+'">'+(L.items.length?'<span class="badge">'+L.items.length+' عنصر · items</span>':'')+'</div>'+
   '<div class="row"><button class="bt-b'+(F==='all'?' on':'')+'" data-f="all"><span lang="ar" dir="rtl">الكل</span><small>All</small></button>'+L.folders.map(function(f){return '<button class="bt-b'+(F===f.id?' on':'')+'" data-f="'+f.id+'">'+esc(f.name)+'</button>';}).join('')+
   '<button class="bt-b" data-l="folder"><span lang="ar" dir="rtl">إضافة مجلد</span><small>Add folder</small></button>'+(F!=='all'?'<button class="bt-b" data-l="delfolder"><span lang="ar" dir="rtl">حذف المجلد</span><small>Delete folder</small></button>':'')+'</div>'+
   '<div class="row"><button class="bt-b" data-l="pdf"><span lang="ar" dir="rtl">إضافة PDF</span><small>Add PDF</small></button><button class="bt-b" data-l="site"><span lang="ar" dir="rtl">إضافة موقع</span><small>Add site</small></button><button class="bt-b" data-l="card"><span lang="ar" dir="rtl">إضافة بطاقة</span><small>Add card</small></button><input type="file" id="lpdf" accept="application/pdf,.pdf" hidden></div>'+
   (pl.length?'<div class="row"><a class="btn" href="#/lesson/lib-cards"><span lang="ar" dir="rtl">درّس كروت المكتبة ('+pl.length+')</span><small>Teach library cards ('+pl.length+')</small></a></div>':'')+'</div>';
  if(FORM)h+=formHtml(L);
  h+='<div class="libgrid">'+(items.length?items.map(function(i){
    var t={pdf:['PDF · على هذا الجهاز فقط','book'],site:['موقع · Site','books'],card:['بطاقة · Card','pencil']}[i.kind];
    var pi=pl.indexOf(i);
    return '<div class="libcard"><div class="row"><span class="ic">'+({pdf:'📖',site:'📚',card:'🖍️'}[i.kind])+'</span><b class="grow" dir="auto">'+esc(i.title)+'</b></div><div class="muted small">'+t[0]+(i.folder?' · '+esc((L.folders.filter(function(f){return f.id===i.folder;})[0]||{}).name||''):'')+'</div>'+
     (i.kind==='card'&&i.card?'<p class="script" lang="ar" dir="rtl" style="font-size:30px;margin:4px 0">'+esc(i.card.text||'')+'</p>'+(i.card.translit?'<div class="small" dir="ltr">'+esc(i.card.translit)+'</div>':'')+(i.card.meaning?'<div class="small muted" dir="auto">'+esc(i.card.meaning)+'</div>':'')+(i.card.answer?'<div class="small muted">'+esc('سؤال: '+i.card.answer+(i.card.distractors&&i.card.distractors.length?' / '+i.card.distractors.join(' / '):''))+'</div>':''):'')+
     (i.note?'<p dir="auto" class="small">'+esc(i.note)+'</p>':'')+
     '<div class="row">'+(i.kind==='pdf'?'<button class="bt-b" data-open="'+i.id+'"><span lang="ar" dir="rtl">فتح</span><small>Open</small></button>':'')+
     (i.kind==='site'&&safeUrl(i.url)?'<a class="bt-b" href="'+esc(safeUrl(i.url))+'" target="_blank" rel="noopener noreferrer"><span lang="ar" dir="rtl">فتح</span><small>Open</small></a>':'')+
     (i.kind==='card'?'<a class="bt-b" href="#/lesson/lib-cards'+(pi>-1?'?i='+pi:'')+'"><span lang="ar" dir="rtl">تشغيل</span><small>Play</small></a><button class="bt-b" data-cedit="'+i.id+'"><span lang="ar" dir="rtl">تعديل</span><small>Edit</small></button>':'')+
     (L.folders.length?'<select data-mv="'+i.id+'" aria-label="folder"><option value="">—</option>'+L.folders.map(function(f){return '<option value="'+f.id+'"'+(i.folder===f.id?' selected':'')+'>'+esc(f.name)+'</option>';}).join('')+'</select>':'')+
     '<button class="bt-b" data-del="'+i.id+'"><span lang="ar" dir="rtl">حذف</span><small>Delete</small></button></div></div>';}).join(''):'<p class="muted">'+(L.items.length?'لا نتائج · No results':'المكتبة فارغة. أضف ملفًا أو موقعًا أو بطاقة. · The library is empty. Add a PDF, a site or a card.')+'</p>')+'</div>';
  h+='</div>';
  D.app.innerHTML=h;
  var inp=document.getElementById('lq');if(inp)inp.oninput=function(){Q=inp.value;var p=inp.selectionStart;draw();var n=document.getElementById('lq');if(n){n.focus();n.setSelectionRange(p,p);}};
  D.app.onclick=function(e){var t=e.target,b;
    if(b=t.closest('[data-f]')){F=b.dataset.f;return draw();}
    if(b=t.closest('[data-cf]')){var a2=b.dataset.cf;
      if(a2==='cancel'){FORM=null;return draw();}
      if(a2==='save'){
        var text=(document.getElementById('cf-text').value||'').trim();
        if(!text){document.getElementById('cf-text').focus();alert('اكتب النص العربي الأول. · Enter the Arabic text first.');return;}
        var title=(document.getElementById('cf-title').value||'').trim()||text;
        var card={text:text,translit:(document.getElementById('cf-tr').value||'').trim(),meaning:(document.getElementById('cf-meaning').value||'').trim(),
          answer:(document.getElementById('cf-answer').value||'').trim(),
          face:(document.getElementById('cf-quran').checked?'hafs':''),
          distractors:(document.getElementById('cf-dist').value||'').split(',').map(function(s){return s.trim();}).filter(Boolean).slice(0,4)};
        var L2=lib(),fid=document.getElementById('cf-folder').value||'';
        if(FORM.id){var it=L2.items.filter(function(x){return x.id===FORM.id;})[0];
          if(it){it.title=title;it.card=card;it.folder=fid;it.note='';}}
        else L2.items.unshift({id:D.uid('li'),kind:'card',title:title,note:'',folder:fid,card:card});
        FORM=null;D.save();return draw();}
      return;}
    if(b=t.closest('[data-cedit]')){var ci=lib().items.filter(function(x){return x.id===b.dataset.cedit;})[0];if(ci){FORM={id:ci.id,title:ci.title,folder:ci.folder,card:ci.card||{}};window.scrollTo(0,0);draw();}return;}
    if(b=t.closest('[data-l]')){var a=b.dataset.l;
      if(a==='folder'){var n=prompt('اسم المجلد · Folder name');if(n&&n.trim()){var f={id:D.uid('fd'),name:n.trim()};lib().folders.push(f);F=f.id;D.save();draw();}}
      if(a==='delfolder'){if(confirm('حذف المجلد؟ تبقى العناصر.\nDelete the folder? Items stay.')){var L3=lib();L3.folders=L3.folders.filter(function(f){return f.id!==F;});L3.items.forEach(function(i){if(i.folder===F)i.folder='';});F='all';D.save();draw();}}
      if(a==='pdf')document.getElementById('lpdf').click();
      if(a==='site'){var u=prompt('الرابط · URL (https://…)');if(!u)return;var su=safeUrl(u.trim());if(!su){alert('رابط غير صالح · Invalid URL (http or https only)');return;}var tt=prompt('العنوان · Title',new URL(su).hostname);var L4=lib();L4.items.push({id:D.uid('li'),kind:'site',title:(tt||su).trim(),url:su,note:'',folder:F==='all'?'':F});D.save();draw();}
      if(a==='card'){FORM={title:'',folder:F==='all'?'':F,card:{}};window.scrollTo(0,0);draw();}
      return;}
    if(b=t.closest('[data-badd]')){BK=b.dataset.badd;return document.getElementById('lbk').click();}
    if(b=t.closest('[data-open]')){var w=window.open('','_blank');return getPdf(b.dataset.open).then(function(f){if(!f){if(w)w.close();alert('الملف غير موجود على هذا الجهاز · File not found on this device');return;}var u=URL.createObjectURL(f);if(w)w.location=u;else location.href=u;});}
    if(b=t.closest('[data-del]')){var L5=lib();var it=L5.items.filter(function(i){return i.id===b.dataset.del;})[0];if(it&&confirm('حذف «'+it.title+'»؟\nDelete this item?')){L5.items=L5.items.filter(function(i){return i!==it;});if(it.kind==='pdf')delPdf(it.id);D.save();draw();}}
  };
  D.app.onchange=function(e){var t=e.target;
    if(t.dataset.mv!==undefined){var L6=lib();var it=L6.items.filter(function(i){return i.id===t.dataset.mv;})[0];if(it){it.folder=t.value;D.save();draw();}}
    if(t.id==='lpdf'&&t.files[0]){var f=t.files[0],id=D.uid('li'),L7=lib();putPdf(id,f).then(function(){L7.items.push({id:id,kind:'pdf',title:f.name.replace(/\.pdf$/i,''),note:Math.round(f.size/1024)+' KB',folder:F==='all'?'':F});D.save();draw();}).catch(function(){alert('تعذر حفظ الملف على هذا الجهاز. · Could not store the file on this device.');});}
  };
}
window.DTLibrary={render:render,count:function(){return lib().items.length;},cards:function(){return playable().length;}};
})();
