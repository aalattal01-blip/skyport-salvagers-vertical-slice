const STORAGE_KEY = 'skyport-salvagers-vertical-slice-v2';
const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;
const WEATHER_INTERVAL_MS = 45 * 1000;
const TICK_MS = 250;

const generators = [
  {
    id: 'kite',
    name: 'Charge Kite',
    desc: 'Simple storm-sails that catch loose electrostatic charge and kick-start your passive income.',
    baseCost: 12,
    costScale: 1.15,
    baseOutput: 0.24,
    scrapYield: 1,
    unlockAt: 0
  },
  {
    id: 'drone',
    name: 'Salvage Drone',
    desc: 'Autonomous skimmers harvest battery husks and keep the deckhands from doing every run by hand.',
    baseCost: 95,
    costScale: 1.17,
    baseOutput: 1.75,
    scrapYield: 2,
    unlockAt: 35
  },
  {
    id: 'barge',
    name: 'Sky Barge',
    desc: 'Heavy cargo platforms hauling whole storm pockets through your processing lanes.',
    baseCost: 620,
    costScale: 1.195,
    baseOutput: 9.2,
    scrapYield: 5,
    unlockAt: 220
  },
  {
    id: 'spire',
    name: 'Lightning Spire',
    desc: 'Towering conductors that pin storm walls in place and flood the grid with serious power.',
    baseCost: 3600,
    costScale: 1.225,
    baseOutput: 42,
    scrapYield: 10,
    unlockAt: 1400
  }
];

const upgrades = [
  {
    id: 'gloves',
    name: 'Conductive Gloves',
    desc: 'Improves grip and routing on manual pulls.',
    baseCost: 20,
    costScale: 1.75,
    effectText: level => `Manual salvage +${level} flat`,
    apply: state => state.upgrades.gloves
  },
  {
    id: 'winch',
    name: 'Reinforced Winch',
    desc: 'Manual salvage scales harder with each successful chain.',
    baseCost: 72,
    costScale: 1.92,
    effectText: level => `Manual salvage +${Math.round(level * 22)}%`,
    apply: state => state.upgrades.winch * 0.22
  },
  {
    id: 'forecast',
    name: 'Storm Forecasting',
    desc: 'Tips the weather table toward juicier skies and more productive shifts.',
    baseCost: 130,
    costScale: 2.04,
    effectText: level => `Better weather odds +${level * 8}%`,
    apply: state => state.upgrades.forecast * 0.08
  },
  {
    id: 'compressor',
    name: 'Grid Compressors',
    desc: 'Every generator hits harder by tightening charge throughput.',
    baseCost: 210,
    costScale: 2.08,
    effectText: level => `Generator output +${Math.round(level * 18)}%`,
    apply: state => state.upgrades.compressor * 0.18
  },
  {
    id: 'refinery',
    name: 'Scrap Refinery',
    desc: 'Purchasing generators yields more parts to help the run snowball.',
    baseCost: 290,
    costScale: 2.16,
    effectText: level => `Scrap yield +${Math.round(level * 40)}%`,
    apply: state => state.upgrades.refinery * 0.4
  },
  {
    id: 'hangar',
    name: 'Expanded Hangar',
    desc: 'A broad production buff that makes every future run breathe easier.',
    baseCost: 500,
    costScale: 2.25,
    effectText: level => `All output +${Math.round(level * 10)}%`,
    apply: state => state.upgrades.hangar * 0.1
  }
];

const weatherBands = [
  {
    id: 'clear',
    name: 'Clear Drift',
    description: 'Calm air. Stable salvage conditions and reliable hands-on work.',
    multiplier: 1,
    weight: 40,
    className: 'weather-clear'
  },
  {
    id: 'breeze',
    name: 'Charged Breeze',
    description: 'Small current pockets skim the skyline. Automation gets a satisfying lift.',
    multiplier: 1.22,
    weight: 28,
    className: 'weather-breeze'
  },
  {
    id: 'squall',
    name: 'Ion Squall',
    description: 'The cloudline crackles. Your whole operation hums noticeably faster.',
    multiplier: 1.55,
    weight: 18,
    className: 'weather-squall'
  },
  {
    id: 'tempest',
    name: 'Tempest Wall',
    description: 'A rare storm wall anchors overhead. Everything spikes. Spend wisely.',
    multiplier: 2.15,
    weight: 8,
    className: 'weather-tempest'
  },
  {
    id: 'lull',
    name: 'Dead Air Lull',
    description: 'Storm energy thins out. Production dips until the sky wakes back up.',
    multiplier: 0.82,
    weight: 12,
    className: 'weather-clear'
  }
];

const milestonePrompts = [
  { test: state => totalOwnedGenerators(state) === 0, goal: 'Buy your first Charge Kite to begin passive income.', hint: 'Milestone: reach 12 charge for your first generator.' },
  { test: state => state.owned.kite < 5, goal: 'Stack a few Charge Kites so weather swings actually matter.', hint: 'Milestone: 5 kites makes the board feel alive.' },
  { test: state => state.owned.drone === 0, goal: 'Push into Salvage Drones for your first real automation jump.', hint: 'Milestone: 95 charge unlocks the next tier.' },
  { test: state => state.upgrades.forecast === 0, goal: 'Grab Storm Forecasting so good weather appears more often.', hint: 'Milestone: weather control starts shaping your build.' },
  { test: state => state.influence === 0, goal: 'Aim for your first reboot once progress starts flattening.', hint: 'Milestone: 1 influence makes run two noticeably faster.' },
  { test: () => true, goal: 'You are in the loop now: surf weather peaks, upgrade smart, reboot for permanent speed.', hint: 'Milestone: chase a stronger reboot and larger offline returns.' }
];

function defaultState() {
  return {
    charge: 0,
    scrap: 0,
    influence: 0,
    lifetimeCharge: 0,
    sessionCharge: 0,
    owned: Object.fromEntries(generators.map(generator => [generator.id, 0])),
    upgrades: Object.fromEntries(upgrades.map(upgrade => [upgrade.id, 0])),
    weather: weatherBands[0].id,
    nextWeatherAt: Date.now() + WEATHER_INTERVAL_MS,
    lastTickAt: Date.now(),
    lastManualAt: 0,
    comboCount: 0,
    totalManualCharge: 0,
    totalAutoCharge: 0,
    version: 2
  };
}

function loadState() {
  const fresh = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    return {
      ...fresh,
      ...parsed,
      owned: { ...fresh.owned, ...(parsed.owned || {}) },
      upgrades: { ...fresh.upgrades, ...(parsed.upgrades || {}) }
    };
  } catch {
    return fresh;
  }
}

const state = loadState();
const els = mapElements();

function mapElements() {
  return {
    appShell: document.getElementById('appShell'),
    chargeDisplay: document.getElementById('chargeDisplay'),
    scrapDisplay: document.getElementById('scrapDisplay'),
    scrapRateDisplay: document.getElementById('scrapRateDisplay'),
    influenceDisplay: document.getElementById('influenceDisplay'),
    influenceBonusDisplay: document.getElementById('influenceBonusDisplay'),
    cpsDisplay: document.getElementById('cpsDisplay'),
    manualYieldDisplay: document.getElementById('manualYieldDisplay'),
    comboDisplay: document.getElementById('comboDisplay'),
    weatherDisplay: document.getElementById('weatherDisplay'),
    weatherTimerDisplay: document.getElementById('weatherTimerDisplay'),
    weatherSummaryDisplay: document.getElementById('weatherSummaryDisplay'),
    multiplierDisplay: document.getElementById('multiplierDisplay'),
    forecastDisplay: document.getElementById('forecastDisplay'),
    progressionPromptDisplay: document.getElementById('progressionPromptDisplay'),
    milestoneDisplay: document.getElementById('milestoneDisplay'),
    lifetimeDisplay: document.getElementById('lifetimeDisplay'),
    offlineCapDisplay: document.getElementById('offlineCapDisplay'),
    bestBuyDisplay: document.getElementById('bestBuyDisplay'),
    bestBuyEtaDisplay: document.getElementById('bestBuyEtaDisplay'),
    automationShareDisplay: document.getElementById('automationShareDisplay'),
    nextPrestigeDisplay: document.getElementById('nextPrestigeDisplay'),
    prestigeHintDisplay: document.getElementById('prestigeHintDisplay'),
    prestigeNowDisplay: document.getElementById('prestigeNowDisplay'),
    prestigeTargetDisplay: document.getElementById('prestigeTargetDisplay'),
    postPrestigeBonusDisplay: document.getElementById('postPrestigeBonusDisplay'),
    sessionGoalDisplay: document.getElementById('sessionGoalDisplay'),
    upgradeList: document.getElementById('upgradeList'),
    generatorList: document.getElementById('generatorList'),
    salvageBtn: document.getElementById('salvageBtn'),
    prestigeBtn: document.getElementById('prestigeBtn'),
    saveBtn: document.getElementById('saveBtn'),
    exportBtn: document.getElementById('exportBtn'),
    resetBtn: document.getElementById('resetBtn'),
    cardTemplate: document.getElementById('cardTemplate'),
    offlineDialog: document.getElementById('offlineDialog'),
    offlineSummary: document.getElementById('offlineSummary')
  };
}

function saveState() {
  state.lastTickAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) < 1000) {
    return value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2).replace(/\.00$/, '');
  }

  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let scaled = value;
  let unit = '';
  for (const nextUnit of units) {
    scaled /= 1000;
    unit = nextUnit;
    if (Math.abs(scaled) < 1000) break;
  }
  return `${scaled.toFixed(Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2)}${unit}`;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function totalOwnedGenerators(currentState = state) {
  return generators.reduce((sum, generator) => sum + currentState.owned[generator.id], 0);
}

function getCurrentWeather() {
  return weatherBands.find(band => band.id === state.weather) || weatherBands[0];
}

function getPermanentMultiplier() {
  return 1 + state.influence * 0.1;
}

function getGlobalOutputMultiplier() {
  const hangarBonus = upgrades.find(upgrade => upgrade.id === 'hangar').apply(state);
  return getCurrentWeather().multiplier * getPermanentMultiplier() * (1 + hangarBonus);
}

function getManualYield() {
  const flatBonus = upgrades.find(upgrade => upgrade.id === 'gloves').apply(state);
  const winchBonus = upgrades.find(upgrade => upgrade.id === 'winch').apply(state);
  const comboBonus = 1 + Math.min(state.comboCount, 12) * 0.04;
  return (1 + flatBonus) * (1 + winchBonus) * getGlobalOutputMultiplier() * comboBonus;
}

function getGeneratorOutput(generator) {
  const compressorBonus = upgrades.find(upgrade => upgrade.id === 'compressor').apply(state);
  return generator.baseOutput * (1 + compressorBonus) * getGlobalOutputMultiplier();
}

function getChargePerSecond() {
  return generators.reduce((sum, generator) => sum + state.owned[generator.id] * getGeneratorOutput(generator), 0);
}

function getScrapMultiplier() {
  return 1 + upgrades.find(upgrade => upgrade.id === 'refinery').apply(state);
}

function getGeneratorCost(generator) {
  return generator.baseCost * Math.pow(generator.costScale, state.owned[generator.id]);
}

function getUpgradeCost(upgrade) {
  return upgrade.baseCost * Math.pow(upgrade.costScale, state.upgrades[upgrade.id]);
}

function isGeneratorUnlocked(generator) {
  return state.lifetimeCharge >= generator.unlockAt || state.owned[generator.id] > 0;
}

function getNextPrestigeReward() {
  return Math.floor(Math.pow(state.lifetimeCharge / 1800, 0.58));
}

function getNextPrestigeTarget() {
  const current = getNextPrestigeReward();
  const nextTier = current + 1;
  return Math.ceil(Math.pow(nextTier, 1 / 0.58) * 1800);
}

function weightedWeatherRoll() {
  const forecastBonus = upgrades.find(upgrade => upgrade.id === 'forecast').apply(state);
  const weightedBands = weatherBands.map(band => {
    if (band.id === 'clear' || band.id === 'lull') return { ...band, adjustedWeight: band.weight * (1 - Math.min(forecastBonus * 0.3, 0.2)) };
    return { ...band, adjustedWeight: band.weight * (1 + forecastBonus) };
  });

  const totalWeight = weightedBands.reduce((sum, band) => sum + band.adjustedWeight, 0);
  let roll = Math.random() * totalWeight;
  for (const band of weightedBands) {
    roll -= band.adjustedWeight;
    if (roll <= 0) return band;
  }
  return weatherBands[0];
}

function shiftWeather(force = false) {
  if (!force && Date.now() < state.nextWeatherAt) return;
  const nextBand = weightedWeatherRoll();
  state.weather = nextBand.id;
  state.nextWeatherAt = Date.now() + WEATHER_INTERVAL_MS;
}

function addCharge(amount, source) {
  if (amount <= 0) return;
  state.charge += amount;
  state.lifetimeCharge += amount;
  state.sessionCharge += amount;
  if (source === 'manual') state.totalManualCharge += amount;
  if (source === 'auto') state.totalAutoCharge += amount;
}

function addScrap(amount) {
  state.scrap += amount;
}

function buyGenerator(generatorId) {
  const generator = generators.find(entry => entry.id === generatorId);
  if (!generator || !isGeneratorUnlocked(generator)) return;
  const cost = getGeneratorCost(generator);
  if (state.charge < cost) return;
  state.charge -= cost;
  state.owned[generator.id] += 1;
  addScrap(Math.round(generator.scrapYield * getScrapMultiplier()));
  render();
}

function buyUpgrade(upgradeId) {
  const upgrade = upgrades.find(entry => entry.id === upgradeId);
  if (!upgrade) return;
  const cost = getUpgradeCost(upgrade);
  if (state.charge < cost) return;
  state.charge -= cost;
  state.upgrades[upgrade.id] += 1;
  render();
}

function manualSalvage() {
  const now = Date.now();
  state.comboCount = now - state.lastManualAt < 1600 ? Math.min(state.comboCount + 1, 12) : 1;
  state.lastManualAt = now;
  addCharge(getManualYield(), 'manual');
  render();
}

function simulateElapsed(ms, allowWeatherShifts = true) {
  let remaining = ms;
  let simulatedNow = state.lastTickAt || Date.now();

  while (remaining > 0) {
    const untilWeather = Math.max(0, state.nextWeatherAt - simulatedNow);
    const chunk = allowWeatherShifts
      ? Math.min(remaining, untilWeather > 0 ? untilWeather : WEATHER_INTERVAL_MS)
      : remaining;

    addCharge(getChargePerSecond() * (chunk / 1000), 'auto');
    remaining -= chunk;
    simulatedNow += chunk;

    if (allowWeatherShifts && simulatedNow >= state.nextWeatherAt) {
      state.weather = weightedWeatherRoll().id;
      state.nextWeatherAt = simulatedNow + WEATHER_INTERVAL_MS;
    }
  }
}

function applyOfflineProgress() {
  const now = Date.now();
  const elapsed = Math.max(0, now - (state.lastTickAt || now));
  const capped = Math.min(elapsed, OFFLINE_CAP_MS);
  if (capped < 1000) {
    state.lastTickAt = now;
    return;
  }

  const beforeCharge = state.charge;
  const beforeScrap = state.scrap;
  simulateElapsed(capped, true);
  state.lastTickAt = now;
  const chargeGained = state.charge - beforeCharge;
  const scrapGained = state.scrap - beforeScrap;

  const items = [
    { label: 'Away time counted', value: formatDuration(capped) },
    { label: 'Passive charge recovered', value: formatNumber(chargeGained) },
    { label: 'Scrap gained offline', value: formatNumber(scrapGained) }
  ];

  els.offlineSummary.replaceChildren(...items.map(item => {
    const row = document.createElement('div');
    row.className = 'offline-item';
    row.innerHTML = `<span>${item.label}</span><strong>${item.value}</strong>`;
    return row;
  }));

  if (typeof els.offlineDialog.showModal === 'function') {
    els.offlineDialog.showModal();
  }
}

function getBestAffordableTarget() {
  const options = [];

  for (const generator of generators) {
    if (!isGeneratorUnlocked(generator)) continue;
    options.push({
      type: 'generator',
      name: generator.name,
      cost: getGeneratorCost(generator)
    });
  }

  for (const upgrade of upgrades) {
    options.push({
      type: 'upgrade',
      name: upgrade.name,
      cost: getUpgradeCost(upgrade)
    });
  }

  options.sort((a, b) => a.cost - b.cost);
  return options.find(option => option.cost > state.charge) || options[0] || null;
}

function getProgressPrompt() {
  return milestonePrompts.find(entry => entry.test(state)) || milestonePrompts[milestonePrompts.length - 1];
}

function renderCard({ title, desc, ownedLabel, statsHtml, buttonLabel, disabled, onBuy }) {
  const node = els.cardTemplate.content.firstElementChild.cloneNode(true);
  node.querySelector('.card-title').textContent = title;
  node.querySelector('.card-desc').textContent = desc;
  node.querySelector('.owned-pill').textContent = ownedLabel;
  node.querySelector('.stats').innerHTML = statsHtml;
  const button = node.querySelector('.buy-btn');
  button.textContent = buttonLabel;
  button.disabled = disabled;
  button.addEventListener('click', onBuy);
  return node;
}

function renderGenerators() {
  els.generatorList.replaceChildren(...generators.map(generator => {
    const unlocked = isGeneratorUnlocked(generator);
    const cost = getGeneratorCost(generator);
    const output = getGeneratorOutput(generator);
    const owned = state.owned[generator.id];
    const lockedLine = unlocked ? '' : `<br><strong>Unlock:</strong> ${formatNumber(generator.unlockAt)} lifetime charge`;
    return renderCard({
      title: generator.name,
      desc: generator.desc,
      ownedLabel: `Owned ${owned}`,
      statsHtml: `${formatNumber(output)} charge / sec each<br>+${Math.round(generator.scrapYield * getScrapMultiplier())} scrap on purchase${lockedLine}`,
      buttonLabel: unlocked ? `Buy · ${formatNumber(cost)}` : `Locked · ${formatNumber(generator.unlockAt)}`,
      disabled: !unlocked || state.charge < cost,
      onBuy: () => buyGenerator(generator.id)
    });
  }));
}

function renderUpgrades() {
  els.upgradeList.replaceChildren(...upgrades.map(upgrade => {
    const cost = getUpgradeCost(upgrade);
    const level = state.upgrades[upgrade.id];
    return renderCard({
      title: upgrade.name,
      desc: upgrade.desc,
      ownedLabel: `Level ${level}`,
      statsHtml: `${upgrade.effectText(level)}<br>Next cost scales ×${upgrade.costScale.toFixed(2)}`,
      buttonLabel: `Buy · ${formatNumber(cost)}`,
      disabled: state.charge < cost,
      onBuy: () => buyUpgrade(upgrade.id)
    });
  }));
}

function render() {
  shiftWeather();

  const currentWeather = getCurrentWeather();
  const cps = getChargePerSecond();
  const manualYield = getManualYield();
  const prompt = getProgressPrompt();
  const nextTarget = getBestAffordableTarget();
  const nextPrestige = getNextPrestigeReward();
  const nextPrestigeTarget = getNextPrestigeTarget();
  const manualShare = state.totalManualCharge + state.totalAutoCharge > 0
    ? (state.totalAutoCharge / (state.totalManualCharge + state.totalAutoCharge)) * 100
    : 0;

  els.appShell.classList.remove('weather-clear', 'weather-breeze', 'weather-squall', 'weather-tempest');
  els.appShell.classList.add(currentWeather.className);

  els.chargeDisplay.textContent = formatNumber(state.charge);
  els.scrapDisplay.textContent = formatNumber(state.scrap);
  els.scrapRateDisplay.textContent = `${formatNumber((generators.reduce((sum, generator) => sum + state.owned[generator.id] * generator.scrapYield, 0) * getScrapMultiplier()) * 60 / 12)} / min est.`;
  els.influenceDisplay.textContent = formatNumber(state.influence);
  els.influenceBonusDisplay.textContent = `+${Math.round((getPermanentMultiplier() - 1) * 100)}% permanent output`;
  els.cpsDisplay.textContent = `${formatNumber(cps)} / sec`;
  els.manualYieldDisplay.textContent = `+${formatNumber(manualYield)} charge / click`;
  els.comboDisplay.textContent = state.comboCount > 1 ? `Combo x${(1 + Math.min(state.comboCount, 12) * 0.04).toFixed(2)}` : 'Combo idle';
  els.weatherDisplay.textContent = currentWeather.name;
  els.weatherTimerDisplay.textContent = `Shift in ${formatDuration(state.nextWeatherAt - Date.now())}`;
  els.weatherSummaryDisplay.textContent = currentWeather.description;
  els.multiplierDisplay.textContent = `x${getGlobalOutputMultiplier().toFixed(2)} output`;
  els.forecastDisplay.textContent = `Forecast bias +${Math.round(upgrades.find(upgrade => upgrade.id === 'forecast').apply(state) * 100)}%`;
  els.progressionPromptDisplay.textContent = prompt.goal;
  els.milestoneDisplay.textContent = prompt.hint;
  els.lifetimeDisplay.textContent = `Lifetime ${formatNumber(state.lifetimeCharge)} charge`;
  els.bestBuyDisplay.textContent = nextTarget ? `${nextTarget.name} · ${formatNumber(nextTarget.cost)}` : 'Everything bought';
  els.bestBuyEtaDisplay.textContent = nextTarget
    ? (cps > 0 ? `About ${formatDuration(((nextTarget.cost - state.charge) / cps) * 1000)} away` : `Need ${formatNumber(Math.max(0, nextTarget.cost - state.charge))} more charge`)
    : 'No purchase targets left';
  els.automationShareDisplay.textContent = `${manualShare.toFixed(manualShare >= 10 ? 0 : 1)}%`;
  els.nextPrestigeDisplay.textContent = `${nextPrestige} influence`;
  els.prestigeHintDisplay.textContent = nextPrestige > 0
    ? `Next influence at ${formatNumber(nextPrestigeTarget)} lifetime charge.`
    : 'First influence arrives once lifetime charge breaks through the early run.';
  els.prestigeNowDisplay.textContent = `${nextPrestige} influence`;
  els.prestigeTargetDisplay.textContent = `${formatNumber(nextPrestigeTarget)} lifetime charge`;
  els.postPrestigeBonusDisplay.textContent = `+${Math.round((state.influence + nextPrestige) * 10)}%`;
  els.sessionGoalDisplay.textContent = totalOwnedGenerators() === 0 ? 'Goal: first Charge Kite' : state.owned.drone === 0 ? 'Goal: unlock Salvage Drone' : nextPrestige === 0 ? 'Goal: earn first influence' : 'Goal: line up a strong reboot';
  els.offlineCapDisplay.textContent = `Offline cap ${OFFLINE_CAP_MS / (60 * 60 * 1000)}h`;
  els.prestigeBtn.disabled = nextPrestige < 1;

  renderUpgrades();
  renderGenerators();
}

function performPrestige() {
  const reward = getNextPrestigeReward();
  if (reward < 1) return;
  const confirmed = window.confirm(`Reboot the season for +${reward} guild influence? This resets charge, scrap, generators, upgrades, manual combo, and session totals.`);
  if (!confirmed) return;
  const influence = state.influence + reward;
  Object.assign(state, defaultState(), { influence, lastTickAt: Date.now() });
  saveState();
  render();
}

function hardReset() {
  const confirmed = window.confirm('Hard reset everything, including guild influence and save history?');
  if (!confirmed) return;
  Object.assign(state, defaultState());
  saveState();
  render();
}

function exportSave() {
  saveState();
  navigator.clipboard.writeText(localStorage.getItem(STORAGE_KEY) || '').then(() => {
    window.alert('Save copied to clipboard.');
  }).catch(() => {
    window.alert('Could not copy save automatically, but it is still stored locally.');
  });
}

function gameTick() {
  const now = Date.now();
  const elapsedMs = Math.max(0, now - state.lastTickAt);
  state.lastTickAt = now;
  if (elapsedMs > 0) {
    addCharge(getChargePerSecond() * (elapsedMs / 1000), 'auto');
  }
  if (now - state.lastManualAt > 1800) {
    state.comboCount = 0;
  }
  render();
}

els.salvageBtn.addEventListener('click', manualSalvage);
els.prestigeBtn.addEventListener('click', performPrestige);
els.saveBtn.addEventListener('click', saveState);
els.exportBtn.addEventListener('click', exportSave);
els.resetBtn.addEventListener('click', hardReset);
window.addEventListener('beforeunload', saveState);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveState();
});

applyOfflineProgress();
render();
setInterval(gameTick, TICK_MS);
setInterval(saveState, 10000);
