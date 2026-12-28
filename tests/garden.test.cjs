const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const eligibilityKey = 'audrey-dictation-garden-eligible-v1';
const inventoryKey = 'audrey-dictation-garden-inventory-v1';
const origin = 'https://starter-daily-dictation.pages.dev';
const practice = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
  url: origin,
  runScripts: 'dangerously'
});
const doc = practice.window.document;
const storage = practice.window.localStorage;
const eligible = () => JSON.parse(storage.getItem(eligibilityKey));
assert.equal(eligible(), null);
assert.ok(doc.querySelector('#testClockPanel').classList.contains('hidden'));
while (doc.querySelector('[data-know]')) doc.querySelector('[data-know]').click();
assert.equal(eligible().length, 1);
assert.equal(storage.getItem(inventoryKey), null);
doc.querySelector('[data-tab="today"]').click();
assert.equal(eligible().length, 1);

const gardenHtml = fs.readFileSync(path.join(root, 'garden/index.html'), 'utf8');
const gardenJs = fs.readFileSync(path.join(root, 'garden/garden.js'), 'utf8');
const garden = new JSDOM(gardenHtml, {url: origin + '/garden/?demo=cottages', runScripts: 'outside-only'});
const window = garden.window;
const gardenDoc = window.document;
window.localStorage.setItem(eligibilityKey, JSON.stringify(eligible()));
window.localStorage.setItem('starter-dictation-preview-clock-v1', '15');
window.matchMedia = () => ({matches: true});
window.HTMLElement.prototype.scrollIntoView = () => {};
window.DOMPoint = class {
  constructor(x, y) { this.x = x; this.y = y; }
  matrixTransform() { return this; }
};
gardenDoc.querySelector('#garden-pages').scrollTo = () => ({});
window.eval(fs.readFileSync(path.join(root, 'garden/cottage.js'), 'utf8'));
window.eval(gardenJs);

const flowerButton = () => gardenDoc.querySelector('[data-reward="flower"]');
assert.equal(flowerButton().disabled, false);
assert.equal(gardenDoc.querySelectorAll('.planted .wc-target').length, 0);
assert.equal(flowerButton().querySelectorAll('.palette-dots i').length,6);
flowerButton().click();
assert.equal(gardenDoc.querySelector('#picker').hidden,false);
assert.equal(gardenDoc.querySelectorAll('#colors [data-color]').length,6);
assert.equal(gardenDoc.querySelectorAll('.planted .wc-target').length, 0);
gardenDoc.querySelector('[data-color="purple"]').click();
const flowers = JSON.parse(window.localStorage.getItem(inventoryKey)).flowers;
assert.deepEqual(flowers, [{day: eligible()[0], color: 'purple'}]);
assert.equal(gardenDoc.querySelectorAll('.planted .wc-target').length, 1);
assert.equal(flowerButton().disabled, true);
assert.equal(gardenDoc.querySelector('#test-next'), null);
assert.equal(gardenDoc.querySelector('#test-reset-garden'), null);

const rewardButton = id => gardenDoc.querySelector(`[data-reward="${id}"]`);
assert.equal(rewardButton('butterfly').disabled, false);
assert.equal(rewardButton('sun').disabled, true);
rewardButton('butterfly').click();
assert.equal(gardenDoc.querySelectorAll('[data-color]').length, 6);
gardenDoc.querySelector('[data-color="blue"]').click();
assert.equal(rewardButton('butterfly').disabled, true);
assert.deepEqual(JSON.parse(window.localStorage.getItem(inventoryKey)).butterfly, [
  {day: eligible()[0], color: 'blue'}
]);

// Older installations already have flowers, birds and houses in this storage format.
window.localStorage.setItem(inventoryKey, JSON.stringify({flowers, bird: ['blue'], house: ['pink'], sound: false}));
window.localStorage.setItem(eligibilityKey, JSON.stringify(['2000-01-01', ...eligible()]));
window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
assert.equal(gardenDoc.querySelectorAll('.planted .wc-target').length, 1);
assert.equal(gardenDoc.querySelectorAll('.milestones .perch').length, 1);
assert.equal(gardenDoc.querySelectorAll('.milestones .cottage-entry').length, 1);
rewardButton('sun').click();
rewardButton('rainbow').click();
assert.equal(gardenDoc.querySelectorAll('.weather .solar').length, 1);
assert.equal(gardenDoc.querySelectorAll('.weather .ribbon').length, 1);
assert.equal(rewardButton('sun').disabled, true);
assert.equal(rewardButton('rainbow').disabled, true);

// Reloading renders today's weather. Earlier activations never remain in today's sky.
const inventory = JSON.parse(window.localStorage.getItem(inventoryKey));
assert.deepEqual(inventory.sun, eligible());
assert.deepEqual(inventory.rainbow, eligible());
window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
assert.equal(gardenDoc.querySelectorAll('.weather [data-weather]').length, 2);
inventory.sun = ['2000-01-01'];
inventory.rainbow = ['2000-01-01'];
window.localStorage.setItem(inventoryKey, JSON.stringify(inventory));
window.localStorage.setItem(eligibilityKey, JSON.stringify(['1999-12-31', '2000-01-01']));
window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
assert.equal(gardenDoc.querySelectorAll('.weather [data-weather]').length, 0);
assert.equal(rewardButton('butterfly').disabled, true);

// Production uses earned inventory even if a preview query is supplied.
assert.equal(gardenDoc.querySelectorAll('.cottage-entry').length, 1);

const cottage = gardenDoc.querySelector('#cottage-room');
cottage.showModal = () => { cottage.open = true; };
cottage.close = () => {
  cottage.open = false;
  cottage.dispatchEvent(new window.Event('close'));
};
const expectedProps = {
  bedroom:['魔法绘本','小熊','兔子拖鞋','星星灯'],
  bakery:['搅拌碗','草莓','兔子烤箱','爱心茶壶'],
  studio:['调色盘','魔法画笔','画布'],
  music:['钢琴','小鼓','吉他'],
  greenhouse:['洒水壶','魔法花苞','蝴蝶']
};
const visited = new Set();
const visit = (index, roof) => {
  const entry = gardenDoc.querySelector(`[data-cottage-index="${index}"]`);
  entry.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
  assert.equal(cottage.open, true);
  assert.equal(cottage.style.getPropertyValue('--roof-color'), roof);
  const layout = cottage.dataset.layout;
  const buttons = [...cottage.querySelectorAll('[data-prop]')];
  assert.deepEqual(buttons.map(button => button.dataset.prop), expectedProps[layout]);
  assert.equal(entry.querySelector('.houseBeat use').getAttribute('href'),'#home-'+entry.dataset.cottageColor);
  assert.equal(cottage.querySelectorAll('#hints .twinkle').length,buttons.length*2);
  assert(!cottage.querySelector('#dice, #village, nav'));
  for(const button of buttons){
    button.click();
    if(button.dataset.prop==='调色盘'){
      assert.equal(cottage.querySelectorAll('.pigment').length,6);
      cottage.querySelector('.pigment').click();
    }
  }
  assert(cottage.querySelector('#progress .hit'));
  cottage.querySelector('#again').click();
  assert(!cottage.querySelector('#progress .hit'));
  if(layout==='bedroom'){
    cottage.querySelector('[data-prop="星星灯"]').click();
    assert(cottage.querySelector('image[href="cottages/story.webp"]'));
  }
  cottage.querySelector('.cottage-back').click();
  assert.equal(cottage.open, false);
  assert.equal(gardenDoc.activeElement, entry);
  return layout;
};

const inventoryBeforeVisit = window.localStorage.getItem(inventoryKey);
const firstLayout = visit(0, '#f28290');
visited.add(firstLayout);
assert.equal(visit(0, '#f28290'), firstLayout);
assert.equal(window.localStorage.getItem(inventoryKey), inventoryBeforeVisit);

// Simulate additional cottages supplied by Family Sync in the existing inventory shape.
inventory.house = ['pink', 'purple', 'green', 'red', 'blue'];
const qualifyingDays = Array.from({length: 30}, (_, index) => `2000-01-${String(index + 1).padStart(2, '0')}`);
window.localStorage.setItem(inventoryKey, JSON.stringify(inventory));
window.localStorage.setItem(eligibilityKey, JSON.stringify(qualifyingDays));
window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
const syncedInventory = window.localStorage.getItem(inventoryKey);
['#b599d4', '#80c873', '#e9545d', '#6fafe9'].forEach((roof, index) => visited.add(visit(index + 1, roof)));
assert.deepEqual([...visited].sort(), Object.keys(expectedProps).sort());
assert.equal(window.localStorage.getItem(inventoryKey), syncedInventory);

// Claim a sixth cottage through the same reward path while its destination area is visible.
gardenDoc.querySelector('#next-area').click();
rewardButton('house').click();
assert.equal(gardenDoc.querySelectorAll('#picker.house-picker [data-color]').length,6);
for(const option of gardenDoc.querySelectorAll('#picker [data-color]')){
  assert.equal(option.querySelector('use').getAttribute('href'),'#home-'+option.dataset.color);
}
gardenDoc.querySelector('[data-color="yellow"]').click();
// Following the latest flower can move the viewport. Wait for addReward to finish.
  setImmediate(() => {
  assert.equal(gardenDoc.querySelectorAll('.cottage-entry').length, 6);
  assert(visited.has(visit(5, '#eab86a')));
  assert.deepEqual(JSON.parse(window.localStorage.getItem(inventoryKey)).house, [...inventory.house, 'yellow']);

  // Existing family data, including overflow placements, must survive an artwork refresh.
  const days = [...qualifyingDays, '2000-01-31'];
  const saved = JSON.stringify({
    ...inventory, flowers: days.map(day=>({day,color:'pink'})),
    butterfly: days.map(day=>({day,color:'purple'})),
    bird: Array(10).fill('blue'), house: Array(6).fill('yellow'),
    placements: {'bird:4':0,'house:3':0}, pond:[{day:days[0],kind:'goldfish'}], sound:false
  });
  window.localStorage.setItem(inventoryKey,saved);
  window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
  assert.equal(gardenDoc.querySelectorAll('.garden-page').length,3);
  for(const [kind,count] of Object.entries({petals:31,wings:31,perch:10,cabin:6})){
    assert.equal(gardenDoc.querySelectorAll('.wc-target[data-kind="'+kind+'"]').length,count);
  }
  assert.equal(gardenDoc.querySelectorAll('.garden-page:first-child .perch').length,5);
  assert.equal(gardenDoc.querySelectorAll('.garden-page:first-child .cabin').length,4);
  assert.equal(window.localStorage.getItem(inventoryKey),saved);
  const allDays=Array.from({length:61},(_,i)=>new Date(Date.UTC(2000,0,i+1)).toISOString().slice(0,10));
  const full={...JSON.parse(saved),flowers:allDays.map(day=>({day,color:'blue'}))};
  window.localStorage.setItem(inventoryKey,JSON.stringify(full));
  window.dispatchEvent(new window.PageTransitionEvent('pageshow'));
  const pages=[...gardenDoc.querySelectorAll('.garden-page')];
  assert.deepEqual(pages.map(page=>page.querySelector('.landscape').getAttribute('href')),
    ['meadow.webp','sunny.webp','lavender.webp','brook.webp','meadow.webp']);
  assert.deepEqual(pages.map(page=>page.querySelectorAll('.planted .wc-target').length),[15,15,15,15,1]);
  assert.equal(pages[1].querySelector('.bud g').getAttribute('filter'),'url(#pigment-blue)');
  assert.equal(pages[1].querySelector('.wings [filter]').getAttribute('filter'),'url(#pigment-purple)');
  assert.equal(window.localStorage.getItem(inventoryKey),JSON.stringify(full));
  window.close();
  practice.window.close();
  console.log('Garden integration checks passed');
});
