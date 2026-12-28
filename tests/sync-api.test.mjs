import { onRequestPost } from '../functions/api/sync.js';

const assert = (condition, message) => { if (!condition) throw new Error(message); };

class FakeD1 {
  constructor() { this.row = null; this.backups = []; }
  prepare(sql) {
    return {
      bind: (...values) => ({
        first: async () => this.row,
        run: async () => {
          if (sql.startsWith('INSERT INTO family_sync_backups')) {
            this.backups.push({ codeHash: values[0], reason: values[2], stateJson: values[3] });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('INSERT INTO family_sync ')) {
            this.row = { state_json: values[1], revision: 1 };
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE family_sync ')) {
            if (!this.row || this.row.revision !== values[2]) return { meta: { changes: 0 } };
            this.row = { state_json: values[0], revision: this.row.revision + 1 };
            return { meta: { changes: 1 } };
          }
          throw new Error(`Unhandled SQL in test: ${sql}`);
        }
      })
    };
  }
}

const date = '2026-08-16';
const makeState = doneIds => ({
  version: 4,
  days: { [date]: { date, newIds: [1, 2], reviewIds: [], doneIds, completed: doneIds.length === 2 } },
  memory: Object.fromEntries(doneIds.map(id => [id, { learnedAt: date, stage: 0, lastReviewed: date, nextReview: '2026-08-17' }])),
  settings: { newCount: 5, reviewCount: 5 },
  startedAt: date,
  sync: { generation: 0, settingsUpdatedAt: '2026-08-16T00:00:00.000Z' }
});
const call = async (db, state, deviceId) => {
  const request = new Request('https://starter-daily-dictation.pages.dev/api/sync', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'same-family-code', operation: 'create', state, date, deviceId })
  });
  return onRequestPost({ request, env: { DB: db } });
};

const db = new FakeD1();
const first = await call(db, makeState([1]), 'first-phone');
assert(first.ok, 'first create should succeed');
assert((await first.json()).created === true, 'first create should report a new family');

const repeated = await call(db, makeState([2]), 'second-attempt');
assert(repeated.ok, 'repeating create with the same code should safely reconnect');
const payload = await repeated.json();
assert(payload.created === false, 'repeated create should report an existing family');
assert(payload.state.days[date].doneIds.includes(1) && payload.state.days[date].doneIds.includes(2), 'repeated create should merge both progress records');
assert(db.backups.length === 2 && db.backups[1].reason === 'recreate', 'repeated create should back up local state before merging');

const formBody = { code: 'same-family-code', operation: 'read', date, deviceId: 'android-form-fallback' };
const formRequest = new Request('https://starter-daily-dictation.pages.dev/api/sync', {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
  body: new URLSearchParams({ payload: JSON.stringify(formBody) })
});
const formResponse = await onRequestPost({ request: formRequest, env: { DB: db } });
assert(formResponse.ok, 'form-encoded Android fallback should be accepted by the sync API');
assert((await formResponse.json()).revision === 2, 'form-encoded read should return the current family revision');

const bookId='book-12345678';
const bookState=makeState([1]);
bookState.books={ [bookId]: { id:bookId,name:'New book',updatedAt:'2026-08-16T01:00:00.000Z',words:[{id:5000000,text:'sunflower'}] } };
bookState.settings.activeBook=bookId;
const bookResponse=await call(db,bookState,'book-phone');
assert(bookResponse.ok,'custom book should sync');
assert((await bookResponse.json()).state.books[bookId].words.length===1,'server should retain imported word');
const resetRequest=new Request('https://starter-daily-dictation.pages.dev/api/sync',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({code:'same-family-code',operation:'reset',state:makeState([1]),date,deviceId:'older-phone'})
});
const resetResponse=await onRequestPost({request:resetRequest,env:{DB:db}});
assert(resetResponse.ok,'reset should succeed');
const resetState=(await resetResponse.json()).state;
assert(Object.keys(resetState.memory).length===0,'reset should clear learning memory');
assert(resetState.books[bookId].words.length===1,'reset should preserve imported word book');

console.log('PASS: family creation, custom book sync, and reset catalog preservation');

// Real garden scripts, two distinct local-storage contexts, and the same family API.
const { JSDOM } = await import('jsdom');
const { readFileSync } = await import('node:fs');
const { runInContext } = await import('node:vm');
const contexts = new Map();
const run = (window, source) => runInContext(source, contexts.get(window));
const gardenHtml = readFileSync(new URL('../garden/index.html', import.meta.url), 'utf8');
const gardenJs = readFileSync(new URL('../garden/garden.js', import.meta.url), 'utf8');
const gardenKey = 'audrey-dictation-garden-inventory-v1';
const eligibleKey = 'audrey-dictation-garden-eligible-v1';
const dayA = '2026-08-14', dayB = '2026-08-15';
function phone(inventory, days, sound) {
  const dom = new JSDOM(gardenHtml, { url: 'https://starter-daily-dictation.pages.dev/garden/', runScripts: 'outside-only' });
  const { window } = dom;
  contexts.set(window, dom.getInternalVMContext());
  window.localStorage.setItem('starter-dictation-sync-v1', JSON.stringify({ enabled: true, code: 'same-family-code' }));
  window.localStorage.setItem(gardenKey, JSON.stringify({ ...inventory, sound }));
  window.localStorage.setItem(eligibleKey, JSON.stringify(days));
  window.matchMedia = () => ({ matches: true });
  window.AbortSignal = AbortSignal;
  window.fetch = (url, options) => {
    const request = new Request(new URL(url, window.location.href), { ...options, body: new URLSearchParams(options.body.toString()) });
    return onRequestPost({ request, env: { DB: db } });
  };
  return window;
}
function readGarden(window) {
  return JSON.parse(window.localStorage.getItem(gardenKey));
}
async function waitForSync(window) {
  for (let attempt = 0; run(window, 'syncingGarden') && attempt < 100; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  assert(!run(window, 'syncingGarden'), 'garden should finish syncing');
}
const phoneA = phone({ flowers: [{ day: dayA, color: 'pink' }], bird: ['blue'] }, [dayA], false);
const phoneB = phone({ flowers: [{ day: dayA, color: 'red' }, { day: dayB, color: 'yellow' }], house: ['pink'], rainbow: [dayB] }, [dayA, dayB], true);
try {
  run(phoneA, gardenJs);
  await waitForSync(phoneA);
  run(phoneB, gardenJs);
  await waitForSync(phoneB);
  await run(phoneA, 'syncGarden()');
  const a = readGarden(phoneA), b = readGarden(phoneB);
  assert(JSON.stringify(a.flowers) === JSON.stringify(b.flowers) && a.flowers.length === 2 && a.flowers[0].color === 'pink', 'both devices receive both unique dates, with a stable color for a conflicting claim');
  assert(a.house[0] === 'pink' && b.bird[0] === 'blue' && a.rainbow[0] === dayB, 'legacy rewards merge in both directions');
  assert(a.sound === false && b.sound === true, 'sound preferences remain local');
  assert(JSON.stringify(JSON.parse(phoneA.localStorage.getItem(eligibleKey))) === JSON.stringify([dayA, dayB, date]), 'both earned practice dates are retained');
  const revision = db.row.revision;
  await run(phoneA, 'syncGarden()');
  assert(db.row.revision === revision, 'an unchanged sync does not write');
  const completedPractice = await call(db, { ...makeState([1, 2]), sync: resetState.sync }, 'practice-phone');
  const completedPayload = await completedPractice.json();
  assert(completedPayload.state.garden.days.includes(date), 'finishing practice on any device adds a shared garden day');
  assert(completedPayload.state.garden.flowers.length === 2, 'a spelling sync never replaces the garden');
} finally {
  phoneA.close();
  phoneB.close();
}
console.log('PASS: two-device garden migration, unique claims, shared practice days, and spelling isolation');

// Regression: the second phone has only one flower and the original phone is offline.
const oldCompletedDay = '2026-11-24';
const newFlowerDay = '2026-11-26';
const saved = JSON.parse(db.row.state_json);
saved.garden = undefined;
saved.days = {
  '2026-11-21': { completed: true },
  [oldCompletedDay]: { completed: true },
  '2026-11-25': { completed: false },
  [newFlowerDay]: { completed: true }
};
db.row.state_json = JSON.stringify(saved);
const secondPhone = phone({ flowers: [{ day: newFlowerDay, color: 'green' }] }, [newFlowerDay], true);
try {
  run(secondPhone, "Date = class extends Date { constructor(){super('2026-11-27T12:00:00')} }");
  run(secondPhone, gardenJs);
  await waitForSync(secondPhone);
  assert(secondPhone.document.querySelector('#practice-days').textContent === '2 practice days', 'older completed session counts even if the first flower was earned later');
  assert(readGarden(secondPhone).flowers.length === 1, 'recovering dates must not create flowers');
  assert(secondPhone.document.querySelector('#garden-sync-status').textContent === 'Family garden synced.', 'the garden confirms that the request succeeded');
} finally {
  secondPhone.close();
}
console.log('PASS: historical practice recovery without the original device');

// The pond shares the garden inventory, including on devices upgraded from pre-pond builds.
const pondJs = readFileSync(new URL('../garden/pond.js', import.meta.url), 'utf8');
const startPond = async (w) => {
  w.HTMLDialogElement.prototype.showModal = function(){this.open=true};
  w.HTMLDialogElement.prototype.close = function(){this.open=false};
  run(w,gardenJs);
  await waitForSync(w);
  run(w,pondJs);
  w.document.querySelector('#pond-entry').click();
  assert(w.document.querySelector('#pond-room').open,'pond opens');
  assert(!w.document.querySelector('[data-test-action],#all-friends'),'no test controls');
};
const one=phone({house:['pink']},[],true),two=phone({},[],true);
try {
  await startPond(one);
  await startPond(two);
  const mail=w=>w.document.querySelector('#pond-mail-button');
  const ready=w=>mail(w).hasAttribute('data-new-mail');
  assert(!ready(one),'no letter before practice');
  const days=JSON.parse(one.localStorage.getItem(eligibleKey));
  for(let n=1;n<=6;n++){
    const day='2031-01-0'+n;
    for(const w of [one,two])run(w,'gardenDate=()=>'+JSON.stringify(day));
    days.push(day);
    one.localStorage.setItem(eligibleKey,JSON.stringify(days));
    run(one,'refreshGarden()');
    assert(ready(one),'practice unlocks mail');
    mail(one).click();
    one.document.querySelector('#pond-letter-close').click();
    assert(ready(one),'closing an unread reward preserves it');
    mail(one).click();
    const action=one.document.querySelector('#pond-letter-content .pond-action');
    action.click();action.click();
    await waitForSync(one);
    await run(two,'syncGarden()');
    assert(!ready(one)&&!ready(two),'no letter after claiming');
    const claims=readGarden(two).pond;
    assert(claims.length===n && claims[0].kind==='goldfish','one per day, first goldfish');
    assert(new Set(claims.map(c=>c.kind)).size===Math.min(n,5),'unique first cycle');
    assert(two.document.querySelectorAll('.pond-friend').length===(n-1)%5+1,'open pond refreshed on newest page');
    mail(two).click();
    assert(two.document.querySelectorAll('.pond-archive button').length===n,'old letters accessible');
    two.document.querySelector('#pond-letter-close').click();
  }
  const old=phone({},[],false);
  try{await startPond(old);assert(readGarden(old).pond.length===6,'restored from family on new device')}finally{old.close()}
  const {mergeGarden}=await import('../functions/lib/garden-sync.mjs');
  const saved=readGarden(one).pond;
  const merged=mergeGarden({days,pond:saved},{pond:[{day:saved[0].day,kind:'duck'},{day:'2032-01-01',kind:'frog'}]});
  assert(JSON.stringify(merged.pond)===JSON.stringify(saved),'stale and unearned claims ignored');
}finally{one.close();two.close()}
console.log('PASS: production pond, previous inventory, 6 days, duplicate claims, mailbox, family sync and restore');

// An existing 25-friend family can claim from a historical page without losing any letters.
const historyDays=Array.from({length:25},(_,i)=>'2032-01-'+String(i+1).padStart(2,'0'));
const pondHistory=historyDays.map((day,i)=>({day,kind:['goldfish','duck','frog','turtle','tadpole'][i%5]}));
const viewer=phone({pond:pondHistory,house:['blue']},[...historyDays,'2032-01-26'],false);
try{
  viewer.localStorage.removeItem('starter-dictation-sync-v1');
  run(viewer,gardenJs);
  run(viewer,'gardenDate=()=>"2032-01-26"');
  viewer.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  run(viewer,pondJs);
  const el=id=>viewer.document.getElementById(id);
  const before=viewer.localStorage.getItem(gardenKey);
  el('pond-entry').click();
  for(const name of ['Winter','Maple','Lavender','Sunflower','Blossom']){
    assert(el('name').textContent.startsWith(name),'wrong theme: '+name);
    assert(el('pond-friends').children.length===5,'five friends per full pond');
    if(name!=='Blossom')await el('prev').onclick();
  }
  assert(viewer.localStorage.getItem(gardenKey)===before,'browsing must not change inventory');
  el('pond-mail-button').click();
  el('pond-letter-content').querySelector('.pond-action').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert(el('name').textContent==='Blossom Pond · 6 / 6','26th friend starts a fresh cycle');
  assert(el('pond-friends').children.length===1,'first friend on new page');
  assert(!viewer.document.querySelector('#mail .note'),'envelope disappears after claim');
  assert(JSON.stringify(readGarden(viewer).pond.slice(0,25))===JSON.stringify(pondHistory),'preserve old friends');
  assert(readGarden(viewer).house[0]==='blue','preserve cottages');
  el('pond-mail-button').click();
  const letters=viewer.document.querySelectorAll('.pond-archive button');
  assert(letters.length===26,'all letters available');
  letters[24].click();
  el('pond-letter-content').querySelector('.pond-action').click();
  assert(el('name').textContent==='Blossom Pond · 1 / 6','archive game returns to right pond');
  el('pond-hideout').click();
  assert(!viewer.document.querySelector('.pond-friend[hidden]'),'friend returns after game');
}finally{viewer.close()}
console.log('PASS: 5 themes, 26th friend, archive, hide-and-seek and old inventory');
