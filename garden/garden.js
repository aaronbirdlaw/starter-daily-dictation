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
  {id:"sun",name:"Sun",goal:"Every 2 practice days",art:"sun",view:"-33 -33 66 66",sky:[361,110,.73]},
  {id:"rainbow",name:"Rainbow",goal:"Every 2 practice days",art:"rainbow",view:"-63 -35 126 70",sky:[263,119,.88]}
];
const gardenRewards=rewards.filter(item=>!item.sky);
const weatherRewards=rewards.filter(item=>item.sky);
const plantingSpots=[[65,225],[109,252],[154,219],[250,270],[310,223],[200,256],[344,252],[70,286],[130,305],[269,320],[193,315],[298,367],[83,353],[140,358],[229,364]];
const perches=[[102,94],[59,104],[139,113],[178,125]];
const lawns=[[324,168],[251,161],[367,189]];
const butterflySpots=[[99,189],[205,186],[279,204],[338,282],[51,251],[180,277],[247,245],[115,282],[308,304],[75,319],[218,346],[355,334],[277,365],[152,333],[185,382]];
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
  if(layer&&kind==="bird"){
    const extra=[[209,110],[236,133],[78,145],[154,151]];
    const [x,y]=extra[slot];
    return [x+(layer-1)*9,y+(layer-1)*12,.55];
  }
  if(layer&&kind==="house"){
    const extra=[[44,193],[111,174],[208,185]];
    const [x,y]=extra[slot];
    return [x+(layer-1)*9,y+(layer-1)*12,.58];
  }
  if(layer&&kind==="butterfly"){
    const [x,y]=butterflySpots[slot];
    return [x+((layer%2)?14:-14),y+12*Math.ceil(layer/2),.34];
  }
  if(kind==="flower"){
    const [x,y]=plantingSpots[slot];
    return [x,y,.59+(y-185)/650];
  }
  if(kind==="bird")return [...perches[slot],slot<2?.71:.63];
  if(kind==="butterfly")return [...butterflySpots[slot],.42];
  return [...lawns[slot],.86-slot*.058];
}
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
    scene.querySelectorAll(".cottage-entry").forEach(entry=>entry.setAttribute("tabindex",available?"0":"-1"));
  });
}
function renderAreas(){
  const pages=$("garden-pages");
  const total=earnedAreaCount();
  while(pages.children.length<total){
    const index=pages.children.length;
    const scene=$("garden-scene").content.firstElementChild.cloneNode(true);
    const area=areas[index%areas.length];
    const selectors=[".sky",".distant-hills",".lawn",".shrub-light",".shrub-dark"];
    selectors.forEach((selector,i)=>scene.querySelector(selector).setAttribute("fill",area.hues[i]));
    scene.querySelector(".tree-blooms").style.color=area.hues[5];
    scene.querySelector(".terrain-details").innerHTML=area.detail;
    scene.querySelector(".grass").innerHTML=grass;
    pages.append(scene);
  }
  while(pages.children.length>total)pages.lastElementChild.remove();
  activeArea=Math.min(activeArea,total-1);
  pages.classList.toggle("is-busy",busy);
  const activeWeather=weatherRewards.filter(item=>availability(item)==="active"&&pending?.kind!==item.id);
  for(const item of weatherRewards){
    if(!activeWeather.includes(item)){
      pages.querySelectorAll('[data-weather="'+item.id+'"]').forEach(element=>element.remove());
    }
  }
  for(let area=0;area<total;area++){
    const scene=pages.children[area];
    const weather=scene.querySelector(".weather");
    if(area!==latestFlowerArea())weather.replaceChildren();
    for(const item of area===latestFlowerArea()?activeWeather:[]){
      if(weather.querySelector('[data-weather="'+item.id+'"]'))continue;
      const [x,y,size]=item.sky;
      const art=item.id==="sun"
        ?'<g class="sun-rays"><use href="#sun-glow"/></g><use href="#sun-face"/>'
        :'<g class="rainbow-drift"><use href="#rainbow"/><use class="rainbow-sparkle" href="#star" transform="translate(-51 -18) scale(.31)"/><use class="rainbow-sparkle" href="#star" transform="translate(51 -10) scale(.25)"/></g>';
      weather.insertAdjacentHTML("beforeend",'<g data-weather="'+item.id+'" transform="translate('+x+' '+y+') scale('+size+')">'+art+'</g>');
    }
    const items=kind=>{
      const item=gardenRewards.find(reward=>reward.id===kind);
      return rewardList(kind).map((reward,index)=>{
        if(areaFor(kind,index)!==area)return "";
        if(pending?.kind===kind&&pending.index===index)return "";
        const [x,y,size]=spot(kind,index);
        const color=item.daily?reward.color:reward;
        let art='<use style="'+colorStyles[kind](color)+'" href="#'+item.art+'"/>';
        if(kind==="butterfly")art='<g class="flutter">'+art+'</g>';
        if(kind==="bird")art='<g class="perched-bird">'+art+'</g>';
        if(kind==="house"){
          return '<g class="cottage-entry" data-cottage-index="'+index+'" data-cottage-color="'+color+
            '" role="button" aria-haspopup="dialog" aria-label="Open '+color+' cottage" tabindex="-1" transform="translate('+x+' '+y+') scale('+size+')">'+
            '<rect class="cottage-hit" x="-28" y="-53" width="56" height="57" rx="10"/>'+art+
            '<rect class="cottage-focus" x="-36" y="-55" width="72" height="59" rx="10"/></g>';
        }
        return '<g'+(kind==="bird"?' class="bird-perch"':'')+' transform="translate('+x+' '+y+') scale('+size+')">'+art+'</g>';
      }).join("");
    };
    scene.querySelector(".planted").innerHTML=items("flower");
    const milestones=scene.querySelector(".milestones");
    const milestoneArt=items("house")+items("bird");
    if(milestones.rewardArt!==milestoneArt){
      milestones.innerHTML=milestoneArt;
      milestones.rewardArt=milestoneArt;
    }
    const butterflies=scene.querySelector(".butterflies");
    const butterflyArt=items("butterfly");
    if(butterflies.butterflyArt!==butterflyArt){
      butterflies.innerHTML=butterflyArt;
      butterflies.butterflyArt=butterflyArt;
    }
    const birdCount=state.bird.filter((_,i)=>areaFor("bird",i)===area&&!(pending?.kind==="bird"&&pending.index===i)).length;
    scene.querySelector(".side-branch").setAttribute("visibility",birdCount>2?"visible":"hidden");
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
  const offset=kind==="flower"?34*size:kind==="house"?26*size:0;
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
$("garden-pages").addEventListener("click",event=>openCottage(event.target.closest(".cottage-entry")));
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
  const entry=event.target.closest(".cottage-entry");
  if(entry&&(event.key==="Enter"||event.key===" ")){
    event.preventDefault();
    openCottage(entry);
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
