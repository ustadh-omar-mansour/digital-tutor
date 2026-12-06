(function(){
'use strict';
var D=window.DT,esc=D.esc;
var PAL_DAY=[['#14213d','كحلي','Navy'],['#111827','أسود','Black'],['#dc2626','أحمر','Red'],['#2563eb','أزرق','Blue'],['#16a34a','أخضر','Green'],['#7c3aed','بنفسجي','Purple'],['#ea580c','برتقالي','Orange'],['#b45309','ذهبي داكن','Dark Gold'],
['#0c3d22','أخضر الزمرد','Deep Green'],['#EA6113','ذهبي','Gold'],['#be185d','وردي غامق','Magenta'],['#0891b2','تركوازي','Teal'],['#65a30d','ليموني','Lime'],['#6b7280','رمادي','Gray'],['#92400e','بني','Brown'],['#e11d48','قرمزي','Rose'],
['#fecaca','وردي فاتح','Pastel Red'],['#fed7aa','خوخي','Pastel Orange'],['#fde68a','أصفر فاتح','Pastel Yellow'],['#bbf7d0','أخضر فاتح','Pastel Green'],['#bae6fd','أزرق فاتح','Pastel Blue'],['#ddd6fe','بنفسجي فاتح','Pastel Purple'],['#fbcfe8','زهري فاتح','Pastel Pink'],['#e5e7eb','رمادي فاتح','Pastel Gray'],
['#fff200','هايلايتر أصفر','Highlighter Yellow'],['#ff7ad9','هايلايتر وردي','Highlighter Pink'],['#5eead4','هايلايتر أخضر مائي','Highlighter Aqua'],['#a3e635','هايلايتر ليموني','Highlighter Lime']];
var PAL_NIGHT=[['#f8fafc','أبيض طباشيري','Chalk White'],['#facc15','أصفر ذهبي','Gold'],['#38bdf8','سماوي مضيء','Sky Blue'],['#4ade80','أخضر فاتح','Mint'],['#fb7185','وردي مرجاني','Coral'],['#c084fc','بنفسجي ناعم','Lavender'],['#fb923c','برتقالي دافئ','Peach'],['#94a3b8','رمادي فاتح','Light Gray'],
['#fef3c7','كريمي طباشيري','Cream Chalk'],['#fcd34d','عسلي','Honey'],['#f472b6','وردي','Pink'],['#22d3ee','سماوي','Cyan'],['#a3e635','ليموني','Lime'],['#d1d5db','فضي','Silver'],['#d6a77a','بني فاتح','Tan'],['#f43f5e','أحمر وردي','Rose'],
['#fecdd3','وردي باهت','Soft Red'],['#fed7aa','خوخي باهت','Soft Orange'],['#fef08a','أصفر باهت','Soft Yellow'],['#bbf7d0','أخضر باهت','Soft Green'],['#bfdbfe','أزرق باهت','Soft Blue'],['#e9d5ff','بنفسجي باهت','Soft Purple'],['#fbcfe8','زهري باهت','Soft Pink'],['#f1f5f9','أبيض ناعم','Soft White'],
['#fde047','هايلايتر أصفر','Highlighter Yellow'],['#f0abfc','هايلايتر وردي','Highlighter Pink'],['#2dd4bf','هايلايتر أخضر مائي','Highlighter Aqua'],['#bef264','هايلايتر ليموني','Highlighter Lime']];
var PAL_GROUPS=[['أساسية','Core',0,8],['إضافية','More',8,16],['فاتحة','Pastel',16,24],['هايلايتر','Highlighter',24,28]];
var NOTE={yellow:'#fef08a',mint:'#bbf7d0',sky:'#bae6fd',pink:'#fbcfe8',lavender:'#e9d5ff'};
var WIDTHS=[[3,'رفيع','Thin'],[6,'متوسط','Medium'],[11,'عريض','Thick'],[18,'عريض جدًا','Extra thick']];
var SIZES=[[26,'صغير','Small'],[36,'متوسط','Medium'],[48,'كبير','Large'],[64,'عنوان','Title']];
var FACES=[['hafs','مصحف','Quran HAFS',"'DT Uthmanic HAFS','DT Amiri',serif"],['naskh','نسخ','Naskh',"'DT Amiri',serif"],['ruqaa','رقعة','Ruqaa',"'DT Ruqaa',serif"],['kufi','كوفي','Kufi',"'DT Kufi',serif"]];
var PAGES={day:['نهاري','Day','#ffffff'],night:['ليلي','Night','#15242b'],cream:['كريمي','Cream','#fdf6e3']};
var LAYOUTS={plain:['سادة','Plain'],grid:['مربعات','Grid'],lined:['أسطر','Lined'],dotted:['نقاط','Dotted']};
var T={tool:'pen',color:null,width:6,size:36,face:'hafs',sel:null,undo:[],redo:[],ruler:false,panel:false};
var V={s:1,tx:0,ty:0};
var cv,cx,lv,lx,wrapEl,ovEl,stripEl,timerBox,rafId=0,DPR=1;
var live=null,drag=null,pointers={},penDown=false,lastP=null,lastT=0,laser=[],laserRaf=0;
var timerOn=false,timerStart=0,timerAcc=0,timerInt=0;
var IMG={};
function faceCss(k){for(var i=0;i<FACES.length;i++)if(FACES[i][0]===k)return FACES[i][3];return FACES[0][3];}
/* ---------- data ---------- */
function boards(){var s=D.S();s.extra=s.extra||{};if(!s.extra.boards||!s.extra.boards.length){s.extra.boards=[mk('السبورة الأولى')];s.extra.boardId=s.extra.boards[0].id;}return s.extra.boards;}
function mk(name){return {id:D.uid('wb'),name:name,pageColor:'cream',pageLayout:'lined',objs:[],w:null,h:null,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};}
function cur(){var b=boards(),id=D.S().extra.boardId;return b.filter(function(x){return x.id===id;})[0]||b[0];}
function world(){var b=cur();return {w:b.w||1000,h:b.h||640};}
function night(){return cur().pageColor==='night';}
function col(){return T.color||(night()?PAL_NIGHT[0][0]:PAL_DAY[0][0]);}
function commit(){var b=cur();b.updatedAt=new Date().toISOString();D.save();}
function snap(){T.undo.push(cur().objs.slice());if(T.undo.length>60)T.undo.shift();T.redo=[];}
/* ---------- canvas ---------- */
function cssVar(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#000';}
function resize(){
  if(!wrapEl)return;
  DPR=Math.max(1,Math.min(2.5,window.devicePixelRatio||1));
  var r=wrapEl.getBoundingClientRect(),w=Math.max(200,r.width),h=Math.max(200,r.height);
  var bb0=cur();
  if(!bb0.w||!bb0.h){
    if(r.width>50&&r.height>50){bb0.w=1000;bb0.h=Math.max(400,Math.min(2600,Math.round(1000*h/w)));commit();}
  }
  [cv,lv].forEach(function(c){c.width=Math.round(w*DPR);c.height=Math.round(h*DPR);c.style.width=w+'px';c.style.height=h+'px';});
  fit();
  draw();
}
function fit(){
  var bb=cur();
  if(!bb.w)bb.w=1000;
  var r=wrapEl.getBoundingClientRect();
  if(r.width>50&&r.height>50&&!bb.h){
    bb.h=Math.max(400,Math.min(2600,Math.round(1000*r.height/r.width)));commit();
  }
  var W=world().w,H=world().h;
  var s=Math.min(r.width/W,r.height/H);
  V.s=s;V.tx=(r.width-W*s)/2;V.ty=(r.height-H*s)/2;
  draw();
}
function toWorld(e){
  var r=cv.getBoundingClientRect();
  return [((e.clientX-r.left)-V.tx)/V.s,((e.clientY-r.top)-V.ty)/V.s];
}
function paintPage(g,b,W,H){
  g.fillStyle=PAGES[b.pageColor][2];g.fillRect(0,0,W,H);
  if(b.bg&&b.bg.kind==='mushaf'&&b.bg.lines&&b.bg.lines.length){paintMushaf(g,b,W,H);return;}
  if(b.bg&&b.bg.kind==='image'&&IMG['bg'+b.id]){g.drawImage(IMG['bg'+b.id],0,0,W,H);return;}
  var line=b.pageColor==='night'?'rgba(255,255,255,.10)':b.pageColor==='cream'?'#e3d4b4':'#dbe6f4';
  g.strokeStyle=line;g.lineWidth=1.2;var i,j;
  if(b.pageLayout==='grid'){for(i=40;i<W;i+=40){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}for(j=40;j<H;j+=40){g.beginPath();g.moveTo(0,j);g.lineTo(W,j);g.stroke();}}
  if(b.pageLayout==='lined'){for(j=56;j<H;j+=48){g.beginPath();g.moveTo(0,j);g.lineTo(W,j);g.stroke();}}
  if(b.pageLayout==='dotted'){g.fillStyle=line;for(i=32;i<W;i+=34)for(j=32;j<H;j+=34){g.beginPath();g.arc(i,j,1.9,0,7);g.fill();}}
}
function paintMushaf(g,b,W,H){
  var L=b.bg.lines,n=L.length,pad=Math.min(W,H)*0.06;
  var size=Math.min(W*0.055,(H-pad*2)/n*0.82);
  g.fillStyle=b.pageColor==='night'?'#f1e8cf':'#14213d';
  g.font=size+'px "DT Uthmanic HAFS","DT Amiri",serif';
  g.textAlign='center';g.textBaseline='middle';g.direction='rtl';
  for(var i=0;i<n;i++){g.fillText(L[i],W/2,pad+size*0.9+i*((H-pad*2)/n));}
  g.textAlign='left';g.textBaseline='top';g.direction='ltr';
}
function measure(g){return g;}
function textBox(o){
  var g=cx;g.save();g.setTransform(1,0,0,1,0,0);
  g.font=o.size+'px '+faceCss(o.f);
  var lines=String(o.text||'').split('\n'),w=0;
  lines.forEach(function(l){w=Math.max(w,g.measureText(l).width);});
  g.restore();
  return {x:o.x,y:o.y,w:Math.max(w,10),h:lines.length*o.size*1.45};
}
function paintObj(g,o){
  g.save();g.lineCap='round';g.lineJoin='round';
  if(o.t==='stroke'){
    if(o.brush){var P=o.pts,i,a,b;for(i=1;i<P.length;i++){a=P[i-1];b=P[i];g.strokeStyle=o.color;g.lineWidth=Math.max(0.8,((a[2]||o.w)+(b[2]||o.w))/2);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}if(P.length===1){g.fillStyle=o.color;g.beginPath();g.arc(P[0][0],P[0][1],(P[0][2]||o.w)/2,0,7);g.fill();}}
    else{g.strokeStyle=o.color;g.lineWidth=o.hl?o.w*2.5:o.w;g.globalAlpha=o.hl?.38:1;g.beginPath();o.pts.forEach(function(p,k){k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});if(o.pts.length===1)g.lineTo(o.pts[0][0]+.1,o.pts[0][1]);g.stroke();g.globalAlpha=1;}
  } else if(o.t==='line'){g.strokeStyle=o.color;g.lineWidth=o.w;g.beginPath();g.moveTo(o.x1,o.y1);g.lineTo(o.x2,o.y2);g.stroke();}
  else if(o.t==='circle'){g.strokeStyle=o.color;g.fillStyle=o.color;g.lineWidth=o.w;g.beginPath();g.ellipse((o.x1+o.x2)/2,(o.y1+o.y2)/2,Math.abs(o.x2-o.x1)/2,Math.abs(o.y2-o.y1)/2,0,0,7);g.globalAlpha=.12;g.fill();g.globalAlpha=1;g.stroke();}
  else if(o.t==='rect'){g.strokeStyle=o.color;g.fillStyle=o.color;g.lineWidth=o.w;g.beginPath();g.rect(Math.min(o.x1,o.x2),Math.min(o.y1,o.y2),Math.abs(o.x2-o.x1),Math.abs(o.y2-o.y1));g.globalAlpha=.12;g.fill();g.globalAlpha=1;g.stroke();}
  else if(o.t==='text'){g.fillStyle=o.color;g.font=o.size+'px '+faceCss(o.f);g.textBaseline='top';g.direction='rtl';g.textAlign='right';String(o.text||'').split('\n').forEach(function(l,i){g.fillText(l,o.x,o.y+i*o.size*1.45);});g.textAlign='left';g.direction='ltr';}
  else if(o.t==='note'){g.fillStyle=NOTE[o.c]||NOTE.yellow;g.fillRect(o.x,o.y,o.w,o.h);g.fillStyle='#2b2b2b';g.font=Math.min(26,Math.max(14,o.w/9))+'px '+faceCss(o.f);g.textBaseline='top';wrapText(g,String(o.text||''),o.x+10,o.y+10,o.w-20,26);}
  else if(o.t==='image'||o.t==='sticker'){
    if(o.t==='sticker'){g.fillStyle=o.color;g.font=o.w+'px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(o.k,o.x+o.w/2,o.y+o.h/2);}
    else{var im=IMG[o.id];if(im&&im.complete)g.drawImage(im,o.x,o.y,o.w,o.h);}
  }
  g.restore();
}
function wrapText(g,t,x,y,maxw,lh){
  var words=String(t).split(/\s+/),line='',yy=y;
  for(var i=0;i<words.length;i++){var test=line?line+' '+words[i]:words[i];if(g.measureText(test).width>maxw&&line){g.fillText(line,x,yy);line=words[i];yy+=lh;}else line=test;}
  if(line)g.fillText(line,x,yy);
}
function draw(){
  if(!cx)return;
  var b=cur(),W=world().w,H=world().h;
  cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);
  cx.setTransform(DPR*V.s,0,0,DPR*V.s,DPR*V.tx,DPR*V.ty);
  paintPage(cx,b,W,H);
  b.objs.forEach(function(o){try{paintObj(cx,o);}catch(e){}});
  if(T.sel){var so=b.objs.filter(function(o){return o.id===T.sel;})[0];if(so){var bb=bbox(so);cx.save();cx.strokeStyle=cssVar('--coral')||'#EA6113';cx.setLineDash([6,5]);cx.lineWidth=1.6/V.s;cx.strokeRect(bb.x-4,bb.y-4,bb.w+8,bb.h+8);cx.restore();}}
  placeEditor();
  drawLive();
}
function drawLive(){
  if(!lx)return;
  lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,lv.width,lv.height);
  if(!live&&!laser.length)return;
  lx.setTransform(DPR*V.s,0,0,DPR*V.s,DPR*V.tx,DPR*V.ty);
  if(live)paintObj(lx,live);
  if(laser.length){
    for(var i=1;i<laser.length;i++){lx.strokeStyle='rgba(234,97,19,'+(i/laser.length*0.85)+')';lx.lineWidth=6;lx.lineCap='round';lx.beginPath();lx.moveTo(laser[i-1][0],laser[i-1][1]);lx.lineTo(laser[i][0],laser[i][1]);lx.stroke();}
  }
  if(T.tool==='spot'&&lastP){
    lx.save();lx.setTransform(1,0,0,1,0,0);
    var r=cv.getBoundingClientRect();
    lx.fillStyle='rgba(0,0,0,.55)';lx.fillRect(0,0,lv.width,lv.height);
    lx.globalCompositeOperation='destination-out';
    var px=(lastP[0]*V.s+V.tx)*DPR,py=(lastP[1]*V.s+V.ty)*DPR,rad=110*DPR;
    var gr=lx.createRadialGradient(px,py,rad*0.45,px,py,rad);
    gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');
    lx.fillStyle=gr;lx.beginPath();lx.arc(px,py,rad,0,7);lx.fill();
    lx.globalCompositeOperation='source-over';lx.restore();
  }
}
function raf(){if(rafId)return;rafId=requestAnimationFrame(function(){rafId=0;drawLive();});}
function bbox(o){
  if(o.t==='stroke'){var xs=[],ys=[];o.pts.forEach(function(p){xs.push(p[0]);ys.push(p[1]);});return {x:Math.min.apply(0,xs),y:Math.min.apply(0,ys),w:Math.max.apply(0,xs)-Math.min.apply(0,xs),h:Math.max.apply(0,ys)-Math.min.apply(0,ys)};}
  if(o.t==='line'||o.t==='circle'||o.t==='rect')return {x:Math.min(o.x1,o.x2),y:Math.min(o.y1,o.y2),w:Math.abs(o.x2-o.x1),h:Math.abs(o.y2-o.y1)};
  if(o.t==='text')return textBox(o);
  return {x:o.x,y:o.y,w:o.w,h:o.h};
}
function hitTest(o,p){
  var b=bbox(o),pad=8;
  if(o.t==='stroke'){for(var i=0;i<o.pts.length;i++){var q=o.pts[i],w=(q[2]||o.w)/2+6;if(Math.hypot(p[0]-q[0],p[1]-q[1])<w)return true;}return false;}
  return p[0]>=b.x-pad&&p[0]<=b.x+b.w+pad&&p[1]>=b.y-pad&&p[1]<=b.y+b.h+pad;
}
function pick(p){var o=cur().objs;for(var i=o.length-1;i>=0;i--){if(hitTest(o[i],p))return o[i];}return null;}
/* ---------- tools ---------- */
function brushW(base,speed,pressure){
  var f;
  if(pressure&&pressure>0&&Math.abs(pressure-0.5)>0.01)f=Math.min(1.7,Math.max(.22,pressure*1.9));
  else if(!speed)f=1.1;
  else f=speed>1600?.32:speed>1000?.52:speed>550?.78:speed>250?1.05:1.3;
  return Math.max(1,base*1.15*f);
}
function addText(p){
  var b=cur();snap();
  var o={id:D.uid('o'),t:'text',x:p[0],y:p[1],text:'',size:Math.max(10,Math.round(T.size/(V.s||1))),color:col(),f:T.face};
  b.objs.push(o);T.sel=o.id;commit();draw();
  openEditor(o);
}
var openEd=null,openObj=null;
function edGeom(o){
  var px=(o.x*V.s)+V.tx,py=(o.y*V.s)+V.ty;
  var pageL=V.tx+4,pageR=(world().w*V.s)+V.tx-4;
  px=Math.min(Math.max(px,pageL+60),pageR);
  var room=Math.max(120,Math.min(320,px-pageL));
  return {px:px,py:py,left:px-room,w:room,fs:Math.max(12,Math.round(o.size*(V.s||1)))};
}
function placeEditor(){
  if(!openEd||!openObj)return;
  var g=edGeom(openObj);
  openEd.style.left=g.left+'px';openEd.style.top=g.py+'px';openEd.style.font=g.fs+'px '+faceCss(openObj.f);
  fitEditor();
}
/* keep the typing box readable and above the keyboard: grow it to the text, then pull it into the visible band */
function fitEditor(){
  var ed=openEd;if(!ed||!ovEl)return;
  var vv=window.visualViewport,visH=vv?vv.height:window.innerHeight,offT=vv?vv.offsetTop:0;
  var box=ovEl.getBoundingClientRect();
  var pageW=Math.max(160,box.width-8);
  var g=document.createElement('canvas').getContext('2d');
  g.font=ed.style.font;
  var need=160;
  String(ed.value||'').split('\n').forEach(function(l){need=Math.max(need,Math.ceil(g.measureText(l||' ').width)+18);});
  var w=Math.min(pageW,need);
  ed.style.width=w+'px';
  var left=Math.min(Math.max(4,(parseFloat(ed.style.left)||0)),Math.max(4,box.width-w-4));
  ed.style.left=left+'px';
  ed.style.height='auto';
  var maxH=Math.max(88,Math.min(box.height-8,Math.round(visH*0.42)));
  var h=Math.min(ed.scrollHeight,maxH);
  ed.style.height=h+'px';
  ed.style.overflowY=ed.scrollHeight>maxH+1?'auto':'hidden';
  var r=ed.getBoundingClientRect();
  var over=r.bottom-(offT+visH-10);
  if(over>0){var top=Math.max(2,(parseFloat(ed.style.top)||0)-over);ed.style.top=top+'px';}
}
function noScroll(){
  try{if(wrapEl){wrapEl.scrollLeft=0;wrapEl.scrollTop=0;}if(ovEl){ovEl.scrollLeft=0;ovEl.scrollTop=0;}}catch(e){}
  try{var se=document.scrollingElement;if(se&&se.scrollLeft)se.scrollLeft=0;}catch(e){}
}
function openEditor(o){
  var ed=document.createElement('textarea');
  ed.className='bedit';ed.dir='rtl';ed.value=o.text||'';
  ed.placeholder='اكتب هنا · Type here';
  ed.setAttribute('aria-label','اكتب هنا · Type here');
  if(!o.color)o.color=col();
  ed.rows=1;
  var g0=edGeom(o);
  ed.style.font=g0.fs+'px '+faceCss(o.f);
  ed.style.maxWidth='100%';
  ed.style.left=g0.left+'px';ed.style.top=g0.py+'px';
  ovEl.appendChild(ed);
  openEd=ed;openObj=o;
  noScroll();
  fitEditor();
  ed.addEventListener('input',fitEditor);
  if(window.visualViewport){window.visualViewport.addEventListener('resize',fitEditor);window.visualViewport.addEventListener('scroll',fitEditor);}
  try{cv.style.willChange='transform';lv.style.willChange='transform';}catch(e){}
  requestAnimationFrame(function(){draw();});
  setTimeout(function(){draw();},160);
  var closed=false,armed=false;
  setTimeout(function(){armed=true;},200);
  function close(save){
    if(closed)return;closed=true;
    var v=ed.value;ed.removeEventListener('input',fitEditor);
    if(window.visualViewport){window.visualViewport.removeEventListener('resize',fitEditor);window.visualViewport.removeEventListener('scroll',fitEditor);}
    ed.remove();if(openEd===ed){openEd=null;openObj=null;}
    try{cv.style.willChange='';lv.style.willChange='';}catch(e){}
    if(!save||!v.trim()){cur().objs=cur().objs.filter(function(x){return x!==o;});T.sel=null;}
    else o.text=v;
    commit();draw();
  }
  ed.onblur=function(){if(!armed)return;close(true);};
  ed.onkeydown=function(e){
    if(e.key==='Escape'){e.preventDefault();close(false);}
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();close(true);}
    if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();close(true);}
  };
  setTimeout(function(){try{ed.focus({preventScroll:true});ed.select();}catch(err){try{ed.focus();}catch(e2){}}noScroll();},40);
}
function addNote(){
  var b=cur();snap();
  var o={id:D.uid('o'),t:'note',x:Math.max(20,world().w*0.3),y:Math.max(20,world().h*0.2),w:220,h:160,c:'yellow',text:'',f:T.face};
  b.objs.push(o);T.sel=o.id;T.tool='select';commit();draw();openEditor(o);
}
function addImageFile(f,asBg){
  var r=new FileReader();
  r.onload=function(){var im=new Image();im.onload=function(){
    if(asBg){var b=cur();var c=document.createElement('canvas');c.width=Math.min(1400,im.width);c.height=c.width*im.height/im.width;c.getContext('2d').drawImage(im,0,0,c.width,c.height);b.bg={kind:'image'};IMG['bg'+b.id]=im;commit();draw();return;}
    var s=Math.min(1,1200/Math.max(im.width,im.height)),c2=document.createElement('canvas');c2.width=Math.round(im.width*s);c2.height=Math.round(im.height*s);
    c2.getContext('2d').drawImage(im,0,0,c2.width,c2.height);
    var src=c2.toDataURL('image/jpeg',.82),w=Math.min(400,c2.width),h=w*c2.height/c2.width;
    snap();var o={id:D.uid('o'),t:'image',src:src,x:world().w*0.25,y:world().h*0.2,w:w,h:h};
    var img=new Image();img.src=src;IMG[o.id]=img;
    cur().objs.push(o);T.sel=o.id;T.tool='select';commit();draw();
  };im.src=r.result;};
  r.readAsDataURL(f);
}
function mushafBg(){
  var v=prompt('رقم صفحة المصحف (١-٦٠٤) · Mushaf page number (1-604)','1');
  if(!v)return;var p=parseInt(v,10);if(!(p>=1&&p<=604))return;
  toast('بيجيب الصفحة… · Loading page…');
  fetch('https://api.quran.com/api/v4/verses/by_page/'+p+'?words=true&word_fields=text_uthmani,line_number&per_page=50')
    .then(function(r){return r.json();}).then(function(j){
      var lines={};
      (j.verses||[]).forEach(function(v2){(v2.words||[]).forEach(function(w){if(w.line_number&&w.text_uthmani){lines[w.line_number]=(lines[w.line_number]||'')+' '+w.text_uthmani;}});});
      var arr=Object.keys(lines).sort(function(a,b){return a-b;}).map(function(k){return lines[k].trim();});
      if(!arr.length){toast('مفيش بيانات للصفحة · No line data');return;}
      var b=cur();b.bg={kind:'mushaf',page:p,lines:arr};commit();draw();
      toast('صفحة '+p+' تحت الرسم · Page '+p+' under the ink');
    }).catch(function(e){toast('مش قادر أجيب الصفحة · Could not load: '+e.message);});
}
function eraseAt(p){
  var b=cur(),before=b.objs.length;
  b.objs=b.objs.filter(function(o){return !hitTest(o,p);});
  if(b.objs.length!==before){commit();draw();}
}
/* ---------- export ---------- */
function renderTo(scale,cb){
  var b=cur(),W=world().w,H=world().h;
  var c=document.createElement('canvas');c.width=W*scale;c.height=H*scale;
  var g=c.getContext('2d');g.setTransform(scale,0,0,scale,0,0);
  paintPage(g,b,W,H);
  b.objs.forEach(function(o){paintObj(g,o);});
  cb(c);
}
function dl(bl,ext){var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='digital-tutor-board-'+new Date().toISOString().slice(0,10)+'.'+ext;document.body.appendChild(a);a.click();a.remove();}
function preloadFaces(cb){
  if(!document.fonts||!document.fonts.load){if(cb)cb();return;}
  Promise.all(FACES.map(function(f){return document.fonts.load('48px '+f[3].split(',')[0]);}))
    .then(function(){return document.fonts.ready;})
    .then(function(){draw();if(cb)cb();}).catch(function(){if(cb)cb();});
}
function fontsReady(cb){
  if(!document.fonts||!document.fonts.load)return cb();
  Promise.all(FACES.map(function(f){return document.fonts.load('36px '+f[3].split(',')[0]);})).then(function(){document.fonts.ready.then(cb);}).catch(cb);
}
function exportPng(){fontsReady(function(){renderTo(2,function(c){c.toBlob(function(bl){dl(bl,'png');});});});}
function buildPdf(jpg,iw,ih,pw,ph){
  function enc(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a;}
  var parts=[],len=0,offs={};
  function push(x){var bb=typeof x==='string'?enc(x):x;parts.push(bb);len+=bb.length;}
  function obj(n,body,stream){offs[n]=len;push(n+' 0 obj\n'+body+'\n');if(stream){push('stream\n');push(stream);push('\nendstream\n');}push('endobj\n');}
  push('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  obj(4,'<< /Type /XObject /Subtype /Image /Width '+iw+' /Height '+ih+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>',jpg);
  var content='q\n'+pw+' 0 0 '+ph+' 0 0 cm\n/Im0 Do\nQ\n';
  obj(5,'<< /Length '+content.length+' >>',content);
  var xref=len,x='xref\n0 6\n0000000000 65535 f \n';
  for(var i=1;i<=5;i++){x+=('0000000000'+offs[i]).slice(-10)+' 00000 n \n';}
  push(x);push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  var out=new Uint8Array(len),p=0;
  for(var k=0;k<parts.length;k++){out.set(parts[k],p);p+=parts[k].length;}
  return out;
}
function exportPdf(){
  fontsReady(function(){renderTo(3,function(c){
    var j=c.toDataURL('image/jpeg',.92),b64=j.split(',')[1],bin=atob(b64),bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    var W=world().w,H=world().h,maxw=842,maxh=595,s=Math.min(maxw/W,maxh/H),pw=Math.round(W*s),ph=Math.round(H*s);
    dl(new Blob([buildPdf(bytes,c.width,c.height,pw,ph)],{type:'application/pdf'}),'pdf');
  });});
}
function thumb(b,px){
  var W=b.w||1000,H=b.h||640,c=document.createElement('canvas');
  c.width=px;c.height=Math.round(px*H/W);
  var g=c.getContext('2d');g.setTransform(px/W,0,0,px/W,0,0);
  var saved={};saved.id=null;
  paintPage(g,b,W,H);b.objs.forEach(function(o){paintObj(g,o);});
  return c.toDataURL('image/jpeg',.6);
}
/* ---------- toolbar ---------- */
function toolBtn(k,ar,en){return '<button class="bt-b'+(T.tool===k?' on':'')+'" data-tool="'+k+'"><span lang="ar" dir="rtl">'+ar+'</span><small>'+en+'</small></button>';}
function actBtn(a,ar,en,extra){return '<button class="bt-b" data-b="'+a+'"'+(extra||'')+'><span lang="ar" dir="rtl">'+ar+'</span><small>'+en+'</small></button>';}
function sideBtn(k,ar){return '<button class="bsb'+(T.tool===k?' on':'')+'" data-tool="'+k+'" aria-label="'+ar+'"><span lang="ar" dir="rtl">'+ar+'</span></button>';}
function sideAct(a,ar){return '<button class="bsb" data-b="'+a+'" aria-label="'+ar+'"><span lang="ar" dir="rtl">'+ar+'</span></button>';}
function closePal(){var pp=document.getElementById('bpal');if(pp)pp.hidden=true;}
/* ---------- full screen ---------- */
function fsOn(){var s=D.S();s.extra=s.extra||{};return !!s.extra.boardFs;}
function fsBtn(){
  var on=fsOn();
  return '<button class="bsb'+(on?' on':'')+'" data-b="fs" aria-label="'+(on?'خروج من ملء الشاشة · Exit full screen':'ملء الشاشة · Full screen')+'" title="'+(on?'خروج · Exit':'ملء الشاشة · Full screen')+'"><span lang="ar" dir="rtl">'+(on?'خروج':'ملء الشاشة')+'</span></button>';
}
function fsApply(on){
  document.body.classList.toggle('bfs',on);
  var s=D.S();s.extra=s.extra||{};s.extra.boardFs=on;D.save();
  [0,90,240,500,900].forEach(function(t){setTimeout(function(){if(!wrapEl)return;resize();draw();},t);});
  renderToolbar();
}
function fsExitApi(){
  var el=document.fullscreenElement||document.webkitFullscreenElement;
  var ex=document.exitFullscreen||document.webkitExitFullscreen;
  if(el&&ex){try{ex.call(document);}catch(e){}}
}
function fsToggle(){
  var on=!fsOn();
  if(on){
    var el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;
    if(req){try{var p=req.call(el);if(p&&p.catch)p.catch(function(){});}catch(e){}}
  }else fsExitApi();
  fsApply(on);
}
function fsSync(){
  var el=document.fullscreenElement||document.webkitFullscreenElement;
  if(!el&&fsOn())fsApply(false);
}
document.addEventListener('fullscreenchange',fsSync);
document.addEventListener('webkitfullscreenchange',fsSync);
function palPop(){return '<div class="bpal" id="bpal" hidden>'+PAL_GROUPS.map(function(g){return '<div class="palg"><small><span lang="ar" dir="rtl">'+g[0]+'</span></small><div class="palr">'+pal().slice(g[2],g[3]).map(function(p){return '<button class="cdot'+(p[0]===col()?' on':'')+'" data-c="'+p[0]+'" style="background:'+p[0]+'" title="'+p[2]+'" aria-label="'+p[2]+'"></button>';}).join('')+'</div></div>';}).join('')+'</div>';}
function sheet(){
  var b=cur();
  return '<div class="btb'+(T.panel?' open':'')+'" id="btb">'+
   '<button class="bhandle" data-b="panel"><span class="hico">⌃</span><span lang="ar" dir="rtl">المزيد</span><small>More</small></button>'+
   '<div class="bpanel">'+
    '<div class="brow">'+
      '<label class="sm">سُمك · Width<select id="bw">'+WIDTHS.map(function(w){return '<option value="'+w[0]+'"'+(T.width===w[0]?' selected':'')+'>'+w[1]+'</option>';}).join('')+'</select></label>'+
      '<label class="sm">حجم · Size<select id="bsz">'+SIZES.map(function(w){return '<option value="'+w[0]+'"'+(T.size===w[0]?' selected':'')+'>'+w[1]+'</option>';}).join('')+'</select></label>'+
      '<label class="sm">الخط · Calligraphy<select id="bfc">'+FACES.map(function(f){return '<option value="'+f[0]+'"'+(T.face===f[0]?' selected':'')+'>'+f[1]+' · '+f[2]+'</option>';}).join('')+'</select></label>'+
      '<label class="sm">الصفحة · Page<select id="bpc">'+Object.keys(PAGES).map(function(k){return '<option value="'+k+'"'+(b.pageColor===k?' selected':'')+'>'+PAGES[k][0]+'</option>';}).join('')+'</select></label>'+
      '<label class="sm">التخطيط · Layout<select id="bpl">'+Object.keys(LAYOUTS).map(function(k){return '<option value="'+k+'"'+(b.pageLayout===k?' selected':'')+'>'+LAYOUTS[k][0]+'</option>';}).join('')+'</select></label>'+
    '</div>'+
    '<div class="brow">'+actBtn('new','جديدة','New')+actBtn('ren','الاسم','Rename')+actBtn('dup','نسخ','Duplicate')+actBtn('del','حذف','Delete')+
      actBtn('note','ملاحظة','Note')+actBtn('img','صورة','Image')+actBtn('bgimg','خلفية','Background')+actBtn('bgq','صفحة مصحف','Mushaf page')+
      actBtn('timer','مؤقت','Timer')+actBtn('save','حفظ للطالب','Save to student')+actBtn('png','PNG','PNG')+actBtn('pdf','PDF','PDF')+
      actBtn('fit','ملء','Fit')+actBtn('zin','تكبير','Zoom in')+actBtn('zout','تصغير','Zoom out')+actBtn('tab','تبويب','New tab')+actBtn('clear','مسح','Clear')+
    '</div>'+
   '</div></div>';
}
function strip(){
  var bs=boards();
  if(bs.length<2)return '<div class="bstrip" id="bstrip" hidden></div>';
  return '<div class="bstrip" id="bstrip">'+bs.map(function(x){
    var t;
    try{t=thumb(x,96);}catch(e){t='';}
    return '<button class="bth'+(x.id===cur().id?' on':'')+'" data-page="'+x.id+'" title="'+esc(x.name)+'"><img src="'+t+'" alt=""><span>'+esc(x.name)+'</span></button>';
  }).join('')+'</div>';
}
function pal(){return night()?PAL_NIGHT:PAL_DAY;}
function sideL(){return sideBtn('select','تحريك')+sideBtn('pen','قلم')+sideBtn('brush','فرشاة')+sideBtn('hl','تحديد')+sideBtn('eraser','ممحاة')+sideBtn('text','نص')+sideBtn('laser','مؤشر')+sideBtn('spot','كشّاف');}
function sideR(){return '<button class="bsb bcol" data-b="pal" aria-label="colour"><span class="cdot" style="background:'+col()+'"></span></button>'+
  sideAct('undo','تراجع')+sideAct('redo','إعادة')+
  '<button class="bsb'+(T.ruler?' on':'')+'" data-b="ruler" aria-label="ruler"><span lang="ar" dir="rtl">مسطرة</span></button>'+
  fsBtn()+
  '<button class="bsb'+(T.panel?' on':'')+'" data-b="panel" aria-label="more"><span lang="ar" dir="rtl">المزيد</span></button>';}
function render(q){
  var b=cur();
  document.body.classList.toggle('solo',!!(q&&q.solo));
  D.app.innerHTML='<div class="bwrap">'+
    '<div class="btopbar"><select id="bsel" aria-label="pages">'+boards().map(function(x){return '<option value="'+x.id+'"'+(x.id===b.id?' selected':'')+'>'+esc(x.name)+'</option>';}).join('')+'</select></div>'+
    '<div class="bmiddle">'+
      '<div class="bside" id="bsideL">'+sideL()+'</div>'+
      '<div class="bcanvas" id="bcv"><canvas id="cbase"></canvas><canvas id="clive"></canvas><div class="bov" id="bov"></div></div>'+
      '<div class="bside" id="bsideR">'+sideR()+'</div>'+
      palPop()+
    '</div>'+
    strip()+sheet()+'</div>';
  cv=document.getElementById('cbase');cx=cv.getContext('2d');
  lv=document.getElementById('clive');lx=lv.getContext('2d');
  wrapEl=document.getElementById('bcv');ovEl=document.getElementById('bov');stripEl=document.getElementById('bstrip');
  if(window.ResizeObserver){if(render._ro)render._ro.disconnect();render._ro=new ResizeObserver(function(){resize();});render._ro.observe(wrapEl);}
  window.addEventListener('resize',resize);
  bind();
  document.body.classList.toggle('bfs',fsOn());
  resize();
  preloadFaces();
  setTimeout(resize,60);
  D.setCleanup(function(){if(render._ro)render._ro.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('keydown',onKey);clearInterval(timerInt);stopLaser();document.body.classList.remove('solo');document.body.classList.remove('bfs');});
  document.addEventListener('keydown',onKey);
  if(b.bg&&b.bg.kind==='image'){loadBgImage(b);}
  return true;
}
function loadBgImage(b){var im=new Image();im.onload=function(){IMG['bg'+b.id]=im;draw();};im.src=b.bg.src||'';}
function onKey(e){
  if(e.target.tagName==='TEXTAREA'||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();return doUndo();}
  if((e.ctrlKey||e.metaKey)&&(e.key==='y'||e.key==='Z')){e.preventDefault();return doRedo();}
  if(e.key==='Delete'||e.key==='Backspace'){if(T.sel){e.preventDefault();var b=cur();snap();b.objs=b.objs.filter(function(o){return o.id!==T.sel;});T.sel=null;commit();draw();}}
  if(e.key==='Escape'){if(fsOn()){e.preventDefault();return fsToggle();}T.sel=null;draw();}
}
function doUndo(){if(!T.undo.length)return;T.redo.push(cur().objs.slice());cur().objs=T.undo.pop();T.sel=null;commit();draw();}
function doRedo(){if(!T.redo.length)return;T.undo.push(cur().objs.slice());cur().objs=T.redo.pop();T.sel=null;commit();draw();}
function toast(msg){
  var t=document.createElement('div');t.className='btoast';t.textContent=msg;ovEl.appendChild(t);
  setTimeout(function(){t.classList.add('out');},1600);setTimeout(function(){t.remove();},2200);
}
function startTimer(){timerOn=true;timerStart=Date.now();clearInterval(timerInt);timerInt=setInterval(paintTimer,200);paintTimer();}
function paintTimer(){
  if(!ovEl)return;
  var el=ovEl.querySelector('.btimer');
  if(!timerOn&&!timerAcc){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.className='btimer';ovEl.appendChild(el);}
  var ms=timerAcc+(timerOn?Date.now()-timerStart:0),s=Math.floor(ms/1000),m=Math.floor(s/60);
  el.innerHTML='<b>'+(m<10?'0':'')+m+':'+(s%60<10?'0':'')+(s%60)+'</b><button data-b="timerpause">'+(timerOn?'إيقاف':'كمّل')+'</button><button data-b="timerreset">صفّر</button>';
}
function stopLaser(){laser=[];if(laserRaf)cancelAnimationFrame(laserRaf);laserRaf=0;drawLive();}
/* ---------- interaction ---------- */
function bind(){
  var A=D.app;
  A.onclick=function(e){
    var t=e.target;
    var tl=t.closest('[data-tool]');
    if(tl){T.tool=tl.dataset.tool;T.sel=null;if(T.tool==='spot')lastP=null;
      if(window.innerWidth<760){T.panel=false;}
      return renderToolbar();}
    var c=t.closest('[data-c]');if(c){T.color=c.dataset.c;closePal();return renderToolbar();}
    var pg=t.closest('[data-page]');if(pg){D.S().extra.boardId=pg.dataset.page;D.save();return render();}
    var b=t.closest('[data-b]');if(!b)return;
    var a=b.dataset.b,bd=cur();
    if(a==='panel'){T.panel=!T.panel;document.getElementById('btb').classList.toggle('open',T.panel);closePal();return;}
    if(a==='fs')return fsToggle();
    if(a==='pal'){var pp=document.getElementById('bpal');if(pp)pp.hidden=!pp.hidden;return;}
    if(a==='undo')return doUndo();
    if(a==='redo')return doRedo();
    if(a==='clear'){if(bd.objs.length&&confirm('مسح السبورة بالكامل؟\nClear the entire board?')){snap();bd.objs=[];T.sel=null;commit();draw();}return;}
    if(a==='new'){var n=prompt('اسم الصفحة · Page name','');if(n===null)return;var nb=mk(n.trim()||'صفحة '+(boards().length+1));nb.pageColor=bd.pageColor;nb.pageLayout=bd.pageLayout;boards().push(nb);D.S().extra.boardId=nb.id;D.save();return render();}
    if(a==='ren'){var rn=prompt('اسم الصفحة · Page name',bd.name);if(rn&&rn.trim()){bd.name=rn.trim();commit();return render();}return;}
    if(a==='dup'){var cp=JSON.parse(JSON.stringify(bd));cp.id=D.uid('wb');cp.name=bd.name+' (نسخة)';boards().push(cp);D.S().extra.boardId=cp.id;D.save();return render();}
    if(a==='del'){if(confirm('حذف الصفحة «'+bd.name+'» نهائيًا؟\nDelete this page?')){var all=boards();all.splice(all.indexOf(bd),1);if(!all.length)all.push(mk('السبورة الأولى'));D.S().extra.boardId=all[0].id;D.save();render();}return;}
    if(a==='ruler'){T.ruler=!T.ruler;return renderToolbar();}
    if(a==='note')return addNote();
    if(a==='img'){var f=document.getElementById('bimg');f.dataset.bg='';f.click();return;}
    if(a==='bgimg'){var f2=document.getElementById('bimg');f2.dataset.bg='1';f2.click();return;}
    if(a==='bgq')return mushafBg();
    if(a==='fit'){return fit();}
    if(a==='zin'){zoom(1.25);return;}
    if(a==='zout'){zoom(0.8);return;}
    if(a==='png')return exportPng();
    if(a==='pdf')return exportPdf();
    if(a==='timer'){if(!timerOn&&!timerAcc)startTimer();else if(timerOn){timerAcc+=Date.now()-timerStart;timerOn=false;clearInterval(timerInt);paintTimer();}else startTimer();return;}
    if(a==='timerpause'){if(timerOn){timerAcc+=Date.now()-timerStart;timerOn=false;clearInterval(timerInt);}else startTimer();return paintTimer();}
    if(a==='timerreset'){timerOn=false;timerAcc=0;clearInterval(timerInt);return paintTimer();}
    if(a==='save')return saveToStudent();
    if(a==='tab'){window.open(location.href.split('#')[0]+'#/board?solo=1','_blank');return;}
  };
  A.onchange=function(e){
    var t=e.target;
    if(t.id==='bsel'){D.S().extra.boardId=t.value;D.save();return render();}
    if(t.id==='bw'){T.width=+t.value;return;}
    if(t.id==='bsz'){T.size=+t.value;return;}
    if(t.id==='bfc'){T.face=t.value;var s=cur().objs.filter(function(o){return o.id===T.sel;})[0];
      if(s&&(s.t==='text'||s.t==='note')){snap();s.f=t.value;commit();draw();}
      preloadFaces();return;}
    if(t.id==='bpc'){var n0=night();cur().pageColor=t.value;if(night()!==n0){T.color=null;recolor(n0);}commit();draw();return renderToolbar();}
    if(t.id==='bpl'){cur().pageLayout=t.value;commit();draw();return;}
    if(t.id==='bimg'&&t.files[0]){var asBg=!!t.dataset.bg;return addImageFile(t.files[0],asBg);}
  };
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.id='bimg';inp.hidden=true;A.appendChild(inp);
  cv.onpointerdown=down;lv.onpointerdown=down;
  cv.onpointermove=move;lv.onpointermove=move;
  window.addEventListener('pointerup',up);
  window.addEventListener('pointercancel',up);
  cv.onwheel=function(e){e.preventDefault();var r=cv.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,e.deltaY<0?1.1:0.9);};
  cv.oncontextmenu=function(e){e.preventDefault();};
}
function recolor(wasNight){
  var from=wasNight?PAL_NIGHT:PAL_DAY,to=wasNight?PAL_DAY:PAL_NIGHT;
  function m(c){for(var i=0;i<from.length;i++)if(from[i][0]===c)return to[i][0];return c;}
  cur().objs.forEach(function(o){if(o.color&&o.t!=='note')o.color=m(o.color);});
}
function zoom(k){zoomAt(wrapEl.clientWidth/2,wrapEl.clientHeight/2,k);}
function zoomAt(px,py,k){
  var ns=Math.max(0.3,Math.min(6,V.s*k));
  var wx=(px-V.tx)/V.s,wy=(py-V.ty)/V.s;
  V.s=ns;V.tx=px-wx*ns;V.ty=py-wy*ns;
  draw();
}
function down(e){
  if(e.pointerType==='pen')penDown=true;
  pointers[e.pointerId]=[e.clientX,e.clientY];
  var n=Object.keys(pointers).length;
  if(n===2){var ks=Object.keys(pointers);drag={m:'pinch',d0:dist(ks),s0:V.s,tx0:V.tx,ty0:V.ty,mid0:mid(ks)};live=null;drawLive();return;}
  if(e.pointerType==='touch'&&penDown)return; // palm rejection
  if(n>1)return;
  var p=toWorld(e);lastP=p;lastT=Date.now();
  var tool=T.tool,bd=cur();
  if(tool==='laser'){laser=[p];startLaser();return;}
  if(tool==='spot'){lastP=p;drawLive();return;}
  if(tool==='select'){
    var o=pick(p);
    if(o){T.sel=o.id;snap();drag={m:'mv',o:o,p0:p,orig:JSON.parse(JSON.stringify(o))};}
    else{T.sel=null;}
    draw();return;
  }
  if(tool==='eraser'){drag={m:'er'};eraseAt(p);return;}
  if(tool==='text'){var open=document.querySelector('.bedit');if(open){open.blur();}addText(p);return;}
  if(tool==='pen'||tool==='hl'||tool==='brush'){
    var isBrush=tool==='brush';
    live={t:'stroke',brush:isBrush?1:0,pts:[[p[0],p[1],isBrush?brushW(T.width):0]],color:col(),w:T.width,hl:tool==='hl'};
    drag={m:'draw',o:live};lastP=p;
    raf();e.preventDefault();return;
  }
  live={t:tool,x1:p[0],y1:p[1],x2:p[0],y2:p[1],color:col(),w:T.width};
  drag={m:'shape',o:live};raf();e.preventDefault();
}
function dist(ks){var a=pointers[ks[0]],b=pointers[ks[1]];return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function mid(ks){var a=pointers[ks[0]],b=pointers[ks[1]];return [(a[0]+b[0])/2,(a[1]+b[1])/2];}
function move(e){
  pointers[e.pointerId]=[e.clientX,e.clientY];
  if(drag&&drag.m==='pinch'){var ks=Object.keys(pointers);if(ks.length<2)return;
    var d=dist(ks),m=mid(ks),k=d/drag.d0,ns=Math.max(0.3,Math.min(6,drag.s0*k));
    V.s=ns;V.tx=m[0]-(drag.mid0[0]-drag.tx0)*(ns/drag.s0);V.ty=m[1]-(drag.mid0[1]-drag.ty0)*(ns/drag.s0);
    draw();return;}
  if(!drag)return;
  var p=toWorld(e);
  if(drag.m==='er'){eraseAt(p);return;}
  if(drag.m==='draw'){
    var o=drag.o,pts=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    var r=cv.getBoundingClientRect();
    for(var i=0;i<pts.length;i++){
      var q=pts[i],wp=[((q.clientX-r.left)-V.tx)/V.s,((q.clientY-r.top)-V.ty)/V.s];
      if(o.brush){var now=Date.now(),dd=Math.hypot(wp[0]-lastP[0],wp[1]-lastP[1]),dt=Math.max(1,now-lastT),sp=dd/dt*1000;
        var w=brushW(T.width,sp,q.pressure),pv=o.pts[o.pts.length-1][2];w=pv?pv*0.65+w*0.35:w;o.pts.push([wp[0],wp[1],w]);lastP=wp;lastT=now;}
      else o.pts.push(wp);
    }
    raf();return;
  }
  if(drag.m==='shape'){
    if(T.ruler&&drag.o.t!=='rect'&&drag.o.t!=='circle'){drag.o.t='line';drag.o.x2=p[0];drag.o.y2=p[1];}
    else{drag.o.x2=p[0];drag.o.y2=p[1];}
    raf();return;
  }
  if(drag.m==='mv'){
    var ob=drag.o,g=drag.orig,dx=p[0]-drag.p0[0],dy=p[1]-drag.p0[1];
    if(ob.t==='stroke')ob.pts=g.pts.map(function(q){return q.length>2?[q[0]+dx,q[1]+dy,q[2]]:[q[0]+dx,q[1]+dy];});
    else if(ob.x1!==undefined){ob.x1=g.x1+dx;ob.x2=g.x2+dx;ob.y1=g.y1+dy;ob.y2=g.y2+dy;}
    else{ob.x=g.x+dx;ob.y=g.y+dy;}
    draw();return;
  }
}
function up(e){
  if(e.pointerType==='pen')penDown=false;
  delete pointers[e.pointerId];
  var d=drag;
  if(!d){if(T.tool==='spot'){drawLive();}return;}
  drag=null;
  if(d.m==='pinch')return;
  if(d.m==='er'){return;}
  if(d.m==='draw'){
    var o=d.o;o.id=D.uid('o');
    if(o.t==='stroke'&&!o.brush){if(T.ruler&&o.pts.length>1){var a=o.pts[0],z=o.pts[o.pts.length-1];o.t='line';o.x1=a[0];o.y1=a[1];o.x2=z[0];o.y2=z[1];}}
    if(o.t==='stroke'&&o.pts.length<2&&!o.brush){live=null;drawLive();return;}
    snap();cur().objs.push(o);commit();live=null;draw();return;
  }
  if(d.m==='shape'){
    var s=d.o;
    if(Math.abs(s.x2-s.x1)<4&&Math.abs(s.y2-s.y1)<4){live=null;drawLive();return;}
    s.id=D.uid('o');snap();cur().objs.push(s);commit();live=null;draw();return;
  }
  if(d.m==='mv'){commit();draw();return;}
}
function startLaser(){
  if(laserRaf)return;
  var step=function(){
    laserRaf=0;
    if(!laser.length)return;
    laser=laser.filter(function(p,i){return i>laser.length-1||true;});
    laser.shift();
    drawLive();
    if(laser.length>1)laserRaf=requestAnimationFrame(step);else{laser=[];drawLive();}
  };
  laserRaf=requestAnimationFrame(step);
}
function saveToStudent(){
  var st=D.active();
  if(!st){toast('اختار طالب الأول · Pick a student first');return;}
  st.boards=st.boards||[];
  st.boards.unshift({id:D.uid('bd'),boardId:cur().id,name:cur().name,at:new Date().toISOString(),thumb:thumb(cur(),240)});
  if(st.boards.length>30)st.boards.length=30;
  D.save();toast('اتحفظت في سجل '+st.name+' · Saved to '+st.name);
}
function renderToolbar(){
  var L=document.getElementById('bsideL');if(L)L.innerHTML=sideL();
  var R=document.getElementById('bsideR');if(R)R.innerHTML=sideR();
  var pp=document.getElementById('bpal');if(pp){var t=document.createElement('div');t.innerHTML=palPop();pp.replaceWith(t.firstChild);}
  var sh=document.getElementById('btb');
  if(sh){var was=sh.classList.contains('open');var t2=document.createElement('div');t2.innerHTML=sheet();sh.replaceWith(t2.firstChild);var n=document.getElementById('btb');if(n&&was)n.classList.add('open');}
}
window.DTBoard={render:function(q){return render(q);}};
})();
