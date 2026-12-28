const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const key='starter-dictation-v2',bookId='book-sprinttest',start='2026-12-27';
const std='at pat map mad dam rag lab sat man sap add jam wag jab mat fan rap bad ram nag rat can cap dad sam gag bat pan gap had yam lag cat ran lap fad pam cab'.split(' ');
const words=Array.from({length:836},(_,i)=>({id:1000000+i,text:i%3===0?std[Math.floor(i/3)%std.length]:i%3===1?'elephant':'bell'}));
const seed={version:4,days:{},books:{[bookId]:{id:bookId,name:'Spelling Bee',words}},memory:{},settings:{activeBook:bookId,newCount:19},sync:{generation:0}};
for(let i=0;i<words.length;i++){
  const id=words[i].id;
  seed.memory[id]={stage:i<273?1:i<476?2:4,learnedAt:'2026-09-01',lastReviewed:'2026-10-01',nextReview:i<701?'2026-10-03':'2027-01-22'};
}
seed.memory[0]={stage:0,learnedAt:'2026-09-01',nextReview:'2026-10-01'};
function open(s,date=start){
  return new JSDOM(html,{url:'https://starter-daily-dictation.pages.dev',runScripts:'dangerously',beforeParse(w){
    const RealDate=w.Date;w.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[date+'T12:00:00']))}static now(){return new RealDate(date+'T12:00:00').getTime()}};
    w.localStorage.setItem(key,JSON.stringify(s));w.prompt=()=> 'reset';
  }});
}
const state=w=>JSON.parse(w.localStorage.getItem(key));
const click=(w,selector)=>w.document.querySelector(selector).click();
function setBudget(w,n){const input=w.document.querySelector('#sprintBudget');input.value=String(n);input.dispatchEvent(new w.Event('input'));click(w,'#saveSprintBudget')}
(async()=>{
  const d=open(seed),w=d.window;
  try{
    let p=state(w).days[start];assert.equal(p.reviewIds.length,67);assert(p.reviewIds.every(id=>id<1000273&&id>=1000000),'low-count overdue first');
    assert(p.reviewIds.some(id=>words[id-1000000].text.length>=7),'long words present');
    assert(p.reviewIds.some(id=>std.includes(words[id-1000000].text)),'standard words present');
    assert(p.reviewIds.some(id=>!std.includes(words[id-1000000].text)),'bonus words present');
    assert(!w.document.querySelector('#beeSprintPanel').classList.contains('hidden'));
    // Sorted imports can put hundreds of short Standard entries first.
    const grouped=structuredClone(seed);
    grouped.books[bookId].words.forEach((word,i)=>{word.text=i<140?std[i%std.length]:'elephant'});
    const sorted=open(grouped);
    try{
      for(const limit of [67,40]){
        if(limit===40)setBudget(sorted.window,limit);
        const list=state(sorted.window).days[start].reviewIds;
        const longCount=list.filter(id=>id>=1000140).length;
        console.log('Grouped fixture',limit,'long',longCount,'short',list.length-longCount);
        assert(longCount>=Math.floor(limit/3)&&longCount<=Math.ceil(limit*2/3));
        assert(list.every(id=>id<1000273),'do not skip low-count pool for variety');
        assert.equal(new Set(list).size,limit);
      }
    }finally{sorted.window.close()}
    // The real once-reviewed pool contains only Bonus words.
    const cross=structuredClone(seed);
    cross.books[bookId].words.forEach((word,i)=>{word.text=i<273?'bell':i<470?'cat':'elephant'});
    const mixed=open(cross);
    try{
      for(const limit of [67,40]){
        if(limit===40)setBudget(mixed.window,limit);
        const ids=state(mixed.window).days[start].reviewIds;
        assert.equal(ids.length,limit);
        for(const subset of [ids.filter(id=>id>=1000273&&id<1000470),ids.filter(id=>id>=1000470)]){
          assert(subset.length>=limit*.2&&subset.length<=limit*.3);
          assert(ids.slice(0,8).some(id=>subset.includes(id)));
        }
      }
    }finally{mixed.window.close()}
    const oldDefault=state(w);
    oldDefault.days[start].sprintPlan.budget=57;
    oldDefault.days[start].reviewIds=p.reviewIds.slice(0,57);
    const upgraded=open(oldDefault);
    try { assert.equal(state(upgraded.window).days[start].reviewIds.length,67); }
    finally { upgraded.window.close(); }
    oldDefault.days[start].sprintPlan.updatedAt=start+'T01:00:00.000Z';
    const explicit=open(oldDefault);
    try { assert.equal(state(explicit.window).days[start].reviewIds.length,57); }
    finally { explicit.window.close(); }
    const first=p.reviewIds[0];click(w,`[data-know="${first}"]`);
    let snapshot=state(w);const before=structuredClone(snapshot.memory);
    setBudget(w,40);p=state(w).days[start];assert.equal(p.reviewIds.length,40);assert(p.doneIds.includes(first));assert.deepEqual(state(w).memory,before,'adjusting volume does not advance memory');
    assert.equal(p.sprintPlan.budget,40);const pending40=[...p.reviewIds];
    const reload=open(state(w));try{assert.deepEqual(state(reload.window).days[start].reviewIds,pending40);assert(state(reload.window).days[start].doneIds.includes(first))}finally{reload.window.close()}
    setBudget(w,0);p=state(w).days[start];assert.deepEqual(p.reviewIds,[first]);assert.equal(p.doneIds.length,1);
    assert.deepEqual(state(w).memory,before);
    const next=open(state(w),'2026-12-28');
    try{
      assert.equal(state(next.window).days['2026-12-28'].reviewIds.length,67);
      assert.deepEqual(state(next.window).memory,before);
      assert(!state(next.window).days['2026-12-28'].reviewIds.includes(first),'completed word not repeated needlessly');
      assert(state(next.window).days['2026-12-28'].reviewIds.some(id=>snapshot.days[start].reviewIds.slice(1).includes(id)),'missed words remain eligible');
    }finally{next.window.close()}
    const {mergeState}=await import('../functions/lib/sync-core.mjs');
    const revised=state(w),older=structuredClone(snapshot);
    const restored=structuredClone(revised);
    restored.days[start].sprintPlan={bookId,budget:67,updatedAt:start+'T13:00:00.000Z'};
    assert.equal(mergeState(revised,restored,start).days[start].sprintPlan.budget,67);

    delete older.days[start].sprintPlan;
    const merged=mergeState(revised,older,start);
    assert.equal(merged.days[start].sprintPlan.budget,0,'older device cannot undo reduced budget');
    assert(merged.days[start].completedReviewIds.includes(first));
    const synced=open(merged);try{assert.equal(state(synced.window).days[start].reviewIds.length,1)}finally{synced.window.close()}
    const expired=open(seed,'2027-01-17');try{assert(expired.window.document.querySelector('#beeSprintPanel').classList.contains('hidden'));}finally{expired.window.close()}
    // Simulate every day using the real planner; interrupted first day, one 40-word day,
    // one skipped day. All remaining distinct words must still fit before the final.
    let simulation=structuredClone(seed);let allCovered=new Set();
    for(let offset=0;offset<21;offset++){
      const date=new Date(Date.parse(start)+offset*86400000).toISOString().slice(0,10);
      if(offset===2)continue;
      const sim=open(simulation,date),sw=sim.window;
      try{
        if(offset===1)setBudget(sw,40);
        const current=state(sw),day=current.days[date],selected=[...day.reviewIds,...day.newIds];
        assert(selected.length<=(offset===1?40:67));
        const actual=offset===0?selected.slice(0,20):selected;
        for(const id of actual){
          allCovered.add(id);const m=current.memory[id];
          day.doneIds.push(id);
          if(m){
            day.completedReviewIds.push(id);m.stage=Math.min(m.stage+1,6);m.lastReviewed=date;
            m.nextReview=new Date(Date.parse(date)+[1,2,4,7,15,30,60][m.stage]*86400000).toISOString().slice(0,10);
          }else{
            day.completedNewIds.push(id);current.memory[id]={stage:0,learnedAt:date,lastReviewed:date,nextReview:new Date(Date.parse(date)+86400000).toISOString().slice(0,10)};
          }
        }
        day.completed=actual.length===selected.length;
        simulation=current;
      }finally{sim.window.close()}
    }
    assert.equal(allCovered.size,836,'all distinct active words covered before the competition');
    assert.deepEqual(simulation.memory[0],seed.memory[0],'other bank untouched');
    // A failed spelling is a real completion for coverage, but remains due
    // for targeted repetitions. Scheduled-only history is never counted.
    const weakSeed=structuredClone(seed);
    const weakId=words[800].id, missedId=words[0].id;
    weakSeed.memory[weakId].stage=0;weakSeed.memory[weakId].nextReview='2026-12-28';
    weakSeed.days[start]={date:start,newIds:[],reviewIds:[weakId,missedId],doneIds:[weakId],completedNewIds:[],completedReviewIds:[weakId],notConfidentIds:[weakId],completed:false};
    const weakDay=open(weakSeed,'2026-12-28');
    try{
      const ws=state(weakDay.window),wd=ws.days['2026-12-28'];
      assert(wd.reviewIds.includes(weakId),'due weak word receives a repeat slot');
      assert.match(weakDay.window.document.querySelector('#sprintProgress').textContent,/1\/836/,'scheduled but unfinished is not covered');
      assert(wd.reviewIds.includes(missedId),'old unfinished word receives priority');
      const f=weakDay.window.document.querySelector('#sprintBudget');f.value='0';f.dispatchEvent(new weakDay.window.Event('input'));
      assert.equal(weakDay.window.document.querySelector('#sprintRisk').dataset.risk,'red','persistent zero budget is flagged');
    }finally{weakDay.window.close()}
    const late=open(seed,'2027-01-16');try{assert.equal(late.window.document.querySelector('#sprintRisk').dataset.risk,'red');assert.match(late.window.document.querySelector('#sprintRisk').textContent,/缺口/)}finally{late.window.close()}
    console.log('PASS: Bee sprint priority, long/short and Standard/Bonus mix, 67→40→0, interruption, reload, two-device budget merge, full coverage with skipped day, risk, deadline, other-bank isolation');
  }finally{d.window.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
