#!/usr/bin/env node
/* glyph-guard: opens every lesson card at real phone width and fails if any
   glyph's ink (letters + tashkeel) leaves the box that clips it.
   usage: node tools/glyph-guard.js [baseUrl] [--width 390] [--verbose]
   exits 1 on any clipped card. */
const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const args=process.argv.slice(2);
const base=(args.find(a=>/^https?:/.test(a))||'http://127.0.0.1:8811/').replace(/\/?$/,'/');
const wArg=args.indexOf('--width');
const WIDTH=wArg>-1?parseInt(args[wArg+1],10):390;
const VERBOSE=args.includes('--verbose');
const fArg=args.indexOf('--from');const FROM=fArg>-1?parseInt(args[fArg+1],10):0;
const tArg=args.indexOf('--take');const TAKE=tArg>-1?parseInt(args[tArg+1],10):999;
const CHROME=process.env.CHROME_PATH||'/usr/bin/google-chrome';

const measure=()=>{
  const AR=/[\u0600-\u06FF]/;
  const cv=document.createElement('canvas').getContext('2d');
  const out=[];
  const sels=['.stage .big','.sgfrag','.cword','.big span'];
  const seen=new Set();
  sels.forEach(sel=>{
    document.querySelectorAll(sel).forEach(e=>{
      const txt=(e.innerText||'').trim();
      if(!txt||!AR.test(txt)||seen.has(e))return; seen.add(e);
      const cs=getComputedStyle(e);
      if(cs.display==='none'||cs.visibility==='hidden'||!e.getClientRects().length)return;
      cv.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
      const m=cv.measureText(txt);
      const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.2;
      const r=e.getBoundingClientRect();
      const base=r.top+(lh-m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2+m.fontBoundingBoxAscent;
      const inkTop=base-m.actualBoundingBoxAscent, inkBot=base+m.actualBoundingBoxDescent;
      let cl=null;
      for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){
        const s=getComputedStyle(a);
        if(/hidden|clip/.test(s.overflowY)||/hidden|clip/.test(s.overflow)){
          const q=a.getBoundingClientRect();
          if(q.height>0)cl={t:q.top,b:q.bottom,sel:(a.className||a.tagName).toString().trim().slice(0,30)};
          break;
        }
      }
      const top=cl?cl.t:0, bot=cl?cl.b:innerHeight;
      const overT=+(top-inkTop).toFixed(1), overB=+(inkBot-bot).toFixed(1);
      if(overT>0.5||overB>0.5)out.push({txt:txt.slice(0,24),cls:(e.className||'').toString().slice(0,40),fs:cs.fontSize,lh:cs.lineHeight,overT,overB,clipper:cl?cl.sel:'viewport'});
    });
  });
  return out;
};

(async()=>{
  const idx=await (await fetch(base+'data/index.json')).json();
  const all=[];idx.units.forEach(u=>(u.lessons||[]).forEach(l=>all.push(l.id)));const lessons=all.slice(FROM,FROM+TAKE);
  const b=await puppeteer.launch({executablePath:CHROME,headless:'new',args:['--no-sandbox']});
  const p=await b.newPage();
  await p.setViewport({width:WIDTH,height:844,isMobile:true,hasTouch:true});
  const fails=[];let cards=0,lessonsRun=0;
  for(const id of lessons){
    await p.goto(base+'#/lesson/'+id+'?g='+Date.now(),{waitUntil:'domcontentloaded'});
    await sleep(420);
    let guard=0,prev='';
    for(;;){
      const cur=await p.evaluate(()=>{
        const s=document.querySelector('.stage');
        const n=document.querySelector('.hd .cnt, .player .hd .cnt');
        return {sig:(s?s.innerText.trim():'')+'|'+(n?n.innerText.trim():''),ready:!!s};
      });
      if(!cur.ready)break;
      cards++;
      const res=await p.evaluate(measure);
      res.forEach(f=>fails.push(Object.assign({lesson:id,card:cards},f)));
      if(cur.sig===prev||guard++>40)break;
      prev=cur.sig;
      const nxt=await p.$('[data-a="next"]');
      if(!nxt)break;
      await nxt.click().catch(()=>{});
      await sleep(110);
    }
    lessonsRun++;
    if(VERBOSE)process.stdout.write('.');
  }
  await b.close();
  const uniq=[...new Map(fails.map(f=>[f.lesson+f.txt+f.overT+f.overB,f])).values()];
  console.log('glyph-guard: '+lessonsRun+' lessons, '+cards+' card views, width '+WIDTH+'px');
  if(!uniq.length){console.log('PASS: no glyph ink leaves its box');process.exit(0);}
  console.log('FAIL: '+uniq.length+' clipped glyph(s)');
  uniq.slice(0,40).forEach(f=>console.log('  '+f.lesson+' ['+f.cls+'] "'+f.txt+'" fs='+f.fs+' lh='+f.lh+' overTop='+f.overT+' overBottom='+f.overB+' clip='+f.clipper));
  process.exit(1);
})();
