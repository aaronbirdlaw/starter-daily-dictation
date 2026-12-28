(() => {
  const fx=(...args)=>window.gardenFx?.(...args);
  let claims=[], lastSnapshot="";
  const room = $("pond-room");
  const entry = $("pond-entry");
  const mailbox = $("pond-mail-button");
  const padControls = $("pond-pad-controls");
  const letter = $("pond-letter-overlay");
  const letterClose = $("pond-letter-close");
  const content = $("pond-letter-content");
  const friends = $("pond-friends");
  const popLayer = $("pond-bubbles");
  const hideout = $("pond-hideout");
  const flight = $("pond-flight");
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const fullMotion = () => !systemMotion.matches;
  function updateMotion() {
    document.documentElement.dataset.pondMotion=fullMotion()?"full":"reduced";
  }
  systemMotion.addEventListener?.("change",updateMotion);
  updateMotion();
  const ns = "http://www.w3.org/2000/svg";
  const animals = {
    goldfish: {name:"Goldie", label:"Goldfish", x:244,y:298, frames:["none","translate(14px,-7px) rotate(-7deg)","translate(23px,-2px)","none"]},
    frog: {name:"Hop", label:"Frog", x:434,y:203, frames:["none","translate(-26px,-37px) rotate(14deg)","translate(-41px,-4px)","translate(-23px,-29px)","none"]},
    turtle: {name:"Shelly", label:"Turtle", x:107,y:426, frames:["none","scale(.80,.84) translateX(-3px)","scale(.80,.84)","scale(1.1,1)","none"]},
    duck: {name:"Pip", label:"Duck", x:126,y:172, frames:["none","translate(32px,-11px) rotate(-7deg)","translate(39px,8px)","translate(7px,14px) rotate(6deg)","none"]},
    tadpole: {name:"Tiny", label:"Tadpole", x:348,y:422, frames:["none","translate(-29px,28px) rotate(-14deg)","translate(-34px,38px)","translate(-5px,10px)","none"]}
  };

  let page=0,serial=0;
  const defs=$('pond').querySelector('defs'),box=$('mail');
  const types=['duck','frog','turtle','goldfish','tadpole'];
  const latest=()=>Math.max(0,Math.floor((claims.length-1)/5));
  const kind=n=>types.indexOf(claims[n].kind);
  const themes=['Blossom Pond','Sunflower Pond','Lavender Pond','Maple Pond','Winter Pond'];
  let activeAnimations = new Set();
  let arriving = false;
  let hiding = null;
  let letterRecord = null;
  function hasNewMail(){
    const day=gardenDate();
    return readCompleted().includes(day) && !load().pond.some(item=>item.day===day);
  }
  function nextFriend(){
    if(!claims.length)return "goldfish";
    const batch=claims.slice(claims.length-claims.length%5);
    const options=Object.keys(animals).filter(kind=>!batch.some(c=>c.kind===kind));
    const seed=Number(gardenDate().replaceAll("-",""))+claims.length;
    return options[Math.floor((Math.sin(seed)*10000-Math.floor(Math.sin(seed)*10000))*options.length)];
  }
  function reconcile(){
    if(arriving)return;
    const saved=load().pond.slice().sort((a,b)=>a.day.localeCompare(b.day));
    const signature=JSON.stringify([gardenDate(),saved,hasNewMail()]);
    if(signature===lastSnapshot)return;
    lastSnapshot=signature;
    const counts={};
    const follow=page===latest();
    claims=saved.map(({day,kind},i)=>{
      const variant=counts[kind]||0;
      counts[kind]=variant+1;
      return {day,kind,variant,challenge:i%2===1};
    });
    if(!letter.hidden)hideLetter();
    hiding=null;
    hideout.hidden=true;
    resetPondEffects();
    page=follow?latest():Math.min(latest(),page);
    if(room.open)render();
    refreshPond();
  }
  function announce(message) { $("pond-announcement").textContent=message; }
  function position(element,x,y) {
    element.style.left=(x/560*100)+"%";
    element.style.top=(y/672*100)+"%";
  }
  function animate(element,frames,duration) {
    if (!fullMotion() || !element.animate) return Promise.resolve();
    const animation=element.animate(frames,{duration,easing:"ease-in-out"});
    activeAnimations.add(animation);
    return animation.finished.catch(()=>{}).finally(()=>activeAnimations.delete(animation));
  }
function piece(d,cls='',x=0,y=0){
 const id='cut'+serial++;
 defs.insertAdjacentHTML('beforeend','<clipPath id="'+id+'"><path d="'+d+'Z"/></clipPath>');
 return '<g class="'+cls+'" style="transform-origin:'+x+'px '+y+'px"><g clip-path="url(#'+id+')"><use href="#paint"/></g></g>';
}
const sprites=[
 piece('M182 260Q147 227 155 219Q196 242 233 227L268 217C277 133 344 157 316 120L338 135L334 118L356 144Q386 144 407 196L444 199Q449 213 431 216Q431 228 406 229Q390 263 364 271C368 347 299 355 225 338Q155 329 154 244')+
 piece('M208 244Q234 249 274 258Q347 261 312 301Q240 350 208 244','wing',300,273),
 piece('M662 180Q676 157 677 150Q696 96 734 153L768 162Q802 123 815 178L803 215L795 242C855 222 879 272 814 318L824 329L804 323L793 335L789 320L775 322L764 341L758 329L743 340L745 324L705 313L681 333L680 321L665 324L674 308Q626 252 682 238Q652 205 662 180'),
 piece('M1309 238Q1338 227 1343 203C1384 143 1448 180 1435 228Q1419 257 1311 267','neck',1314,250)+
 piece('M1115 249Q1090 288 1050 290Q1079 304 1127 286L1101 311L1080 341L1096 339L1105 346Q1160 334 1170 279','backfoot',1140,274)+
 piece('M1266 280Q1250 311 1226 340L1247 338L1241 348Q1290 352 1311 318L1325 330L1352 338Q1377 282 1318 252','foot',1306,268)+
 piece('M1093 274C1124 140 1296 115 1334 240C1302 327 1156 326 1093 274'),
 piece('M227 656C168 594 138 534 54 572Q29 601 66 607Q73 654 158 664Q42 662 42 748Q60 757 128 718L108 753L106 780Q189 793 227 664','tail',222,660)+
 piece('M211 662L257 636Q212 631 241 582L227 566Q277 559 319 623C373 616 411 679 391 701Q371 727 302 734L273 778Q240 778 258 735Q190 777 225 717L247 699Q216 690 211 662'),
 piece('M590 685C672 682 669 604 743 629Q775 673 795 671C757 694 730 631 698 684Q661 737 595 718','tail',607,700)+
 piece('M490 692C514 634 610 643 621 694C616 761 482 761 490 692')
];
const info=[
 ['Pip','小鸭',230,323,300,231,.54,61],
 ['Hop','青蛙',773,332,752,235,.69,52],
 ['Shelly','乌龟',201,644,1243,253,.56,41],
 ['Goldie','金鱼',456,454,222,668,.63,48],
 ['Tiny','小蝌蚪',603,644,635,694,.6,33]
];
const shut=piece('M850 702L850 620Q852 560 912 559L1014 548Q1082 546 1080 618L1080 691L984 710L973 795L1030 753L1066 801L1011 832L977 828L964 936L930 940L924 907L895 913L918 871L892 843L931 818L903 754L946 770L945 716')+piece('M988 715L988 652L1062 635L1061 676L1028 683L1025 663L1003 670L1003 720','flag',995,660);
const opened=piece('M1184 715L1209 683L1210 607Q1219 553 1305 557L1386 548Q1449 546 1447 627L1447 689L1346 706L1343 779L1385 750L1428 803L1380 822L1345 814L1333 937L1296 935L1297 908L1250 916L1278 872L1255 837L1297 817L1267 752L1306 767L1305 709Q1205 761 1184 715')+piece('M1367 623L1370 514L1416 514L1416 546L1388 548L1385 629','flag',1378,623)+'<path d="M1227 683L1234 612L1331 616L1333 693Z" fill="#956f68"/>'+piece('M1228 683L1236 614L1329 618L1332 691','note',1280,680);
const at=(x,y,html,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+html+'</g>';
const spark=(x,y,d=0,s=1)=>at(x,y,'<g class="glint" style="animation-delay:-'+d+'s"><use href="#pond-star"/></g>',s);
function add(parent,html){
 const g=document.createElementNS(ns,'g');g.innerHTML=html;parent.append(g);return g
}
function move(el,frames,duration,loop=false){
 if(!el||!fullMotion()||!el.animate)return Promise.resolve();
 return el.animate(frames,{duration,easing:'ease-in-out',iterations:loop?Infinity:1,direction:loop?'alternate':'normal'}).finished.catch(()=>{})
}
function flex(g,fast=false){
 for(const [part,a,b,ms] of [['wing',-4,fast?55:19,780],['foot',-20,25,870],['backfoot',14,-17,850],['tail',-17,19,640],['neck',-5,6,1450],['flag',-8,9,930]]){
  const el=g.querySelector('.'+part);
  if(el){el.getAnimations?.().forEach(a=>a.cancel());move(el,{transform:['rotate('+a+'deg)','rotate('+b+'deg)']},fast?ms*.24:ms,true)}
 }
}
function creature(i,s){
 const [,,, ,cx,cy]=info[i];
 return '<g class="actor"><g class="float" style="animation-delay:-'+i*.64+'s;animation-duration:'+(i===4?1.45:2.1)+'s">'+at(0,0,at(-cx,-cy,sprites[i]),s)+'</g></g>';
}
function rings(x,y){
 return at(x,y,[0,1.3].map(t=>'<ellipse class="ring" rx="94" ry="22" style="animation-delay:-'+t+'s"/>').join(''))
}
function bubbles(x,y,n=4){
 return Array.from({length:n},(_,i)=>at(x+(i%3)*19,y+12*(i%2),'<g class="dust" style="animation-delay:-'+i*.89+'s"><circle r="11" fill="#ffffff40" stroke="white" stroke-width="2"/><circle cx="-3" cy="-4" r="3" fill="white"/></g>')).join('')
}
function splash(x,y){
 const g=add(flight,at(x,y,Array.from({length:10},(_,i)=>'<circle r="'+(5+i%4)+'" fill="#fffef2"/>').join('')+spark(0,-44)));
 [...g.querySelectorAll('circle')].forEach((c,i)=>move(c,{transform:['none','translate('+(i*22-100)+'px,-'+(65+i%3*29)+'px)','translate('+(i*26-120)+'px,10px)'],opacity:[1,.98,0]},855));
 setTimeout(()=>g.remove(),880)
}
async function play(g,i,x,y){
 if(g.busy)return;g.busy=true;flex(g,true);splash(x,y);
 const actor=g.querySelector('.actor');
 if(i===2)move(g.querySelector('.neck'),{transform:['none','translate(-107px,34px) scale(.18)','translate(-107px,34px) scale(.18)','none'],offset:[0,.2,.68,1]},1900);
 if(i===1)setTimeout(()=>splash(x,y+40),950);
 await move(actor,{transform:[
 ['none','translate(65px,-34px) rotate(-12deg)','translate(141px,12px)','translate(90px,42px) rotate(9deg)','none'],
 ['none','scale(1.14,.78)','translate(-98px,-146px) rotate(-15deg)','translate(-118px,23px)','translate(-37px,-95px)','none'],
 ['none','scale(.86) rotate(-6deg)','scale(.88)','scale(1.1)','none'],
 ['none','translate(139px,-35px) rotate(-14deg)','translate(171px,30px) scaleX(-1)','translate(-60px,61px) scaleX(-1)','translate(-107px,-24px) rotate(15deg)','none'],
 ['none','translate(-98px,27px) rotate(-16deg)','translate(-161px,-76px) rotate(30deg)','translate(-65px,-108px) scaleX(-1)','none']
 ][i]},i===3?2350:1900);
 flex(g);g.busy=false
}
function mount(i,x=info[i][2],y=info[i][3],size=1){
 const g=add(friends,'<rect x="-107" y="-90" width="214" height="180" fill="transparent" rx="65"/>'+creature(i,info[i][6]*size)+spark(84,-54,i*.51,.68));
 g.setAttribute('transform','translate('+x+' '+y+')');g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',info[i][1]);
 g.classList.add('pond-friend');
 g.onclick=()=>{
   if(arriving||!letter.hidden||g.busy)return;
   fx(types[i]);if(i===3)makeBubbles(x*.56,y*.672);
   play(g,i,x,y);
 };flex(g);
 if(i===1)move(g.querySelector('.float'),{transform:['none','scale(1.04,.88) translateY(7px)','translateY(-27px)','none']},2050,true);
 return g
}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function scenery(t){
 const sx=(t%2===0?632:2),sy=t>2?632:2;
 $('land').innerHTML=t===0?'<image href="pond-wash.webp" width="1000" height="1000"/>':'<svg width="1000" height="1000" viewBox="'+sx+' '+sy+' 620 620" overflow="hidden"><image href="seasons.webp" width="1254" height="1254"/></svg>';
 let fx='';
 if([0,3,4].includes(t)){
  const shape=t===4?'<circle r="6" fill="white"/>':t===3?'<path d="M0 20V8L-21 4L-14 0L-21-11L-8-6L0-24L8-6L22-12L15 1L22 5L3 10Z" fill="#e48a52" stroke="#d87647"/>':'<path d="M0 15 Q-22-8 -4-16L0-11L6-17Q20-7 0 15" fill="#ffcdc7"/>';
  fx+=repeat(t===4?31:7,i=>at((137*i+54)%1000,0,'<g class="flake" style="--speed:'+(6+i%5)+'s;--delay:-'+(i*2.43%9)+'s">'+shape+'</g>',.76+i%3*.14));
 }
 if(t===0)fx+=spark(508,75,.5,.63)+spark(614,56,.9,.68);
 if(t===1){
  fx+=at(781,105,'<g class="rotor">'+repeat(4,i=>'<g transform="rotate('+i*90+')"><path d="M0 0V-94H21V-21H0M0-42H21M0-62H21M0-80H21" fill="#fff2c8" stroke="#b67a42" stroke-width="4"/></g>')+'<circle r="10" fill="#d29954"/></g>');
  fx+=at(80,970,'<g class="sway"><path d="M0 0Q-6-63 33-115" stroke="#96a354" fill="none" stroke-width="6"/>'+at(33,-115,repeat(13,i=>'<ellipse ry="23" rx="10" cy="-30" transform="rotate('+i*360/13+')" fill="#fada75" stroke="#eca944"/>')+'<circle r="21" fill="#b07a42"/>')+'</g>');
 }
 if(t===2){
  fx+='<g class="wander"><g class="petals"><path d="M0 0C-42-57-53-3-23 2Q-36 34 0 7Q31 36 23 2C52-6 35-56 0 0" fill="#efafbc" stroke="#bd829c" stroke-width="2"/></g></g>';
  fx+=repeat(6,i=>at(62+i*39,991,'<g class="sway" style="animation-delay:-'+i*.7+'s"><path d="M0 0L-10-114" stroke="#86955d" stroke-width="4"/>'+repeat(6,k=>'<ellipse cx="'+(-10+(k%2?5:-5))+'" cy="'+(-80-k*9)+'" rx="7" ry="11" fill="'+(k%2?'#a694c6':'#9884bf')+'"/>')+'</g>',.61+i%3*.19));
 }
 if(t===3)fx+=at(177,804,'<g class="float"><path d="M-38 0L-12-5L-19-19L0-10L22-21L17-5L38 2L6 8L-18 21L-9 7Z" fill="#ee9767"/></g>');
 if(t===4)fx+=at(778,94,repeat(3,i=>'<circle class="puff" style="animation-delay:-'+i+'s" r="18" fill="#fff"/>'))+at(743,174,'<circle class="glint" r="15" fill="#fff099"/>');
 $('weather').innerHTML=fx
}
function draw(){
 const mail=hasNewMail();
 box.setAttribute('transform','translate(837 809)');
 box.classList.toggle('new',mail);
 box.innerHTML='<rect x="-133" y="-181" width="266" height="350" fill="transparent" rx="55"/><g class="post">'+at(0,0,mail?at(-1318,-722,opened):at(-967,-722,shut),.78)+'</g>'+spark(-112,-104,0,mail?1.13:.6)+(mail?spark(-61,-170,.6,1.27)+spark(83,-151,1.1):'');
 flex(box);move(box.querySelector('.note'),{transform:['none','translateY(-23px) rotate(-5deg)']},770,true);
 box.setAttribute('aria-label',mail?'信箱有新朋友':'空信箱');
 $('name').textContent=themes[page%5]+' · '+(page+1)+' / '+(latest()+1);
 $('dots').innerHTML=repeat(Math.min(7,latest()+1),i=>'<i class="'+(i===page-Math.max(0,Math.min(page-3,latest()-6))?'here':'')+'"></i>');
 $('prev').disabled=arriving||page===0;$('forward').disabled=arriving||page===latest();
}
function color(g,i,p){
 const hue=[[0,0,0,0,0],[-6,12,-16,-12,30],[-15,27,15,24,81],[4,-9,-17,0,2],[1,9,5,-19,-12]][p%5][i]+(Math.floor(p/5)%4)*13;
 if(!hue&&!(p%5===1&&i===0))return;
 g.style.filter='hue-rotate('+hue+'deg)'+(p%5===1&&i===0?' saturate(.3) brightness(1.05)':'')
}

function spotFor(n){
 const i=kind(n),a=info[i];
 // Merged histories may contain repeated species. Use the remaining free positions.
 const used=new Set(),reserved=new Set(claims.slice(page*5,page*5+5).map(r=>types.indexOf(r.kind)));
 let slot=i;
 for(let k=page*5;k<=n;k++){
   slot=kind(k);
   if(used.has(slot))slot=[0,1,2,3,4].find(v=>!reserved.has(v)&&!used.has(v));
   used.add(slot);
 }
 return [info[slot][2],info[slot][3]+(page%5&&slot===1?14:0)]
}
function place(n){
 const i=kind(n),a=info[i],[x,y]=spotFor(n);
 add($('water'),rings(x,y+a[7]));
 const g=mount(i,x,y);color(g,i,page);g.dataset.friend=n;g.dataset.animal=claims[n].kind;
 g.setAttribute('aria-label',animals[claims[n].kind].label);
 if(hiding===n)g.setAttribute('hidden','');
 return g
}
function render(end=claims.length){
 scenery(page%5);friends.replaceChildren();$('water').replaceChildren();
 add($('water'),bubbles(115,344)+bubbles(561,462)+bubbles(469,636));
 for(let n=page*5;n<Math.min(end,page*5+5);n++)place(n);
 draw()
}
async function turn(to,end=claims.length){
 if(to===page)return;
 const sign=to>page?1:-1;
 await move($('world'),[{transform:'none'},{transform:'translateX('+(-sign*98)+'%)',opacity:.2}],310);
 page=to;render(end);
 await move($('world'),[{transform:'translateX('+(sign*98)+'%)',opacity:.22},{transform:'none'}],405)
}
async function browse(delta){
 if(arriving||!letter.hidden||page+delta<0||page+delta>latest())return;
 fx("stream");hiding=null;hideout.hidden=true;popLayer.replaceChildren();
 arriving=true;draw();
 try{await turn(page+delta)}finally{arriving=false;reconcile();draw()}
}
$('prev').onclick=()=>browse(-1);$('forward').onclick=()=>browse(1);
let start,ignore=0;
$('pond').addEventListener('pointerdown',e=>start=[e.clientX,e.clientY]);
$('pond').addEventListener('pointerup',e=>{
 if(!start)return;
 const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){ignore=Date.now()+350;browse(dx<0?1:-1)}
});
$('pond').addEventListener('click',e=>{if(arriving||Date.now()<ignore)e.stopImmediatePropagation()},true);
$('pond').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.closest('[role=button]')?.onclick()}});

room.addEventListener('keydown',e=>{
 if(!letter.hidden)return;
 if(e.key==='ArrowRight')browse(1);
 if(e.key==='ArrowLeft')browse(-1)
});
  function refreshPond() {

    if(room.open)draw();
    const mail=hasNewMail();
    entry.toggleAttribute("data-new-mail",mail);
    entry.setAttribute("aria-label",mail?"Pond Friends, new letter":"Pond Friends");
    mailbox.toggleAttribute("data-new-mail",mail);
    entry.querySelector(".pond-mail-dot").hidden=!mail;
    mailbox.setAttribute("aria-label",mail?"Open mailbox, new letter":"Open mailbox");
  }
  function resetPondEffects() {
    activeAnimations.forEach(animation=>animation.cancel());
    popLayer.replaceChildren();
    flight.replaceChildren();
  }
  function showLetter() {
    letter.hidden=false;
    for(const element of [padControls,mailbox,hideout,$("pond-back"),popLayer,$("pond-nav")])element.inert=true;
    (content.querySelector(".pond-action")??letterClose).focus();
    void animate(content,[{opacity:.72},{opacity:1}],170);
  }
  function hideLetter(restore=true) {
    letter.hidden=true;
    for(const element of [padControls,mailbox,hideout,$("pond-back"),popLayer,$("pond-nav")])element.inert=false;
    letterRecord=null;
    content.replaceChildren();
    if (restore && room.open) mailbox.focus({preventScroll:true});
  }
  function addText(tag,text) {
    const element=document.createElement(tag);
    element.textContent=text;
    content.append(element);
    return element;
  }
  function addAction(label,handler,parent=content) {
    const button=document.createElement("button");
    button.type="button";
    button.textContent=label;
    if(parent===content)button.className="pond-action";
    button.addEventListener("click",handler);
    parent.append(button);
  }
  function showFriendLetter(record,isNew) {
    letterRecord=record;
    const animal=animals[record.kind];
    content.replaceChildren();
    addText("h2","Hi, Audrey!");
    addText("p",record.variant?"I’m another little "+animal.label.toLowerCase()+".":"I’m "+animal.name+".");
    const picture=document.createElement("div");
    picture.className="pond-mail-letter";
    picture.dataset.animal=record.kind;

    const portrait=document.createElementNS(ns,'svg');
    portrait.setAttribute('viewBox','-220 -155 440 310');
    const i=types.indexOf(record.kind);
    portrait.innerHTML=creature(i,info[i][6]*1.32)+spark(-166,-65)+spark(170,40,.73);
    const actor=portrait.querySelector('.actor');
    color(actor,i,Math.floor((isNew?claims.length:claims.indexOf(record))/5));
    flex(portrait);
    move(actor,{transform:['translateY(11px) rotate(-7deg)','translateY(-22px) rotate(6deg) scale(1.12)']},920,true);
    fx("paper");fx(record.kind,.24);picture.append(portrait);
    content.append(picture);
    if(isNew) addAction("Meet my friend",claimFriend);
    else if(record.challenge) {
      addText("p","Can you find me?");
      addAction("Let’s play",()=>startHideAndSeek(record));
    } else {
      addText("p","Come and play at the pond!");
      addAction("Back to mailbox",openMailbox);
    }
    showLetter();
  }
  function openMailbox() {
    if(arriving)return;
    reconcile();
    fx("mail");if(hasNewMail()) {
      const kind=nextFriend();
      const variant=claims.filter(claim=>claim.kind===kind).length;
      showFriendLetter({kind,variant,day:gardenDate(),challenge:claims.length%2===1},true);
      return;
    }
    content.replaceChildren();
    addText("h2","Pond Mail");
    addText("p",claims.length?"Pick a letter to read it again.":"Finish today’s practice for your first letter.");
    if(claims.length) {
      const archive=document.createElement("div");
      archive.className="pond-archive";
      for(const record of [...claims].reverse()) {
        addAction(record.day+" · "+animals[record.kind].label,()=>showFriendLetter(record,false),archive);
      }
      content.append(archive);
    }
    showLetter();
  }
  async function claimFriend() {
    reconcile();
    const record=letterRecord;
    if(arriving||!record||!hasNewMail()||record.day!==gardenDate())return;
    arriving=true;
    hiding=null;
    hideout.hidden=true;
    refreshFromStorage();
    state.pond.push({day:record.day,kind:record.kind});
    try { save(); } catch {
      arriving=false;
      refreshFromStorage();
      announce("Could not save your friend. Please try again.");
      return;
    }
    fx("meet");claims.push(record);
    lastSnapshot=JSON.stringify([record.day,state.pond,false]);
    void syncGarden();
    hideLetter(false);

    const n=claims.length-1,i=kind(n),a=info[i];
    refreshPond();
    popLayer.replaceChildren();
    try{
 const flyer=add(flight,creature(i,a[6]*1.55)+spark(-114,-44)+spark(98,38,.6));
 color(flyer,i,latest());flex(flyer,true);
 const pos=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
 const change=page!==latest(),origin=pos(500,500,1),high=pos(change?747:530,285,1.06);
 await move(flyer,{transform:[origin,high]},625);
 flyer.setAttribute('transform','translate('+(change?747:530)+' 285) scale(1.06)');
 await turn(latest(),n);
 flyer.removeAttribute('transform');

      const [x,y]=spotFor(n);
      await move(flyer,{transform:[high,pos((x+500)/2,225,.91),pos(x,y,.65)]},930);
      flyer.remove();
      render();
      if(room.open){
        fx("land");splash(x,y+36);
        announce(animals[record.kind].name+" joined the pond!");
        friends.lastElementChild?.focus({preventScroll:true});
        if(i===3)makeBubbles(x*.56,y*.672);
      }
    }finally{
      arriving=false;reconcile();refreshPond()
    }
  }
  function makeBubbles(x,y) {
    popLayer.replaceChildren();
    for(let i=0;i<3;i++) {
      const button=document.createElement("button");
      button.type="button";
      button.className="pond-bubble";
      button.setAttribute("aria-label","Pop bubble "+(i+1));
      position(button,x+(x>380?-1:1)*([116,103,96][i]),y-33-i*60);
      popLayer.append(button);
      button.onclick=async()=>{
        fx("pop"+i);button.disabled=true;
        await animate(button,[{opacity:1,scale:1},{opacity:0,scale:1.7}],195);
        button.remove();
      };
    }
  }
  function startHideAndSeek(record) {
    fx("seek");
    hideLetter();
    hiding=claims.indexOf(record);
    page=Math.floor(hiding/5);render();
    hideout.hidden=false;
    hideout.focus();
    announce("Find "+animals[record.kind].name+" under a lily pad.");
  }
  padControls.addEventListener("click",event=>{
    const button=event.target.closest("[data-pond-pad]");
    if(!button||arriving)return;
    const [x,y]=button.dataset.pondPad.split(",").map(Number);
    fx("pad");splash(x/.56,y/.672);
    announce("Ripples spread from the lily pad.");
  });

  hideout.onclick=()=>{
    const index=hiding;if(index===null)return;
    hiding=null;hideout.hidden=true;render();
    const button=friends.querySelector('[data-friend="'+index+'"]');
    fx("found");button?.onclick();button?.focus();
    announce("You found "+animals[claims[index].kind].name+"!");
  };
  mailbox.onclick=openMailbox;
  letterClose.onclick=()=>{fx("paper");hideLetter()};
  $("pond-back").onclick=()=>room.close();
  entry.onclick=()=>{
    if(busy||room.open||arriving)return;
    reconcile();
    fx("pond");page=latest();render();
    refreshPond();
    room.showModal();
    mailbox.focus({preventScroll:true});
  };
  room.addEventListener("cancel",event=>{
    if(!letter.hidden) {
      event.preventDefault();
      hideLetter();
    }
  });
  room.addEventListener("close",()=>{
    if(room.open)return;
    fx("back");hiding=null;
    hideout.hidden=true;
    hideLetter(false);
    resetPondEffects();
    entry.focus({preventScroll:true});
  });
  window.addEventListener("garden-refresh",reconcile);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)reconcile()});
  setInterval(()=>{if(!document.hidden)reconcile()},15000);
  reconcile();
})();
