const colors={
  red:"#e9545d",pink:"#f584a7",yellow:"#ffdf78",
  green:"#80c873",blue:"#6fafe9",purple:"#c6a0e9"
};
const palettes={
  flower:colors,
  butterfly:colors,
  bird:{...colors,blue:"#84ceed"},
  house:{...colors,pink:"#f28290",yellow:"#eab86a",purple:"#b599d4"}
};
const wingColors={
  red:"#c43b46",pink:"#db6389",yellow:"#deb650",
  green:"#5b9f53",blue:"#64b8df",purple:"#a47ecb"
};
const defaultColors={flower:"pink",bird:"blue",house:"pink",butterfly:"purple"};
const colorStyles={
  flower:color=>"color:"+colors[color],
  butterfly:color=>"color:"+colors[color]+";--wing-color:"+wingColors[color],
  bird:color=>"--bird-color:"+palettes.bird[color]+";--wing-color:"+wingColors[color],
  house:color=>"--roof-color:"+palettes.house[color]
};
const rewards=[
  {id:"flower",name:"Flower",goal:"Finish today’s practice",art:"plant",daily:true,view:"-30 -61 60 66"},
  {id:"bird",name:"Bird",goal:"Every 3 practice days",art:"bluebird",view:"-32 -26 66 54",days:3},
  {id:"house",name:"House",goal:"Every 5 practice days",art:"home-pink",view:"-74 -65 148 130",days:5},
  {id:"butterfly",name:"Butterfly",goal:"Finish today’s practice",art:"butterfly",view:"-31 -27 62 54",daily:true},
  {id:"sun",name:"Sun",goal:"Every 2 practice days",art:"sun",view:"-33 -33 66 66",sky:[918,65,1.4]},
  {id:"rainbow",name:"Rainbow",goal:"Every 2 practice days",art:"rainbow",view:"-63 -35 126 70",sky:[659,214,2.5]}
];
const gardenRewards=rewards.filter(item=>!item.sky);
const weatherRewards=rewards.filter(item=>item.sky);
const plantingSpots=[[133,455],[492,437],[889,438],[317,591],[682,579],[1014,601],[107,744],[488,725],[797,758],[256,896],[600,919],[994,893],[106,1083],[677,1110],[374,1174]];
const perches=[[94,121],[208,137],[326,165],[444,165]];
const lawns=[[777,255],[913,265],[1038,262]];
const butterflySpots=[[321,432],[704,402],[171,609],[523,583],[839,589],[279,736],[649,751],[932,736],[99,932],[413,876],[789,915],[394,994],[851,1053],[521,1084],[237,1145]];
const capacity={flower:plantingSpots.length,bird:perches.length,house:lawns.length,butterfly:butterflySpots.length};
const areas=[
  {name:"Blossom Hill",background:"meadow.webp"},
  {name:"Sunny Meadow",background:"sunny.webp"},
  {name:"Lavender Hollow",background:"lavender.webp"},
  {name:"Pebble Brook",background:"brook.webp"}
];
const key="audrey-dictation-garden-inventory-v1";
const completedKey="audrey-dictation-garden-eligible-v1";
function gardenDate(){
  const date=new Date();
  const pad=value=>String(value).padStart(2,"0");
  return date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate());
}
const readCompleted=()=>[...new Set(read(completedKey,[]))].sort();
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
const load=()=>({flowers:[],bird:[],house:[],butterfly:[],sun:[],rainbow:[],placements:{},pond:[],sound:true,...read(key,{})});
let state=load();
let completed=readCompleted();
let today=gardenDate();
const $=id=>document.getElementById(id);
let picking=null,busy=false,ctx,activeArea=0,pending=null;
function save(){localStorage.setItem(key,JSON.stringify(state))}
const familyKey="starter-dictation-sync-v1";
let syncingGarden=false;
function gardenSnapshot(){
  const {flowers,bird,house,butterfly,sun,rainbow,placements,pond}=load();
  return {days:readCompleted(),flowers,bird,house,butterfly,sun,rainbow,placements,pond};
}
async function sendGardenSnapshot(body){
  try{
    return await fetch("/api/sync",{method:"POST",body,cache:"no-store",signal:AbortSignal.timeout?.(12000)});
  }catch{
    return new Promise((resolve,reject)=>{
      const request=new XMLHttpRequest();
      request.open("POST","/api/sync",true);
      request.timeout=12000;
      request.setRequestHeader("content-type","application/x-www-form-urlencoded;charset=UTF-8");
      request.onload=()=>resolve({
        status:request.status,
        ok:request.status>=200&&request.status<300,
        json:async()=>JSON.parse(request.responseText)
      });
      request.onerror=request.ontimeout=reject;
      request.send(body.toString());
    });
  }
}
async function syncGarden(){
  const family=read(familyKey,{});
  if(syncingGarden||busy)return;
  const status=$("garden-sync-status");
  if(!family.enabled||!family.code){
    status.textContent="Saved on this device. Enable Family Sync in practice to share your garden.";
    return;
  }
  syncingGarden=true;
  try{
    const snapshot=gardenSnapshot();
    const body=new URLSearchParams({payload:JSON.stringify({operation:"garden",code:family.code,date:gardenDate(),garden:snapshot})});
    let response;
    for(let attempt=0;attempt<4;attempt++){
      response=await sendGardenSnapshot(body);
      if(response.status!==409)break;
    }
    if(!response.ok)throw new Error("Garden sync request failed");
    const {garden}=await response.json();
    const currentFamily=read(familyKey,{});
    if(!garden)throw new Error("Garden sync response is missing");
    if(busy||currentFamily.code!==family.code||!currentFamily.enabled)return;
    status.textContent="Family garden synced.";
    // If another tab or a reward animation changed local data while fetching, retry
    // with the new snapshot on the next poll instead of overwriting the change.
    if(JSON.stringify(gardenSnapshot())!==JSON.stringify(snapshot))return;
    const {days,flowers,bird,house,butterfly,sun,rainbow,placements={},pond=snapshot.pond}=garden;
    const synced={days,flowers,bird,house,butterfly,sun,rainbow,placements,pond};
    if(JSON.stringify(synced)===JSON.stringify(snapshot))return;
    localStorage.setItem(completedKey,JSON.stringify(days));
    localStorage.setItem(key,JSON.stringify({flowers,bird,house,butterfly,sun,rainbow,placements,pond,sound:load().sound}));
    refreshGarden();
  }catch{
    status.textContent="Garden sync unavailable. Saved on this device. Retrying…";
  }finally{
    syncingGarden=false;
  }
}
function refreshSharedGarden(){
  refreshGarden();
  void syncGarden();
}
const practiceThroughToday=()=>completed.filter(day=>day<=today);
function unclaimedDays(kind){
  const claimed=new Set(rewardList(kind).map(reward=>reward.day));
  return practiceThroughToday().filter(day=>!claimed.has(day));
}
function availability(item){
  if(item.sky&&state[item.id].includes(today))return "active";
  return availableCount(item)>0?"ready":"locked";
}
function availableCount(item){
  if(item.sky)return Number(completed.includes(today)&&practiceThroughToday().length%2===0&&!state[item.id].includes(today));
  if(item.id==="butterfly")return Number(completed.includes(today)&&!state.butterfly.some(reward=>reward.day===today));
  if(item.daily)return unclaimedDays(item.id).length;
  return Math.floor(practiceThroughToday().length/item.days)-state[item.id].length;
}
function rewardList(kind){return kind==="flower"?state.flowers:state[kind]}
function latestFlowerArea(){
  return Math.max(0,Math.floor((state.flowers.length-1)/capacity.flower));
}
function placementKey(kind,index){
  return kind==="butterfly"?kind+":"+rewardList(kind)[index]?.day:kind+":"+index;
}
function areaFor(kind,index){
  const saved=state.placements?.[placementKey(kind,index)];
  return kind!=="flower"&&Number.isSafeInteger(saved)&&saved>=0?saved:Math.floor(index/capacity[kind]);
}
function earnedAreaCount(){
  return Math.max(1,...gardenRewards.flatMap(({id})=>rewardList(id).map((_,index)=>areaFor(id,index)+1)));
}
function slotFor(kind,index){
  const area=areaFor(kind,index);
  return rewardList(kind).slice(0,index).filter((_,i)=>areaFor(kind,i)===area).length;
}
function spot(kind,index){
  const ordinal=slotFor(kind,index);
  const slot=ordinal%capacity[kind];
  const layer=Math.floor(ordinal/capacity[kind]);
  // Extra rewards may have followed a flower onto an already full page.
  if(layer&&kind==="bird")return ordinal===4?[548,116,.86]:[75+((ordinal-5)%4)*118,275+Math.floor((ordinal-5)/4)*85,.8];
  if(layer&&kind==="house")return [590-slot*130,316+(layer-1)*100,.74];
  if(layer&&kind==="butterfly")return [57+(slot%6)*111,1240+Math.floor(slot/6)*64,.85];
  if(kind==="flower")return [...plantingSpots[slot],1];
  if(kind==="bird")return [...perches[slot],1];
  if(kind==="butterfly")return [...butterflySpots[slot],1];
  return [...lawns[slot],[1,.78,.84][slot]];
}
const paintedArt={
  "perch": "<g class=\"hop\"><g style=\"filter:hue-rotate(var(--tint)) saturate(var(--ink))\"><use href=\"#bird\" x=\"-117\" y=\"-117\"></use><g class=\"flap\"><use href=\"#wing\" x=\"-117\" y=\"-117\"></use></g></g></g><g transform=\"translate(44 -36) scale(0.62)\"><g class=\"twinkle guide\"><use href=\"#shine\"></use></g></g>",
  "petals": "<g class=\"sway\"><use href=\"#stem\" x=\"-493\" y=\"-440\"></use><g class=\"bud\"><g style=\"filter:hue-rotate(var(--tint)) saturate(var(--ink))\"><use href=\"#flower\" x=\"-493\" y=\"-440\"></use></g></g></g><g transform=\"translate(49 -57) scale(0.76)\"><g class=\"twinkle guide\"><use href=\"#shine\"></use></g></g>",
  "wings": "<g class=\"hover\"><g transform=\"rotate(-8)\"><g style=\"filter:hue-rotate(var(--tint)) saturate(var(--ink))\"><path d=\"M0 1q-2-7-8-8M0 1q0-9 3-11M0 1l6 9\" stroke=\"#93867f\" fill=\"none\" stroke-width=\"1.7\"></path><g class=\"a\"><use href=\"#left\" x=\"-526\" y=\"-588\"></use></g><g class=\"b\"><use href=\"#right\" x=\"-526\" y=\"-588\"></use></g></g></g></g><g transform=\"translate(-36 -28) scale(0.58)\"><g class=\"twinkle guide\"><use href=\"#shine\"></use></g></g>",
  "cabin": "<g transform=\"scale(1)\"><g class=\"houseBeat\"><use href=\"#home-COLOR\"/><g class=\"warm\"><circle cx=\"-43\" cy=\"34\" r=\"23\" fill=\"url(#paintLamp)\"></circle><circle cx=\"-18\" cy=\"-8\" r=\"22\" fill=\"url(#paintLamp)\"></circle><circle cx=\"36\" cy=\"37\" r=\"19\" fill=\"url(#paintLamp)\"></circle></g><path class=\"door\" d=\"M-14 46V20a11 11 0 0 1 22 0v26\" fill=\"#fff5ac\" opacity=\"0\"></path></g>\n<g fill=\"#fffdf5\"><circle class=\"smoke\" cx=\"20\" cy=\"-62\" r=\"10\"></circle><circle class=\"smoke second\" cx=\"20\" cy=\"-62\" r=\"8\"></circle></g></g><g transform=\"translate(-44 -54) scale(1.05)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g><g transform=\"translate(49 -29) scale(0.72)\"><g class=\"twinkle late\"><use href=\"#shine\"></use></g></g>",
  "branch": "<g transform=\"translate(28 8) scale(0.72)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g>",
  "sun": "<g class=\"solar\"><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(0)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(36)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(72)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(108)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(144)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(180)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(216)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(252)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(288)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(324)\"></path></g>",
  "rain": "<path class=\"ribbon\" d=\"M-144 75Q0-106 145 69\" fill=\"none\" stroke=\"#fff9d7\" stroke-width=\"10\" stroke-linecap=\"round\"></path><g transform=\"translate(-58 -8) scale(0.66)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g>"
};
function areaName(index){
  const round=Math.floor(index/areas.length);
  return areas[index%areas.length].name+(round?" · "+(round+1):"");
}
function updateNavigation(){
  const count=earnedAreaCount();
  $("area-nav").hidden=count===1;
  $("area-name").textContent=areaName(activeArea);
  $("area-count").textContent=(activeArea+1)+" of "+count;
  $("previous-area").disabled=busy||activeArea===0;
  $("next-area").disabled=busy||activeArea===count-1;
  Array.from($("garden-pages").children).forEach((scene,index)=>{
    const available=index===activeArea&&!busy;
    scene.setAttribute("aria-hidden",String(index!==activeArea));
    scene.querySelectorAll(".wc-target").forEach(entry=>entry.setAttribute("tabindex",available?"0":"-1"));
  });
}
function paintedTarget(kind,x,y,scale,label,index=0,color="pink",attrs=""){
  const hue={red:-18,pink:0,yellow:48,green:130,blue:209,purple:294}[color]??0;
  const tint=hue-(kind==="wings"?209:0);
  const phase=index+["perch","petals","wings","cabin"].indexOf(kind)+1;
  const cabin=kind==="cabin";
  if(cabin)attrs+=' aria-haspopup="dialog" data-cottage-index="'+index+'" data-cottage-color="'+color+'"';
  let shape=kind==="wings"&&index%2?paintedArt.wings.replace("rotate(-8)","rotate(46)"):paintedArt[kind];
  if(cabin)shape=shape.replace("COLOR",color);
  // Keep the paper grain and use the saved pigment, even on browsers with limited CSS hue filters.
  if(kind==="petals"||kind==="wings"){
    shape=shape.replace('style="filter:hue-rotate(var(--tint)) saturate(var(--ink))"','filter="url(#pigment-'+color+')"');
  }
  return '<g class="wc-target'+(cabin?' cottage-entry':'')+'" data-kind="'+kind+'" data-x="'+x+'" data-y="'+y+
    '" role="button" aria-label="'+label+'" tabindex="-1" transform="translate('+x+' '+y+')" '+attrs+'>'+
    '<rect x="-56" y="-58" width="112" height="116" rx="24" fill="transparent"/>'+
    '<g transform="scale('+scale+')"><g class="art '+kind+'" style="--delay:-'+(phase*.73%4).toFixed(2)+'s;--cycle:-'+(phase%6)*1.1+
    's;--tint:'+tint+'deg;--ink:'+(color==="red"?1.65:1)+'">'+shape+'</g></g></g>';
}
function renderAreas(){
  const pages=$("garden-pages"),total=earnedAreaCount();
  while(pages.children.length<total){
    const scene=$("garden-scene").content.firstElementChild.cloneNode(true);
    const theme=areas[pages.children.length%areas.length];
    scene.setAttribute("aria-label",areaName(pages.children.length));
    scene.querySelector(".landscape").setAttribute("href",theme.background);
    scene.classList.toggle("painted-sky",theme===areas[0]);
    scene.querySelector(".branch-art").innerHTML=paintedTarget("branch",350,58,1,"Cherry blossoms");
    pages.append(scene);
  }
  while(pages.children.length>total)pages.lastElementChild.remove();
  activeArea=Math.min(activeArea,total-1);
  pages.classList.toggle("is-busy",busy);
  for(let area=0;area<total;area++){
    const scene=pages.children[area];
    const paint=(selector,markup)=>{
      const layer=scene.querySelector(selector);
      if(layer.lastMarkup!==markup){layer.innerHTML=markup;layer.lastMarkup=markup}
    };
    paint(".weather",weatherRewards.map(item=>{
      const active=area===latestFlowerArea()&&availability(item)==="active"&&pending?.kind!==item.id;
      const kind=item.id==="sun"?"sun":"rain";
      const painted=scene.classList.contains("painted-sky");
      scene.querySelector("."+kind+"-cover").style.display=painted&&!active?"":"none";
      scene.querySelector("."+kind+"-wash").style.display=!painted&&active?"":"none";
      return active?paintedTarget(kind,item.sky[0],item.sky[1],1,item.name,0,"pink",'data-weather="'+item.id+'"'):"";
    }).join(""));
    const items=(kind,art)=>rewardList(kind).map((reward,index)=>{
      if(areaFor(kind,index)!==area||(pending?.kind===kind&&pending.index===index))return "";
      const [x,y,scale]=spot(kind,index);
      const value=reward?.color??reward;
      const color=Object.hasOwn(colors,value)?value:defaultColors[kind];
      return paintedTarget(art,x,y,scale,color+" "+kind+" "+(index+1),index,color);
    }).join("");
    paint(".planted",items("flower","petals"));
    paint(".milestones",items("house","cabin")+items("bird","perch"));
    paint(".butterflies",items("butterfly","wings"));
  }
  updateNavigation();
}
async function showArea(index,smooth){
  const pages=$("garden-pages");
  const target=pages.children[index];
  if(!target)return;
  const left=pages.scrollLeft+target.getBoundingClientRect().left-pages.getBoundingClientRect().left;
  pages.scrollTo({left,behavior:smooth?"smooth":"instant"});
  if(smooth){
    const deadline=performance.now()+650;
    while(Math.abs(pages.scrollLeft-left)>2&&performance.now()<deadline){
      await new Promise(requestAnimationFrame);
    }
    if(Math.abs(pages.scrollLeft-left)>2)pages.scrollTo({left,behavior:"instant"});
  }
  activeArea=index;
  updateNavigation();
}
function render(){
  const practiceDays=practiceThroughToday().length;
  $("practice-days").textContent=practiceDays===1?"1 practice day":practiceDays+" practice days";
  const flowers=state.flowers.length;
  $("flower-count").textContent=flowers===1?"1 flower has bloomed":flowers+" flowers have bloomed";
  $("sound").textContent=state.sound?"♪ Sound on":"♪ Sound off";
  $("sound").disabled=busy;
  $("sound").setAttribute("aria-pressed",state.sound);
  $("picker").hidden=!picking;
  if(!picking&&$("picker").open)$("picker").close();
  $("rewards").innerHTML=rewards.map(item=>{
    const mode=availability(item);
    const badge={ready:"✦",locked:"🔒",active:"✓"}[mode];
    const count=availableCount(item);
    let caption=item.goal;
    if(mode==="active")caption="In the sky today";
    if(mode==="ready")caption=item.sky?"Add to the sky":count>1?count+" to collect":"Choose a color";
    const dots=mode==="ready"&&!item.sky?'<span class="palette-dots" aria-hidden="true">'+
      Object.values(palettes[item.id]).map(fill=>'<i style="background:'+fill+'"></i>').join("")+'</span>':"";
    const style=colorStyles[item.id]?.(defaultColors[item.id])??"";
    return '<button class="reward '+mode+'" data-reward="'+item.id+'" '+(mode!=="ready"||busy?"disabled":"")+'><span class="badge" aria-hidden="true">'+badge+'</span><svg aria-hidden="true" viewBox="'+item.view+'" style="'+style+'"><use href="#'+item.art+'"/></svg>'+item.name+dots+'<small>'+caption+'</small></button>';
  }).join("");
  renderAreas();
}
// Short gesture-driven effects. Share the reward context and stop pending voices on mute.
const voices=new Set(), variations=new Map();
function quietGarden(){
  for(const v of voices)try{v.stop()}catch{}
  voices.clear();
}
function startGardenAudio(){
  if(!state.sound||document.hidden)return false;
  try{
    if(!ctx||ctx.state==="closed")ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state!=="running")ctx.resume().catch(()=>{});
    return true;
  }catch{return false}
}
window.gardenFx=function fx(id,delay=0){
  if(!startGardenAudio())return;
  if(voices.size>=36)return;
  try{
    const n=((variations.get(id)??0)+1+Math.floor(Math.random()*3))%4;
    variations.set(id,n);
    const pitch=[.91,1.04,.98,1.13][n],t=ctx.currentTime+delay;
    const out=ctx.createGain();out.gain.value=1/Math.sqrt(1+voices.size*.18);out.connect(ctx.destination);
    function emit(src,node,time,len,level){
      const env=ctx.createGain(),at=t+time;
      env.gain.setValueAtTime(.0001,at);
      env.gain.linearRampToValueAtTime(level,at+Math.min(.014,len*.2));
      env.gain.exponentialRampToValueAtTime(.0001,at+len);
      node.connect(env).connect(out);
      voices.add(src);src.onended=()=>voices.delete(src);
      src.start(at);src.stop(at+len+.01);
    }
    function glide(time,a,b,len=.18,type='sine',level=.09){
      const o=ctx.createOscillator();o.type=type;
      o.frequency.setValueAtTime(a*pitch,t+time);
      o.frequency.exponentialRampToValueAtTime(b*pitch,t+time+len);
      emit(o,o,time,len,level);
    }
    function wash(time,hz,len,level=.12){
      const src=ctx.createBufferSource(),buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate);
      const data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
      src.buffer=buf;
      const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz*pitch;
      src.connect(filter);emit(src,filter,time,len,level);
    }
    function drops(time,count,base){
      for(let i=0;i<count;i++){
        const f=base*(.75+Math.random()*.65);
        glide(time+i*.065,f,f*2.45,.12,'sine',.067);
      }
    }
    switch(id){
      case 'perch':for(let i=0;i<2+n%2;i++){glide(.15*i,1390,2870,.095,'sine',.052);glide(.15*i+.06,2610,1750,.081,'sine',.04)}break;
      case 'petals':glide(0,510,1160,.29);glide(.12,1560,1610,.55,'sine',.045);break;
      case 'wings':for(let i=0;i<6;i++)wash(i*.085,2200+i*230,.09,.15);glide(.42,1270,2120,.33,'sine',.037);break;
      case 'branch':for(let i=0;i<6;i++)wash(i*.11,900+Math.random()*2200,.45);break;
      case 'sun':glide(0,486,520,.85);glide(.11,972,1040,.79,'sine',.045);break;
      case 'rain':for(let i=0;i<6;i++)glide(.09*i,400+i*170,560+i*200,.32,'sine',.055);break;
      case 'cabin':glide(0,290,145,.13,'triangle');glide(.15,300,155,.13,'triangle');break;
      case 'duck':for(let i=0;i<2;i++){glide(i*.26,590,312,.25,'triangle');glide(i*.26,1180,624,.17,'sine',.037);wash(i*.26,870,.12)}break;
      case 'frog':for(let i=0;i<9;i++)glide(i*.034,300-i*10,145,.057,'triangle',.12);wash(.95,1800,.42,.23);drops(.96,3,430);break;
      case 'turtle':glide(0,530,114,.36);glide(.25,278,154,.15,'triangle');glide(1.29,236,930,.35);break;
      case 'goldfish':drops(0,4,560);drops(.81,3,730);break;
      case 'tadpole':for(let i=0;i<5;i++)glide(i*.105,810,330+i*53,.12);wash(.49,3400,.3);break;
      case 'pond':wash(0,1360,.81,.2);drops(.09,5,360);break;
      case 'pad':wash(0,750,.34,.2);drops(.035,2,320);break;
      case 'mail':glide(0,690,700,.52);glide(.13,1420,1410,.6,'sine',.046);break;
      case 'paper':wash(0,3150,.24,.18);wash(.1,1780,.27);break;
      case 'meet':glide(0,284,1530,.69);wash(.1,2330,.56);break;
      case 'land':wash(0,2300,.56,.24);drops(.015,5,475);break;
      case 'seek':glide(0,790,323,.24);glide(.25,500,1100,.24);break;
      case 'found':glide(0,940,1940,.45);glide(.15,1380,1350,.61,'sine',.052);break;
      case 'stream':wash(0,1050,.55,.19);drops(.13,3,280);break;
      case 'turn':wash(0,2100,.45,.19);wash(.11,840,.29);break;
      case 'pick':glide(0,590,980,.16,'triangle');break;
      case 'back':glide(0,720,345,.17);break;
      case 'on':glide(0,480,935,.27);break;
      default:if(id.startsWith('pop')){const f=350+Number(id.slice(3))*220;glide(0,f,f*2.8,.104);wash(0,3500,.048)}
    }
  }catch{/* Sound is optional on older browsers. */}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)quietGarden()});
function chime(kind){
  if(!state.sound)return;
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    ctx ||=new Audio();
    void ctx.resume().catch(()=>{});
    const notes={flower:[659,880,1047],bird:[1175,1397,1175],house:[523,659,784],butterfly:[784,988,1319],sun:[587,784,1175],rainbow:[523,659,784,1047]}[kind];
    notes.forEach((frequency,i)=>{
      const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+i*.095;
      oscillator.type="sine";oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(.001,at);
      gain.gain.exponentialRampToValueAtTime(.11,at+.025);
      gain.gain.exponentialRampToValueAtTime(.001,at+.25);
      oscillator.connect(gain).connect(ctx.destination);
      voices.add(oscillator);oscillator.onended=()=>voices.delete(oscillator);
      oscillator.start(at);oscillator.stop(at+.26);
    });
  }catch{}
}
function pose(x,y,scale=1,turn=0){
  return `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${turn}deg) scale(${scale})`;
}
function centerOf(element){
  const rect=element.getBoundingClientRect();
  return [rect.left+rect.width/2,rect.top+rect.height/2];
}
function destination(kind,index,area){
  const [x,y,size]=spot(kind,index);
  const offset=0;
  const scene=$("garden-pages").children[area];
  const point=new DOMPoint(x,y-offset).matrixTransform(scene.getScreenCTM());
  return [point.x,point.y,size];
}
function burst(x,y){
  const ring=document.createElement("span");
  ring.className="reward-ring";
  $("effects").append(ring);
  ring.animate([
    {transform:pose(x,y,.25),opacity:1},{transform:pose(x,y,2.6),opacity:0}
  ],{duration:560,easing:"ease-out",fill:"both"});
  for(let i=0;i<14;i++){
    const angle=i*Math.PI/7;
    const radius=i%2===0?121:85;
    const spark=document.createElementNS("http://www.w3.org/2000/svg","svg");
    spark.setAttribute("class","reward-spark");
    spark.setAttribute("viewBox","-12 -12 24 24");
    spark.innerHTML=i%3===0?'<circle r="4" fill="#ffb0ca"/>':'<use href="#star"/>';
    $("effects").append(spark);
    spark.animate([
      {transform:pose(x,y,.1),opacity:0},
      {transform:pose(x+Math.cos(angle)*radius*.58,y+Math.sin(angle)*radius*.58,1.15,i*24),opacity:1,offset:.28},
      {transform:pose(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,.18,i*24+55),opacity:0}
    ],{duration:620,easing:"cubic-bezier(.11,.72,.32,1)",fill:"both"});
  }
}
async function animatePrize(kind,color,source,landing,weather){
  const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
  icon.setAttribute("class","reward-flight");
  icon.setAttribute("viewBox",weather?.view??"-44 -44 88 88");
  if(weather){
    icon.innerHTML='<use href="#'+weather.art+'"/>';
  }else{
    icon.setAttribute("style",colorStyles[kind](color));
  }
  if(kind==="flower"){
    icon.innerHTML='<g class="flower-petals"></g><circle r="7.8" fill="#ffce4f" stroke="#d49742" stroke-width="1.3"/>';
  }else if(kind==="butterfly"){
    icon.innerHTML='<g class="flutter"><use href="#butterfly"/></g>';
  }else if(!weather){
    icon.innerHTML=kind==="bird"?'<use href="#bluebird"/><use class="wing" href="#flying-wing"/>':'<use href="#home-'+color+'" transform="scale(.58)"/>';
  }
  $("effects").append(icon);
  const viewport=window.visualViewport;
  const x=(viewport?.offsetLeft??0)+(viewport?.width??innerWidth)/2;
  const y=(viewport?.offsetTop??0)+(viewport?.height??innerHeight)/2;
  const fly=(frames,duration,easing="ease-in-out")=>icon.animate(frames.map(transform=>({transform})),{duration,easing,fill:"forwards"}).finished;
  if(kind==="flower"){
    icon.querySelector(".flower-petals").innerHTML=Array.from({length:5},(_,i)=>
      `<g transform="rotate(${i*72})"><ellipse class="petal" cx="0" cy="-12" rx="10.5" ry="15" fill="currentColor" stroke="#944d51" stroke-width="1.5"/></g>`
    ).join("");
  }
  for(const petal of icon.querySelectorAll(".petal"))petal.style.transform="translateY(7px) scale(.53)";
  await fly([pose(...source,.25,-17),pose(x,y,1.09,8),pose(x,y,.94,0)],440,"cubic-bezier(.21,.63,.32,1)");
  burst(x,y);
  if(kind==="flower"){
    const petals=[...icon.querySelectorAll(".petal")];
    petals.forEach((petal,i)=>{
      petal.animate([{transform:"translateY(7px) scale(.53)"},{transform:"translateY(-8px) scale(1.12)"},{transform:"translateY(-5px) scale(1)"}],
        {duration:380,delay:i*46,fill:"both",easing:"ease-out"});
    });
  }
  await fly([pose(x,y,.94),pose(x,y,1.23,-7),pose(x,y,1,0)],640,"ease-out");
  const [endX,endY,size]=landing();
  if(weather){
    await fly([pose(x,y,1),pose((x+endX)/2,Math.min(y,endY)-26,.72,6),pose(endX,endY,size)],740,"cubic-bezier(.4,0,.23,1)");
  }else if(kind==="bird"){
    const wing=icon.querySelector(".wing");
    wing.animate([{transform:"rotate(-30deg) scaleY(.55)"},{transform:"rotate(37deg) scaleY(1.2)"},{transform:"rotate(-30deg) scaleY(.55)"}],
      {duration:210,iterations:Infinity});
    await fly([pose(x,y,1),pose(x+45,y-72,.82,19),pose(x-55,y-108,.63,-14),pose(endX+39,endY-44,.48,-14),pose(endX,endY,size*.55)],1080);
  }else if(kind==="butterfly"){
    await fly([pose(x,y,1),pose(x-50,y-51,.86,-20),pose(x+45,y-85,.67,21),pose(endX-22,endY-41,.42,-15),pose(endX,endY,size*.55)],1000);
  }else{
    const endScale=size*(kind==="flower"?.42:.55);
    await fly([pose(x,y,1),pose((x+endX)/2+33,Math.min(y,endY)-35,.65,12),pose(endX,endY,endScale)],650);
  }
}
async function addReward(kind,color,trigger){
  const source=centerOf(trigger.querySelector("svg")??trigger);
  const index=rewardList(kind).length;
  const area=kind==="flower"?Math.floor(index/capacity.flower):latestFlowerArea();
  const unlockedBefore=earnedAreaCount();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const needsMove=activeArea!==area;
  busy=true;
  pending={kind,index};
  picking=null;
  const item=gardenRewards.find(reward=>reward.id===kind);
  const rewardDay=kind==="flower"?unclaimedDays(kind)[0]:today;
  rewardList(kind).push(item.daily?{day:rewardDay,color}:color);
  if(kind!=="flower"){
    state.placements??={};
    state.placements[placementKey(kind,index)]=area;
  }
  save();
  render();
  try{
    startGardenAudio();
    if(needsMove)await showArea(area,!reduced);
    chime(kind);
    if(!reduced){
      await animatePrize(kind,color,source,()=>destination(kind,index,area));
    }
  }finally{
    $("effects").replaceChildren();
    pending=null;
    busy=false;
    refreshSharedGarden();
    message(area>=unlockedBefore
      ?areaName(area)+" is open!"
      :{flower:"A new flower bloomed!",bird:"A little bird flew into your garden!",house:"A little house appeared on the hill!",butterfly:"A little butterfly fluttered into your garden!"}[kind]);
  }
}
function refreshFromStorage(){
  state=load();
  completed=readCompleted();
  const date=gardenDate();
  if(today!==date){picking=null;message("")}
  today=date;
}
async function activateWeather(item,trigger){
  const source=centerOf(trigger.querySelector("svg"));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const activatedDay=today;
  busy=true;
  pending={kind:item.id};
  state[item.id].push(activatedDay);
  save();
  render();
  try{
    chime(item.id);
    const area=latestFlowerArea();
    if(activeArea!==area)await showArea(area,!reduced);
    const scene=$("garden-pages").children[area];
    scene.closest(".scene").scrollIntoView({block:"start",behavior:reduced?"instant":"smooth"});
    if(!reduced){
      await animatePrize(item.id,null,source,()=>{
        const [x,y,size]=item.sky;
        const matrix=scene.getScreenCTM();
        const point=new DOMPoint(x,y).matrixTransform(matrix);
        const viewSize=Math.max(...item.view.split(" ").slice(2).map(Number));
        return [point.x,point.y,size*Math.hypot(matrix.a,matrix.b)*viewSize/156];
      },item);
    }
  }finally{
    $("effects").replaceChildren();
    pending=null;
    busy=false;
    refreshSharedGarden();
    if(today===activatedDay&&state[item.id].includes(today)){
      message(item.id==="sun"?"The sun is shining!":"A rainbow appeared!");
    }
  }
}
function message(value){$("status").textContent=value}
function openPicker(item){
  picking=item.id;
  $("picker").classList.toggle("house-picker",item.id==="house");
  $("picker").querySelector("strong").textContent="Choose a "+(item.id==="house"?"cottage":item.name.toLowerCase())+" color";
  $("colors").innerHTML=Object.entries(palettes[item.id]).map(([color,fill])=>
    '<button class="swatch" aria-label="'+color[0].toUpperCase()+color.slice(1)+'" data-color="'+color+'" style="background:'+fill+'"><svg width="32" height="32" viewBox="'+item.view+'" aria-hidden="true" style="'+colorStyles[item.id](color)+'"><use href="#'+(item.id==='house'?'home-'+color:item.art)+'"/></svg></button>'
  ).join("")+'<button class="cancel">Back</button>';
  render();
  $("picker").showModal?.();
  $("colors").querySelector("button").focus({preventScroll:true});
}
$("rewards").addEventListener("click",e=>{
  const trigger=e.target.closest("[data-reward]");
  const kind=trigger?.dataset.reward;
  const item=rewards.find(reward=>reward.id===kind);
  if(!item||busy)return;
  refreshFromStorage();
  if(availability(item)!=="ready"){render();return}
  if(item.sky)void activateWeather(item,trigger);
  else {window.gardenFx("pick");openPicker(item)}
});
$("picker").addEventListener("cancel",event=>{
  event.preventDefault();
  $("colors").querySelector(".cancel").click();
});
$("colors").addEventListener("click",e=>{
  if(busy||!picking)return;
  const swatch=e.target.closest("[data-color]");
  if(e.target.classList.contains("cancel")){
    window.gardenFx("back");const kind=picking;
    picking=null;
    render();
    $("rewards").querySelector('[data-reward="'+kind+'"]').focus();
  }else if(swatch){
    refreshFromStorage();
    const item=rewards.find(reward=>reward.id===picking);
    if(item&&availability(item)==="ready")void addReward(picking,swatch.dataset.color,swatch);
    else{picking=null;render();message("This reward is no longer available today.")}
  }
});
function refreshGarden(){
  if(busy)return;
  refreshFromStorage();
  render();
  window.dispatchEvent(new Event("garden-refresh"));
}
window.addEventListener("storage",event=>{
  if(event.key===null||[completedKey,key].includes(event.key))refreshGarden();
});
window.addEventListener("pageshow",refreshSharedGarden);
window.addEventListener("online",syncGarden);
setInterval(()=>{
  if(document.visibilityState==="visible")void syncGarden();
},5000);
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="visible")refreshSharedGarden();
});
setInterval(()=>{
  if(gardenDate()!==today)refreshGarden();
},1000);
const navigate=direction=>{
  if(!busy)window.gardenFx("turn");
  if(!busy)void showArea(activeArea+direction,!matchMedia("(prefers-reduced-motion: reduce)").matches);
};
$("previous-area").onclick=()=>navigate(-1);
$("next-area").onclick=()=>navigate(1);
const cottageRoom=$("cottage-room");

const rooms=["bedroom","bakery","studio","music","greenhouse"];
const roomAssignments=new Map();
let roomDeck=[];
let openCottageIndex=null;
function roomForHouse(index){
  if(!roomAssignments.has(index)){
    if(!roomDeck.length){
      roomDeck=[...rooms];
      for(let i=roomDeck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [roomDeck[i],roomDeck[j]]=[roomDeck[j],roomDeck[i]];
      }
    }
    roomAssignments.set(index,roomDeck.pop());
  }
  return roomAssignments.get(index);
}
function openCottage(entry){
  if(!entry||busy||cottageRoom.open)return;
  openCottageIndex=entry.dataset.cottageIndex;
  const layout=roomForHouse(openCottageIndex);
  cottageRoom.dataset.layout=layout;
  cottageRoom.style.setProperty("--roof-color",palettes.house[entry.dataset.cottageColor]??palettes.house.pink);
  window.cottagePlay.open(rooms.indexOf(layout),entry.dataset.cottageColor,state.sound);
  cottageRoom.showModal();
}
const reducedCottageMotion=matchMedia("(prefers-reduced-motion: reduce)");
(() => {
const still=()=>reducedCottageMotion.matches;
const point=b=>[Number(b.dataset.x),Number(b.dataset.y)];
const art=b=>b.querySelector('.art');
let opening=false;
function play(el,frames,duration){
  if(still()||!el.animate)return Promise.resolve();
  return el.animate(frames,{duration:still()?120:duration,easing:'ease-in-out'}).finished.catch(()=>{});
}
function scatter(x,y,n,colors,fall=false){
  for(let i=0;i<n;i++){
    const a=i*6.28/n,r=45+Math.random()*70;
    let dot=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
    dot.setAttribute('rx',fall?9:5);dot.setAttribute('ry',fall?15:8);dot.setAttribute('fill',colors[i%colors.length]);
    $('garden-pages').children[activeArea].querySelector('.particles').append(dot);
    play(dot,[{transform:'translate('+x+'px,'+y+'px)',opacity:0},{opacity:.97,offset:.24},{transform:'translate('+(x+Math.sin(a)*r*(fall?2:1))+'px,'+(y+(fall?240+18*i:Math.cos(a)*r-40))+'px) rotate('+i*39+'deg)',opacity:0}],fall?3000:1260).then(()=>dot.remove());
  }
}
const light=['#fffdf0','#ffcc66','#ffd997'];
const move=(x,y)=>'translate('+x+'px,'+y+'px)';
async function tap(b){
  if(b.dataset.busy||opening||b.hidden)return;
  b.dataset.busy='1';
  const [x,y]=point(b),group=art(b),kind=b.dataset.kind;
  const modal=kind==='cabin';
  if(modal)opening=true;
  try{
    if(kind==='cabin'){
      window.cottagePlay.unlock(state.sound);
      scatter(x,y-35,11,light);
      await play(group.querySelector('.door'),{opacity:[0,1,1]},420);
      if(b.isConnected&&!$('pond-room').open)openCottage(b);
    }else if(kind==='perch'){
      group.classList.add('flying');
      const end=863-x;
      
      await play(group,{offset:[0,.26,.43,.49,.5,.66,.89,.99,1],transform:['none',move(end*.55,-69),move(end,-12),move(end,20),move(end,21)+' scaleX(-1)',move(end*.63,105)+' scaleX(-1)',move(50,120)+' scaleX(-1)',move(2,2)+' scaleX(-1)','none']},3100);
    }else if(kind==='petals'){
      scatter(x,y-19,14,['#fff6c3','#ffad94','#ffce63']);
      await play(group.querySelector('.bud'),{transform:['none','scale(.8)','scale(1.44) rotate(14deg)','scale(1.12) rotate(-10deg)','none']},1300);
    }else if(kind==='wings'){
      const targets=[...b.closest("svg").querySelectorAll(".wc-target")].filter(s=>!s.hidden&&s.dataset.kind==='petals').map(point);
      const distance=([u,v])=>Math.hypot(u-x,v-y);
      const [u,v]=targets.sort((a,b)=>distance(a)-distance(b))[0]??[x<560?x+140:x-140,y];
      const dx=u-x,dy=v-y-58;
      await play(group,{transform:['none',move(dx*.6,dy*.5-65),move(dx,dy),move(dx,dy),move(dx*.55,dy*.6+45),'none']},2600);
    }else if(kind==='branch')scatter(x,y,18,['#ffd6cf','#fff2e5','#ffbaae'],true);
    else if(kind==='sun'){
      scatter(x,y,14,light);
      await play(group,{transform:['none','scale(1.42) rotate(120deg)','rotate(360deg)']},1300);
    }else if(kind==='rain'){
      for(let i=-2;i<=2;i++)scatter(x+i*53,y+i*i*13,5,['#fff6f0','#ffd187','#e7adbd','#a7d3c8']);
      await play(group.querySelector('path'),[{strokeDasharray:'0 500'},{strokeDasharray:'400 500',opacity:1},{opacity:0}],1200);
    }
  }finally{group.classList.remove('flying');delete b.dataset.busy;if(modal)opening=false}
}

$('garden-pages').addEventListener('click',e=>{
  if(busy)return;
  let target=e.target.closest('.wc-target');
  const page=e.target.closest('.garden-page');
  if(!target&&page){
    const box=page.getBoundingClientRect();
    let best=Infinity;
    for(const b of page.querySelectorAll('.wc-target')){
      const [x,y]=point(b);
      const dx=Math.abs(e.clientX-box.left-x*box.width/1122),dy=Math.abs(e.clientY-box.top-y*box.height/1402);
      if(dx<=22&&dy<=22&&dx+dy<best){target=b;best=dx+dy}
    }
  }
  if(!target)return;
  if(!target.dataset.busy&&!opening){if(target.dataset.kind==='cabin')quietGarden();window.gardenFx(target.dataset.kind)}
  if(target.dataset.kind==='cabin'&&(still()||!target.animate))openCottage(target);
  else tap(target);
});
})();

cottageRoom.querySelector(".cottage-back").onclick=()=>cottageRoom.close();
cottageRoom.addEventListener("close",()=>{
  if(cottageRoom.open)return;
  window.cottagePlay.close();window.gardenFx("back");
  const previous=$("garden-pages").querySelector('[data-cottage-index="'+openCottageIndex+'"]');
  (previous??$("garden-pages")).focus({preventScroll:true});
  openCottageIndex=null;
});
$("garden-pages").addEventListener("keydown",event=>{
  const entry=event.target.closest(".wc-target");
  if(entry&&(event.key==="Enter"||event.key===" ")){
    event.preventDefault();
    entry.dispatchEvent(new MouseEvent("click",{bubbles:true}));
    return;
  }
  if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
    event.preventDefault();
    navigate(event.key==="ArrowLeft"?-1:1);
  }
});
$("garden-pages").addEventListener("scroll",()=>{
  if(busy)return;
  const pages=$("garden-pages");
  const area=Math.max(0,Math.min(pages.children.length-1,Math.round(pages.scrollLeft/pages.clientWidth)));
  if(area!==activeArea){activeArea=area;updateNavigation()}
},{passive:true});
$("sound").onclick=()=>{state.sound=!state.sound;save();render();if(state.sound)window.gardenFx("on");else quietGarden()};
render();
void syncGarden();
message(unclaimedDays("flower").length?"Choose a color for your flower!":"Finish practice to earn garden rewards.");
