window.cottagePlay=(()=>{
const $=id=>document.getElementById(id),S=$('stage'),T=$('touch'),names=['星光卧室','甜心烘焙','彩虹画室','森林音乐','魔法花房'],titles=['Starlight Bedroom','Bunny Bakery','Rainbow Studio','Forest Music','Magic Greenhouse'],colors=['#df6454','#ef9ba7','#efbf4b','#91ac57','#7498db','#ad85d5'],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let room=-1,house=1,deck=[],seq=0,size=450,seen,state,ctx,enabled=true,serial=0,tracking=[],timeouts=[],delays=[];
function audioStart(){
 if(!enabled)return;
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch{}
}
function sound(f=700,len=.24,after=0,type='sine',end=f*1.02){
 if(!ctx||!enabled)return;
 const osc=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+after;
 osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.095,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(v).connect(ctx.destination);osc.start(t);osc.stop(t+len+.02);tracking.push(osc);osc.onended=()=>tracking=tracking.filter(o=>o!==osc)
}
function silence(){if(!ctx&&$('concert').paused)return;tracking.forEach(o=>{try{o.stop()}catch{}});tracking=[];$('concert').pause();$('concert').currentTime=0}
function later(ms,fn){const id=seq;timeouts.push(setTimeout(()=>{if(id===seq)fn()},ms))}
function clearRoom(){seq++;silence();timeouts.forEach(clearTimeout);timeouts=[];S.getAnimations?.({subtree:true}).forEach(a=>a.cancel());S.replaceChildren();T.replaceChildren()}
const at=(x,y,html,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+html+'</g>';
function group(html,parent=S){let g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=html;parent.append(g);return g}
const img=(src,w)=>'<image href="cottages/'+src+'.webp" width="'+w+'" height="'+w+'"/>';
function crop(src,path,x=0,y=0,w=900){
 const id='room-clip'+serial++;
 return '<clipPath id="'+id+'"><path d="'+path+'Z"/></clipPath>'+at(-x,-y,'<g clip-path="url(#'+id+')">'+img(src,w)+'</g>')
}
function motion(el,frames,ms,opts={}){
 if(!el||!el.animate)return;
 const anim=el.animate(frames,{duration:reduce&&opts.iterations===Infinity?60000:ms,easing:'ease-in-out',...opts});return anim
}
const tr=(x,y,s=1,r=0)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+s+')';
function obj(html,x,y,s=1,parent=S){const holder=group(at(x,y,at(0,0,html,s)),parent);return holder.firstElementChild}
function travel(html,path,dur,parent=S,keep=false){
 // Give repeated sprites independent clip paths for overlapping flights.
 html=html.replace(/room-clip[0-9]+/g,match=>match+'_'+serial);
 serial++;
 const g=group(html,parent);motion(g,{transform:path},dur,{fill:'forwards'});if(!keep)later(dur,()=>g.remove());return g
}
function bounce(g,lift=20){motion(g,{transform:['none',tr(0,-lift,1.08,-8),tr(0,0,.98,4),tr(0,-lift*.3,1,3),'none']},740)}
function sparkle(s=1){return at(0,0,'<path d="M0-15 Q2-2 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15" fill="#fff39b" stroke="#e9a137" stroke-width="1.6"/>',s)}
function burst(x,y,n=10){
 for(let i=0;i<n;i++){
 const a=i*Math.PI*2/n,r=31+Math.random()*50,g=group(i%3?sparkle(.52):'<circle r="5" fill="'+colors[i%6]+'"/>');
 motion(g,{transform:[tr(x,y,.1),tr(x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.7,1,50),tr(x+Math.cos(a)*r,y+Math.sin(a)*r-21,.3,110)],opacity:[0,1,0]},990);later(1000,()=>g.remove())
 }}
function dot(x,y,r,c){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'}
function progress(){$('progress').innerHTML=state.keys.map(k=>'<span class="'+(seen.has(k)?'hit':'')+'">✦</span>').join('');$('progress').setAttribute('aria-label',seen.size+' / '+state.keys.length)}
function hit(k,x,y,w,h,fn,ax=x+w*.32,ay=y-h*.36){
 const b=document.createElement('button');b.setAttribute('aria-label',k);b.dataset.prop=k;b.style.cssText='left:'+100*x/size+'%;top:'+100*y/size+'%;width:'+100*w/size+'%;height:'+100*h/size+'%';
 const cue=group(at(ax,ay,'<g class="twinkle" style="animation-delay:-'+state.keys.length*.7+'s">'+sparkle(.94)+'</g>')+at(ax+16,ay-16,'<g class="twinkle" style="animation-delay:-.8s">'+sparkle(.52)+'</g>'),$('hints'));
 state.keys.push(k);
 b.onclick=()=>{if(state.lock||b.disabled)return;audioStart();seen.add(k);progress();cue.style.opacity=.36;b.disabled=true;later(490,()=>b.disabled=false);if(room!==3)sound(690+Math.random()*190,.28,0,'sine',1200);burst(x,y,7);fn()};
 T.append(b);return b
}
function enter(i){
 clearRoom();room=i;state={keys:[],lock:false};seen=new Set();size=i?450:630;
 $('cottage-title').textContent=titles[i];
 S.setAttribute('viewBox','0 0 '+size+' '+size);S.setAttribute('aria-label',names[i]);
 const x=i?(i-1)%2*450:0,y=i>2?450:0;
 const base=i?at(-x,-y,img('clean',900)):img('empty',630);
 const path=i?'M7 171L204 18Q225-1 246 17L445 172L432 189L225 40L20 190Z':'M0 231L273 0H365L630 223V266L312 10L0 269Z';
 const shift=[0,4,48,99,218,271][house]-[4,48,218,271,99][i];
 S.innerHTML='<defs><clipPath id="roof"><path d="'+path+'"/></clipPath></defs>'+base+'<g clip-path="url(#roof)" style="filter:hue-rotate('+shift+'deg)">'+base+'</g><path d="'+path+'" fill="'+colors[house]+'" opacity=".37" style="mix-blend-mode:multiply"/><g id="props"></g><g id="hints"></g>';
 audioStart();sound(540,.23,0,'sine',810);
 [bedroom,bakery,studio,music,greenhouse][i]();progress();
 motion($('scene'),{opacity:[.3,1],transform:['scale(.96)','none']},430)
}
function part(path,x,y,px,py){
 const art=at(x,y,at(0,0,crop('rooms',path,px,py).replace('<path ','<path clip-rule="evenodd" ')));
 const outer=group(art,$('props')),g=outer.firstElementChild.firstElementChild;g.classList.add('idle');g.style.animationDelay=-(x%4)*.48+'s';return g
}
function bedroom(){
 const P=$('props'),bear=crop('bed','M95 342Q76 312 105 310Q118 299 138 302Q152 286 163 306L160 318L166 335Q181 318 188 339Q185 356 163 364L167 378Q187 362 186 392Q184 403 155 400Q137 410 115 389Q86 398 102 356Z',139,349,630);
 const bunny=crop('bed','M316 568Q312 553 333 547Q346 521 351 548L355 544Q362 559 353 573Q324 592 316 568',337,558,630);
 const castle=crop('story','M686 219L690 186L712 172L708 150L719 128L732 151L731 169L748 139L747 118L759 99L770 121L772 140L793 137L790 117L799 97L798 75L819 80L801 91L816 118L811 147L834 129L849 157L843 189L863 178L874 224L781 226L704 214',782,220);
 const slideBear=crop('story','M192 662Q167 643 193 628L210 627Q217 616 239 619Q264 599 265 630L271 650Q289 629 299 651L264 696Q290 726 261 742Q229 775 198 737L202 700Q147 681 172 661Q183 658 200 674',232,685);
 const activeBunny=crop('story','M113 813Q86 778 121 775Q103 744 133 763L151 775Q171 776 175 800Q196 799 172 819L120 839Z',144,802);
 const t=group(bear,group(at(139,349,''),P).firstElementChild);
 t.style.transformOrigin='0 45px';motion(t,{transform:['rotate(-6deg)','rotate(6deg) translateY(-5px)']},1240,{iterations:Infinity,direction:'alternate'});
 const slippers=[0,1].map(i=>{let g=group(bunny,group(at(337+i*40,558,''),P).firstElementChild);if(i)g.style.scale='-1 1';motion(g,{transform:['none','translateY(-6px)','none','none']},2100,{iterations:Infinity,delay:i*380});return g});
 const flag=group('<path d="M486 316Q468 364 449 422L458 416L465 428Q469 379 490 315" fill="#e85044" opacity=".85"/>',P);
 flag.style.transformOrigin='486px 316px';motion(flag,{transform:['rotate(-5deg)','rotate(10deg)']},1230,{iterations:Infinity,direction:'alternate'});
 const glow=group(dot(477,258,34,'#fff4a4'),P);motion(glow,{opacity:[.08,.64]},1100,{iterations:Infinity,direction:'alternate'});
 const magic=group('',P);
 function openBook(){
  if(state.sleep)return wake();
  if(state.building)return;magic.replaceChildren();state.open=true;state.building=true;later(1600,()=>state.building=false);
  const page=group('<path d="M477 305Q532 279 561 300L555 386Q508 367 458 388Z" fill="#fffae3" stroke="#e0b98a" stroke-width="2"/>',magic);
  page.style.transformOrigin='470px 356px';motion(page,{transform:['scaleX(1)','skewY(-14deg) scaleX(.27)','scaleX(-1)']},620);later(630,()=>page.remove());
  later(350,()=>{
   travel(castle,[tr(480,343,.02),tr(480,343,1.22),tr(480,343,1.06)],820,magic,true);
   burst(480,291,15);sound(410,.6,0,'sine',1420);
   const bridge=group('',magic);
   colors.forEach((c,i)=>{const p=group('<path d="M463 '+(345+i*7)+' Q348 '+(224+i*10)+' 185 '+(357+i*7)+'" stroke="'+c+'" stroke-width="9" stroke-linecap="round" fill="none" opacity=".87"/>',bridge).firstElementChild;p.style.strokeDasharray=400;motion(p,{strokeDashoffset:[400,0]},1050,{delay:250,fill:'both'})});
   later(1200,()=>{bounce(t,17);slippers.forEach(g=>bounce(g,18))})
  })
 }
 function hop(){
  if(state.sleep)return wake();
  slippers.forEach((g,i)=>{g.style.opacity=0;travel(activeBunny,[tr(334+i*40,554,.45),tr(229+i*218,451,.88,i?22:-22),tr(281+i*117,532,.75),tr(330+i*40,552,.48)],1220);later(1220,()=>g.style.opacity=1)});
  sound(415,.35,.1,'sine',860)
 }
 function slide(){
  if(state.sleep)return wake();
  const delay=state.open?(state.building?1450:0):1650;
  if(delay)openBook();state.lock=true;
  later(delay,()=>{
   t.style.opacity=0;magic.replaceChildren();
   const arch=group(at(480,347,castle,1.13),magic);
   for(let i=0;i<6;i++)group('<path d="M483 '+(343+i*8)+'Q329 '+(298+i*9)+' '+(242+i*12)+' 530" fill="none" stroke="'+colors[i]+'" stroke-width="14" opacity=".86" stroke-linecap="round"/>',arch);
   travel(slideBear,[tr(141,349,.77),tr(263,197,.93,-16),tr(449,309,.85,13),tr(366,367,.95,8),tr(275,497,1.06,-12),tr(262,443,.88,8),tr(144,346,.8)],2800);
   sound(950,1.1,.88,'sine',225);later(1190,hop);later(1790,()=>burst(264,495,20));
   later(2800,()=>{magic.replaceChildren();t.style.opacity=1;state.lock=state.open=false;bounce(t,15)})
  })
 }
 function wake(){
  if(!state.sleep)return;
  state.lock=true;state.sleep=false;
  travel(dot(0,0,39,'#ffe796'),[tr(322,330,.1),tr(322,185),tr(322,65,.6)],980);
  motion(state.night,{opacity:[1,0]},930,{fill:'forwards'});sound(590,.66,0,'sine',1310);
  later(960,()=>{state.night.remove();state.lock=false;motion(t,{transform:['none','scale(1.04,1.24) translateY(-9px)','none']},980);burst(318,140)})
 }
 function night(){
  if(state.sleep)return wake();
  state.sleep=true;state.open=false;magic.replaceChildren();
  state.night=group(at(-455*1.432,-455*1.432,img('story',900),1.432));
  for(const [x,y] of [[144,235],[381,220],[534,166],[473,316],[282,193]])group(at(x,y,'<g class="twinkle">'+sparkle(.86)+'</g>'),state.night);
  motion(state.night,{opacity:[0,1]},1080);sound(880,1.2,0,'sine',350)
 }
 hit('魔法绘本',471,361,215,134,openBook,390,310);
 hit('小熊',140,351,166,154,slide,172,279);
 hit('兔子拖鞋',357,554,157,108,hop,418,523);
 hit('星星灯',480,248,123,92,night,525,235)
}
const heart='<path d="M0 14C-37-10-10-25 0-10C10-25 37-10 0 14" fill="#ef8e97" stroke="#e27784"/>';
function bakery(){
 const whisk=part('M274 307L300 272L316 262L324 269L295 308',296,286,296,286);
 const berryArt=crop('rooms','M201 324L202 303L218 310L232 301L228 314Q247 315 241 346Q219 359 202 337Z',220,326);
 const strawberry=group(at(220,326,at(0,0,berryArt)),$('props')).firstElementChild.firstElementChild;strawberry.classList.add('idle');
 const bun=part('M120 285Q117 267 132 267Q116 238 135 249L143 264Q157 234 160 256L154 268Q167 270 162 288',142,269,142,269);
 const kettle=part('M324 314L338 319Q335 286 358 290Q380 292 374 318L387 317L379 337Q358 362 330 336',355,319,355,319);
 hit('搅拌碗',293,311,80,100,()=>{
  motion(whisk,{transform:['rotate(-26deg)','rotate(24deg)','rotate(-26deg)']},390,{iterations:4});sound(240,.72,0,'triangle',390);
  for(let i=0;i<16;i++)later(i*56,()=>travel(dot(0,0,8+Math.random()*12,'#fffef3dd'),[tr(278,303,.1),tr(250+Math.random()*64,265),tr(220+Math.random()*90,184,.08)],1400))
 },313,263);
 hit('草莓',220,333,63,66,()=>{
  strawberry.style.opacity=0;later(960,()=>strawberry.style.opacity=1);
  travel(berryArt,[tr(220,327),tr(240,211,1.3,115),tr(287,292,.8,310),tr(287,303,.1)],1030);
  later(920,()=>{burst(287,291);sound(330,.32,0,'sine',110);if(!state.pink)state.pink=group('<ellipse cx="283" cy="305" rx="36" ry="6" fill="#ee799e"/>',$('props'));bounce(strawberry,14)})
 },216,293);
 hit('兔子烤箱',131,263,137,167,()=>{
  state.lock=true;bounce(bun,8);
  bun.style.opacity=0;later(3250,()=>bun.style.opacity=1);
  const bread='<g stroke="#bd7437" stroke-width="1.7" fill="#f8cd78"><ellipse cx="-13" cy="-25" rx="9" ry="24" transform="rotate(-12)"/><ellipse cx="13" cy="-25" rx="9" ry="24" transform="rotate(12)"/><ellipse cy="2" rx="35" ry="27"/><path d="M-6 7q6 8 12 0" fill="none"/></g>'+dot(-12,0,3,'#704627')+'<path d="M8 2q4-7 9 0" fill="none" stroke="#704627" stroke-width="3"/>'+dot(-22,7,5,'#ef9d72')+dot(22,7,5,'#ef9d72')+(state.pink?at(0,-24,berryArt,.52):'');
  travel(bread,[tr(140,270,.5),tr(153,194,1.3,-9),tr(189,373,1),tr(187,329,1.15,9),tr(185,372),tr(140,270,.55)],3250);
  later(1100,()=>{sound(570,.29);burst(189,370,16)});later(3270,()=>state.lock=false)
 },173,211);
 hit('爱心茶壶',368,324,68,93,()=>{bounce(kettle,6);for(let i=0;i<6;i++)later(i*223,()=>{travel(heart,[tr(329,312,.15),tr(321+i*6,249,.7),tr(307+i*11,151,.14)],1540);sound(590+i*70,.13)})},374,279)
}
const butterfly='<g class="flap"><path d="M0 0 C-49-59-53-4-24 3Q-35 33 0 9Q32 35 23 3C53-4 46-58 0 0" fill="#ffcb72" stroke="#dc916b" stroke-width="2"/>'+dot(-19,-9,6,'#fff4ce')+dot(19,-9,6,'#fff4ce')+'</g><path d="M0 12V-3L-6-11M0-3L6-11" stroke="#906c59" stroke-width="3" fill="none"/>';
const bird=crop('rooms','M99 651L115 648L126 634Q140 616 154 636L148 639Q148 664 131 665L109 658Z',128,645);
const flower=Array.from({length:7},(_,i)=>'<ellipse transform="rotate('+i*360/7+')" cy="-16" rx="10" ry="16" fill="currentColor" stroke="#fff4ce" stroke-width="1.6"/>').join('')+dot(0,0,8,'#ffdb69');
function studio(){
 const canvas=group('', $('props')),brush=crop('rooms','M797 226Q812 185 814 233L805 280L798 275Z',805,215);
 part('M635 181Q650 179 656 194Q670 165 678 192L670 202Q674 227 654 211Q638 229 641 204Z',206,198,656,198);
 part('M762 221L773 220L791 272L775 269Z',319,246,769,246);
 state.tint=colors[1];let chosen;
 const palette=group('', $('props'));
 const reveal=()=>{
  if(chosen){chosen.remove();chosen=null;return}
  chosen=group('',palette);
  colors.forEach((c,i)=>{
   const b=document.createElement('button');b.className='pigment';b.setAttribute('aria-label',['红色','粉色','黄色','绿色','蓝色','紫色'][i]);b.style.cssText='left:'+(10+16*i)+'%;top:88%;background:'+c;
   b.onclick=()=>{state.tint=c;audioStart();sound();T.querySelectorAll('.pigment').forEach(a=>a.remove());chosen=null;palette.replaceChildren();group(dot(256,313,11,c),palette);burst(256,310)};T.append(b)
  })
 };
 const fly=()=>{
  const pick=state.art??0;
  travel([butterfly.replace('#ffcb72',state.tint),bird,'<g style="color:'+state.tint+'">'+flower+'</g>',rainbow()][pick],[tr(120,267,.32),tr(199,145,1.08,-20),tr(316,193,1.15,16),tr(274,302,.98,-14),tr(117,256,.22)],2900);
  sound(660,.52,0,'sine',1400)
 };
 hit('调色盘',253,312,117,80,()=>{if(T.querySelector('.pigment')){T.querySelectorAll('.pigment').forEach(a=>a.remove());chosen=null}else reveal()},258,263);
 hit('魔法画笔',354,267,92,155,()=>{
  state.lock=true;canvas.replaceChildren();state.art=state.art===undefined?0:(state.art+1+Math.floor(Math.random()*3))%4;
  const art=[butterfly.replace('#ffcb72',state.tint),bird,'<g style="color:'+state.tint+'">'+flower+'</g>',rainbow()][state.art];
  travel(brush,[tr(353,215),tr(190,135,1,-130),tr(78,259,1,-142),tr(161,217,1,-143),tr(94,284,1,-144),tr(350,217)],2100);
  group('<rect x="71" y="202" width="102" height="104" rx="6" fill="#fff9ec"/>',canvas);
  later(640,()=>{
   const line=group('<path d="M85 256Q121 192 159 237L90 284L153 265" fill="none" stroke="'+state.tint+'" opacity=".6" stroke-linecap="round" stroke-width="13" stroke-dasharray="290"/>',canvas).firstElementChild;
   motion(line,{strokeDashoffset:[290,0]},830);
   later(800,()=>{line.style.opacity=.2;travel(art,[tr(120,254,.01),tr(120,254,1.12)],540,canvas,true);burst(120,248)})
  });later(2120,()=>state.lock=false)
 },367,202);
 hit('画布',117,252,135,165,fly,163,195)
}
function rainbow(){return colors.map((c,i)=>'<path d="M-'+(39-i*4)+' 14a'+(39-i*4)+' '+(39-i*4)+' 0 0 1 '+(78-i*8)+' 0" stroke="'+c+'" stroke-width="5" fill="none"/>').join('')}
function music(){
 const piano=part('M101 650L118 645L132 629Q143 621 155 637L147 641Q141 674 101 650',128,195,128,645);
 const teddy=part('M278 615Q278 600 288 606L306 607Q323 599 319 620L314 628Q336 657 299 649Q265 653 282 626',299,177,299,627);
 const guitar=part('M347 677L353 666L380 665L379 689L364 731Q388 734 379 758Q400 799 368 806Q306 810 330 759Q331 730 348 727Z',354,286,354,736);
 const drum=part('M246 752L280 765L302 751L301 760L267 771L298 782L249 775L273 762Z',274,317,274,767);
 function notes(x,y,n){
  for(let i=0;i<n;i++)later(125*i,()=>travel('<text font-size="35" fill="'+colors[i%6]+'">'+(i%2?'♪':'♫')+'</text>',[tr(x,y,.38),tr(x+Math.sin(i)*50,y-67,1.05,18),tr(x+Math.cos(i)*46,y-130,.16,-20)],1330))
 }
 function keys(mute=false){
  for(let i=0;i<8;i++)later(i*130,()=>{
   const x=101+i*14;
   travel('<rect x="-5" width="11" y="-10" height="18" rx="2" fill="'+colors[i%6]+'"/>',[tr(x,299-i*1.5),tr(x,292-i*1.5),tr(x,299-i*1.5)],260);
   if(!mute)sound([523,587,659,698,784,880,988,1047][i],.35);
  });
  notes(145,269,7);bounce(piano,22)
 }
 function beat(mute=false){
  for(let i=0;i<5;i++)later(i*260,()=>{
   if(!mute)sound(205,.18,0,'sine',53);
   motion(drum,{transform:['none','rotate(-20deg) translateY(-17px)','rotate(4deg)','none']},255);
   motion(teddy,{transform:['none',tr(0,-21,1.07,i%2?12:-12),'none']},252);
   burst(272,335,4)
  })
 }
 function strum(mute=false){
  if(!mute){[262,330,392,523].forEach((f,i)=>sound(f,.77,i*.072,'triangle'));later(650,()=>{sound(1380,.2,0,'sine',2320);sound(1980,.28,.17,'sine',1310)})}
  motion(guitar,{transform:['none','rotate(6deg)','rotate(-7deg)','none']},380,{iterations:3});
  piano.style.opacity=0;later(2350,()=>piano.style.opacity=1);
  travel(bird,[tr(127,195,.82),tr(215,118,1.25,18),tr(327,179,1.15),tr(322,205,1.12,-13),tr(127,196)],2350);notes(332,246,7)
 }
 function instrument(f){
  f();if(seen.size!==3||state.concert)return;
  state.concert=true;
  if(enabled&&ctx){const m=$('concert');m.currentTime=0;m.volume=.6;m.play().catch(()=>{if(room===3&&enabled){keys();beat();strum()}})}
  const bear=crop('story','M192 662Q167 643 193 628L210 627Q217 616 239 619Q264 599 265 630L271 650Q289 629 299 651L264 696Q290 726 261 742Q229 775 198 737L202 700Q147 681 172 661Q183 658 200 674',232,685);
  const rabbit=crop('story','M113 813Q86 778 121 775Q103 744 133 763L151 775Q171 776 175 800Q196 799 172 819L120 839Z',144,802);
  [bear,rabbit,bird].forEach((art,i)=>{
   const x=[136,218,318][i],y=[352,372,355][i],s=[.63,.86,1.38][i];
   travel(art,Array.from({length:25},(_,k)=>tr(x+Math.sin(k)*8,y-(k%2?36:0),k===0||k===24?.01:s,k%2?13:-10)),6050)
  });
  for(let k=0;k<3;k++)later(k*1700+450,()=>{keys(true);beat(true);strum(true);burst(223,165,16)});
  later(6100,()=>{state.concert=false;seen.clear();progress()})
 }
 hit('钢琴',141,286,168,99,()=>instrument(keys),159,222);
 hit('小鼓',267,342,92,111,()=>instrument(beat),252,282);
 hit('吉他',360,278,80,164,()=>instrument(strum),395,232)
}
function greenhouse(){
 const butter=crop('rooms','M769 685Q777 677 792 703Q805 653 818 678Q826 704 811 709Q840 710 819 727L797 727L770 711Z',799,707);
 const bug='<g stroke="#663f32" stroke-width="1.6">'+dot(0,-11,8,'#644838')+'<ellipse rx="14" ry="16" fill="#ed6750"/><path d="M0-15V15"/>'+[-7,7].map(x=>dot(x,-5,2.5,'#56382d')+dot(x,6,2.6,'#56382d')).join('')+'</g>';
 const can=part('M518 843L519 818C466 759 532 702 575 740L585 761L598 764L600 788L624 752Q617 719 648 740Q669 761 651 768L637 768L603 826L608 842Q568 854 518 843M522 803L523 764L568 758C557 725 496 745 522 803Z',126,340,576,790);
 const bud=part('M695 757Q686 744 703 732Q726 741 714 757L703 763Z',254,298,704,748);
 const wing=part('M769 685Q777 677 792 703Q805 653 818 678Q826 704 811 709Q840 710 819 727L797 727L770 711Z',349,257,799,707);
 const garden=group('',$('props'));
 function bloom(){
  garden.replaceChildren();state.bloom=true;
  const c=colors[Math.floor(Math.random()*colors.length)];
  const bloom=group('<g style="color:'+c+'">'+flower+'</g>',garden);
  motion(bloom,{transform:[tr(255,301,.15),tr(255,275,1.48,88),tr(255,276,1.18,102)]},1010,{fill:'forwards'});
  later(830,()=>{burst(255,267);sound(470,.39,0,'sine',1210);travel(bug,[tr(255,275,.03),tr(254,237,.95,19),tr(271,259,.68,-23)],1020,garden,true)});
 }
 hit('洒水壶',123,344,166,145,()=>{
  state.lock=true;
  motion(can,{transform:['none',tr(12,-84,.95,15),tr(22,-95,1,33),tr(22,-95,1,33),'none']},2390);
  for(let i=0;i<22;i++)later(700+i*47,()=>{travel('<path d="M0-9Q13 7 0 9Q-13 7 0-9" fill="#7ccadd" opacity=".94"/>',[tr(226,239,.3),tr(227+Math.random()*36,334,.65)],480);if(!(i%4))sound(1030,.17,0,'sine',536)});
  later(1670,()=>bounce(bud,17));later(2400,()=>{state.lock=false;bloom()})
 },159,246);
 hit('魔法花苞',251,308,87,129,bloom,245,229);
 hit('蝴蝶',352,256,98,121,()=>{
  if(!state.bloom)bloom();
  wing.style.opacity=0;later(3650,()=>wing.style.opacity=1);
  const fly=travel('<g class="flap">'+butter+'</g>',[tr(349,258),tr(268,158,1.18,-16),tr(186,191,.94,22),tr(241,240,.88),tr(241,240,.88),tr(350,257)],3650);
  later(2000,()=>{burst(247,252,9);sound(920,.33)})
 },390,213)
}

$('again').onclick=()=>enter(room);
return {
 unlock(on){enabled=on;if(on)audioStart()},
 open(i,color,on){enabled=on;house=['red','pink','yellow','green','blue','purple'].indexOf(color);if(house<0)house=1;enter(i)},
 close(){clearRoom();room=-1}
};
})();
