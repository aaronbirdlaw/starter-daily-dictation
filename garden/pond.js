(() => {
  let claims=[], lastSnapshot="";
  const room = $("pond-room");
  const entry = $("pond-entry");
  const mailbox = $("pond-mail-button");
  const padControls = $("pond-pad-controls");
  const letter = $("pond-letter-overlay");
  const letterClose = $("pond-letter-close");
  const content = $("pond-letter-content");
  const friends = $("pond-friends");
  const bubbles = $("pond-bubbles");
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
    const saved=load().pond;
    const signature=JSON.stringify([gardenDate(),saved,hasNewMail()]);
    if(signature===lastSnapshot)return;
    lastSnapshot=signature;
    const counts={};
    claims=saved.map(({day,kind},i)=>{
      const variant=counts[kind]||0;
      counts[kind]=variant+1;
      return {day,kind,variant,challenge:i%2===1};
    });
    if(!letter.hidden)hideLetter();
    hiding=null;
    hideout.hidden=true;
    resetPondEffects();
    if(room.open)drawFriends();
    refreshPond();
  }
  function announce(message) { $("pond-announcement").textContent=message; }
  function position(element,x,y) {
    element.style.left=(x/560*100)+"%";
    element.style.top=(y/672*100)+"%";
  }
  function art(kind,variant=0) {
    const svg = document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","-62 -40 130 80");
    svg.setAttribute("aria-hidden","true");
    const idle = document.createElementNS(ns,"g");
    idle.classList.add("friend-idle");
    const use = document.createElementNS(ns,"use");
    use.setAttribute("href","#pond-"+kind);
    if (variant) use.style.filter="hue-rotate("+(variant*48)+"deg)";
    idle.append(use);
    svg.append(idle);
    return svg;
  }
  function animate(element,frames,duration) {
    if (!fullMotion() || !element.animate) return Promise.resolve();
    const animation=element.animate(frames,{duration,easing:"ease-in-out"});
    activeAnimations.add(animation);
    return animation.finished.catch(()=>{}).finally(()=>activeAnimations.delete(animation));
  }
  function drawFriends() {
    friends.replaceChildren();
    const pools=[[75,346],[228,456],[427,364],[273,222],[147,529]];
    const recent=claims.map((r,i)=>r.variant?i:-1).filter(i=>i>=0).slice(-5);
    if(hiding!==null && claims[hiding].variant && !recent.includes(hiding))recent.splice(0,1,hiding);
    claims.forEach((record,index) => {
      const animal=animals[record.kind];
      if(record.variant&&!recent.includes(index))return;
      const [px,py]=record.variant?pools[recent.indexOf(index)]:[animal.x,animal.y];
      const button=document.createElement("button");
      button.type="button";
      button.className="pond-friend";
      button.dataset.friend=String(index);
      button.dataset.animal=record.kind;
      button.setAttribute("aria-label", animal.label+(record.variant?" "+(record.variant+1):""));
      const swimmer=document.createElement("span");
      swimmer.className="pond-friend-swimmer";
      swimmer.append(art(record.kind,record.variant));
      button.append(swimmer);
      if (record.variant) button.style.width="12.5%";
      position(button,px,py);
      if (hiding===index) button.hidden=true;
      friends.append(button);
    });
  }
  function refreshPond() {

    const mail=hasNewMail();
    entry.toggleAttribute("data-new-mail",mail);
    entry.setAttribute("aria-label",mail?"Pond Friends, new letter":"Pond Friends");
    mailbox.toggleAttribute("data-new-mail",mail);
    entry.querySelector(".pond-mail-dot").hidden=!mail;
    mailbox.setAttribute("aria-label",mail?"Open mailbox, new letter":"Open mailbox");
  }
  function resetPondEffects() {
    activeAnimations.forEach(animation=>animation.cancel());
    bubbles.replaceChildren();
    flight.replaceChildren();
  }
  function showLetter() {
    letter.hidden=false;
    for(const element of [friends,padControls,mailbox,hideout,$("pond-back"),bubbles])element.inert=true;
    (content.querySelector(".pond-action")??letterClose).focus();
    void animate(content,[{opacity:.72},{opacity:1}],170);
  }
  function hideLetter(restore=true) {
    letter.hidden=true;
    for(const element of [friends,padControls,mailbox,hideout,$("pond-back"),bubbles])element.inert=false;
    letterRecord=null;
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
    const portrait=art(record.kind,record.variant);
    const backdrop=document.createElementNS(ns,"ellipse");
    backdrop.setAttribute("class","pond-portrait-halo");
    backdrop.setAttribute("cx","0");
    backdrop.setAttribute("cy","2");
    backdrop.setAttribute("rx","48");
    backdrop.setAttribute("ry","24");
    backdrop.setAttribute("fill","#d8e8d1");
    portrait.prepend(backdrop);
    for(const [x,y,scale,delay] of [[-43,-18,.53,""],[46,-20,.62," drift-later"],[38,19,.35,""]]) {
      const twinkle=document.createElementNS(ns,"g");
      twinkle.setAttribute("class","pond-letter-glint"+delay);
      const star=document.createElementNS(ns,"use");
      star.setAttribute("href","#pond-spark");
      star.setAttribute("transform",`translate(${x} ${y}) scale(${scale})`);
      twinkle.append(star);
      portrait.append(twinkle);
    }
    picture.append(portrait);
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
    if(hasNewMail()) {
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
  async function splash(x,y) {
    const ripple=$("pond-splash");
    ripple.setAttribute("cx",x);
    ripple.setAttribute("cy",y);
    ripple.style.transformOrigin=x+"px "+y+"px";
    ripple.getAnimations?.().forEach(animation=>animation.cancel());
    if(!fullMotion()) {
      ripple.style.opacity=".8";
      setTimeout(()=>{ripple.style.removeProperty("opacity")},650);
      return;
    }
    await animate(ripple,[
      {opacity:0,transform:"scale(.65)"},{opacity:.95,transform:"scale(1.0)"},{opacity:0,transform:"scale(2.3)"}
    ],680);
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
    claims.push(record);
    lastSnapshot=JSON.stringify([record.day,state.pond,false]);
    void syncGarden();
    hideLetter(false);
    drawFriends();
    refreshPond();
    const newcomer=friends.lastElementChild;
    const x=parseFloat(newcomer.style.left)*5.6;
    const y=parseFloat(newcomer.style.top)*6.72;
    newcomer.dataset.arriving="";
    const passenger=document.createElementNS(ns,"use");
    passenger.setAttribute("href","#pond-"+record.kind);
    if(record.variant)passenger.style.filter="hue-rotate("+(record.variant*48)+"deg)";
    flight.replaceChildren(passenger);
    try {
      await animate(passenger,[
        {transform:"translate(280px,325px) scale(.83)",opacity:1},
        {transform:"translate("+(x-12)+"px,"+(y-75)+"px) rotate(-18deg) scale(1)",opacity:1,offset:.55},
        {transform:"translate("+x+"px,"+y+"px) rotate(10deg) scale(.55)",opacity:1}
      ],720);
      delete newcomer.dataset.arriving;
      flight.replaceChildren();
      if(room.open) {
        void splash(x,y);
        announce(animals[record.kind].name+" joined the pond!");
        newcomer.focus({preventScroll:true});
        if(record.kind==="goldfish") makeBubbles(x,y);
      }
    } finally {
      arriving=false;
      reconcile();
      refreshPond();
    }
  }
  function makeBubbles(x,y) {
    bubbles.replaceChildren();
    for(let i=0;i<3;i++) {
      const button=document.createElement("button");
      button.type="button";
      button.className="pond-bubble";
      button.setAttribute("aria-label","Pop bubble "+(i+1));
      position(button,x+(x>380?-1:1)*([116,103,96][i]),y-33-i*60);
      bubbles.append(button);
      button.onclick=async()=>{
        button.disabled=true;
        await animate(button,[{opacity:1,scale:1},{opacity:0,scale:1.7}],195);
        button.remove();
      };
    }
  }
  function playFriend(button) {
    const record=claims[Number(button.dataset.friend)];
    const animal=animals[record.kind];
    const avatar=button.querySelector("svg");
    avatar.getAnimations?.().forEach(animation=>animation.cancel());
    const frames=animal.frames.map(transform=>({transform}));
    if(!fullMotion()) {
      frames.length=0;
      announce(animal.name+" is playing!");
    }
    if(frames.length) {
      button.dataset.playing="";
      void animate(avatar,frames,record.kind==="duck"?1400:900).finally(()=>{
        if(!avatar.getAnimations?.().some(animation=>animation.playState==="running"))delete button.dataset.playing;
      });
    }
    const x=parseFloat(button.style.left)*5.6;
    const y=parseFloat(button.style.top)*6.72;
    if(record.kind==="goldfish")makeBubbles(x,y);
    void splash(x,y);
  }
  function startHideAndSeek(record) {
    hideLetter();
    hiding=claims.indexOf(record);
    drawFriends();
    hideout.hidden=false;
    hideout.focus();
    announce("Find "+animals[record.kind].name+" under a lily pad.");
  }
  padControls.addEventListener("click",event=>{
    const button=event.target.closest("[data-pond-pad]");
    if(!button||arriving)return;
    const [x,y]=button.dataset.pondPad.split(",").map(Number);
    void splash(x,y);
    announce("Ripples spread from the lily pad.");
  });
  friends.addEventListener("click",event=>{
    const button=event.target.closest("[data-friend]");
    if(button&&!arriving)playFriend(button);
  });
  hideout.onclick=()=>{
    const index=hiding;
    hideout.hidden=true;
    drawFriends();
    hiding=null;
    const button=friends.querySelector('[data-friend="'+index+'"]');
    if(button)button.hidden=false;
    if(button) {
      void splash(516,327);
      playFriend(button);
      button.focus();
      announce("You found "+animals[claims[index].kind].name+"!");
    }
  };
  mailbox.onclick=openMailbox;
  letterClose.onclick=()=>hideLetter();
  $("pond-back").onclick=()=>room.close();
  entry.onclick=()=>{
    if(busy||room.open)return;
    reconcile();
    drawFriends();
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
    hiding=null;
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
