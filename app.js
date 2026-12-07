(function(){
'use strict';
var KEY='digital-tutor:v2';
var $app=document.getElementById('app'),$nav=document.getElementById('nav');
var INDEX=null,SIGNCTX={},LCACHE={};
(function(){var d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');Object.defineProperty($app,'innerHTML',{configurable:true,get:function(){return d.get.call(this);},set:function(v){d.set.call(this,window.ico(v));}});})();
var SHIELDS=[
['bronze_spark','bronze',8,'درع البداية المشرقة','Bright Start Shield','🌟'],['bronze_reader','bronze',10,'درع القارئ النشيط','Active Reader Shield','📖'],['bronze_letter','bronze',12,'درع الحرف المضيء','Shining Letter Shield','🔤'],
['silver_eloquence','silver',20,'درع النطق الفصيح','Eloquent Voice Shield','🗣️'],['silver_perseverance','silver',25,'درع المثابرة الفضي','Silver Perseverance Shield','💪'],['silver_harakat','silver',30,'درع بطل التشكيل','Harakat Champion Shield','✨'],
['gold_excellence','gold',45,'درع التميز الذهبي','Golden Excellence Shield','🏅'],['gold_knight','gold',55,'درع فارس القراءة','Knight of Reading Shield','🛡️'],['gold_mastery','gold',60,'درع الإتقان الذهبي','Golden Mastery Shield','🎯'],
['diamond_crystal','diamond',85,'الدرع الألماسي اللامع','Radiant Diamond Shield','💎'],['diamond_crown','diamond',100,'درع التاج الملكي','Royal Crown Shield','👑'],['diamond_legend','diamond',120,'درع النور الأسطوري','Legendary Light Shield','🌌']
].map(function(a){return {id:a[0],tier:a[1],cost:a[2],ar:a[3],en:a[4],emoji:a[5]};});
var TIER={bronze:['برونزي','Bronze'],silver:['فضي','Silver'],gold:['ذهبي','Gold'],diamond:['ألماسي','Diamond']};
function uid(p){return p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bi(ar,en,cls){return '<div class="bi '+(cls||'')+'"><span class="ar" lang="ar" dir="rtl">'+esc(ar)+'</span><span class="en" lang="en" dir="ltr">'+esc(en)+'</span></div>';}
function btn(ar,en,attrs,cls){return '<button class="btn '+(cls||'')+'" '+(attrs||'')+'><span lang="ar" dir="rtl">'+ar+'</span><small lang="en" dir="ltr">'+en+'</small></button>';}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* ---------- state ---------- */
function blank(){return {v:2,activeId:null,students:[],sessions:[],attempts:[],prefs:{q:3,sound:true,font:1},extra:{}};}
function G0(){return {starsBalance:0,totalStarsEarned:0,pointsBalance:0,totalCorrectAnswers:0,bestStreak:0,ownedShields:[],featuredShieldId:null,certificates:[],log:[]};}
function normStudent(s){s.g=Object.assign(G0(),s.g||{});s.reviews=s.reviews||[];s.marks=s.marks||[];s.progress=s.progress||{completed:[],timings:[],last:null};return s;}
function load(){var raw=null;try{raw=localStorage.getItem(KEY);var s=JSON.parse(raw);if(s&&s.v===2){s=Object.assign(blank(),s);s.students.forEach(normStudent);return s;}}catch(e){try{if(raw)localStorage.setItem(KEY+':corrupt',raw.slice(0,200000));}catch(e2){}console.warn('state unreadable, starting fresh (backup kept)');}return blank();}
var S=load();
/* thumbnails are the heavy part of saved state; drop the oldest ones before giving up on a full quota */
function trimHeavy(){
  var freed=0;
  (S.students||[]).forEach(function(st){
    if(st.boards&&st.boards.length){st.boards.forEach(function(bd,i){if(i>=8&&bd.thumb){freed+=bd.thumb.length;bd.thumb='';}});}
  });
  if(!freed)(S.students||[]).forEach(function(st){(st.boards||[]).forEach(function(bd){if(bd.thumb){freed+=bd.thumb.length;bd.thumb='';}});});
  return freed>0;
}
/* ---------- whiteboard pages live in IndexedDB: too heavy for the localStorage blob ---------- */
var IDBDB=null,IDBOK=false,BOARDS_READY=false;
function idbOpen(){
  if(IDBDB)return IDBDB;
  IDBDB=new Promise(function(res,rej){
    try{
      if(!window.indexedDB){rej(new Error('no indexedDB'));return;}
      var r=indexedDB.open('dtutor',1);
      r.onupgradeneeded=function(){try{r.result.createObjectStore('kv');}catch(e){}};
      r.onsuccess=function(){IDBOK=true;res(r.result);};
      r.onerror=function(){rej(r.error);};
      r.onblocked=function(){rej(new Error('blocked'));};
    }catch(e){rej(e);}
  });
  return IDBDB;
}
function idbPut(k,v){return idbOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=function(){res(true);};tx.onerror=function(){rej(tx.error);};tx.onabort=function(){rej(tx.error);};});});}
function idbGet(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('kv','readonly');var q=tx.objectStore('kv').get(k);q.onsuccess=function(){res(q.result);};q.onerror=function(){rej(q.error);};});});}
function boardsSave(){
  if(!BOARDS_READY||!IDBOK||!S.extra)return;
  idbPut('boards',{boards:S.extra.boards||[],boardId:S.extra.boardId||null}).catch(function(){});
}
var BOARDS_P=idbGet('boards').then(function(v){
  if(v&&v.boards&&v.boards.length){
    S.extra.boards=v.boards;
    if(v.boardId)S.extra.boardId=v.boardId;
    BOARDS_READY=true;
  }else{
    BOARDS_READY=true;
    boardsSave(); /* first run after the move: carry over whatever the blob held */
  }
}).catch(function(){BOARDS_READY=true;});
function stateText(){
  var keep=null,strip=(IDBOK&&BOARDS_READY&&S.extra);
  if(strip){keep=S.extra.boards;S.extra.boards=[];}
  var txt=null;
  try{txt=JSON.stringify(S);}catch(e){console.warn('state not serialisable',e);}
  if(strip)S.extra.boards=keep;
  return txt;
}
function save(){
  var txt=stateText();
  if(txt===null)return;
  boardsSave();
  try{localStorage.setItem(KEY,txt);return;}catch(e){}
  try{if(trimHeavy()){localStorage.setItem(KEY,stateText());console.warn('storage was full: oldest board thumbnails dropped');return;}}catch(e2){}
  console.warn('storage full: changes kept in memory only');
}
function active(){return S.students.filter(function(s){return s.id===S.activeId;})[0]||null;}
function realStudents(){return S.students.filter(function(s){return !s.guest;});}
function guestStudent(){
  var g=S.students.filter(function(s){return s.guest;})[0];
  if(!g){g=normStudent({id:'guest',name:'ضيف · Guest',guest:true,level:'kids',createdAt:new Date().toISOString()});S.students.push(g);save();}
  return g;
}
function activeOrGuest(){var a=active();if(a)return a;var g=guestStudent();S.activeId=g.id;save();return g;}
function absorbGuest(target){
  if(!target||target.guest)return;
  var g=S.students.filter(function(s){return s.guest;})[0];
  if(!g||g.id===target.id)return;
  var touched=g.g.totalStarsEarned>0||g.g.pointsBalance>0||g.reviews.length>0||g.progress.completed.length>0||S.sessions.some(function(x){return x.studentId===g.id;});
  if(touched){
    target.g.pointsBalance+=g.g.pointsBalance;
    target.g.starsBalance+=g.g.starsBalance;
    target.g.totalStarsEarned+=g.g.totalStarsEarned;
    target.g.totalCorrectAnswers+=g.g.totalCorrectAnswers;
    target.g.bestStreak=Math.max(target.g.bestStreak,g.g.bestStreak);
    var have={};target.reviews.forEach(function(r){have[r.cardId]=1;});
    g.reviews.forEach(function(r){if(!have[r.cardId])target.reviews.push(r);});
    g.marks.forEach(function(m){target.marks.push(m);});
    g.progress.completed.forEach(function(c){if(target.progress.completed.indexOf(c)<0)target.progress.completed.push(c);});
    g.g.log.forEach(function(l){target.g.log.push(l);});
    target.g.log.sort(function(a,b){return String(b.ts||'').localeCompare(String(a.ts||''));});
    S.sessions.forEach(function(x){if(x.studentId===g.id)x.studentId=target.id;});
    S.attempts.forEach(function(x){if(x.studentId===g.id)x.studentId=target.id;});
  }
  S.students=S.students.filter(function(s){return s.id!==g.id;});
  if(S.activeId===g.id)S.activeId=target.id;
  save();
}
function addLog(st,d){st.g.log.unshift({id:uid('lg'),ts:new Date().toISOString(),pts:d.pts||0,stars:d.stars||0,reason:d.reason,label:d.label||''});if(st.g.log.length>300)st.g.log.length=300;}
function applyReward(st,pts,stars,reason,label){
  st.g.pointsBalance=Math.max(0,st.g.pointsBalance+pts);
  if(stars>0){st.g.starsBalance+=stars;st.g.totalStarsEarned+=stars;}
  addLog(st,{pts:pts,stars:stars,reason:reason,label:label});
}
/* ---------- sound (synthesised, no files) ---------- */
var AC=null;
function tone(f,d,t,v){if(!S.prefs.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||.08;o.connect(g);g.connect(AC.destination);var n=AC.currentTime;g.gain.setValueAtTime(v||.08,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.start(n);o.stop(n+d);}catch(e){}}
var SND={ok:function(){tone(660,.12);setTimeout(function(){tone(880,.16);},110);},bad:function(){tone(180,.3,'sawtooth',.07);},win:function(){[523,659,784,1046].forEach(function(f,i){setTimeout(function(){tone(f,.18);},i*110);});},lose:function(){tone(300,.15,'square',.06);setTimeout(function(){tone(200,.25,'square',.06);},140);},tick:function(){tone(1000,.05,'square',.04);}};
/* ---------- data ---------- */
var APPVER='20261207e';
function fetchJSON(u){var url=u+(u.indexOf('?')>-1?'&':'?')+'v='+APPVER;return fetch(url).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json();});}
function allLessons(){var o=[];INDEX.units.forEach(function(u){u.lessons.forEach(function(l){o.push(l);});});return o;}
function libCards(){
  var L=(S.extra&&S.extra.lib)||{items:[]};
  return (L.items||[]).filter(function(i){return i.kind==='card'&&i.card&&(i.card.text||'').trim();}).map(function(i,n){
    var c=i.card;
    return {type:'custom',segments:[{text:c.text}],noteAr:c.meaning||'',noteEn:c.translit||'',say:c.translit||'',
      check:(c.answer?{kind:'custom',answer:c.answer,distractors:(c.distractors||[]).filter(Boolean)}:null),face:(c.face||''),
      id:i.id,lessonId:'lib-cards',order:n+1,audioUrl:''};
  });
}
function libLesson(){return {lesson:{id:'lib-cards',labelAr:'كروت المكتبة',labelEn:'Library cards',unitId:'lib'},cards:libCards()};}
/* ---------- curriculum lookup tables (data/index.json) ---------- */
var CPROMPT={
  letter:['إيه الحرف ده؟','Which letter is this?'],
  sound:['إيه الحرف ده؟','Which letter is this?'],
  first:['إيه أول حرف في الكلمة؟','What is the first letter?'],
  reading:['إزاي تُقرأ؟','How is it read?'],
  meaning:['إيه معنى الكلمة؟','What does it mean?'],
  mark:['إيه الحركة اللي على الحرف؟','Which mark is on the letter?'],
  rule:['إيه الحكم؟','Which rule applies?'],
  'ghunna-letter':['إيه الحرف اللي فيه غنّة؟','Which letter carries the ghunna?'],
  'qalqala-letter':['إيه حرف القلقلة؟','Which letter is the qalqala letter?'],
  'qalqala-set':['إيه حروف القلقلة؟','Which set is the qalqala letters?'],
  waqf:['إزاي تقف على الكلمة؟','How do you stop on the word?'],
  sign:['إيه معنى العلامة؟','What does the sign mean?'],
  custom:['اختار الإجابة الصح','Choose the right answer']
};
function tblGet(group,key){
  try{var t=INDEX[group];if(t&&t[key])return t[key];}catch(e){}
  return null;
}
function optLabel(key){
  var groups=['letters','marks','rules','signs'];
  for(var i=0;i<groups.length;i++){
    var it=tblGet(groups[i],key);
    if(it)return {group:groups[i],glyph:it.g||'',ar:it.ar||'',en:it.en||'',text:String(key)};
  }
  return {group:'',glyph:'',ar:'',en:'',text:String(key)};
}
function bareLetters(t){
  return String(t||'').replace(/[\u0640\u064B-\u0652\u0670\u06D6-\u06ED\s]/g,'');
}
function optBtn(v,c,cls){
  var L=optLabel(v),g=L.glyph||'',gh='';
  if(g&&L.group==='signs'){gh=signFragment(v,true)||('<span class="og" lang="ar" dir="rtl">'+esc(g)+'</span>');}
  else if(g&&L.group==='marks'){
    var b=bareLetters(c?cardGlyph(c):'');
    gh='<span class="og" lang="ar" dir="rtl">'+esc(b?(b.charAt(0)+g):g)+'</span>';
  }else if(g){gh='<span class="og" lang="ar" dir="rtl">'+esc(g)+'</span>';}
  return '<button class="opt'+(gh?' hasg':'')+(cls?' '+cls:'')+'" data-a="pick" data-v="'+esc(v)+'">'+
    gh+
    '<span class="ol"><b>'+esc(L.ar||v)+'</b>'+(L.en?'<small>'+esc(L.en)+'</small>':'')+'</span></button>';
}
function cardMeta(c){
  var ans=(c.check&&c.check.answer)?optLabel(c.check.answer):null;
  var name=c.nameAr||(ans?(ans.ar||ans.en):'')||'';
  var h='<div class="cmeta">';
  if(name)h+='<div class="cnm" lang="ar" dir="rtl">'+esc(name)+'</div>';
  if(c.translit)h+='<div class="ctr" lang="en" dir="ltr"><i>'+esc(c.translit)+'</i></div>';
  if(c.meaningAr)h+='<div class="cmean" lang="ar" dir="rtl">'+esc(c.meaningAr)+'</div>';
  if(c.meaningEn)h+='<div class="cmean en" lang="en" dir="ltr">'+esc(c.meaningEn)+'</div>';
  if(c.extraNoteAr||c.extraNoteEn)h+='<div class="cnote"><span class="ar" lang="ar" dir="rtl">'+esc(c.extraNoteAr||'')+'</span>'+(c.extraNoteEn?'<span class="en" lang="en" dir="ltr">'+esc(c.extraNoteEn)+'</span>':'')+'</div>';
  if(c.ref)h+='<div class="cref">'+esc(c.ref)+'</div>';
  h+='<button class="mini" data-a="hear">🔊 اسمع · Listen</button></div>';
  return h;
}

function hlMark(text,ch){
  var t=String(text||'');
  if(!ch)return esc(t);
  var i=t.indexOf(ch);
  if(i<0)return esc(t);
  return esc(t.slice(0,i))+'<em class="sgmark">'+esc(ch)+'</em>'+esc(t.slice(i+ch.length));
}
function signCtx(key){return (SIGNCTX&&SIGNCTX[key])||null;}
function signFragment(key,only){
  var c=signCtx(key);
  if(!c)return '';
  var word=hlMark(c.word,c.char);
  if(only)return '<span class="sgfrag one" lang="ar" dir="rtl">'+word+'</span>';
  return '<span class="sgfrag" lang="ar" dir="rtl">'+
    (c.before?esc(c.before)+' ':'')+'<b>'+word+'</b>'+(c.after?' '+esc(c.after):'')+'</span>';
}
function cardGlyph(c){return (c.glyph||'').trim()||(c.segments||[]).map(function(s){return s.text;}).join('');}
function cardSay(c){return (c.say||c.translit||cardGlyph(c)||'').trim();}
/* card audio: one recorded clip per card, cut from a per-lesson sprite (see data/audio/index.json) */
var AUDIDX=null,AUDEL=null,AUDTM=0;
function audIndex(){
  if(AUDIDX)return Promise.resolve(AUDIDX);
  return fetchJSON('data/audio/index.json').then(function(j){AUDIDX=j;return j;}).catch(function(){AUDIDX={};return AUDIDX;});
}
var AUDREC={};
function playRecorded(c){
  /* a per-card file recorded by the teacher drops in without touching code or rebuilds */
  var src='data/audio/recorded/'+c.id+'.mp3';
  if(AUDREC[c.id]==='miss')return Promise.resolve(false);
  return new Promise(function(res){
    var a=new Audio();a.preload='auto';a.src=src;
    var done=false;
    function ok(){if(done)return;done=true;a.removeEventListener('error',bad);AUDREC[c.id]='hit';AUDEL=a;
      try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}
      clearInterval(AUDTM);var pr=a.play();if(pr&&pr.catch)pr.catch(function(){});
      res(true);}
    function bad(){if(done)return;done=true;AUDREC[c.id]='miss';res(false);}
    a.addEventListener('loadedmetadata',ok);
    a.addEventListener('error',bad);
    setTimeout(function(){if(!done){bad();}},2500);
  });
}
function playCard(c){
  if(!c||!c.lessonId||!c.id)return Promise.resolve(false);
  return audIndex().then(function(ix){
    var rec=(ix&&ix.rec)||[];
    if(rec.indexOf(c.id)<0)return playSprite(c);   /* no recording yet: go straight to the sprite, no probe */
    return playRecorded(c).then(function(hit){return hit?true:playSprite(c);});
  }).catch(function(){return false;});
}
function playSprite(c){
  return audIndex().then(function(ix){
    var L=ix[c.lessonId];if(!L)return false;
    var t=L.c[c.id];if(!t)return false;
    try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}
    if(!AUDEL){AUDEL=new Audio();AUDEL.preload='auto';}
    if(AUDEL.getAttribute('data-src')!==L.f){AUDEL.setAttribute('data-src',L.f);AUDEL.src=L.f;}
    var start=t[0]/1000,end=(t[0]+t[1])/1000;
    clearInterval(AUDTM);
    function seek(){try{AUDEL.currentTime=start;}catch(e){}}
    seek();
    AUDTM=setInterval(function(){
      if(AUDEL.paused||AUDEL.ended){clearInterval(AUDTM);return;}
      if(AUDEL.currentTime>=end-0.03){AUDEL.pause();clearInterval(AUDTM);}
    },30);
    var pr=AUDEL.play();
    if(pr&&pr.catch)pr.catch(function(){clearInterval(AUDTM);});
    return true;
  }).catch(function(){return false;});
}
function sayTTS(c){
  try{var t=cardSay(c);if(!t)return;var u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=.8;
    var vs=window.speechSynthesis.getVoices().filter(function(x){return /^ar/i.test(x.lang);});if(vs.length)u.voice=vs[0];
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}catch(e){}
}


/* the spelling circle sukun (U+0652) is not used on this site: everything shown
   uses the mushaf sukun (U+06E1). Quran text keeps its own marks. */
function normMarks(o){
  if(typeof o==='string')return o.replace(/\u0652/g,'\u06E1');
  if(Object.prototype.toString.call(o)==='[object Array]')return o.map(normMarks);
  if(o&&typeof o==='object'){var r={};for(var k in o){if(Object.prototype.hasOwnProperty.call(o,k))r[k]=normMarks(o[k]);}return r;}
  return o;
}
function lessonData(id){
  if(id==='lib-cards'){LCACHE['lib-cards']=libLesson();return Promise.resolve(LCACHE['lib-cards']);}
  if(LCACHE[id])return Promise.resolve(LCACHE[id]);
  var meta=allLessons().filter(function(l){return l.id===id;})[0];if(!meta)return Promise.reject(new Error('no lesson '+id));
  return fetchJSON(meta.file).then(function(d){d=normMarks(d);LCACHE[id]=d;return d;});
}
function stars(n,max){var h='';for(var i=0;i<max;i++)h+=i<n?'★':'<span class="off">★</span>';return '<span class="stars">'+h+'</span>';}
function fmtT(n){n=Math.max(0,Math.round(n));var m=Math.floor(n/60),s=n%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
/* ---------- nav / router ---------- */
function hafsCss(){if(hafsCss.done)return;hafsCss.done=1;var l=document.createElement('link');l.rel='stylesheet';l.href='fonts/fonts/fonts/hafs-font.css';document.head.appendChild(l);}

function renderNav(route){
  var items=[['#/','الرئيسية','Home','home'],['#/lessons','الدروس','Lessons','lessons'],['#/students','الطلاب','Students','students'],['#/backup','الإعدادات','Settings','backup']];
  $nav.innerHTML=items.map(function(i){return '<a href="'+i[0]+'" class="'+(route===i[3]?'on':'')+'"><span lang="ar" dir="rtl">'+i[1]+'</span><span>'+i[2]+'</span></a>';}).join('');
}
function wide(){$app.classList.toggle('wide',$app.clientWidth>=640);}
window.addEventListener('resize',wide);
var cleanup=null;
function route(){
  window.scrollTo(0,0);
  if(cleanup){cleanup();cleanup=null;}
  $app.onclick=null;
  var h=location.hash.replace(/^#/,'')||'/';var q={};var qi=h.indexOf('?');
  if(qi>-1){h.slice(qi+1).split('&').forEach(function(p){var kv=p.split('=');q[kv[0]]=decodeURIComponent(kv[1]||'');});h=h.slice(0,qi);}
  var parts=h.split('/').filter(Boolean),go;
  if(parts[0]==='mushaf'||parts[0]==='lesson')hafsCss();
  if(!parts.length){renderNav('home');go=home;}
  else if(parts[0]==='students'){renderNav('students');go=function(){return students(parts[1]);};}
  else if(parts[0]==='backup'||parts[0]==='settings'){renderNav('backup');go=backup;}
  else if(parts[0]==='lessons'){renderNav('lessons');go=lessonsPage;}
  else if(parts[0]==='mushaf'&&window.DTMushaf){renderNav('mushaf');go=function(){var qq=parts[1]?{page:parts[1],v:q.v}:q;return window.DTMushaf.render(qq);};}
  else if(parts[0]==='board'&&window.DTBoard){renderNav('board');go=function(){return BOARDS_P.then(function(){return window.DTBoard.render(q);});};}
  else if(parts[0]==='library'&&window.DTLibrary){renderNav('library');go=function(){return window.DTLibrary.render();};}
  else if(parts[0]==='review'){renderNav('lessons');go=function(){return review();};}
  else if(parts[0]==='lesson'){renderNav('lessons');go=function(){return player(parts[1],q);};}
  else{renderNav('home');go=home;}
  Promise.resolve().then(go).then(wide).catch(function(e){$app.innerHTML='<div class="panel">'+bi('حصلت مشكلة في التحميل.','Something went wrong loading this page.')+'<p class="muted">'+esc(e.message)+'</p></div>';});
}
/* ---------- home ---------- */
function studentPicker(){
  var st=active();
  return '<div class="panel pick"><div class="grow"><b>'+(st?esc(st.name):'—')+'</b><div class="muted">'+(st?(st.g.pointsBalance+' pts · '+st.g.starsBalance+' ★'):'لا يوجد طالب نشط · No active student')+'</div></div>'+
   (realStudents().length?'<select id="pk" aria-label="student">'+realStudents().map(function(s){return '<option value="'+s.id+'"'+(s.id===S.activeId?' selected':'')+'>'+esc(s.name)+'</option>';}).join('')+'</select>':'')+
   '<a class="btn alt" href="#/students"><span lang="ar" dir="rtl">إدارة الطلاب</span><small>Manage</small></a></div>';
}
function bindPicker(){var p=document.getElementById('pk');if(p)p.onchange=function(){var t=S.students.filter(function(x){return x.id===p.value;})[0];absorbGuest(t);S.activeId=p.value;save();route();};}
function nextLesson(st){var all=allLessons();for(var i=0;i<all.length;i++){if(!st||st.progress.completed.indexOf(all[i].id)<0)return all[i];}return null;}
function hcard(href,ic,ar,en,subAr,subEn,num,unitAr,unitEn){
  return '<a class="hcard" href="'+href+'"><span class="icon">'+ic+'</span><span class="tx"><b lang="ar" dir="rtl">'+ar+'</b><small lang="en" dir="ltr">'+en+'</small><small lang="ar" dir="rtl">'+subAr+'</small></span>'+(num!=null?'<span class="meta"><b>'+num+'</b><span lang="ar" dir="rtl">'+unitAr+'</span> <span>'+unitEn+'</span></span>':'')+'</a>';
}
var MARK='<svg viewBox="0 0 24 24" fill="none" stroke="#fbf7e9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.8 6.9 4.2 4 4.2v14.5c2.9 0 6 .6 8 2.3 2-1.7 5.1-2.3 8-2.3V4.2c-2.9 0-6 .6-8 2.3z"/><path d="M12 6.5V21"/></svg>';
function home(){
  var st=active(),all=allLessons(),done=st?st.progress.completed.length:0,tot=all.length,nx=nextLesson(st);
  var h='<div class="wrap"><section class="hero pattern"><span class="hero-mark">'+MARK+'</span><h1>Digital Tutor</h1><h1 lang="ar" dir="rtl" style="font-family:\'DT Amiri\',serif">المعلم الديجيتال</h1>'+
   '<p>'+bi('مساحة عمل المعلم لتعليم قراءة القرآن والتجويد لغير الناطقين بالعربية.','A teacher workspace for teaching Quran reading and tajweed to non-Arabic speakers.')+'</p>'+
   '<div class="overall"><div class="ov-h"><span lang="ar" dir="rtl">تقدم '+(st?esc(st.name):'الطالب')+'</span><span>'+done+' / '+tot+'</span></div><div class="prog"><i style="width:'+(tot?Math.round(done*100/tot):0)+'%"></i></div></div>'+
   (nx?'<a class="cont" href="#/lesson/'+nx.id+'"><span lang="ar" dir="rtl">'+(done?'كمّل الدرس التالي':'ابدأ أول درس')+': '+esc(nx.labelAr)+'</span><small>'+(done?'Continue':'Start')+': '+esc(nx.labelEn)+'</small></a>':'')+'</section>';
  h+='<h2 class="grp-h"><span class="em">📘</span> '+bi('قسم الدروس','Lessons')+'</h2><p class="grp-sub" lang="ar" dir="rtl">الدروس والتمارين والتحديات</p>';
  INDEX.units.forEach(function(u){h+='<section class="course"><h3 class="course-h" lang="ar" dir="rtl">'+esc(u.titleAr)+'</h3><p class="course-sub" lang="en" dir="ltr">'+esc(u.titleEn)+'</p>'+hcard('#/lessons','<span class="em">📘</span>','الدروس','Lessons','ابدأ من هنا','Start here',u.lessons.length,'درس','lessons')+'</section>';});
  h+='<h2 class="grp-h"><span class="em">🧰</span> '+bi('أدوات المعلم','Teacher tools')+'</h2><p class="grp-sub" lang="ar" dir="rtl">المصحف والسبورة والمكتبة</p>';
  var nb=0;try{nb=(window.DTLibrary&&DTLibrary.count)?DTLibrary.count():0;}catch(e){}
  h+=hcard('#/mushaf','<span class="em">📖</span>','المصحف التفاعلي','Interactive Mushaf','٦٠٤ صفحة بألوان التجويد','604 pages with tajweed colours',604,'صفحة','pages');
  h+=hcard('#/board','<span class="em">🖍️</span>','السبورة التفاعلية','Interactive Whiteboard','ارسم واشرح وصدّر صورة','Draw, explain, export as PNG');
  h+=hcard('#/library','<span class="em">📚</span>','المكتبة','Library','كتبك وملفاتك ومواقعك','Your books, files and sites');
  h+='<h2 class="grp-h"><span class="em">👥</span> '+bi('الطلاب','Students')+'</h2><p class="grp-sub" lang="ar" dir="rtl">الطلاب والنقاط والشهادات</p>'+studentPicker();
  h+='<div class="panel notice">'+bi('حفظ محلي بدون تسجيل: البيانات على هذا الجهاز. استخدم النسخ الاحتياطي لنقلها.','Saved locally, no sign-up: data stays on this device. Use backup to move it.')+'</div></div>';
  $app.innerHTML=h;bindPicker();
}
/* ---------- lessons index ---------- */
function lessonsPage(){
  var st=active(),h='<div class="wrap">'+studentPicker();
  var open=st?st.reviews.filter(function(r){return r.status!=='mastered';}).length:0;
  if(st)h+='<p><a class="btn alt" href="#/review"><span lang="ar" dir="rtl">مراجعة الأخطاء ('+open+')</span><small>Review queue ('+open+')</small></a></p>';
  var nl=(window.DTLibrary&&DTLibrary.cards)?DTLibrary.cards():0;
  if(nl)h+='<p><a class="btn alt" href="#/lesson/lib-cards"><span lang="ar" dir="rtl">كروت المكتبة ('+nl+')</span><small>Library cards ('+nl+')</small></a></p>';
  INDEX.units.forEach(function(u){
    h+='<h2>'+bi(u.titleAr,u.titleEn)+'</h2><div class="lessons">';
    u.lessons.forEach(function(l){var done=st&&st.progress.completed.indexOf(l.id)>-1;
      h+='<a class="lrow" href="#/lesson/'+l.id+'"><span class="n">'+(done?'✓':l.order)+'</span><span class="t"><div class="ar" lang="ar" dir="rtl">'+esc(l.labelAr)+'</div><div class="en" lang="en" dir="ltr">'+esc(l.labelEn)+' · '+l.cardCount+' cards</div></span></a>';});
    h+='</div>';});
  h+='<p class="muted">'+esc(INDEX.book.source)+'</p></div>';
  $app.innerHTML=h;bindPicker();
}
/* ---------- students ---------- */
function students(id){
  if(id){var st=S.students.filter(function(s){return s.id===id;})[0];if(st)return profile(st);}
  var h='<div class="wrap"><h1>'+bi('الطلاب','Students')+'</h1>';
  realStudents().forEach(function(s){
    h+='<div class="srow '+(s.id===S.activeId?'on':'')+'"><a class="grow" href="#/students/'+s.id+'" style="color:inherit;text-decoration:none"><b>'+esc(s.name)+'</b><div class="muted">'+(s.level==='kids'?'أطفال · Kids':'كبار · Adults')+' · '+s.g.pointsBalance+' pts · '+s.g.starsBalance+' ★ · '+s.g.ownedShields.length+' 🛡️</div></a>'+
    (s.id===S.activeId?'<span class="pill">نشط · Active</span>':'<button class="btn alt" data-act="use" data-id="'+s.id+'"><span lang="ar" dir="rtl">اختيار</span><small>Select</small></button>')+
    '<button class="btn alt" data-act="ren" data-id="'+s.id+'"><span lang="ar" dir="rtl">تعديل الاسم</span><small>Rename</small></button><button class="btn alt" data-act="del" data-id="'+s.id+'"><span lang="ar" dir="rtl">حذف</span><small>Delete</small></button></div>';});
  var gst=S.students.filter(function(s){return s.guest;})[0];
  var gnote=(!realStudents().length&&gst)?'<div class="gnote">'+bi('مفيش طالب مسجل لسه: تقدّم الضيف ('+gst.g.pointsBalance+' نقطة و'+gst.g.starsBalance+' نجمة) هيتنقل تلقائيًا لأول طالب تضيفه.','No student yet: the guest progress ('+gst.g.pointsBalance+' points, '+gst.g.starsBalance+' stars) moves to the first student you add.')+'</div>':'';
  h+='<div class="panel"><h2>'+bi('طالب جديد','New student')+'</h2>'+gnote+'<label for="nm">الاسم · Name</label><input type="text" id="nm" autocomplete="off"><label for="lv">المستوى · Level</label><select id="lv"><option value="kids">أطفال · Kids</option><option value="adults">كبار · Adults</option></select><p>'+btn('إضافة','Add','data-act="add"')+'</p></div></div>';
  $app.innerHTML=h;
  $app.onclick=function(e){var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,id=b.dataset.id;
    if(a==='add'){var n=document.getElementById('nm').value.trim();if(!n){document.getElementById('nm').focus();return;}
      var s=normStudent({id:uid('st'),name:n,level:document.getElementById('lv').value,createdAt:new Date().toISOString()});S.students.push(s);absorbGuest(s);if(!S.activeId)S.activeId=s.id;save();students();}
    if(a==='use'){var tu=S.students.filter(function(x){return x.id===id;})[0];absorbGuest(tu);S.activeId=id;save();students();}
    if(a==='ren'){var row=b.closest('.srow'),sx=S.students.filter(function(x){return x.id===id;})[0];if(!sx)return;
      row.innerHTML='<input type="text" class="grow" id="rn" value="'+esc(sx.name)+'" aria-label="name" autocomplete="off"><button class="btn" data-act="rsave" data-id="'+id+'"><span lang="ar" dir="rtl">حفظ</span><small>Save</small></button><button class="btn alt" data-act="rcancel"><span lang="ar" dir="rtl">إلغاء</span><small>Cancel</small></button>';document.getElementById('rn').focus();}
    if(a==='rsave'){var nv=document.getElementById('rn').value.trim();if(!nv){document.getElementById('rn').focus();return;}var sy=S.students.filter(function(x){return x.id===id;})[0];if(sy){sy.name=nv;save();}students();}
    if(a==='rcancel'){students();}
    if(a==='del'){if(!confirm('حذف الطالب وكل تقدمه؟\nDelete this student and all their progress?'))return;
      S.students=S.students.filter(function(s){return s.id!==id;});S.sessions=S.sessions.filter(function(x){return x.studentId!==id;});
      if(S.activeId===id)S.activeId=S.students[0]?S.students[0].id:null;save();students();}};
}
function certs(st){return st.g.certificates;}
function profile(st){
  var g=st.g,h='<div class="wrap"><p><a href="#/students" class="muted">← الطلاب · Students</a></p><h1>'+esc(st.name)+'</h1><div class="panel pick"><input type="text" class="grow" id="rn" value="'+esc(st.name)+'" aria-label="name" autocomplete="off"><button class="btn alt" data-rn="1"><span lang="ar" dir="rtl">تعديل الاسم</span><small>Rename</small></button></div>';
  h+='<div class="stats"><div class="stat"><b>'+g.pointsBalance+'</b><small>النقاط · Points</small></div><div class="stat"><b>'+g.starsBalance+'</b><small>النجوم · Stars</small></div><div class="stat"><b>'+g.bestStreak+'</b><small>أفضل تتابع · Best streak</small></div><div class="stat"><b>'+g.totalCorrectAnswers+'</b><small>إجابات صحيحة · Correct</small></div></div>';
  h+='<h2>'+bi('الدروع','Shields')+'</h2><p class="muted">كل درع يُشترى بالنجوم، وشهادة مع كل ٣ دروع. · Shields cost stars; a certificate comes with every 3 shields.</p><div class="shields">';
  SHIELDS.forEach(function(sh){var own=g.ownedShields.some(function(o){return o.shieldId===sh.id;});
    h+='<div class="shield '+sh.tier+(own?' own':'')+'"><span class="ic">'+sh.emoji+'</span><b lang="ar" dir="rtl">'+sh.ar+'</b><small lang="en" dir="ltr">'+sh.en+'</small><span class="muted">'+TIER[sh.tier][0]+' · '+TIER[sh.tier][1]+'</span>'+
    (own?'<span class="pill">مملوك · Owned</span>':'<button class="btn alt" data-buy="'+sh.id+'" '+(g.starsBalance<sh.cost?'disabled':'')+'><span lang="ar" dir="rtl">شراء ('+sh.cost+' ★)</span><small>Buy ('+sh.cost+' ★)</small></button>')+'</div>';});
  h+='</div><h2>'+bi('الشهادات','Certificates')+'</h2>';
  if(!certs(st).length)h+='<p class="muted">لا شهادات بعد · No certificates yet.</p>';
  certs(st).forEach(function(c){h+='<div class="panel">🎓 <b lang="ar" dir="rtl">'+esc(c.titleAr)+'</b> · <span lang="en">'+esc(c.titleEn)+'</span><div class="muted">'+new Date(c.issuedAt).toLocaleDateString()+'</div></div>';});
  var open=st.reviews.filter(function(r){return r.status!=='mastered';});
  h+='<h2>'+bi('كروت المراجعة','Review cards')+' ('+open.length+')</h2>';
  if(!open.length)h+='<p class="muted">لا شيء للمراجعة · Nothing to review.</p>';
  open.slice(0,40).forEach(function(r){h+='<div class="srow"><span class="script" style="font-size:28px" lang="ar" dir="rtl">'+esc(r.cardText)+'</span><span class="grow muted">'+r.reason+' · ×'+r.mistakeCount+'</span></div>';});
  h+='<h2>'+bi('السجل','Activity log')+'</h2>';
  if(!g.log.length)h+='<p class="muted">لا نشاط بعد · No activity yet.</p>';
  g.log.slice(0,30).forEach(function(l){h+='<div class="srow"><span class="grow">'+esc(l.label||l.reason)+'</span><b class="'+(l.pts<0?'neg':'pos')+'">'+(l.pts>0?'+':'')+l.pts+'</b>'+(l.stars?'<span class="stars">+'+l.stars+'★</span>':'')+'</div>';});
  h+='</div>';
  $app.innerHTML=h;
  $app.onclick=function(e){var rb=e.target.closest('[data-rn]');if(rb){var nv=document.getElementById('rn').value.trim();if(!nv){document.getElementById('rn').focus();return;}st.name=nv;save();profile(st);return;}var b=e.target.closest('[data-buy]');if(!b)return;var sh=SHIELDS.filter(function(x){return x.id===b.dataset.buy;})[0];
    if(g.starsBalance<sh.cost||g.ownedShields.some(function(o){return o.shieldId===sh.id;}))return;
    g.starsBalance-=sh.cost;g.ownedShields.push({shieldId:sh.id,unlockedAt:new Date().toISOString(),costStars:sh.cost});g.featuredShieldId=sh.id;
    var want=Math.floor(g.ownedShields.length/3);while(g.certificates.length<want){var n=g.certificates.length+1;g.certificates.push({id:uid('cert'),number:n,titleAr:'شهادة تقدير وإنجاز #'+n,titleEn:'Certificate of Appreciation #'+n,milestoneShields:n*3,issuedAt:new Date().toISOString()});}
    addLog(st,{pts:0,stars:-sh.cost,reason:'shield',label:'شراء '+sh.ar});save();profile(st);};
}
/* ---------- player ---------- */
function player(lessonId,q){
  var st=activeOrGuest();
  return lessonData(lessonId).then(function(d){
    if(!d.cards||!d.cards.length){
      $app.innerHTML='<div class="panel">'+bi('مفيش كروت تتدرّس هنا.','There are no cards to teach here yet.')+
        '<p class="muted">'+bi('أضف بطاقة من المكتبة واكتب النص العربي، وهتلاقيها هنا جاهزة للتدريس.','Add a card in the Library with Arabic text and it appears here ready to teach.')+'</p>'+
        '<p><a class="btn" href="#/library"><span lang="ar" dir="rtl">المكتبة</span><small>Library</small></a></p></div>';
      return;
    }
    var start=q.i!==undefined?parseInt(q.i,10):0;
    run(d,d.cards,isNaN(start)?0:start,st,'lesson');
  });
}
function review(){
  var st=activeOrGuest();
  var items=st.reviews.filter(function(r){return r.status!=='mastered';});
  if(!items.length){$app.innerHTML='<div class="panel done">'+bi('لا توجد كروت مفتوحة للمراجعة 🎉','No open review cards right now 🎉')+'<p><a class="btn" href="#/lessons"><span lang="ar" dir="rtl">الدروس</span><small>Lessons</small></a></p></div>';return;}
  var ids={};items.forEach(function(r){ids[r.lessonId]=1;});
  return Promise.all(Object.keys(ids).map(lessonData)).then(function(){
    var cards=[];items.forEach(function(r){var c=LCACHE[r.lessonId].cards.filter(function(x){return x.id===r.cardId;})[0];if(c)cards.push(c);});
    run({lesson:{id:'review',labelAr:'مراجعة الأخطاء',labelEn:'Review queue'},cards:cards},cards,0,st,'review');
  });
}
function pickChallenges(n){
  var s=n>=6?1:0,idx=[];for(var i=s;i<n;i++)idx.push(i);idx=shuffle(idx);
  var t=idx.slice(0,Math.min(3,idx.length)),rest=idx.slice(t.length),th=rest.slice(0,Math.min(2,rest.length)),rem=rest.slice(th.length);
  return {timer:t,thief:th,cat:rem.length?rem[0]:null};
}
function cardLen(c){return cardGlyph(c).length;}
function cardFont(len){var f=len>=220?23:len>=130?28:len>=75?36:len>=48?44:len>=30?52:len>=18?66:len>=11?82:108;return Math.round(f*(S.prefs.font||1));}
function run(d,cards,pos,st,mode){
  if(pos<0||pos>=cards.length)pos=0;
  var g=st.g,n=cards.length,ch=mode==='lesson'?pickChallenges(n):{timer:[],thief:[],cat:null};
  var sess={id:uid('se'),studentId:st.id,lessonId:d.lesson.id,startedAt:new Date().toISOString(),seconds:0,points:0,stars:0};
  var bonusTot=0,streak=0,mistakes={},locked=false,finished=false,done={},raf=0,advT=0,timerA=null,flash='',toast='',toastT=0,t0=Date.now(),sessSaved=false;
  var chal=null; // {kind,start,dur,status}
  var verified={},answered={},checkOpts=null,reveal=null;
  function plain(c){return cardGlyph(c);}
  function needCheck(){var c=cards[pos];return !!(c.check&&c.check.answer&&!verified[pos]&&mode==='lesson');}
  function showCheck(){var c=cards[pos];cancelAnimationFrame(raf);chal=null;
    var d=shuffle((c.check.distractors||[]).filter(function(x){return x&&x!==c.check.answer;}));
    checkOpts=shuffle([c.check.answer].concat(d.slice(0,2)));draw();}
  function recordMistake(c){
    streak=0;mistakes[c.id]=1;
    var rr=rev(c);if(rr){rr.mistakeCount++;rr.status='open';if(rr.reason==='flagged')rr.reason='both';}else st.reviews.unshift({id:uid('rv'),cardId:c.id,lessonId:c.lessonId,cardText:plain(c),reason:'mistake',mistakeCount:1,status:'open',createdAt:new Date().toISOString()});
    S.attempts.push({sessionId:sess.id,cardId:c.id,result:'wrong',ts:new Date().toISOString()});
    persist();
  }
  function revealAnswer(c,chosen){
    locked=true;answered[pos]=1;cancelAnimationFrame(raf);chal=null;
    var ans=(c.check&&c.check.answer)?c.check.answer:null;
    if(ans&&!checkOpts){var dd=shuffle((c.check.distractors||[]).filter(function(x){return x&&x!==ans;}));checkOpts=shuffle([ans].concat(dd.slice(0,2)));}
    reveal={answer:ans,chosen:chosen||null};
    flash='wrong';draw();
  }
  function pick(v){var c=cards[pos];if(locked||reveal)return;
    if(v===c.check.answer){verified[pos]=1;checkOpts=null;right();}
    else{recordMistake(c);SND.bad();revealAnswer(c,v);}
  }
  function hear(){var c=cards[pos];if(!c)return;playCard(c).then(function(ok){if(!ok)sayTTS(c);});}
  function rev(c){return st.reviews.filter(function(r){return r.cardId===c.id;})[0];}
  function stop(){cancelAnimationFrame(raf);clearTimeout(advT);clearTimeout(toastT);chal=null;}
  function persist(){sess.seconds=Math.round((Date.now()-t0)/1000);if(!sessSaved&&(sess.points||sess.stars)){S.sessions.push(sess);sessSaved=true;}save();}
  function say(t){toast=t;draw();clearTimeout(toastT);toastT=setTimeout(function(){toast='';var e=document.getElementById('toast');if(e)e.innerHTML='';},2600);}
  function startChal(){
    cancelAnimationFrame(raf);chal=null;
    if(mode!=='lesson'||done[pos]||pos===0)return;
    var c=cards[pos],long=cardLen(c)>=14;
    if(ch.timer.indexOf(pos)>-1)chal={kind:'timer',dur:long?11000:8000};
    else if(ch.thief.indexOf(pos)>-1)chal={kind:'thief',dur:long?12000:9000};
    else if(ch.cat===pos)chal={kind:'cat',dur:long?12000:9500};
    if(chal&&chal.kind==='timer'&&st.level==='kids')chal=null;
    if(!chal)return;chal.start=performance.now();chal.status='running';chal.lastSec=-1;
    (function loop(now){
      if(!chal||chal.status!=='running')return;
      var el=now-chal.start,pct=Math.min(100,el/chal.dur*100);chal.pct=pct;
      if(chal.kind==='timer'){var left=Math.max(0,chal.dur-el),sec=Math.ceil(left/1000);if(sec>0&&sec!==chal.lastSec){chal.lastSec=sec;if(sec<=3)SND.tick();}
        if(left<=0){chal.status='expired';done[pos]=1;updChal();return;}}
      else if(pct>=100){chal.status='escaped';done[pos]=1;applyReward(st,-2,0,chal.kind==='thief'?'thief_escaped':'cat_mouse_escaped',(chal.kind==='thief'?'هرب اللص':'هرب الفأر')+' (-2)');SND.lose();persist();updChal();say(chal.kind==='thief'?'🏃‍♂️💨 هرب اللص وسرق نقطتين (-2)! · The thief escaped (-2)!':'🐭💨 هرب الفأر بالجبن (-2)! · The mouse escaped with the cheese (-2)!');return;}
      updChal();raf=requestAnimationFrame(loop);
    })(performance.now());
  }
  function updChal(){
    var e=document.getElementById('chal');if(!e)return;e.innerHTML=window.ico(chalHTML());
  }
  function chalHTML(){
    if(!chal)return '';
    var k=chal.kind,s=chal.status,pct=chal.pct||0;
    if(k==='timer'){var left=Math.max(0,chal.dur*(1-pct/100)/1000),r=1-pct/100;
      var cls=r<=.3?'urgent':r<=.6?'warn':'calm';
      return '<div class="chal timer '+cls+' '+s+'"><div class="ct"><span>⏱️ '+(s==='expired'?'خلص الوقت — كمّل عادي · Out of time, keep going':'تحدي التايمر · Timer challenge')+'</span><b>'+left.toFixed(1)+'s</b></div><div class="bar"><i style="width:'+Math.round(r*100)+'%"></i></div></div>';}
    var thief=k==='thief',title,em;
    if(s==='running')title=thief?'🚨 تحدي اللص والشرطي! أجب صح بسرعة قبل أن يصل اللص للباب! · Thief challenge! Answer before the thief reaches the door!':'🐱🐭 تحدي القط والفأر! أجب صح بسرعة قبل أن يهرب الفأر بقطعة الجبن! · Cat and mouse! Answer before the mouse escapes with the cheese!';
    else if(s==='won')title=thief?'👮‍♂️ بطل! أمسك الشرطي باللص! (+15) · Caught! (+15)':'🐱 بطل! فاجأت القطة الفأر فأسقط الجبن! (+15) · Saved the cheese! (+15)';
    else title=thief?'🏃‍♂️💨 هرب اللص (-2) · The thief escaped (-2)':'🐭💨 هرب الفأر بالجبن (-2) · The mouse escaped (-2)';
    var runner=thief?'🏃‍♂️':'🐭',chaser=thief?'👮‍♂️':'🐱',goal=thief?'🚪':'🧀';
    var pos2=s==='won'?Math.max(10,pct):s==='escaped'?100:pct;
    var tp=title.split(' · ');title='<div class="bi"><span class="ar" lang="ar" dir="rtl">'+esc(tp[0])+'</span><span class="en" lang="en" dir="ltr">'+esc(tp[1]||'')+'</span></div>';
    return '<div class="chal '+k+' '+s+'"><div class="ct">'+title+'</div><div class="track" dir="ltr"><span class="goal">'+goal+'</span><span class="runner" style="left:'+Math.min(92,pos2)+'%">'+runner+'</span><span class="chaser" style="left:'+Math.max(0,(s==='won'?pos2+8:Math.min(pos2,100)-14))+'%">'+chaser+'</span></div></div>';
  }
  function toastHTML(){if(!toast)return '';return toast.split('\n').map(function(l){var i=l.indexOf(' · ');return i<0?'<div class="tl">'+esc(l)+'</div>':'<div class="bi tl"><span class="ar" lang="ar" dir="rtl">'+esc(l.slice(0,i))+'</span><span class="en" lang="en" dir="ltr">'+esc(l.slice(i+3))+'</span></div>';}).join('');}

/* ---------- card glyph: centre by ink, shrink until it fits ---------- */
function inkMetrics(span){
  var cs=getComputedStyle(span),t=span.textContent||'';
  var fs=parseFloat(cs.fontSize)||40;
  var cv=document.createElement('canvas').getContext('2d');
  cv.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
  var m=cv.measureText(t);
  var fbA=m.fontBoundingBoxAscent||fs*0.8,fbD=m.fontBoundingBoxDescent||fs*0.25;
  var pad=Math.ceil(fs*1.2),w=Math.max(8,Math.ceil(m.width)+pad*2),h=pad*2+Math.ceil(fs*2.2);
  var c2=document.createElement('canvas');c2.width=w;c2.height=h;
  var g=c2.getContext('2d');g.font=cv.font;g.textBaseline='alphabetic';g.fillStyle='#000';
  try{g.direction='rtl';}catch(e){}
  var base=pad+Math.ceil(fs);
  g.fillText(t,pad,base);
  var d=g.getImageData(0,0,w,h).data,top=-1,bot=-1,y,x;
  for(y=0;y<h;y++){for(x=0;x<w;x++){if(d[(y*w+x)*4+3]>8){if(top<0)top=y;bot=y;break;}}}
  if(top<0)return {asc:fbA,desc:fbD,fbA:fbA,fbD:fbD};
  return {asc:base-top,desc:bot-base,fbA:fbA,fbD:fbD};
}
function fitGlyph(){
  var stage=document.querySelector('.player>.cardbox .stage')||document.querySelector('.stage');
  var span=stage&&stage.querySelector('.big');
  if(!stage||!span||!span.textContent.trim())return;
  span.style.transform='';
  var i=0;
  while(i++<8){
    var im=inkMetrics(span),room=stage.clientHeight-10;
    if(im.asc+im.desc<=room)break;
    var fs=parseFloat(getComputedStyle(span).fontSize)||40;
    if(fs<=18)break;
    span.style.fontSize=Math.max(16,Math.floor(fs*room/(im.asc+im.desc)))+'px';
  }
  var m2=inkMetrics(span),cs=getComputedStyle(span);
  var lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.2;
  var r=span.getBoundingClientRect(),sr=stage.getBoundingClientRect();
  var baseY=r.top+(lh-m2.fbA-m2.fbD)/2+m2.fbA;
  var inkTop=baseY-m2.asc,inkBot=baseY+m2.desc;
  var dy=Math.round((sr.top+sr.bottom)/2-(inkTop+inkBot)/2);
  if(Math.abs(dy)>0.5)span.style.transform='translateY('+dy+'px)';
}
function queueFit(){
  requestAnimationFrame(fitGlyph);
  setTimeout(fitGlyph,140);
  try{if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitGlyph);}catch(e){}
}
  function draw(){
    if(finished)return;
    var c=cards[pos],len=cardLen(c),pctP=Math.round((pos+1)/n*100),flagged=!!(rev(c)&&(rev(c).reason==='flagged'||rev(c).reason==='both'));
    var h='<div class="wrap player"><div class="hd"><a href="#/lessons" class="muted backlink"><span class="arw">←</span><span lang="ar" dir="rtl">الدروس</span><span class="en" lang="en"> · Lessons</span></a><span class="chips"><span class="pill">'+esc(st.name)+'</span><span class="pill">'+g.pointsBalance+' pts</span><span class="pill">'+streak+'/'+S.prefs.q+' 🔥</span><span class="pill">'+g.starsBalance+' ★</span></span></div>';
    h+='<div class="prog"><i style="width:'+pctP+'%"></i></div><div class="hd"><span class="cnt"><span class="txt" lang="ar" dir="rtl">كارت '+(pos+1)+' من '+n+'</span><span class="en" lang="en"> · Card '+(pos+1)+' of '+n+'</span><span class="num">'+(pos+1)+'/'+n+'</span></span><span class="chips"><button class="mini" data-a="fm" aria-label="smaller">A−</button><button class="mini" data-a="fp" aria-label="larger">A+</button><button class="mini" data-a="snd" aria-label="sound">'+(S.prefs.sound?'🔊':'🔇')+'</button><select id="qsel" aria-label="streak">'+[2,3,5,10].map(function(v){return '<option value="'+v+'"'+(v===S.prefs.q?' selected':'')+'>⭐ كل '+v+'</option>';}).join('')+'</select></span></div>';
    h+='<div id="chal">'+chalHTML()+'</div>';
    var gl=cardGlyph(c),hafs=(c.face==='hafs'||c.type==='quran'||c.type==='sign');
    var frag=(c.type==='sign')?signFragment((c.check&&c.check.answer)||'',false):'';
    var gs=(c.type==='sign')?'min(34px,8vw)':(len<=2?'min(56vw,340px)':(len<=6?'min(32vw,200px)':(len<=14?'min(21vw,130px)':'min('+Math.round(cardFont(len)*1.4)+'px,16vw)')));
    h+='<div class="cardbox '+(flash||'')+'"><div class="hd"><b>'+bi(d.lesson.labelAr,d.lesson.labelEn)+'</b></div><div class="stage" style="min-height:'+((c.type==='sign')?'min(34vw,190px)':'min(70vw,400px)')+'"><span class="big script'+(hafs?' qface':'')+(len>14?' word':'')+(c.type==='sign'?' signcard':'')+'" style="font-size:'+gs+'" dir="rtl" lang="ar">'+((c.type==='sign'&&frag)?frag:esc(gl))+'</span></div>';
    h+=cardMeta(c);
    if(checkOpts&&c.check){var ck=c.check.kind||'custom',pr=CPROMPT[ck]||CPROMPT.custom;
      h+='<div class="cprompt bi"><span class="ar" lang="ar" dir="rtl">'+esc(pr[0])+'</span><span class="en" lang="en" dir="ltr">'+esc(pr[1])+'</span></div>';
      h+='<div class="row checkrow">'+checkOpts.map(function(v){var k=reveal?(v===reveal.answer?'right':(v===reveal.chosen?'bad':'')):'';return optBtn(v,c,k);}).join('')+'</div>';
    }
    if(reveal){var RA=reveal.answer?optLabel(reveal.answer):null,RN=RA?(RA.ar||RA.en||''):(c.nameAr||cardGlyph(c)),RE=RA?(RA.en||RA.ar||''):(c.translit||''),RS=String(c.say||c.translit||'').trim();
      h+='<div class="reveal"><div class="bi"><span class="ar" lang="ar" dir="rtl">الإجابة الصحيحة: '+esc(RN)+(RS?' ('+esc(RS)+')':'')+'</span><span class="en" lang="en" dir="ltr">Correct answer: '+esc(RE||RN)+(RS?' ('+esc(RS)+')':'')+'</span></div></div>';
    }
    h+='<div id="toast" class="toast" role="status">'+toastHTML()+'</div>';
    h+='<div class="row">'+btn('إجابة صحيحة','Correct','data-a="right"'+(reveal?' disabled':''),'good')+btn('أخطأ','Wrong','data-a="wrong"'+(reveal?' disabled':''),'bad')+'</div><div class="row" style="margin-top:8px">'+btn(flagged?'🚩 تم التعليم':'🚩 تعليم للمراجعة',flagged?'Flagged, tap to remove':'Flag for review','data-a="flag"','alt')+'</div></div>';
    h+='<div class="row navrow">'+btn('السابق','Previous','data-a="prev"','alt')+btn('التالي','Next','data-a="next"','alt')+'</div></div>';
    $app.innerHTML=h;queueFit();
    if(pos===0)document.querySelector('[data-a="prev"]').disabled=true;
    document.getElementById('qsel').onchange=function(){S.prefs.q=parseInt(this.value,10);save();draw();};
    wide();
  }
  function go(p){clearTimeout(advT);cancelAnimationFrame(raf);chal=null;checkOpts=null;reveal=null;locked=false;flash='';pos=Math.max(0,Math.min(n-1,p));draw();startChal();}
  function right(){
    if(locked||finished||answered[pos])return;answered[pos]=1;locked=true;var c=cards[pos];
    streak++;var last=pos===n-1,qHit=streak%S.prefs.q===0,pts=10,stars=qHit?1:0,won=false,msgs=[];
    var newComplete=mode==='lesson'&&last&&st.progress.completed.indexOf(d.lesson.id)<0;
    /* a lesson that is already finished awards its points once; replaying keeps the feedback only */
    var replay=mode==='lesson'&&d.lesson&&st.progress.completed.indexOf(d.lesson.id)>-1;
    if(chal&&chal.kind==='timer'&&chal.status==='running'){var r=1-chal.pct/100,b=r>=.6?15:r>=.3?10:5,bs=r>=.6?1:0;pts+=b;stars+=bs;done[pos]=1;chal.status='won';SND.win();won=true;msgs.push('⏱️ ممتاز! نجحت في تحدي التايمر (+'+b+(bs?' +1 ★':'')+')! · Timer challenge won!');if(!replay)applyReward(st,b,bs,'timer_bonus','فوز في تحدي التايمر');pts-=b;stars-=bs;if(!replay)bonusTot+=b;}
    else if(chal&&chal.status==='running'){done[pos]=1;chal.status='won';won=true;pts+=15;SND.win();msgs.push(chal.kind==='thief'?'👮‍♂️ بطل! قبض الشرطي على اللص! (+15) · Caught the thief! (+15)':'🐱 بطل! فاجأت القطة الفأر فأسقط الجبن! (+15) · Saved the cheese! (+15)');if(!replay)applyReward(st,15,0,chal.kind==='thief'?'thief_caught':'cat_mouse_saved',chal.kind==='thief'?'القبض على اللص':'إنقاذ الجبن');pts-=15;if(!replay)bonusTot+=15;}
    cancelAnimationFrame(raf);
    if(chal&&won){updChal();}
    if(!replay)applyReward(st,pts,stars-(newComplete?0:0),'correct_card','إجابة صحيحة ('+plain(c)+')');
    g.totalCorrectAnswers++;g.bestStreak=Math.max(g.bestStreak,streak);if(!replay)sess.points+=pts+bonusTot;
    var rr=rev(c);if(mode==='review'&&rr)rr.status='mastered';
    S.attempts.push({sessionId:sess.id,cardId:c.id,result:'correct',ts:new Date().toISOString()});
    SND.ok();
    if(last&&mode==='lesson'){finishLesson(newComplete);return;}
    if(last&&mode==='review'){finishLesson(false);return;}
    if(qHit)msgs.push(['ممتاز يا بطل! استمر هكذا! 🌟','أحسنت! قراءة رائعة جدًا! 🎉','ما شاء الله! أداء مذهل! 🚀','رائع! إتقان وتميز حقيقي! 🏆'][(Math.floor(streak/S.prefs.q)-1)%4]+' · '+streak+' in a row, +1 ★');
    flash='right';persist();
    if(msgs.length)say(msgs.join('\n'));else draw();
    advT=setTimeout(function(){go(pos+1);},won?1550:120);
  }
  function wrong(){
    if(locked||finished)return;var c=cards[pos];
    recordMistake(c);SND.bad();
    say('تم تسجيل الكارت «'+plain(c)+'» في قائمة مراجعة '+st.name+' · Saved to '+st.name+"'s review queue");
    revealAnswer(c,null);
  }
  function flag(){var c=cards[pos],rr=rev(c);
    if(rr&&(rr.reason==='flagged'||rr.reason==='both')){if(rr.reason==='both')rr.reason='mistake';else st.reviews=st.reviews.filter(function(x){return x!==rr;});say('تمت إزالة علامة المراجعة · Review flag removed');}
    else if(rr){rr.reason='both';rr.status='open';say('🚩 تم التعليم للمراجعة · Flagged');}
    else{st.reviews.unshift({id:uid('rv'),cardId:c.id,lessonId:c.lessonId,cardText:plain(c),reason:'flagged',mistakeCount:0,status:'open',createdAt:new Date().toISOString()});say('🚩 تم تعليم الكارت «'+plain(c)+'» للمراجعة · Flagged');}
    save();draw();}
  function finishLesson(newComplete){
    finished=true;stop();var secs=Math.max(1,Math.round((Date.now()-t0)/1000)),bonusP=0,bonusS=0,mis=Object.keys(mistakes).length,compl=0;
    if(mode==='lesson'){
      var prev=st.progress.timings.filter(function(x){return x.lessonId===d.lesson.id;})[0];
      var acc=Math.max(0,1-mis/Math.max(n,1));
      if(prev){var ps=prev.elapsedSeconds/Math.max(prev.cardsCount,1),cs=secs/Math.max(n,1),imp=(ps-cs)/Math.max(ps,.01);if(imp>=.05&&acc>=.8){bonusP=imp>=.2?20:10;bonusS=mis===0?1:0;}}
      var wasDone=st.progress.completed.indexOf(d.lesson.id)>-1;
      if(newComplete){compl=2;st.progress.completed.push(d.lesson.id);}
      if(wasDone){bonusP=0;bonusS=0;}
      if(bonusP||bonusS)applyReward(st,bonusP,bonusS,'speed_bonus','مكافأة تحسّن السرعة');
      if(compl)applyReward(st,0,compl,'lesson_complete','إتمام الدرس: '+d.lesson.labelAr);
      st.progress.timings=st.progress.timings.filter(function(x){return x.lessonId!==d.lesson.id;});st.progress.timings.unshift({lessonId:d.lesson.id,elapsedSeconds:secs,cardsCount:n,mistakesCount:mis,speedBonusPoints:bonusP,completedAt:new Date().toISOString()});
      sess.stars=compl+bonusS;
    }
    sess.points+=bonusP;persist();
    var next=null;if(mode==='lesson'){var L=allLessons(),i=L.map(function(l){return l.id;}).indexOf(d.lesson.id);next=L[i+1]||null;}
    $app.innerHTML='<div class="wrap"><div class="cardbox done"><h1>'+bi(mode==='review'?'أتممت جلسة المراجعة بنجاح! 🏆':'أحسنت! أتممت الدرس 🎉',mode==='review'?'Review session finished! 🏆':'Well done! Lesson finished 🎉')+'</h1>'+
'use strict';
var KEY='digital-tutor:v2';
var $app=document.getElementById('app'),$nav=document.getElementById('nav');
var INDEX=null,SIGNCTX={},LCACHE={};
(function(){var d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');Object.defineProperty($app,'innerHTML',{configurable:true,get:function(){return d.get.call(this);},set:function(v){d.set.call(this,window.ico(v));}});})();
var SHIELDS=[
['bronze_spark','bronze',8,'درع البداية المشرقة','Bright Start Shield','🌟'],['bronze_reader','bronze',10,'درع القارئ النشيط','Active Reader Shield','📖'],['bronze_letter','bronze',12,'درع الحرف المضيء','Shining Letter Shield','🔤'],
['silver_eloquence','silver',20,'درع النطق الفصيح','Eloquent Voice Shield','🗣️'],['silver_perseverance','silver',25,'درع المثابرة الفضي','Silver Perseverance Shield','💪'],['silver_harakat','silver',30,'درع بطل التشكيل','Harakat Champion Shield','✨'],
['gold_excellence','gold',45,'درع التميز الذهبي','Golden Excellence Shield','🏅'],['gold_knight','gold',55,'درع فارس القراءة','Knight of Reading Shield','🛡️'],['gold_mastery','gold',60,'درع الإتقان الذهبي','Golden Mastery Shield','🎯'],
['diamond_crystal','diamond',85,'الدرع الألماسي اللامع','Radiant Diamond Shield','💎'],['diamond_crown','diamond',100,'درع التاج الملكي','Royal Crown Shield','👑'],['diamond_legend','diamond',120,'درع النور الأسطوري','Legendary Light Shield','🌌']
].map(function(a){return {id:a[0],tier:a[1],cost:a[2],ar:a[3],en:a[4],emoji:a[5]};});
var TIER={bronze:['برونزي','Bronze'],silver:['فضي','Silver'],gold:['ذهبي','Gold'],diamond:['ألماسي','Diamond']};
function uid(p){return p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bi(ar,en,cls){return '<div class="bi '+(cls||'')+'"><span class="ar" lang="ar" dir="rtl">'+esc(ar)+'</span><span class="en" lang="en" dir="ltr">'+esc(en)+'</span></div>';}
function btn(ar,en,attrs,cls){return '<button class="btn '+(cls||'')+'" '+(attrs||'')+'><span lang="ar" dir="rtl">'+ar+'</span><small lang="en" dir="ltr">'+en+'</small></button>';}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* ---------- state ---------- */
function blank(){return {v:2,activeId:null,students:[],sessions:[],attempts:[],prefs:{q:3,sound:true,font:1},extra:{}};}
function G0(){return {starsBalance:0,totalStarsEarned:0,pointsBalance:0,totalCorrectAnswers:0,bestStreak:0,ownedShields:[],featuredShieldId:null,certificates:[],log:[]};}
function normStudent(s){s.g=Object.assign(G0(),s.g||{});s.reviews=s.reviews||[];s.marks=s.marks||[];s.progress=s.progress||{completed:[],timings:[],last:null};return s;}
function load(){var raw=null;try{raw=localStorage.getItem(KEY);var s=JSON.parse(raw);if(s&&s.v===2){s=Object.assign(blank(),s);s.students.forEach(normStudent);return s;}}catch(e){try{if(raw)localStorage.setItem(KEY+':corrupt',raw.slice(0,200000));}catch(e2){}console.warn('state unreadable, starting fresh (backup kept)');}return blank();}
var S=load();
/* thumbnails are the heavy part of saved state; drop the oldest ones before giving up on a full quota */
function trimHeavy(){
  var freed=0;
  (S.students||[]).forEach(function(st){
    if(st.boards&&st.boards.length){st.boards.forEach(function(bd,i){if(i>=8&&bd.thumb){freed+=bd.thumb.length;bd.thumb='';}});}
  });
  if(!freed)(S.students||[]).forEach(function(st){(st.boards||[]).forEach(function(bd){if(bd.thumb){freed+=bd.thumb.length;bd.thumb='';}});});
  return freed>0;
}
/* ---------- whiteboard pages live in IndexedDB: too heavy for the localStorage blob ---------- */
var IDBDB=null,IDBOK=false,BOARDS_READY=false;
function idbOpen(){
  if(IDBDB)return IDBDB;
  IDBDB=new Promise(function(res,rej){
    try{
      if(!window.indexedDB){rej(new Error('no indexedDB'));return;}
      var r=indexedDB.open('dtutor',1);
      r.onupgradeneeded=function(){try{r.result.createObjectStore('kv');}catch(e){}};
      r.onsuccess=function(){IDBOK=true;res(r.result);};
      r.onerror=function(){rej(r.error);};
      r.onblocked=function(){rej(new Error('blocked'));};
    }catch(e){rej(e);}
  });
  return IDBDB;
}
function idbPut(k,v){return idbOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=function(){res(true);};tx.onerror=function(){rej(tx.error);};tx.onabort=function(){rej(tx.error);};});});}
function idbGet(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('kv','readonly');var q=tx.objectStore('kv').get(k);q.onsuccess=function(){res(q.result);};q.onerror=function(){rej(q.error);};});});}
function boardsSave(){
  if(!BOARDS_READY||!IDBOK||!S.extra)return;
  idbPut('boards',{boards:S.extra.boards||[],boardId:S.extra.boardId||null}).catch(function(){});
}
var BOARDS_P=idbGet('boards').then(function(v){
  if(v&&v.boards&&v.boards.length){
    S.extra.boards=v.boards;
    if(v.boardId)S.extra.boardId=v.boardId;
    BOARDS_READY=true;
  }else{
    BOARDS_READY=true;
    boardsSave(); /* first run after the move: carry over whatever the blob held */
  }
}).catch(function(){BOARDS_READY=true;});
function stateText(){
  var keep=null,strip=(IDBOK&&BOARDS_READY&&S.extra);
  if(strip){keep=S.extra.boards;S.extra.boards=[];}
  var txt=null;
  try{txt=JSON.stringify(S);}catch(e){console.warn('state not serialisable',e);}
  if(strip)S.extra.boards=keep;
  return txt;
}
function save(){
  var txt=stateText();
  if(txt===null)return;
  boardsSave();
  try{localStorage.setItem(KEY,txt);return;}catch(e){}
  try{if(trimHeavy()){localStorage.setItem(KEY,stateText());console.warn('storage was full: oldest board thumbnails dropped');return;}}catch(e2){}
  console.warn('storage full: changes kept in memory only');
}
function active(){return S.students.filter(function(s){return s.id===S.activeId;})[0]||null;}
function realStudents(){return S.students.filter(function(s){return !s.guest;});}
function guestStudent(){
  var g=S.students.filter(function(s){return s.guest;})[0];
  if(!g){g=normStudent({id:'guest',name:'ضيف · Guest',guest:true,level:'kids',createdAt:new Date().toISOString()});S.students.push(g);save();}
  return g;
}
function activeOrGuest(){var a=active();if(a)return a;var g=guestStudent();S.activeId=g.id;save();return g;}
function absorbGuest(target){
  if(!target||target.guest)return;
  var g=S.students.filter(function(s){return s.guest;})[0];
  if(!g||g.id===target.id)return;
  var touched=g.g.totalStarsEarned>0||g.g.pointsBalance>0||g.reviews.length>0||g.progress.completed.length>0||S.sessions.some(function(x){return x.studentId===g.id;});
  if(touched){
    target.g.pointsBalance+=g.g.pointsBalance;
    target.g.starsBalance+=g.g.starsBalance;
    target.g.totalStarsEarned+=g.g.totalStarsEarned;
    target.g.totalCorrectAnswers+=g.g.totalCorrectAnswers;
    target.g.bestStreak=Math.max(target.g.bestStreak,g.g.bestStreak);
    var have={};target.reviews.forEach(function(r){have[r.cardId]=1;});
    g.reviews.forEach(function(r){if(!have[r.cardId])target.reviews.push(r);});
    g.marks.forEach(function(m){target.marks.push(m);});
    g.progress.completed.forEach(function(c){if(target.progress.completed.indexOf(c)<0)target.progress.completed.push(c);});
    g.g.log.forEach(function(l){target.g.log.push(l);});
    target.g.log.sort(function(a,b){return String(b.ts||'').localeCompare(String(a.ts||''));});
    S.sessions.forEach(function(x){if(x.studentId===g.id)x.studentId=target.id;});
    S.attempts.forEach(function(x){if(x.studentId===g.id)x.studentId=target.id;});
  }
  S.students=S.students.filter(function(s){return s.id!==g.id;});
  if(S.activeId===g.id)S.activeId=target.id;
  save();
}
function addLog(st,d){st.g.log.unshift({id:uid('lg'),ts:new Date().toISOString(),pts:d.pts||0,stars:d.stars||0,reason:d.reason,label:d.label||''});if(st.g.log.length>300)st.g.log.length=300;}
function applyReward(st,pts,stars,reason,label){
  st.g.pointsBalance=Math.max(0,st.g.pointsBalance+pts);
  if(stars>0){st.g.starsBalance+=stars;st.g.totalStarsEarned+=stars;}
  addLog(st,{pts:pts,stars:stars,reason:reason,label:label});
}
/* ---------- sound (synthesised, no files) ---------- */
var AC=null;
function tone(f,d,t,v){if(!S.prefs.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||.08;o.connect(g);g.connect(AC.destination);var n=AC.currentTime;g.gain.setValueAtTime(v||.08,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.start(n);o.stop(n+d);}catch(e){}}
var SND={ok:function(){tone(660,.12);setTimeout(function(){tone(880,.16);},110);},bad:function(){tone(180,.3,'sawtooth',.07);},win:function(){[523,659,784,1046].forEach(function(f,i){setTimeout(function(){tone(f,.18);},i*110);});},lose:function(){tone(300,.15,'square',.06);setTimeout(function(){tone(200,.25,'square',.06);},140);},tick:function(){tone(1000,.05,'square',.04);}};
/* ---------- data ---------- */
var APPVER='20261207e';
function fetchJSON(u){var url=u+(u.indexOf('?')>-1?'&':'?')+'v='+APPVER;return fetch(url).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json();});}
function allLessons(){var o=[];INDEX.units.forEach(function(u){u.lessons.forEach(function(l){o.push(l);});});return o;}
function libCards(){
  var L=(S.extra&&S.extra.lib)||{items:[]};
  return (L.items||[]).filter(function(i){return i.kind==='card'&&i.card&&(i.card.text||'').trim();}).map(function(i,n){
    var c=i.card;
    return {type:'custom',segments:[{text:c.text}],noteAr:c.meaning||'',noteEn:c.translit||'',say:c.translit||'',
      check:(c.answer?{kind:'custom',answer:c.answer,distractors:(c.distractors||[]).filter(Boolean)}:null),face:(c.face||''),
      id:i.id,lessonId:'lib-cards',order:n+1,audioUrl:''};
  });
}
function libLesson(){return {lesson:{id:'lib-cards',labelAr:'كروت المكتبة',labelEn:'Library cards',unitId:'lib'},cards:libCards()};}
/* ---------- curriculum lookup tables (data/index.json) ---------- */
var CPROMPT={
  letter:['إيه الحرف ده؟','Which letter is this?'],
  sound:['إيه الحرف ده؟','Which letter is this?'],
  first:['إيه أول حرف في الكلمة؟','What is the first letter?'],
  reading:['إزاي تُقرأ؟','How is it read?'],
  meaning:['إيه معنى الكلمة؟','What does it mean?'],
  mark:['إيه الحركة اللي على الحرف؟','Which mark is on the letter?'],
  rule:['إيه الحكم؟','Which rule applies?'],
  'ghunna-letter':['إيه الحرف اللي فيه غنّة؟','Which letter carries the ghunna?'],
  'qalqala-letter':['إيه حرف القلقلة؟','Which letter is the qalqala letter?'],
  'qalqala-set':['إيه حروف القلقلة؟','Which set is the qalqala letters?'],
  waqf:['إزاي تقف على الكلمة؟','How do you stop on the word?'],
  sign:['إيه معنى العلامة؟','What does the sign mean?'],
  custom:['اختار الإجابة الصح','Choose the right answer']
};
function tblGet(group,key){
  try{var t=INDEX[group];if(t&&t[key])return t[key];}catch(e){}
  return null;
}
function optLabel(key){
  var groups=['letters','marks','rules','signs'];
  for(var i=0;i<groups.length;i++){
    var it=tblGet(groups[i],key);
    if(it)return {group:groups[i],glyph:it.g||'',ar:it.ar||'',en:it.en||'',text:String(key)};
  }
  return {group:'',glyph:'',ar:'',en:'',text:String(key)};
}
function bareLetters(t){
  return String(t||'').replace(/[\u0640\u064B-\u0652\u0670\u06D6-\u06ED\s]/g,'');
}
function optBtn(v,c,cls){
  var L=optLabel(v),g=L.glyph||'',gh='';
  if(g&&L.group==='signs'){gh=signFragment(v,true)||('<span class="og" lang="ar" dir="rtl">'+esc(g)+'</span>');}
  else if(g&&L.group==='marks'){
    var b=bareLetters(c?cardGlyph(c):'');
    gh='<span class="og" lang="ar" dir="rtl">'+esc(b?(b.charAt(0)+g):g)+'</span>';
  }else if(g){gh='<span class="og" lang="ar" dir="rtl">'+esc(g)+'</span>';}
  return '<button class="opt'+(gh?' hasg':'')+(cls?' '+cls:'')+'" data-a="pick" data-v="'+esc(v)+'">'+
    gh+
    '<span class="ol"><b>'+esc(L.ar||v)+'</b>'+(L.en?'<small>'+esc(L.en)+'</small>':'')+'</span></button>';
}
function cardMeta(c){
  var ans=(c.check&&c.check.answer)?optLabel(c.check.answer):null;
  var name=c.nameAr||(ans?(ans.ar||ans.en):'')||'';
  var h='<div class="cmeta">';
  if(name)h+='<div class="cnm" lang="ar" dir="rtl">'+esc(name)+'</div>';
  if(c.translit)h+='<div class="ctr" lang="en" dir="ltr"><i>'+esc(c.translit)+'</i></div>';
  if(c.meaningAr)h+='<div class="cmean" lang="ar" dir="rtl">'+esc(c.meaningAr)+'</div>';
  if(c.meaningEn)h+='<div class="cmean en" lang="en" dir="ltr">'+esc(c.meaningEn)+'</div>';
  if(c.extraNoteAr||c.extraNoteEn)h+='<div class="cnote"><span class="ar" lang="ar" dir="rtl">'+esc(c.extraNoteAr||'')+'</span>'+(c.extraNoteEn?'<span class="en" lang="en" dir="ltr">'+esc(c.extraNoteEn)+'</span>':'')+'</div>';
  if(c.ref)h+='<div class="cref">'+esc(c.ref)+'</div>';
  h+='<button class="mini" data-a="hear">🔊 اسمع · Listen</button></div>';
  return h;
}

function hlMark(text,ch){
  var t=String(text||'');
  if(!ch)return esc(t);
  var i=t.indexOf(ch);
  if(i<0)return esc(t);
  return esc(t.slice(0,i))+'<em class="sgmark">'+esc(ch)+'</em>'+esc(t.slice(i+ch.length));
}
function signCtx(key){return (SIGNCTX&&SIGNCTX[key])||null;}
function signFragment(key,only){
  var c=signCtx(key);
  if(!c)return '';
  var word=hlMark(c.word,c.char);
  if(only)return '<span class="sgfrag one" lang="ar" dir="rtl">'+word+'</span>';
  return '<span class="sgfrag" lang="ar" dir="rtl">'+
    (c.before?esc(c.before)+' ':'')+'<b>'+word+'</b>'+(c.after?' '+esc(c.after):'')+'</span>';
}
function cardGlyph(c){return (c.glyph||'').trim()||(c.segments||[]).map(function(s){return s.text;}).join('');}
function cardSay(c){return (c.say||c.translit||cardGlyph(c)||'').trim();}
/* card audio: one recorded clip per card, cut from a per-lesson sprite (see data/audio/index.json) */
var AUDIDX=null,AUDEL=null,AUDTM=0;
function audIndex(){
  if(AUDIDX)return Promise.resolve(AUDIDX);
  return fetchJSON('data/audio/index.json').then(function(j){AUDIDX=j;return j;}).catch(function(){AUDIDX={};return AUDIDX;});
}
var AUDREC={};
function playRecorded(c){
  /* a per-card file recorded by the teacher drops in without touching code or rebuilds */
  var src='data/audio/recorded/'+c.id+'.mp3';
  if(AUDREC[c.id]==='miss')return Promise.resolve(false);
  return new Promise(function(res){
    var a=new Audio();a.preload='auto';a.src=src;
    var done=false;
    function ok(){if(done)return;done=true;a.removeEventListener('error',bad);AUDREC[c.id]='hit';AUDEL=a;
      try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}
      clearInterval(AUDTM);var pr=a.play();if(pr&&pr.catch)pr.catch(function(){});
      res(true);}
    function bad(){if(done)return;done=true;AUDREC[c.id]='miss';res(false);}
    a.addEventListener('loadedmetadata',ok);
    a.addEventListener('error',bad);
    setTimeout(function(){if(!done){bad();}},2500);
  });
}
function playCard(c){
  if(!c||!c.lessonId||!c.id)return Promise.resolve(false);
  return audIndex().then(function(ix){
    var rec=(ix&&ix.rec)||[];
    if(rec.indexOf(c.id)<0)return playSprite(c);   /* no recording yet: go straight to the sprite, no probe */
    return playRecorded(c).then(function(hit){return hit?true:playSprite(c);});
  }).catch(function(){return false;});
}
function playSprite(c){
  return audIndex().then(function(ix){
    var L=ix[c.lessonId];if(!L)return false;
    var t=L.c[c.id];if(!t)return false;
    try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}
    if(!AUDEL){AUDEL=new Audio();AUDEL.preload='auto';}
    if(AUDEL.getAttribute('data-src')!==L.f){AUDEL.setAttribute('data-src',L.f);AUDEL.src=L.f;}
    var start=t[0]/1000,end=(t[0]+t[1])/1000;
    clearInterval(AUDTM);
    function seek(){try{AUDEL.currentTime=start;}catch(e){}}
    seek();
    AUDTM=setInterval(function(){
      if(AUDEL.paused||AUDEL.ended){clearInterval(AUDTM);return;}
      if(AUDEL.currentTime>=end-0.03){AUDEL.pause();clearInterval(AUDTM);}
    },30);
    var pr=AUDEL.play();
    if(pr&&pr.catch)pr.catch(function(){clearInterval(AUDTM);});
    return true;
  }).catch(function(){return false;});
}
function sayTTS(c){
  try{var t=cardSay(c);if(!t)return;var u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=.8;
    var vs=window.speechSynthesis.getVoices().filter(function(x){return /^ar/i.test(x.lang);});if(vs.length)u.voice=vs[0];
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}catch(e){}
}


/* the spelling circle sukun (U+0652) is not used on this site: everything shown
   uses the mushaf sukun (U+06E1). Quran text keeps its own marks. */
function normMarks(o){
  if(typeof o==='string')return o.replace(/\u0652/g,'\u06E1');
  if(Object.prototype.toString.call(o)==='[object Array]')return o.map(normMarks);
  if(o&&typeof o==='object'){var r={};for(var k in o){if(Object.prototype.hasOwnProperty.call(o,k))r[k]=normMarks(o[k]);}return r;}
  return o;
}
function lessonData(id){
  if(id==='lib-cards'){LCACHE['lib-cards']=libLesson();return Promise.resolve(LCACHE['lib-cards']);}
  if(LCACHE[id])return Promise.resolve(LCACHE[id]);
  var meta=allLessons().filter(function(l){return l.id===id;})[0];if(!meta)return Promise.reject(new Error('no lesson '+id));
  return fetchJSON(meta.file).then(function(d){d=normMarks(d);LCACHE[id]=d;return d;});
}
function stars(n,max){var h='';for(var i=0;i<max;i++)h+=i<n?'★':'<span class="off">★</span>';return '<span class="stars">'+h+'</span>';}
function fmtT(n){n=Math.max(0,Math.round(n));var m=Math.floor(n/60),s=n%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
/* ---------- nav / router ---------- */
function hafsCss(){if(hafsCss.done)return;hafsCss.done=1;var l=document.createElement('link');l.rel='stylesheet';l.href='fonts/fonts/fonts/hafs-font.css';document.head.appendChild(l);}

function renderNav(route){
  var items=[['#/','الرئيسية','Home','home'],['#/lessons','الدروس','Lessons','lessons'],['#/students','الطلاب','Students','students'],['#/backup','الإعدادات','Settings','backup']];
  $nav.innerHTML=items.map(function(i){return '<a href="'+i[0]+'" class="'+(route===i[3]?'on':'')+'"><span lang="ar" dir="rtl">'+i[1]+'</span><span>'+i[2]+'</span></a>';}).join('');
}
function wide(){$app.classList.toggle('wide',$app.clientWidth>=640);}
window.addEventListener('resize',wide);
var cleanup=null;
function route(){
  window.scrollTo(0,0);
  if(cleanup){cleanup();cleanup=null;}
  $app.onclick=null;
  var h=location.hash.replace(/^#/,'')||'/';var q={};var qi=h.indexOf('?');
  if(qi>-1){h.slice(qi+1).split('&').forEach(function(p){var kv=p.split('=');q[kv[0]]=decodeURIComponent(kv[1]||'');});h=h.slice(0,qi);}
  var parts=h.split('/').filter(Boolean),go;
  if(parts[0]==='mushaf'||parts[0]==='lesson')hafsCss();
  if(!parts.length){renderNav('home');go=home;}
  else if(parts[0]==='students'){renderNav('students');go=function(){return students(parts[1]);};}
  else if(parts[0]==='backup'||parts[0]==='settings'){renderNav('backup');go=backup;}
  else if(parts[0]==='lessons'){renderNav('lessons');go=lessonsPage;}
  else if(parts[0]==='mushaf'&&window.DTMushaf){renderNav('mushaf');go=function(){var qq=parts[1]?{page:parts[1],v:q.v}:q;return window.DTMushaf.render(qq);};}
  else if(parts[0]==='board'&&window.DTBoard){renderNav('board');go=function(){return BOARDS_P.then(function(){return window.DTBoard.render(q);});};}
  else if(parts[0]==='library'&&window.DTLibrary){renderNav('library');go=function(){return window.DTLibrary.render();};}
  else if(parts[0]==='review'){renderNav('lessons');go=function(){return review();};}
  else if(parts[0]==='lesson'){renderNav('lessons');go=function(){return player(parts[1],q);};}
  else{renderNav('home');go=home;}
  Promise.resolve().then(go).then(wide).catch(function(e){$app.innerHTML='<div class="panel">'+bi('حصلت مشكلة في التحميل.','Something went wrong loading this page.')+'<p class="muted">'+esc(e.message)+'</p></div>';});
}
/* ---------- home ---------- */
function studentPicker(){
  var st=active();
  return '<div class="panel pick"><div class="grow"><b>'+(st?esc(st.name):'—')+'</b><div class="muted">'+(st?(st.g.pointsBalance+' pts · '+st.g.starsBalance+' ★'):'لا يوجد طالب نشط · No active student')+'</div></div>'+
   (realStudents().length?'<select id="pk" aria-label="student">'+realStudents().map(function(s){return '<option value="'+s.id+'"'+(s.id===S.activeId?' selected':'')+'>'+esc(s.name)+'</option>';}).join('')+'</select>':'')+
   '<a class="btn alt" href="#/students"><span lang="ar" dir="rtl">إدارة الطلاب</span><small>Manage</small></a></div>';
}
function bindPicker(){var p=document.getElementById('pk');if(p)p.onchange=function(){var t=S.students.filter(function(x){return x.id===p.value;})[0];absorbGuest(t);S.activeId=p.value;save();route();};}
function nextLesson(st){var all=allLessons();for(var i=0;i<all.length;i++){if(!st||st.progress.completed.indexOf(all[i].id)<0)return all[i];}return null;}
function hcard(href,ic,ar,en,subAr,subEn,num,unitAr,unitEn){
  return '<a class="hcard" href="'+href+'"><span class="icon">'+ic+'</span><span class="tx"><b lang="ar" dir="rtl">'+ar+'</b><small lang="en" dir="ltr">'+en+'</small><small lang="ar" dir="rtl">'+subAr+'</small></span>'+(num!=null?'<span class="meta"><b>'+num+'</b><span lang="ar" dir="rtl">'+unitAr+'</span> <span>'+unitEn+'</span></span>':'')+'</a>';
}
var MARK='<svg viewBox="0 0 24 24" fill="none" stroke="#fbf7e9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.8 6.9 4.2 4 4.2v14.5c2.9 0 6 .6 8 2.3 2-1.7 5.1-2.3 8-2.3V4.2c-2.9 0-6 .6-8 2.3z"/><path d="M12 6.5V21"/></svg>';
function home(){
  var st=active(),all=allLessons(),done=st?st.progress.completed.length:0,tot=all.length,nx=nextLesson(st);
  var h='<div class="wrap"><section class="hero pattern"><span class="hero-mark">'+MARK+'</span><h1>Digital Tutor</h1><h1 lang="ar" dir="rtl" style="font-family:\'DT Amiri\',serif">المعلم الديجيتال</h1>'+
   '<p>'+bi('مساحة عمل المعلم لتعليم قراءة القرآن والتجويد لغير الناطقين بالعربية.','A teacher workspace for teaching Quran reading and tajweed to non-Arabic speakers.')+'</p>'+
   '<div class="overall"><div class="ov-h"><span lang="ar" dir="rtl">تقدم '+(st?esc(st.name):'الطالب')+'</span><span>'+done+' / '+tot+'</span></div><div class="prog"><i style="width:'+(tot?Math.round(done*100/tot):0)+'%"></i></div></div>'+
   (nx?'<a class="cont" href="#/lesson/'+nx.id+'"><span lang="ar" dir="rtl">'+(done?'كمّل الدرس التالي':'ابدأ أول درس')+': '+esc(nx.labelAr)+'</span><small>'+(done?'Continue':'Start')+': '+esc(nx.labelEn)+'</small></a>':'')+'</section>';
  h+='<h2 class="grp-h"><span class="em">📘</span> '+bi('قسم الدروس','Lessons')+'</h2><p class="grp-sub" lang="ar" dir="rtl">الدروس والتمارين والتحديات</p>';
  INDEX.units.forEach(function(u){h+='<section class="course"><h3 class="course-h" lang="ar" dir="rtl">'+esc(u.titleAr)+'</h3><p class="course-sub" lang="en" dir="ltr">'+esc(u.titleEn)+'</p>'+hcard('#/lessons','<span class="em">📘</span>','الدروس','Lessons','ابدأ من هنا','Start here',u.lessons.length,'درس','lessons')+'</section>';});
  h+='<h2 class="grp-h"><span class="em">🧰</span> '+bi('أدوات المعلم','Teacher tools')+'</h2><p class="grp-sub" lang="ar" dir="rtl">المصحف والسبورة والمكتبة</p>';
  var nb=0;try{nb=(window.DTLibrary&&DTLibrary.count)?DTLibrary.count():0;}catch(e){}
  h+=hcard('#/mushaf','<span class="em">📖</span>','المصحف التفاعلي','Interactive Mushaf','٦٠٤ صفحة بألوان التجويد','604 pages with tajweed colours',604,'صفحة','pages');
  h+=hcard('#/board','<span class="em">🖍️</span>','السبورة التفاعلية','Interactive Whiteboard','ارسم واشرح وصدّر صورة','Draw, explain, export as PNG');
  h+=hcard('#/library','<span class="em">📚</span>','المكتبة','Library','كتبك وملفاتك ومواقعك','Your books, files and sites');
  h+='<h2 class="grp-h"><span class="em">👥</span> '+bi('الطلاب','Students')+'</h2><p class="grp-sub" lang="ar" dir="rtl">الطلاب والنقاط والشهادات</p>'+studentPicker();
  h+='<div class="panel notice">'+bi('حفظ محلي بدون تسجيل: البيانات على هذا الجهاز. استخدم النسخ الاحتياطي لنقلها.','Saved locally, no sign-up: data stays on this device. Use backup to move it.')+'</div></div>';
  $app.innerHTML=h;bindPicker();
}
/* ---------- lessons index ---------- */
function lessonsPage(){
  var st=active(),h='<div class="wrap">'+studentPicker();
  var open=st?st.reviews.filter(function(r){return r.status!=='mastered';}).length:0;
  if(st)h+='<p><a class="btn alt" href="#/review"><span lang="ar" dir="rtl">مراجعة الأخطاء ('+open+')</span><small>Review queue ('+open+')</small></a></p>';
  var nl=(window.DTLibrary&&DTLibrary.cards)?DTLibrary.cards():0;
  if(nl)h+='<p><a class="btn alt" href="#/lesson/lib-cards"><span lang="ar" dir="rtl">كروت المكتبة ('+nl+')</span><small>Library cards ('+nl+')</small></a></p>';
  INDEX.units.forEach(function(u){
    h+='<h2>'+bi(u.titleAr,u.titleEn)+'</h2><div class="lessons">';
    u.lessons.forEach(function(l){var done=st&&st.progress.completed.indexOf(l.id)>-1;
      h+='<a class="lrow" href="#/lesson/'+l.id+'"><span class="n">'+(done?'✓':l.order)+'</span><span class="t"><div class="ar" lang="ar" dir="rtl">'+esc(l.labelAr)+'</div><div class="en" lang="en" dir="ltr">'+esc(l.labelEn)+' · '+l.cardCount+' cards</div></span></a>';});
    h+='</div>';});
  h+='<p class="muted">'+esc(INDEX.book.source)+'</p></div>';
  $app.innerHTML=h;bindPicker();
}
/* ---------- students ---------- */
function students(id){
  if(id){var st=S.students.filter(function(s){return s.id===id;})[0];if(st)return profile(st);}
  var h='<div class="wrap"><h1>'+bi('الطلاب','Students')+'</h1>';
  realStudents().forEach(function(s){
    h+='<div class="srow '+(s.id===S.activeId?'on':'')+'"><a class="grow" href="#/students/'+s.id+'" style="color:inherit;text-decoration:none"><b>'+esc(s.name)+'</b><div class="muted">'+(s.level==='kids'?'أطفال · Kids':'كبار · Adults')+' · '+s.g.pointsBalance+' pts · '+s.g.starsBalance+' ★ · '+s.g.ownedShields.length+' 🛡️</div></a>'+
    (s.id===S.activeId?'<span class="pill">نشط · Active</span>':'<button class="btn alt" data-act="use" data-id="'+s.id+'"><span lang="ar" dir="rtl">اختيار</span><small>Select</small></button>')+
    '<button class="btn alt" data-act="ren" data-id="'+s.id+'"><span lang="ar" dir="rtl">تعديل الاسم</span><small>Rename</small></button><button class="btn alt" data-act="del" data-id="'+s.id+'"><span lang="ar" dir="rtl">حذف</span><small>Delete</small></button></div>';});
  var gst=S.students.filter(function(s){return s.guest;})[0];
  var gnote=(!realStudents().length&&gst)?'<div class="gnote">'+bi('مفيش طالب مسجل لسه: تقدّم الضيف ('+gst.g.pointsBalance+' نقطة و'+gst.g.starsBalance+' نجمة) هيتنقل تلقائيًا لأول طالب تضيفه.','No student yet: the guest progress ('+gst.g.pointsBalance+' points, '+gst.g.starsBalance+' stars) moves to the first student you add.')+'</div>':'';
  h+='<div class="panel"><h2>'+bi('طالب جديد','New student')+'</h2>'+gnote+'<label for="nm">الاسم · Name</label><input type="text" id="nm" autocomplete="off"><label for="lv">المستوى · Level</label><select id="lv"><option value="kids">أطفال · Kids</option><option value="adults">كبار · Adults</option></select><p>'+btn('إضافة','Add','data-act="add"')+'</p></div></div>';
  $app.innerHTML=h;
  $app.onclick=function(e){var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,id=b.dataset.id;
    if(a==='add'){var n=document.getElementById('nm').value.trim();if(!n){document.getElementById('nm').focus();return;}
      var s=normStudent({id:uid('st'),name:n,level:document.getElementById('lv').value,createdAt:new Date().toISOString()});S.students.push(s);absorbGuest(s);if(!S.activeId)S.activeId=s.id;save();students();}
    if(a==='use'){var tu=S.students.filter(function(x){return x.id===id;})[0];absorbGuest(tu);S.activeId=id;save();students();}
    if(a==='ren'){var row=b.closest('.srow'),sx=S.students.filter(function(x){return x.id===id;})[0];if(!sx)return;
      row.innerHTML='<input type="text" class="grow" id="rn" value="'+esc(sx.name)+'" aria-label="name" autocomplete="off"><button class="btn" data-act="rsave" data-id="'+id+'"><span lang="ar" dir="rtl">حفظ</span><small>Save</small></button><button class="btn alt" data-act="rcancel"><span lang="ar" dir="rtl">إلغاء</span><small>Cancel</small></button>';document.getElementById('rn').focus();}
    if(a==='rsave'){var nv=document.getElementById('rn').value.trim();if(!nv){document.getElementById('rn').focus();return;}var sy=S.students.filter(function(x){return x.id===id;})[0];if(sy){sy.name=nv;save();}students();}
    if(a==='rcancel'){students();}
    if(a==='del'){if(!confirm('حذف الطالب وكل تقدمه؟\nDelete this student and all their progress?'))return;
      S.students=S.students.filter(function(s){return s.id!==id;});S.sessions=S.sessions.filter(function(x){return x.studentId!==id;});
      if(S.activeId===id)S.activeId=S.students[0]?S.students[0].id:null;save();students();}};
}
function certs(st){return st.g.certificates;}
function profile(st){
  var g=st.g,h='<div class="wrap"><p><a href="#/students" class="muted">← الطلاب · Students</a></p><h1>'+esc(st.name)+'</h1><div class="panel pick"><input type="text" class="grow" id="rn" value="'+esc(st.name)+'" aria-label="name" autocomplete="off"><button class="btn alt" data-rn="1"><span lang="ar" dir="rtl">تعديل الاسم</span><small>Rename</small></button></div>';
  h+='<div class="stats"><div class="stat"><b>'+g.pointsBalance+'</b><small>النقاط · Points</small></div><div class="stat"><b>'+g.starsBalance+'</b><small>النجوم · Stars</small></div><div class="stat"><b>'+g.bestStreak+'</b><small>أفضل تتابع · Best streak</small></div><div class="stat"><b>'+g.totalCorrectAnswers+'</b><small>إجابات صحيحة · Correct</small></div></div>';
  h+='<h2>'+bi('الدروع','Shields')+'</h2><p class="muted">كل درع يُشترى بالنجوم، وشهادة مع كل ٣ دروع. · Shields cost stars; a certificate comes with every 3 shields.</p><div class="shields">';
  SHIELDS.forEach(function(sh){var own=g.ownedShields.some(function(o){return o.shieldId===sh.id;});
    h+='<div class="shield '+sh.tier+(own?' own':'')+'"><span class="ic">'+sh.emoji+'</span><b lang="ar" dir="rtl">'+sh.ar+'</b><small lang="en" dir="ltr">'+sh.en+'</small><span class="muted">'+TIER[sh.tier][0]+' · '+TIER[sh.tier][1]+'</span>'+
    (own?'<span class="pill">مملوك · Owned</span>':'<button class="btn alt" data-buy="'+sh.id+'" '+(g.starsBalance<sh.cost?'disabled':'')+'><span lang="ar" dir="rtl">شراء ('+sh.cost+' ★)</span><small>Buy ('+sh.cost+' ★)</small></button>')+'</div>';});
  h+='</div><h2>'+bi('الشهادات','Certificates')+'</h2>';
  if(!certs(st).length)h+='<p class="muted">لا شهادات بعد · No certificates yet.</p>';
  certs(st).forEach(function(c){h+='<div class="panel">🎓 <b lang="ar" dir="rtl">'+esc(c.titleAr)+'</b> · <span lang="en">'+esc(c.titleEn)+'</span><div class="muted">'+new Date(c.issuedAt).toLocaleDateString()+'</div></div>';});
  var open=st.reviews.filter(function(r){return r.status!=='mastered';});
  h+='<h2>'+bi('كروت المراجعة','Review cards')+' ('+open.length+')</h2>';
  if(!open.length)h+='<p class="muted">لا شيء للمراجعة · Nothing to review.</p>';
  open.slice(0,40).forEach(function(r){h+='<div class="srow"><span class="script" style="font-size:28px" lang="ar" dir="rtl">'+esc(r.cardText)+'</span><span class="grow muted">'+r.reason+' · ×'+r.mistakeCount+'</span></div>';});
  h+='<h2>'+bi('السجل','Activity log')+'</h2>';
  if(!g.log.length)h+='<p class="muted">لا نشاط بعد · No activity yet.</p>';
  g.log.slice(0,30).forEach(function(l){h+='<div class="srow"><span class="grow">'+esc(l.label||l.reason)+'</span><b class="'+(l.pts<0?'neg':'pos')+'">'+(l.pts>0?'+':'')+l.pts+'</b>'+(l.stars?'<span class="stars">+'+l.stars+'★</span>':'')+'</div>';});
  h+='</div>';
  $app.innerHTML=h;
  $app.onclick=function(e){var rb=e.target.closest('[data-rn]');if(rb){var nv=document.getElementById('rn').value.trim();if(!nv){document.getElementById('rn').focus();return;}st.name=nv;save();profile(st);return;}var b=e.target.closest('[data-buy]');if(!b)return;var sh=SHIELDS.filter(function(x){return x.id===b.dataset.buy;})[0];
    if(g.starsBalance<sh.cost||g.ownedShields.some(function(o){return o.shieldId===sh.id;}))return;
    g.starsBalance-=sh.cost;g.ownedShields.push({shieldId:sh.id,unlockedAt:new Date().toISOString(),costStars:sh.cost});g.featuredShieldId=sh.id;
    var want=Math.floor(g.ownedShields.length/3);while(g.certificates.length<want){var n=g.certificates.length+1;g.certificates.push({id:uid('cert'),number:n,titleAr:'شهادة تقدير وإنجاز #'+n,titleEn:'Certificate of Appreciation #'+n,milestoneShields:n*3,issuedAt:new Date().toISOString()});}
    addLog(st,{pts:0,stars:-sh.cost,reason:'shield',label:'شراء '+sh.ar});save();profile(st);};
}
/* ---------- player ---------- */
function player(lessonId,q){
  var st=activeOrGuest();
  return lessonData(lessonId).then(function(d){
    if(!d.cards||!d.cards.length){
      $app.innerHTML='<div class="panel">'+bi('مفيش كروت تتدرّس هنا.','There are no cards to teach here yet.')+
        '<p class="muted">'+bi('أضف بطاقة من المكتبة واكتب النص العربي، وهتلاقيها هنا جاهزة للتدريس.','Add a card in the Library with Arabic text and it appears here ready to teach.')+'</p>'+
        '<p><a class="btn" href="#/library"><span lang="ar" dir="rtl">المكتبة</span><small>Library</small></a></p></div>';
      return;
    }
    var start=q.i!==undefined?parseInt(q.i,10):0;
    run(d,d.cards,isNaN(start)?0:start,st,'lesson');
  });
}
function review(){
  var st=activeOrGuest();
  var items=st.reviews.filter(function(r){return r.status!=='mastered';});
  if(!items.length){$app.innerHTML='<div class="panel done">'+bi('لا توجد كروت مفتوحة للمراجعة 🎉','No open review cards right now 🎉')+'<p><a class="btn" href="#/lessons"><span lang="ar" dir="rtl">الدروس</span><small>Lessons</small></a></p></div>';return;}
  var ids={};items.forEach(function(r){ids[r.lessonId]=1;});
  return Promise.all(Object.keys(ids).map(lessonData)).then(function(){
    var cards=[];items.forEach(function(r){var c=LCACHE[r.lessonId].cards.filter(function(x){return x.id===r.cardId;})[0];if(c)cards.push(c);});
    run({lesson:{id:'review',labelAr:'مراجعة الأخطاء',labelEn:'Review queue'},cards:cards},cards,0,st,'review');
  });
}
function pickChallenges(n){
  var s=n>=6?1:0,idx=[];for(var i=s;i<n;i++)idx.push(i);idx=shuffle(idx);
  var t=idx.slice(0,Math.min(3,idx.length)),rest=idx.slice(t.length),th=rest.slice(0,Math.min(2,rest.length)),rem=rest.slice(th.length);
  return {timer:t,thief:th,cat:rem.length?rem[0]:null};
}
function cardLen(c){return cardGlyph(c).length;}
function cardFont(len){var f=len>=220?23:len>=130?28:len>=75?36:len>=48?44:len>=30?52:len>=18?66:len>=11?82:108;return Math.round(f*(S.prefs.font||1));}
function run(d,cards,pos,st,mode){
  if(pos<0||pos>=cards.length)pos=0;
  var g=st.g,n=cards.length,ch=mode==='lesson'?pickChallenges(n):{timer:[],thief:[],cat:null};
  var sess={id:uid('se'),studentId:st.id,lessonId:d.lesson.id,startedAt:new Date().toISOString(),seconds:0,points:0,stars:0};
  var bonusTot=0,streak=0,mistakes={},locked=false,finished=false,done={},raf=0,advT=0,timerA=null,flash='',toast='',toastT=0,t0=Date.now(),sessSaved=false;
  var chal=null; // {kind,start,dur,status}
  var verified={},answered={},checkOpts=null,reveal=null;
  function plain(c){return cardGlyph(c);}
  function needCheck(){var c=cards[pos];return !!(c.check&&c.check.answer&&!verified[pos]&&mode==='lesson');}
  function showCheck(){var c=cards[pos];cancelAnimationFrame(raf);chal=null;
    var d=shuffle((c.check.distractors||[]).filter(function(x){return x&&x!==c.check.answer;}));
    checkOpts=shuffle([c.check.answer].concat(d.slice(0,2)));draw();}
  function recordMistake(c){
    streak=0;mistakes[c.id]=1;
    var rr=rev(c);if(rr){rr.mistakeCount++;rr.status='open';if(rr.reason==='flagged')rr.reason='both';}else st.reviews.unshift({id:uid('rv'),cardId:c.id,lessonId:c.lessonId,cardText:plain(c),reason:'mistake',mistakeCount:1,status:'open',createdAt:new Date().toISOString()});
    S.attempts.push({sessionId:sess.id,cardId:c.id,result:'wrong',ts:new Date().toISOString()});
    persist();
  }
  function revealAnswer(c,chosen){
    locked=true;answered[pos]=1;cancelAnimationFrame(raf);chal=null;
    var ans=(c.check&&c.check.answer)?c.check.answer:null;
    if(ans&&!checkOpts){var dd=shuffle((c.check.distractors||[]).filter(function(x){return x&&x!==ans;}));checkOpts=shuffle([ans].concat(dd.slice(0,2)));}
    reveal={answer:ans,chosen:chosen||null};
    flash='wrong';draw();
  }
  function pick(v){var c=cards[pos];if(locked||reveal)return;
    if(v===c.check.answer){verified[pos]=1;checkOpts=null;right();}
    else{recordMistake(c);SND.bad();revealAnswer(c,v);}
  }
  function hear(){var c=cards[pos];if(!c)return;playCard(c).then(function(ok){if(!ok)sayTTS(c);});}
  function rev(c){return st.reviews.filter(function(r){return r.cardId===c.id;})[0];}
  function stop(){cancelAnimationFrame(raf);clearTimeout(advT);clearTimeout(toastT);chal=null;}
  function persist(){sess.seconds=Math.round((Date.now()-t0)/1000);if(!sessSaved&&(sess.points||sess.stars)){S.sessions.push(sess);sessSaved=true;}save();}
  function say(t){toast=t;draw();clearTimeout(toastT);toastT=setTimeout(function(){toast='';var e=document.getElementById('toast');if(e)e.innerHTML='';},2600);}
  function startChal(){
    cancelAnimationFrame(raf);chal=null;
    if(mode!=='lesson'||done[pos]||pos===0)return;
    var c=cards[pos],long=cardLen(c)>=14;
    if(ch.timer.indexOf(pos)>-1)chal={kind:'timer',dur:long?11000:8000};
    else if(ch.thief.indexOf(pos)>-1)chal={kind:'thief',dur:long?12000:9000};
    else if(ch.cat===pos)chal={kind:'cat',dur:long?12000:9500};
    if(chal&&chal.kind==='timer'&&st.level==='kids')chal=null;
    if(!chal)return;chal.start=performance.now();chal.status='running';chal.lastSec=-1;
    (function loop(now){
      if(!chal||chal.status!=='running')return;
      var el=now-chal.start,pct=Math.min(100,el/chal.dur*100);chal.pct=pct;
      if(chal.kind==='timer'){var left=Math.max(0,chal.dur-el),sec=Math.ceil(left/1000);if(sec>0&&sec!==chal.lastSec){chal.lastSec=sec;if(sec<=3)SND.tick();}
        if(left<=0){chal.status='expired';done[pos]=1;updChal();return;}}
      else if(pct>=100){chal.status='escaped';done[pos]=1;applyReward(st,-2,0,chal.kind==='thief'?'thief_escaped':'cat_mouse_escaped',(chal.kind==='thief'?'هرب اللص':'هرب الفأر')+' (-2)');SND.lose();persist();updChal();say(chal.kind==='thief'?'🏃‍♂️💨 هرب اللص وسرق نقطتين (-2)! · The thief escaped (-2)!':'🐭💨 هرب الفأر بالجبن (-2)! · The mouse escaped with the cheese (-2)!');return;}
      updChal();raf=requestAnimationFrame(loop);
    })(performance.now());
  }
  function updChal(){
    var e=document.getElementById('chal');if(!e)return;e.innerHTML=window.ico(chalHTML());
  }
  function chalHTML(){
    if(!chal)return '';
    var k=chal.kind,s=chal.status,pct=chal.pct||0;
    if(k==='timer'){var left=Math.max(0,chal.dur*(1-pct/100)/1000),r=1-pct/100;
      var cls=r<=.3?'urgent':r<=.6?'warn':'calm';
      return '<div class="chal timer '+cls+' '+s+'"><div class="ct"><span>⏱️ '+(s==='expired'?'خلص الوقت — كمّل عادي · Out of time, keep going':'تحدي التايمر · Timer challenge')+'</span><b>'+left.toFixed(1)+'s</b></div><div class="bar"><i style="width:'+Math.round(r*100)+'%"></i></div></div>';}
    var thief=k==='thief',title,em;
    if(s==='running')title=thief?'🚨 تحدي اللص والشرطي! أجب صح بسرعة قبل أن يصل اللص للباب! · Thief challenge! Answer before the thief reaches the door!':'🐱🐭 تحدي القط والفأر! أجب صح بسرعة قبل أن يهرب الفأر بقطعة الجبن! · Cat and mouse! Answer before the mouse escapes with the cheese!';
    else if(s==='won')title=thief?'👮‍♂️ بطل! أمسك الشرطي باللص! (+15) · Caught! (+15)':'🐱 بطل! فاجأت القطة الفأر فأسقط الجبن! (+15) · Saved the cheese! (+15)';
    else title=thief?'🏃‍♂️💨 هرب اللص (-2) · The thief escaped (-2)':'🐭💨 هرب الفأر بالجبن (-2) · The mouse escaped (-2)';
    var runner=thief?'🏃‍♂️':'🐭',chaser=thief?'👮‍♂️':'🐱',goal=thief?'🚪':'🧀';
    var pos2=s==='won'?Math.max(10,pct):s==='escaped'?100:pct;
    var tp=title.split(' · ');title='<div class="bi"><span class="ar" lang="ar" dir="rtl">'+esc(tp[0])+'</span><span class="en" lang="en" dir="ltr">'+esc(tp[1]||'')+'</span></div>';
    return '<div class="chal '+k+' '+s+'"><div class="ct">'+title+'</div><div class="track" dir="ltr"><span class="goal">'+goal+'</span><span class="runner" style="left:'+Math.min(92,pos2)+'%">'+runner+'</span><span class="chaser" style="left:'+Math.max(0,(s==='won'?pos2+8:Math.min(pos2,100)-14))+'%">'+chaser+'</span></div></div>';
  }
  function toastHTML(){if(!toast)return '';return toast.split('\n').map(function(l){var i=l.indexOf(' · ');return i<0?'<div class="tl">'+esc(l)+'</div>':'<div class="bi tl"><span class="ar" lang="ar" dir="rtl">'+esc(l.slice(0,i))+'</span><span class="en" lang="en" dir="ltr">'+esc(l.slice(i+3))+'</span></div>';}).join('');}

/* ---------- card glyph: centre by ink, shrink until it fits ---------- */
function inkMetrics(span){
  var cs=getComputedStyle(span),t=span.textContent||'';
  var fs=parseFloat(cs.fontSize)||40;
  var cv=document.createElement('canvas').getContext('2d');
  cv.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
  var m=cv.measureText(t);
  var fbA=m.fontBoundingBoxAscent||fs*0.8,fbD=m.fontBoundingBoxDescent||fs*0.25;
  var pad=Math.ceil(fs*1.2),w=Math.max(8,Math.ceil(m.width)+pad*2),h=pad*2+Math.ceil(fs*2.2);
  var c2=document.createElement('canvas');c2.width=w;c2.height=h;
  var g=c2.getContext('2d');g.font=cv.font;g.textBaseline='alphabetic';g.fillStyle='#000';
  try{g.direction='rtl';}catch(e){}
  var base=pad+Math.ceil(fs);
  g.fillText(t,pad,base);
  var d=g.getImageData(0,0,w,h).data,top=-1,bot=-1,y,x;
  for(y=0;y<h;y++){for(x=0;x<w;x++){if(d[(y*w+x)*4+3]>8){if(top<0)top=y;bot=y;break;}}}
  if(top<0)return {asc:fbA,desc:fbD,fbA:fbA,fbD:fbD};
  return {asc:base-top,desc:bot-base,fbA:fbA,fbD:fbD};
}
function fitGlyph(){
  var stage=document.querySelector('.player>.cardbox .stage')||document.querySelector('.stage');
  var span=stage&&stage.querySelector('.big');
  if(!stage||!span||!span.textContent.trim())return;
  span.style.transform='';
  var i=0;
  while(i++<8){
    var im=inkMetrics(span),room=stage.clientHeight-10;
    if(im.asc+im.desc<=room)break;
    var fs=parseFloat(getComputedStyle(span).fontSize)||40;
    if(fs<=18)break;
    span.style.fontSize=Math.max(16,Math.floor(fs*room/(im.asc+im.desc)))+'px';
  }
  var m2=inkMetrics(span),cs=getComputedStyle(span);
  var lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.2;
  var r=span.getBoundingClientRect(),sr=stage.getBoundingClientRect();
  var baseY=r.top+(lh-m2.fbA-m2.fbD)/2+m2.fbA;
  var inkTop=baseY-m2.asc,inkBot=baseY+m2.desc;
  var dy=Math.round((sr.top+sr.bottom)/2-(inkTop+inkBot)/2);
  if(Math.abs(dy)>0.5)span.style.transform='translateY('+dy+'px)';
}
function queueFit(){
  requestAnimationFrame(fitGlyph);
  setTimeout(fitGlyph,140);
  try{if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitGlyph);}catch(e){}
}
  function draw(){
    if(finished)return;
    var c=cards[pos],len=cardLen(c),pctP=Math.round((pos+1)/n*100),flagged=!!(rev(c)&&(rev(c).reason==='flagged'||rev(c).reason==='both'));
    var h='<div class="wrap player"><div class="hd"><a href="#/lessons" class="muted backlink"><span class="arw">←</span><span lang="ar" dir="rtl">الدروس</span><span class="en" lang="en"> · Lessons</span></a><span class="chips"><span class="pill">'+esc(st.name)+'</span><span class="pill">'+g.pointsBalance+' pts</span><span class="pill">'+streak+'/'+S.prefs.q+' 🔥</span><span class="pill">'+g.starsBalance+' ★</span></span></div>';
    h+='<div class="prog"><i style="width:'+pctP+'%"></i></div><div class="hd"><span class="cnt"><span class="txt" lang="ar" dir="rtl">كارت '+(pos+1)+' من '+n+'</span><span class="en" lang="en"> · Card '+(pos+1)+' of '+n+'</span><span class="num">'+(pos+1)+'/'+n+'</span></span><span class="chips"><button class="mini" data-a="fm" aria-label="smaller">A−</button><button class="mini" data-a="fp" aria-label="larger">A+</button><button class="mini" data-a="snd" aria-label="sound">'+(S.prefs.sound?'🔊':'🔇')+'</button><select id="qsel" aria-label="streak">'+[2,3,5,10].map(function(v){return '<option value="'+v+'"'+(v===S.prefs.q?' selected':'')+'>⭐ كل '+v+'</option>';}).join('')+'</select></span></div>';
    h+='<div id="chal">'+chalHTML()+'</div>';
    var gl=cardGlyph(c),hafs=(c.face==='hafs'||c.type==='quran'||c.type==='sign');
    var frag=(c.type==='sign')?signFragment((c.check&&c.check.answer)||'',false):'';
    var gs=(c.type==='sign')?'min(34px,8vw)':(len<=2?'min(56vw,340px)':(len<=6?'min(32vw,200px)':(len<=14?'min(21vw,130px)':'min('+Math.round(cardFont(len)*1.4)+'px,16vw)')));
    h+='<div class="cardbox '+(flash||'')+'"><div class="hd"><b>'+bi(d.lesson.labelAr,d.lesson.labelEn)+'</b></div><div class="stage" style="min-height:'+((c.type==='sign')?'min(34vw,190px)':'min(70vw,400px)')+'"><span class="big script'+(hafs?' qface':'')+(len>14?' word':'')+(c.type==='sign'?' signcard':'')+'" style="font-size:'+gs+'" dir="rtl" lang="ar">'+((c.type==='sign'&&frag)?frag:esc(gl))+'</span></div>';
    h+=cardMeta(c);
    if(checkOpts&&c.check){var ck=c.check.kind||'custom',pr=CPROMPT[ck]||CPROMPT.custom;
      h+='<div class="cprompt bi"><span class="ar" lang="ar" dir="rtl">'+esc(pr[0])+'</span><span class="en" lang="en" dir="ltr">'+esc(pr[1])+'</span></div>';
      h+='<div class="row checkrow">'+checkOpts.map(function(v){var k=reveal?(v===reveal.answer?'right':(v===reveal.chosen?'bad':'')):'';return optBtn(v,c,k);}).join('')+'</div>';
    }
    if(reveal){var RA=reveal.answer?optLabel(reveal.answer):null,RN=RA?(RA.ar||RA.en||''):(c.nameAr||cardGlyph(c)),RE=RA?(RA.en||RA.ar||''):(c.translit||''),RS=String(c.say||c.translit||'').trim();
      h+='<div class="reveal"><div class="bi"><span class="ar" lang="ar" dir="rtl">الإجابة الصحيحة: '+esc(RN)+(RS?' ('+esc(RS)+')':'')+'</span><span class="en" lang="en" dir="ltr">Correct answer: '+esc(RE||RN)+(RS?' ('+esc(RS)+')':'')+'</span></div></div>';
    }
    h+='<div id="toast" class="toast" role="status">'+toastHTML()+'</div>';
    h+='<div class="row">'+btn('إجابة صحيحة','Correct','data-a="right"'+(reveal?' disabled':''),'good')+btn('أخطأ','Wrong','data-a="wrong"'+(reveal?' disabled':''),'bad')+'</div><div class="row" style="margin-top:8px">'+btn(flagged?'🚩 تم التعليم':'🚩 تعليم للمراجعة',flagged?'Flagged, tap to remove':'Flag for review','data-a="flag"','alt')+'</div></div>';
    h+='<div class="row navrow">'+btn('السابق','Previous','data-a="prev"','alt')+btn('التالي','Next','data-a="next"','alt')+'</div></div>';
    $app.innerHTML=h;queueFit();
    if(pos===0)document.querySelector('[data-a="prev"]').disabled=true;
    document.getElementById('qsel').onchange=function(){S.prefs.q=parseInt(this.value,10);save();draw();};
    wide();
  }
  function go(p){clearTimeout(advT);cancelAnimationFrame(raf);chal=null;checkOpts=null;reveal=null;locked=false;flash='';pos=Math.max(0,Math.min(n-1,p));draw();startChal();}
  function right(){
    if(locked||finished||answered[pos])return;answered[pos]=1;locked=true;var c=cards[pos];
    streak++;var last=pos===n-1,qHit=streak%S.prefs.q===0,pts=10,stars=qHit?1:0,won=false,msgs=[];
    var newComplete=mode==='lesson'&&last&&st.progress.completed.indexOf(d.lesson.id)<0;
    /* a lesson that is already finished awards its points once; replaying keeps the feedback only */
    var replay=mode==='lesson'&&d.lesson&&st.progress.completed.indexOf(d.lesson.id)>-1;
    if(chal&&chal.kind==='timer'&&chal.status==='running'){var r=1-chal.pct/100,b=r>=.6?15:r>=.3?10:5,bs=r>=.6?1:0;pts+=b;stars+=bs;done[pos]=1;chal.status='won';SND.win();won=true;msgs.push('⏱️ ممتاز! نجحت في تحدي التايمر (+'+b+(bs?' +1 ★':'')+')! · Timer challenge won!');if(!replay)applyReward(st,b,bs,'timer_bonus','فوز في تحدي التايمر');pts-=b;stars-=bs;if(!replay)bonusTot+=b;}
    else if(chal&&chal.status==='running'){done[pos]=1;chal.status='won';won=true;pts+=15;SND.win();msgs.push(chal.kind==='thief'?'👮‍♂️ بطل! قبض الشرطي على اللص! (+15) · Caught the thief! (+15)':'🐱 بطل! فاجأت القطة الفأر فأسقط الجبن! (+15) · Saved the cheese! (+15)');if(!replay)applyReward(st,15,0,chal.kind==='thief'?'thief_caught':'cat_mouse_saved',chal.kind==='thief'?'القبض على اللص':'إنقاذ الجبن');pts-=15;if(!replay)bonusTot+=15;}
    cancelAnimationFrame(raf);
    if(chal&&won){updChal();}
    if(!replay)applyReward(st,pts,stars-(newComplete?0:0),'correct_card','إجابة صحيحة ('+plain(c)+')');
    g.totalCorrectAnswers++;g.bestStreak=Math.max(g.bestStreak,streak);if(!replay)sess.points+=pts+bonusTot;
    var rr=rev(c);if(mode==='review'&&rr)rr.status='mastered';
    S.attempts.push({sessionId:sess.id,cardId:c.id,result:'correct',ts:new Date().toISOString()});
    SND.ok();
    if(last&&mode==='lesson'){finishLesson(newComplete);return;}
    if(last&&mode==='review'){finishLesson(false);return;}
    if(qHit)msgs.push(['ممتاز يا بطل! استمر هكذا! 🌟','أحسنت! قراءة رائعة جدًا! 🎉','ما شاء الله! أداء مذهل! 🚀','رائع! إتقان وتميز حقيقي! 🏆'][(Math.floor(streak/S.prefs.q)-1)%4]+' · '+streak+' in a row, +1 ★');
    flash='right';persist();
    if(msgs.length)say(msgs.join('\n'));else draw();
    advT=setTimeout(function(){go(pos+1);},won?1550:120);
  }
  function wrong(){
    if(locked||finished)return;var c=cards[pos];
    recordMistake(c);SND.bad();
    say('تم تسجيل الكارت «'+plain(c)+'» في قائمة مراجعة '+st.name+' · Saved to '+st.name+"'s review queue");
    revealAnswer(c,null);
  }
  function flag(){var c=cards[pos],rr=rev(c);
    if(rr&&(rr.reason==='flagged'||rr.reason==='both')){if(rr.reason==='both')rr.reason='mistake';else st.reviews=st.reviews.filter(function(x){return x!==rr;});say('تمت إزالة علامة المراجعة · Review flag removed');}
    else if(rr){rr.reason='both';rr.status='open';say('🚩 تم التعليم للمراجعة · Flagged');}
    else{st.reviews.unshift({id:uid('rv'),cardId:c.id,lessonId:c.lessonId,cardText:plain(c),reason:'flagged',mistakeCount:0,status:'open',createdAt:new Date().toISOString()});say('🚩 تم تعليم الكارت «'+plain(c)+'» للمراجعة · Flagged');}
    save();draw();}
  function finishLesson(newComplete){
    finished=true;stop();var secs=Math.max(1,Math.round((Date.now()-t0)/1000)),bonusP=0,bonusS=0,mis=Object.keys(mistakes).length,compl=0;
    if(mode==='lesson'){
      var prev=st.progress.timings.filter(function(x){return x.lessonId===d.lesson.id;})[0];
      var acc=Math.max(0,1-mis/Math.max(n,1));
      if(prev){var ps=prev.elapsedSeconds/Math.max(prev.cardsCount,1),cs=secs/Math.max(n,1),imp=(ps-cs)/Math.max(ps,.01);if(imp>=.05&&acc>=.8){bonusP=imp>=.2?20:10;bonusS=mis===0?1:0;}}
      var wasDone=st.progress.completed.indexOf(d.lesson.id)>-1;
      if(newComplete){compl=2;st.progress.completed.push(d.lesson.id);}
      if(wasDone){bonusP=0;bonusS=0;}
      if(bonusP||bonusS)applyReward(st,bonusP,bonusS,'speed_bonus','مكافأة تحسّن السرعة');
      if(compl)applyReward(st,0,compl,'lesson_complete','إتمام الدرس: '+d.lesson.labelAr);
      st.progress.timings=st.progress.timings.filter(function(x){return x.lessonId!==d.lesson.id;});st.progress.timings.unshift({lessonId:d.lesson.id,elapsedSeconds:secs,cardsCount:n,mistakesCount:mis,speedBonusPoints:bonusP,completedAt:new Date().toISOString()});
      sess.stars=compl+bonusS;
    }
    sess.points+=bonusP;persist();
    var next=null;if(mode==='lesson'){var L=allLessons(),i=L.map(function(l){return l.id;}).indexOf(d.lesson.id);next=L[i+1]||null;}
    $app.innerHTML='<div class="wrap"><div class="cardbox done"><h1>'+bi(mode==='review'?'أتممت جلسة المراجعة بنجاح! 🏆':'أحسنت! أتممت الدرس 🎉',mode==='review'?'Review session finished! 🏆':'Well done! Lesson finished 🎉')+'</h1>'+
     (compl?'<p>'+bi('+2 ★ مكافأة إتمام الدرس','+2 ★ lesson completion bonus')+'</p>':'')+(bonusP?'<p>'+bi('⚡ +'+bonusP+' نقطة لتحسّن السرعة','⚡ +'+bonusP+' pts speed bonus')+'</p>':'')+
     '<div class="stats" style="margin-top:10px"><div class="stat"><b>'+g.pointsBalance+'</b><small>النقاط · Points</small></div><div class="stat"><b>'+fmtT(secs)+'</b><small>الوقت · Time</small></div><div class="stat"><b>'+mis+'</b><small>أخطاء · Mistakes</small></div><div class="stat"><b>'+g.starsBalance+'</b><small>النجوم · Stars</small></div></div></div><div class="row">'+
     (next?'<a class="btn" href="#/lesson/'+next.id+'"><span lang="ar" dir="rtl">الدرس التالي</span><small>Next lesson</small></a>':'')+'<a class="btn alt" href="#/lessons"><span lang="ar" dir="rtl">الدروس</span><small>Lessons</small></a></div></div>';
    wide();
  }
  $app.onclick=function(e){var b=e.target.closest('[data-a]');if(!b||finished)return;var a=b.dataset.a;
    if(a==='right'){if(needCheck())showCheck();else right();}else if(a==='wrong')wrong();else if(a==='flag')flag();else if(a==='hear')hear();else if(a==='pick')pick(b.dataset.v);
    else if(a==='next'){if(pos<n-1)go(pos+1);}else if(a==='prev'){if(pos>0)go(pos-1);}
    else if(a==='fp'||a==='fm'){S.prefs.font=Math.max(.6,Math.min(1.6,(S.prefs.font||1)+(a==='fp'?.15:-.15)));save();draw();}
    else if(a==='snd'){S.prefs.sound=!S.prefs.sound;save();draw();}};
  function key(ev){if(/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)||finished)return;
    if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();right();}else if(ev.key==='x'||ev.key==='X'){wrong();}else if(ev.key==='f'||ev.key==='F'){flag();}
    else if(ev.key==='ArrowLeft'){if(pos<n-1)go(pos+1);}else if(ev.key==='ArrowRight'){if(pos>0)go(pos-1);}}
  document.addEventListener('keydown',key);
  cleanup=function(){document.removeEventListener('keydown',key);if(!finished&&(sess.points||sess.stars))persist();stop();finished=true;};
  go(pos);
}
/* ---------- backup / restore ---------- */
function draftsLine(){
  var d=[];
  try{INDEX.units.forEach(function(u){u.lessons.forEach(function(l){if(l.status==='draft')d.push(l.labelAr+' · '+l.labelEn);});});}catch(e){return '';}
  if(!d.length)return '';
  return '<p class="muted small draftlist">'+bi('دروس مسودة (وضع المعلم): '+d.length+' درسًا','Draft lessons (teacher view): '+d.length)+'</p>';
}
function backup(){
  var nM=0,nB=((S.extra&&S.extra.boards)||[]).length,nL=((S.extra&&S.extra.lib&&S.extra.lib.items)||[]).length;S.students.forEach(function(s){nM+=(s.marks||[]).length;});
  var h='<div class="wrap"><h1>'+bi('الإعدادات والنسخ الاحتياطي','Settings, backup and restore')+'</h1>';
  h+='<div class="panel"><h2>'+bi('الإعدادات','Settings')+'</h2><div class="row"><label class="chk"><input type="checkbox" id="sset-snd"'+(S.prefs.sound?' checked':'')+'> <span lang="ar" dir="rtl">الصوت</span> <small>Sound</small></label>'+
   '<label class="sm">تشجيع كل · Encouragement every<select id="sset-q">'+[2,3,5,10].map(function(v){return '<option value="'+v+'"'+(v===S.prefs.q?' selected':'')+'>'+v+'</option>';}).join('')+'</select></label>'+
   '<label class="sm">حجم الخط · Card font size<select id="sset-f">'+[[.75,'صغير · Small'],[1,'عادي · Normal'],[1.25,'كبير · Large'],[1.5,'كبير جدًا · Extra large']].map(function(v){return '<option value="'+v[0]+'"'+(Math.abs((S.prefs.font||1)-v[0])<.08?' selected':'')+'>'+v[1]+'</option>';}).join('')+'</select></label></div>'+
   '<p class="muted small">الطلاب '+S.students.length+' · سبورات '+nB+' · عناصر المكتبة '+nL+' · علامات المصحف '+nM+'<br>Students '+S.students.length+' · Boards '+nB+' · Library items '+nL+' · Mushaf marks '+nM+'</p>'+draftsLine()+
   '<div class="row"><button class="btn alt" data-b="wipe"><span lang="ar" dir="rtl">مسح كل البيانات من هذا الجهاز</span><small>Erase all data on this device</small></button></div></div>';
  h+='<div class="panel"><h2>'+bi('ملف JSON واحد','One JSON file')+'</h2><p class="muted">يحفظ الطلاب والنقاط والنجوم والدروع وقوائم المراجعة والسجل، وكذلك بطاقات المكتبة وروابطها ومجلداتها. ملفات PDF مش داخلة في النسخة الاحتياطية وتبقى على هذا الجهاز. · Saves students, points, stars, shields, review lists and logs, plus library cards, links and folders. PDF files are not in the backup and stay on this device.</p><div class="row">'+btn('تنزيل النسخة','Download backup','data-b="dl"')+'<label class="btn alt" style="margin:0;font-weight:600" for="rf"><span lang="ar" dir="rtl">استعادة من ملف</span><small>Restore from file</small></label><input type="file" id="rf" accept="application/json,.json" hidden></div></div></div>';
  $app.innerHTML=h;
  var sn=document.getElementById('sset-snd');if(sn)sn.onchange=function(){S.prefs.sound=sn.checked;save();};
  var sq=document.getElementById('sset-q');if(sq)sq.onchange=function(){S.prefs.q=parseInt(sq.value,10);save();};
  var sf=document.getElementById('sset-f');if(sf)sf.onchange=function(){S.prefs.font=parseFloat(sf.value);save();};
  $app.onclick=function(e){var b=e.target.closest('[data-b]');if(!b)return;
    if(b.dataset.b==='wipe'){if(confirm('مسح كل بيانات Digital Tutor من هذا الجهاز؟ لا يمكن التراجع. نزّل نسخة احتياطية أولًا.\nErase ALL Digital Tutor data on this device? This cannot be undone. Download a backup first.')&&confirm('متأكد؟ · Really erase everything?')){S=blank();save();alert('تم المسح · Erased');location.hash='#/';route();}return;}
    if(b.dataset.b==='dl'){var data={app:'digital-tutor',schemaVersion:2,exportedAt:new Date().toISOString(),data:S};
      var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));a.download='digital-tutor-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();}};
  document.getElementById('rf').onchange=function(ev){var f=ev.target.files[0];if(!f)return;var r=new FileReader();
    r.onload=function(){try{var o=JSON.parse(r.result);if(o.app!=='digital-tutor'||!o.data||o.data.v!==2)throw new Error('x');
      if(!confirm('استبدال كل البيانات الحالية بالنسخة؟\nReplace all current data with this backup?'))return;S=Object.assign(blank(),o.data);S.students.forEach(normStudent);save();alert('تمت الاستعادة · Restored');location.hash='#/';route();}
      catch(e){alert('الملف مش نسخة صحيحة من Digital Tutor.\nThis is not a valid Digital Tutor backup.');}};r.readAsText(f);};
}
window.DT={S:function(){return S;},save:save,active:active,esc:esc,bi:bi,btn:btn,app:$app,fetchJSON:fetchJSON,setCleanup:function(f){cleanup=f;},uid:uid,bindPicker:bindPicker,studentPicker:studentPicker};
window.addEventListener('hashchange',route);
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#/lesson/"],a[href^="#/review"]');if(a&&a.getAttribute('href')===location.hash){e.preventDefault();route();}});
fetchJSON('data/index.json').then(function(i){INDEX=normMarks(i);return fetchJSON('data/signs-context.json').then(function(x){SIGNCTX=x||{};}).catch(function(){SIGNCTX={};});}).then(function(){route();}).catch(function(e){$app.textContent='Failed to load: '+e.message;});
})();
