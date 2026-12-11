const asArray = value => Array.isArray(value) ? value : [];
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const colors = new Set(['red', 'pink', 'yellow', 'green', 'blue', 'purple']);

function mergeDates(left, right) {
  return [...new Set([...asArray(left), ...asArray(right)].filter(validDay))].sort();
}

function mergeDailyRewards(left, right) {
  const earned = new Map();
  for (const reward of [...asArray(left), ...asArray(right)]) {
    if (validDay(reward?.day) && colors.has(reward.color) && !earned.has(reward.day)) {
      earned.set(reward.day, { day: reward.day, color: reward.color });
    }
  }
  return [...earned.values()];
}

function mergeMilestones(left, right, defaultColor) {
  // In older gardens a reward's position is its milestone number.
  const saved = asArray(left).map(color => colors.has(color) ? color : defaultColor);
  const incoming = asArray(right).map(color => colors.has(color) ? color : defaultColor);
  return saved.concat(incoming.slice(saved.length));
}

function mergePlacements(saved,incoming) {
  const result={};
  for(const source of [saved,incoming]){
    for(const [key,area] of Object.entries(source??{})){
      if (/^(butterfly:\d{4}-\d{2}-\d{2}|bird:\d+|house:\d+)$/.test(key) &&
          Number.isSafeInteger(area) && area>=0 && area<=10000 && !(key in result)) result[key]=area;
    }
  }
  return result;
}
export function mergeGarden(saved, incoming) {
  const flowers = mergeDailyRewards(saved?.flowers, incoming?.flowers);
  const butterfly = mergeDailyRewards(saved?.butterfly, incoming?.butterfly);
  return {
    days: mergeDates(mergeDates(saved?.days, incoming?.days), [...flowers, ...butterfly].map(reward => reward.day)),
    flowers,
    butterfly,
    placements: mergePlacements(saved?.placements,incoming?.placements),
    bird: mergeMilestones(saved?.bird, incoming?.bird, 'blue'),
    house: mergeMilestones(saved?.house, incoming?.house, 'pink'),
    sun: mergeDates(saved?.sun, incoming?.sun),
    rainbow: mergeDates(saved?.rainbow, incoming?.rainbow)
  };
}

// Only count historical sessions from the public garden launch onward.
export function earnedGardenDays(sessions, today) {
  return Object.entries(sessions ?? {})
    .filter(([day, session]) => validDay(day) && day <= today && session?.completed === true &&
      (day >= '2026-11-22' || day === today))
    .map(([day]) => day);
}
