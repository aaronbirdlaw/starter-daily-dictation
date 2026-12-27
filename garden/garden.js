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
  {id:"house",name:"House",goal:"Every 5 practice days",art:"cottage",view:"-43 -59 86 66",days:5},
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
  {name:"Blossom Hill",hues:["#bce9e7","#8dbb72","#cee781","#96bd58","#7eab4b","#ef9eb5"],detail:""},
  {name:"Sunny Meadow",hues:["#ffe3a9","#adcc7a","#e6ed9c","#adca69","#89b15b","#ffc267"],detail:'<path d="M12 219q13-10 31 1M342 220q16-10 42-1" fill="none" stroke="#91b75a" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="240" r="4" fill="#ffe5a2"/><circle cx="378" cy="266" r="4" fill="#ffe5a2"/>'},
  {name:"Lavender Hollow",hues:["#e4dbfa","#b0a2d2","#d3e4b2","#9db98c","#82aa7d","#bc99df"],detail:'<path d="M0 187q24 14 46 1m295 103q19 13 44 1" fill="none" stroke="#a18dbf" stroke-width="4" stroke-linecap="round"/><circle cx="27" cy="201" r="4" fill="#c6a5e2"/><circle cx="367" cy="306" r="5" fill="#c6a5e2"/>'},
  {name:"Pebble Brook",hues:["#b9dff4","#8bb9ac","#c6e5b5","#8abd91","#6ca982","#8fcb9b"],detail:'<path d="M0 330Q46 333 62 376T145 430H0Z" fill="#a7d9ec"/><path d="M6 347q22 0 36 14m-16 23q10 9 18 12" fill="none" stroke="#e0f5f7" stroke-width="4" stroke-linecap="round"/><ellipse cx="44" cy="343" rx="9" ry="5" fill="#a5b3a4"/>'}
];
const grass=[[34,190],[127,171],[190,177],[242,219],[368,195],[302,232],[49,262],[178,245],[371,272],[222,319],[57,327],[121,346],[315,326],[177,361],[248,383],[382,331]].map(([x,y])=>'<path d="M-5-5l4 5m2-1 4-5" transform="translate('+x+' '+y+')" stroke="#82ad51" stroke-width="2.8" stroke-linecap="round"/>').join("");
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
  "cabin": "<g transform=\"scale(1)\"><g class=\"houseBeat\"><g style=\"filter:hue-rotate(var(--tint)) saturate(var(--ink))\"><use href=\"#house\" x=\"-836\" y=\"-248\"></use></g><g class=\"warm\"><circle cx=\"-43\" cy=\"34\" r=\"23\" fill=\"url(#paintLamp)\"></circle><circle cx=\"-18\" cy=\"-8\" r=\"22\" fill=\"url(#paintLamp)\"></circle><circle cx=\"36\" cy=\"37\" r=\"19\" fill=\"url(#paintLamp)\"></circle></g><path class=\"door\" d=\"M-8 57V38a9 9 0 0 1 18 0v19\" fill=\"#fff5ac\" opacity=\"0\"></path></g>\n<g fill=\"#fffdf5\"><circle class=\"smoke\" cx=\"20\" cy=\"-62\" r=\"10\"></circle><circle class=\"smoke second\" cx=\"20\" cy=\"-62\" r=\"8\"></circle></g></g><g transform=\"translate(-44 -54) scale(1.05)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g><g transform=\"translate(49 -29) scale(0.72)\"><g class=\"twinkle late\"><use href=\"#shine\"></use></g></g>",
  "branch": "<g transform=\"translate(28 8) scale(0.72)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g>",
  "sun": "<g class=\"solar\"><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(0)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(36)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(72)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(108)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(144)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(180)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(216)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(252)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(288)\"></path><path d=\"M0-36v-11\" stroke=\"#f8bf58\" stroke-width=\"4\" stroke-linecap=\"round\" transform=\"rotate(324)\"></path></g>",
  "rain": "<path class=\"ribbon\" d=\"M-144 75Q0-106 145 69\" fill=\"none\" stroke=\"#fff9d7\" stroke-width=\"10\" stroke-linecap=\"round\"></path><g transform=\"translate(-58 -8) scale(0.66)\"><g class=\"twinkle \"><use href=\"#shine\"></use></g></g>"
};
function areaName(index){
  return areas[index]?.name??"Garden Glade "+(index-areas.length+1);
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
  const shape=kind==="wings"&&index%2?paintedArt.wings.replace("rotate(-8)","rotate(46)"):paintedArt[kind];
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
      scene.querySelector("."+kind+"-cover").style.display=active?"none":"";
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
  $("rewards").hidden=Boolean(picking);
  $("rewards").innerHTML=rewards.map(item=>{
    const mode=availability(item);
    const badge={ready:"✦",locked:"🔒",active:"✓"}[mode];
    const count=availableCount(item);
    let caption=item.goal;
    if(mode==="active")caption="In the sky today";
    if(mode==="ready")caption=item.sky?"Add to the sky":count>1?count+" to collect":"Choose a color";
    const style=colorStyles[item.id]?.(defaultColors[item.id])??"";
    return '<button class="reward '+mode+'" data-reward="'+item.id+'" '+(mode!=="ready"||busy?"disabled":"")+'><span class="badge" aria-hidden="true">'+badge+'</span><svg aria-hidden="true" viewBox="'+item.view+'" style="'+style+'"><use href="#'+item.art+'"/></svg>'+item.name+'<small>'+caption+'</small></button>';
  }).join("");
  renderAreas();
}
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
    icon.innerHTML=kind==="bird"?'<use href="#bluebird"/><use class="wing" href="#flying-wing"/>':'<use href="#cottage" y="26"/>';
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
    if(needsMove)await showArea(area,!reduced);
    if(!reduced){
      chime(kind);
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
  $("picker").querySelector("strong").textContent="Choose a "+(item.id==="house"?"roof":item.name.toLowerCase())+" color";
  $("colors").innerHTML=Object.entries(palettes[item.id]).map(([color,fill])=>
    '<button class="swatch" aria-label="'+color[0].toUpperCase()+color.slice(1)+'" data-color="'+color+'" style="background:'+fill+'"><svg width="32" height="32" viewBox="'+item.view+'" aria-hidden="true" style="'+colorStyles[item.id](color)+'"><use href="#'+item.art+'"/></svg></button>'
  ).join("")+'<button class="cancel">Back</button>';
  render();
  $("colors").querySelector("button").focus();
}
$("rewards").addEventListener("click",e=>{
  const trigger=e.target.closest("[data-reward]");
  const kind=trigger?.dataset.reward;
  const item=rewards.find(reward=>reward.id===kind);
  if(!item||busy)return;
  refreshFromStorage();
  if(availability(item)!=="ready"){render();return}
  if(item.sky)void activateWeather(item,trigger);
  else openPicker(item);
});
$("colors").addEventListener("click",e=>{
  if(busy||!picking)return;
  const swatch=e.target.closest("[data-color]");
  if(e.target.classList.contains("cancel")){
    const kind=picking;
    picking=null;
    render();
    $("rewards").querySelector('[data-reward="'+kind+'"]').focus();
  }else if(swatch){
    refreshFromStorage();
    const item=rewards.find(reward=>reward.id===picking);
    if(availability(item)==="ready")void addReward(picking,swatch.dataset.color,swatch);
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
  if(!busy)void showArea(activeArea+direction,!matchMedia("(prefers-reduced-motion: reduce)").matches);
};
$("previous-area").onclick=()=>navigate(-1);
$("next-area").onclick=()=>navigate(1);
const cottageRoom=$("cottage-room");
const cottageContent=$("cottage-content");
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
  clearCottageReactions();
  openCottageIndex=entry.dataset.cottageIndex;
  const layout=roomForHouse(openCottageIndex);
  const template=$("room-"+layout);
  cottageRoom.dataset.layout=layout;
  cottageRoom.setAttribute("aria-label",template.dataset.title);
  cottageRoom.style.setProperty("--roof-color",palettes.house[entry.dataset.cottageColor]??palettes.house.purple);
  for(const state of ["book-page","lit","teddy-raised","painted","ink","bloom"]){
    cottageRoom.removeAttribute("data-"+state);
  }
  cottageContent.replaceChildren(template.content.cloneNode(true));
  cottageRoom.showModal();
}
const cottageReactions=new Map();
const effectTimers=new Map();
const reducedCottageMotion=matchMedia("(prefers-reduced-motion: reduce)");
function cottageAnimation(element,frames,duration){
  if(!element.animate||reducedCottageMotion.matches)return;
  cottageReactions.get(element)?.cancel();
  const animation=element.animate(frames,{duration,easing:"ease-in-out"});
  cottageReactions.set(element,animation);
  animation.onfinish=()=>{
    if(cottageReactions.get(element)===animation)cottageReactions.delete(element);
  };
}
function motion(id,transforms,duration){
  cottageAnimation($(id),transforms.map(transform=>({transform})),duration);
}
function effect(id,transform,duration=900,{delay=0}={}){
  const element=$(id);
  if(reducedCottageMotion.matches||!element.animate){
    clearTimeout(effectTimers.get(element));
    element.style.opacity="1";
    effectTimers.set(element,setTimeout(()=>{
      element.style.removeProperty("opacity");
      effectTimers.delete(element);
    },duration));
    return;
  }
  const frames=[
    {transform:"translate(0)",opacity:0,offset:0},
    {transform:"translate(0)",opacity:0,offset:delay},
    {transform:"translate(0)",opacity:1,offset:Math.max(delay+.16,.24)},
    {transform,opacity:0,offset:1}
  ];
  cottageAnimation(element,frames,duration);
}
function wiggle(id,lift=-10,angle=8){
  motion(id,["none",`translateY(${lift}px) rotate(${-angle}deg)`,`rotate(${angle/2}deg)`,"none"],670);
}
function scatterCottageStars(prop){
  const paths=["-18px -25px","-24px 8px","18px -17px"];
  $(prop+"-sparkles").querySelectorAll("use").forEach((star,index)=>{
    const {translate,opacity}=getComputedStyle(star);
    cottageAnimation(star,[
      {translate,opacity:Number(opacity)},
      {translate:paths[index],opacity:1,offset:.38},
      {translate:"0px 0px",opacity:.48}
    ],700+index*65);
  });
}
const roomActions={
  lamp(control){
    const lit=cottageRoom.toggleAttribute("data-lit");
    control.setAttribute("aria-pressed",String(lit));
    wiggle("lamp",0,10);
    cottageAnimation($("cottage-lamp-ripple"),lit?[
      {transform:"scale(.55)",opacity:0},{transform:"scale(.92)",opacity:.85},{transform:"scale(1.65)",opacity:0}
    ]:[
      {transform:"scale(1.32)",opacity:.65},{transform:"scale(.50)",opacity:0}
    ],620);
  },
  book(){
    cottageRoom.toggleAttribute("data-book-page");
    wiggle("book");
    cottageAnimation($("cottage-book-turn"),[
      {transform:"scaleX(1)",opacity:1},
      {transform:"translateY(-6px) scaleX(0)",opacity:1},
      {transform:"scaleX(-.95)",opacity:0}
    ],560);
  },
  teddy(){
    if(reducedCottageMotion.matches)cottageRoom.toggleAttribute("data-teddy-raised");
    motion("teddy",["none","translateY(-15px) rotate(8deg)","translateY(-5px) rotate(-4deg)","none"],860);
    motion("cottage-teddy-paw",["none","rotate(82deg)","rotate(46deg)","rotate(82deg)","rotate(46deg)","none"],980);
  },
  oven(){
    wiggle("oven",-2,3);
    motion("cookie",["scale(.9)","scale(1.22,1.6)","scale(1.12,1.2)","scale(1)"],900);
    effect("oven-steam","translateY(-23px)",1250,{delay:.16});
  },
  bowl(){
    wiggle("bowl",0,4);
    motion("spoon",["none","translateX(-12px) rotate(-32deg)","translateX(8px) rotate(26deg)","translateX(-11px) rotate(-32deg)","translateX(8px) rotate(26deg)","none"],940);
    effect("bowl-swirl","scale(1.08)",960);
  },
  kettle(){
    wiggle("kettle",-5,12);
    effect("kettle-hearts","translate(-9px,-32px) scale(1.2)",1120);
  },
  easel(){
    cottageRoom.setAttribute("data-painted","");
    wiggle("easel",0,3);
    motion("painting",["scale(.25)","scale(1.1)","scale(1)"],720);
  },
  palette(){
    cottageRoom.setAttribute("data-painted","");
    cottageRoom.dataset.ink=String((Number(cottageRoom.dataset.ink??0)%3)+1);
    wiggle("palette",-7,6);
    $("palette-glow").querySelectorAll("circle").forEach((dot,i)=>{
      cottageAnimation(dot,[{opacity:0,offset:0},{opacity:0,offset:i*.17},{opacity:1,offset:.15+i*.17},{opacity:0,offset:1}],820);
    });
    effect("palette-glow","translateY(-2px)",880);
  },
  "brush-cup"(){
    wiggle("brush-cup",0,5);
    motion("brushes",["none","translateY(-25px) rotate(-18deg)","translate(8px,-13px) rotate(16deg)","none"],890);
    effect("paint-rainbow","translateY(-17px)",1050,{delay:.16});
  },
  piano(){
    motion("piano-keys",["none","scaleY(.68)","scaleY(1)","scaleY(.76)","scaleY(1)"],650);
    $("piano-key-light").querySelectorAll("rect").forEach((light,i)=>{
      cottageAnimation(light,[{opacity:0,offset:0},{opacity:0,offset:i*.19},{opacity:1,offset:i*.19+.15},{opacity:0,offset:1}],720);
    });
    effect("piano-key-light","translateY(-2px)",730);
    effect("piano-notes","translate(13px,-38px)",1020);
  },
  drum(){
    motion("drum-sticks",["none","translateY(9px) rotate(-10deg)","translateY(-10px)","translateY(9px) rotate(10deg)","none"],780);
    motion("drum-body",["none","scale(1.08,.82)","scale(1)","scale(1.08,.88)","none"],800);
    effect("drum-notes","translate(-7px,-36px)",950);
  },
  guitar(){
    wiggle("guitar",-5,9);
    effect("guitar-strings","translateX(3px)",580);
    effect("guitar-notes","translate(18px,-42px)",1050);
  },
  sprout(){
    cottageRoom.setAttribute("data-bloom","");
    motion("sprout-leaves",["scale(.85,.7)","scale(1.16,1.15)","scale(1)"],720);
    motion("sprout-bloom",["scale(.05)","scale(1.25)","scale(1)"],810);
  },
  "watering-can"(){
    motion("watering-can",["none","translate(-7px,-13px) rotate(-19deg)","translate(-10px,-10px) rotate(-24deg)","none"],1000);
    effect("water-drops","translate(-15px,24px)",960,{delay:.16});
  },
  "butterfly-prop"(){
    motion("butterfly-prop",[
      "none","translate(-18px,-42px) scaleX(.45)","translate(-57px,-38px) rotate(-12deg)",
      "translate(-67px,-9px) scaleX(.57)","translate(-37px,4px) rotate(10deg)","none"
    ],1250);
    effect("butterfly-trail","translateY(-4px)",1240);
  }
};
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
  if(target.dataset.kind==='cabin'&&(still()||!target.animate))openCottage(target);
  else tap(target);
});
})();

cottageRoom.querySelector(".cottage-back").onclick=()=>cottageRoom.close();
function clearCottageReactions(){
  cottageReactions.forEach(animation=>animation.cancel());
  cottageReactions.clear();
  effectTimers.forEach(timer=>clearTimeout(timer));
  effectTimers.clear();
}
cottageRoom.addEventListener("close",()=>{
  if(cottageRoom.open)return;
  clearCottageReactions();
  cottageContent.replaceChildren();
  const previous=$("garden-pages").querySelector('[data-cottage-index="'+openCottageIndex+'"]');
  (previous??$("garden-pages")).focus({preventScroll:true});
  openCottageIndex=null;
});
cottageRoom.addEventListener("click",event=>{
  const control=event.target.closest("[data-prop]");
  if(!control)return;
  const prop=control.dataset.prop;
  roomActions[prop](control);
  if(!reducedCottageMotion.matches)scatterCottageStars(prop);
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
$("sound").onclick=()=>{state.sound=!state.sound;save();render()};
render();
void syncGarden();
message(unclaimedDays("flower").length?"Choose a color for your flower!":"Finish practice to earn garden rewards.");
