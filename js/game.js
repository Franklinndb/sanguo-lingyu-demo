/* ============================================================
   三国 · 领域 — 战斗主逻辑
   ============================================================ */

/* ---------------- 工具 ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------------- 状态定义 ---------------- */
const STATUS = {
  fog: { name: '迷雾', icon: '雾', color: '#9db9c4', desc: '命中率 -35%' },
  valor: { name: '武勇', icon: '勇', color: '#e3a45a', desc: '下一次攻击 +20%/层' },
  bind: { name: '水缚', icon: '缚', color: '#5a9fe0', desc: '3 层时下一次技能伤害 -60%' },
  burn: { name: '灼烧', icon: '灼', color: '#e36a45', desc: '回合结束受到灼烧伤害' },
  shield: { name: '护盾', icon: '盾', color: '#b9c9d8', desc: '吸收伤害' },
  insight: { name: '洞察', icon: '瞳', color: '#c9a6ea', desc: '下一击必中且伤害 +40%' },
  gall: { name: '胆气', icon: '胆', color: '#d7dee6', desc: '每层伤害 +12%' },
  peer: { name: '无双', icon: '狂', color: '#e6bd62', desc: '每层伤害 +12%' },
  weak: { name: '封戟', icon: '封', color: '#c0705c', desc: '技能伤害 -45%' },
};

const ELEM_NAME = { wind: '风', water: '水', fire: '火', silver: '银', gold: '金' };
const TYPE_NAME = { attack: '攻击', defend: '防御', buff: '增益', domain: '领域' };
const TYPE_COLOR = { attack: null, defend: '#7fa8c4', buff: '#b395d6', domain: '#e2bd6e' };

const G = {
  player: null,
  enemy: null,
  round: 1,
  busy: false,
  over: true,
  auto: false,
  autoTimer: null,
  hud: { player: null, enemy: null },
  selectedHeroId: 'zhuge',
};

/* ---------------- 初始化 ---------------- */
function init() {
  $('#bgLayer').style.backgroundImage = `url("${BATTLE_BG}")`;
  $('#startBg').style.backgroundImage = `url("${BATTLE_BG}")`;
  Effects.init();
  initStartScreen();
  bindStaticUI();
}

function initStartScreen() {
  const grid = $('#heroGrid');
  grid.innerHTML = HERO_LIST.map(
    (h) => `
    <button class="hero-card${h.id === G.selectedHeroId ? ' selected' : ''}" data-id="${h.id}" style="--hc:${h.color}">
      <div class="hc-art">
        <img src="${h.portrait}" alt="${h.name}" loading="lazy" onerror="this.style.display='none'" />
        <span class="hc-fallback">${h.name[0]}</span>
      </div>
      <div class="hc-body">
        <div class="hc-name">${h.name}</div>
        <div class="hc-title">${h.title} · ${ELEM_NAME[h.element]}</div>
        <div class="hc-domain">${DOMAINS[h.domain].name}</div>
      </div>
    </button>`
  ).join('');

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.hero-card');
    if (!card) return;
    G.selectedHeroId = card.dataset.id;
    $$('.hero-card').forEach((c) => c.classList.toggle('selected', c === card));
    Sfx.ensure();
    Sfx.click();
  });

  $('#btnStart').addEventListener('click', () => {
    Sfx.ensure();
    Sfx.click();
    startBattle(G.selectedHeroId, false);
  });

  $('#btnAuto').addEventListener('click', () => {
    Sfx.ensure();
    Sfx.click();
    startBattle(pick(HERO_LIST).id, true);
  });

  resetSkillInfo();
}

function bindStaticUI() {
  $('#skillBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.skill');
    if (!btn || G.busy || G.over) return;
    const skill = G.player.hero.skills.find((s) => s.id === btn.dataset.skill);
    if (!skill) return;
    if (skill.type === 'domain' && G.player.spirit < 100) {
      toast('灵力不足，无法展开领域');
      Sfx.error();
      return;
    }
    Sfx.click();
    runTurn(skill);
  });

  $('#skillBar').addEventListener('mouseover', (e) => {
    const btn = e.target.closest('.skill');
    if (!btn || !G.player) return;
    const skill = G.player.hero.skills.find((s) => s.id === btn.dataset.skill);
    if (skill) showSkillInfo(skill);
  });

  $('#skillBar').addEventListener('mouseleave', () => {
    if (G.player) resetSkillInfo();
  });

  document.addEventListener('keydown', (e) => {
    if (!G.player || G.over || G.busy) return;
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx < 0) return;
    const skill = G.player.hero.skills[idx];
    if (!skill) return;
    if (skill.type === 'domain' && G.player.spirit < 100) {
      toast('灵力不足，无法展开领域');
      Sfx.error();
      return;
    }
    Sfx.click();
    runTurn(skill);
  });

  $('#btnAutoToggle').addEventListener('click', () => {
    if (G.over) return;
    G.auto = !G.auto;
    $('#btnAutoToggle').classList.toggle('on', G.auto);
    if (G.auto) {
      toast('自动演示已开启');
      if (!G.busy) scheduleAuto();
    } else {
      clearTimeout(G.autoTimer);
      toast('自动演示已关闭');
    }
  });

  $('#btnMute').addEventListener('click', () => {
    const on = Sfx.toggle();
    $('#btnMute').textContent = on ? '音效' : '静音';
    $('#btnMute').classList.toggle('on', !on);
  });

  $('#btnRestart').addEventListener('click', () => {
    if (!G.player || G.busy) return;
    clearTimeout(G.autoTimer);
    Sfx.click();
    startBattle(G.player.hero.id, false);
  });
}

/* ---------------- 战斗初始化 ---------------- */
function makeFighter(hero, side) {
  return {
    hero,
    side,
    hp: hero.hp,
    maxHp: hero.hp,
    spirit: 80,
    statuses: {},
    domain: null,
    evadeStance: false,
    stats: { dealt: 0, taken: 0, domainCount: 0 },
    _mods: null,
    _pendingSelf: [],
  };
}

const other = (f) => (f === G.player ? G.enemy : G.player);

async function startBattle(heroId, auto) {
  Sfx.ensure();
  clearTimeout(G.autoTimer);
  G.auto = !!auto;
  G.over = false;
  G.busy = true;
  G.round = 1;

  G.player = makeFighter(HEROES[heroId], 'player');
  const pool = HERO_LIST.filter((h) => h.id !== heroId);
  G.enemy = makeFighter(pick(pool), 'enemy');

  $('#startScreen').classList.add('hidden');
  $('#battleScreen').classList.remove('hidden');
  $('#battleScreen').dataset.domain = '';
  $('#battleScreen').classList.remove('shaking');
  $('#overlayLayer').innerHTML = '';
  $('#floatLayer').innerHTML = '';
  $('#logList').innerHTML = '';
  $('#roundBadge').textContent = '第 1 回合';
  $('#btnAutoToggle').classList.toggle('on', G.auto);
  Effects.clear();

  setFighterArt('player', G.player.hero);
  setFighterArt('enemy', G.enemy.hero);
  G.hud.player = buildHud($('#playerHud'), G.player);
  G.hud.enemy = buildHud($('#enemyHud'), G.enemy);
  buildSkillBar();
  renderAll();
  resetSkillInfo();

  log('对战开始 · 灵力满 100 即可展开领域', 'dim');

  await introSplash(G.player.hero, G.enemy.hero);

  G.busy = false;
  renderAll();
  if (G.auto) scheduleAuto();
}

function setFighterArt(side, hero) {
  const img = $(`#${side}Art`);
  const fb = $(`#${side}Fallback`);
  img.classList.remove('loaded', 'error');
  img.style.display = '';
  img.onload = () => img.classList.add('loaded');
  img.onerror = () => {
    img.classList.add('error');
    img.style.display = 'none';
  };
  img.src = hero.art;
  fb.textContent = hero.name[0];
  const fighter = $(`#${side}Fighter`);
  fighter.style.setProperty('--fc', hero.color);
  fighter.dataset.element = hero.element;
  $(`#${side}Name`).textContent = `${hero.name} · ${hero.title}`;
}

function showStart() {
  clearTimeout(G.autoTimer);
  G.auto = false;
  G.over = true;
  G.busy = false;
  G.player = null;
  G.enemy = null;
  $('#btnAutoToggle').classList.remove('on');
  $('#battleScreen').classList.add('hidden');
  $('#startScreen').classList.remove('hidden');
  $('#overlayLayer').innerHTML = '';
  $('#floatLayer').innerHTML = '';
  Effects.clear();
}

/* ---------------- HUD ---------------- */
function buildHud(root, f) {
  root.innerHTML = `
    <div class="hud-head">
      <div class="hud-name">${f.hero.name}</div>
      <div class="hud-title">${f.hero.title} · ${ELEM_NAME[f.hero.element]}属性</div>
    </div>
    <div class="bar hp-bar"><div class="bar-fill" data-hp></div><span class="bar-text" data-hpt></span></div>
    <div class="bar spirit-bar"><div class="bar-fill" data-sp></div><span class="bar-text" data-spt></span></div>
    <div class="status-list" data-st></div>`;
  return {
    hp: $('[data-hp]', root),
    hpt: $('[data-hpt]', root),
    sp: $('[data-sp]', root),
    spt: $('[data-spt]', root),
    st: $('[data-st]', root),
  };
}

function updateHud(refs, f) {
  if (!refs) return;
  const hp = Math.max(0, Math.round(f.hp));
  refs.hp.style.width = `${clamp((hp / f.maxHp) * 100, 0, 100)}%`;
  refs.hpt.textContent = `${hp} / ${f.maxHp}`;
  const sp = Math.floor(clamp(f.spirit, 0, 100));
  refs.sp.style.width = `${sp}%`;
  refs.spt.textContent = `灵力 ${sp} / 100`;
  refs.st.innerHTML = statusChips(f);
}

function statusChips(f) {
  let html = '';
  for (const key of Object.keys(f.statuses)) {
    const s = f.statuses[key];
    const d = STATUS[key];
    if (!d) continue;
    let n = '';
    if ((key === 'fog' || key === 'weak') && s.turns) n = s.turns;
    else if (s.stacks) n = s.stacks;
    else if (key === 'shield' && s.amount) n = s.amount;
    html += `<span class="chip" style="--cc:${d.color}" title="${d.name}：${d.desc}"><b>${d.icon}</b>${
      n !== '' ? `<i>${n}</i>` : ''
    }</span>`;
  }
  return html;
}

function renderAll() {
  if (!G.player || !G.hud.player || !G.hud.enemy) return;
  updateHud(G.hud.player, G.player);
  updateHud(G.hud.enemy, G.enemy);
  renderDomainBanner();
  updateFighterState();
  updateSkillBar();
}

function renderDomainBanner() {
  const banner = $('#domainBanner');
  const parts = [];
  [G.player, G.enemy].forEach((f) => {
    if (!f.domain) return;
    const d = f.domain;
    let extra = '';
    if (d.key === 'caolu') {
      const kes = d.kes || 0;
      extra = `<span class="dc-kes">叩门 ${[0, 1, 2]
        .map((i) => `<i class="${i < kes ? 'on' : ''}"></i>`)
        .join('')}</span>`;
    } else if (d.key === 'changban') {
      extra = `<span class="dc-kes">护主 ${[0, 1, 2]
        .map((i) => `<i class="${i < d.charges ? 'on' : ''}"></i>`)
        .join('')}</span>`;
    } else if (d.key === 'shuiyan') {
      extra = `<span class="dc-kes">水缚 ${other(f).statuses.bind?.stacks || 0}/3</span>`;
    } else if (d.key === 'chibi') {
      extra = `<span class="dc-kes">灼烧 ${other(f).statuses.burn?.stacks || 0} 层</span>`;
    } else if (d.key === 'yuanmen') {
      extra = `<span class="dc-kes">${d.cancelReady ? '可叫停' : '已用'}</span>`;
    }
    parts.push(`<div class="domain-chip" style="--dc:${d.def.color}">
      <span class="dc-side">${f.side === 'player' ? '我方' : '敌方'}</span>
      <span class="dc-name">${d.def.short}</span>
      ${extra}
      <span class="dc-turn">${d.remaining} 回合</span>
    </div>`);
  });
  banner.innerHTML = parts.join('');

  const active = [G.player, G.enemy].find((f) => f.domain);
  $('#battleScreen').dataset.domain = active ? active.domain.key : '';
}

function updateFighterState() {
  [
    ['player', G.player],
    ['enemy', G.enemy],
  ].forEach(([side, f]) => {
    const el = $(`#${side}Fighter`);
    el.classList.toggle('has-domain', !!f.domain);
    el.classList.toggle('is-low', f.hp < f.maxHp * 0.3);
    el.classList.toggle('is-stance', !!f.evadeStance);
    el.classList.toggle('is-dead', f.hp <= 0);
  });
}

/* ---------------- 技能栏 ---------------- */
function buildSkillBar() {
  const f = G.player;
  const bar = $('#skillBar');
  bar.innerHTML = f.hero.skills
    .map((s, i) => {
      const color = TYPE_COLOR[s.type] || f.hero.color;
      const sub =
        s.type === 'domain'
          ? '领域 · 灵力 100'
          : `${TYPE_NAME[s.type]} · 灵力 +${s.gain || 0}`;
      return `<button class="skill type-${s.type}" data-skill="${s.id}" style="--sc:${color}">
        <span class="skill-glyph">${s.glyph}</span>
        <span class="skill-main"><b>${s.name}</b><small>${sub}</small></span>
        <span class="skill-num">${i + 1}</span>
      </button>`;
    })
    .join('');
}

function updateSkillBar() {
  if (!G.player) return;
  $$('#skillBar .skill').forEach((btn) => {
    const s = G.player.hero.skills.find((x) => x.id === btn.dataset.skill);
    if (!s) return;
    const off = G.busy || G.over || (s.type === 'domain' && G.player.spirit < 100);
    btn.classList.toggle('is-off', off);
    btn.classList.toggle('is-ready', !off && s.type === 'domain' && G.player.spirit >= 100);
  });
}

function showSkillInfo(skill) {
  const extra =
    skill.type === 'domain' && G.player && other(G.player).domain
      ? `<span class="si-warn">对方领域在场：展开将触发领域对撞（强度 ${DOMAINS[skill.domainKey].strength} vs ${
          other(G.player).domain.def.strength
        }，随机浮动 0-15）</span>`
      : '';
  $('#skillInfo').innerHTML = `<b>${skill.name}</b><span class="si-type">${
    TYPE_NAME[skill.type]
  }${skill.type === 'domain' ? ' · 灵力 100' : ''}</span><p>${skill.desc}</p>${extra}`;
}

function resetSkillInfo() {
  $('#skillInfo').innerHTML = `<b>选择技能</b><p class="si-default">点击下方技能释放。灵力攒满 100 后，可展开领域改写战场。</p>`;
}

/* ---------------- 回合流程 ---------------- */
async function runTurn(skill) {
  if (G.busy || G.over) return;
  clearTimeout(G.autoTimer);
  G.busy = true;
  renderAll();

  await performSkill(G.player, skill);

  if (!G.over) {
    await wait(700);
    await performSkill(G.enemy, chooseSkill(G.enemy));
  }

  if (!G.over) {
    await endRound();
  }

  G.busy = false;
  renderAll();
  if (G.auto && !G.over) scheduleAuto();
}

function scheduleAuto() {
  clearTimeout(G.autoTimer);
  G.autoTimer = setTimeout(() => {
    if (!G.auto || G.busy || G.over) return;
    runTurn(chooseSkill(G.player));
  }, 900);
}

function collectMods(actor) {
  const st = actor.statuses;
  return {
    valor: st.valor?.stacks || 0,
    gall: st.gall?.stacks || 0,
    peer: st.peer?.stacks || 0,
    insight: !!st.insight,
    weak: !!st.weak,
    bind: st.bind?.stacks || 0,
  };
}

function outgoingMultiplier(actor, mods) {
  let m = 1;
  m += 0.2 * mods.valor;
  m += 0.12 * mods.gall;
  m += 0.12 * mods.peer;
  if (mods.insight) m += 0.4;
  if (mods.weak) m *= 0.55;
  if (mods.bind >= 3) m *= 0.4;
  if (actor.domain?.key === 'shuiyan') m += 0.25;
  if (actor.domain?.key === 'chibi' && other(actor).statuses.burn) m += 0.15;
  return m;
}

function incomingMultiplier(target) {
  let m = 1;
  if (target.domain?.key === 'caolu' && (target.domain.kes || 0) < 2) m *= 0.25;
  return m;
}

function hitChance(actor, target, base, pierce = 0) {
  if (actor.statuses.insight) return 1;
  let acc = base;
  if (actor.statuses.fog) acc -= 0.35;
  if (target.evadeStance) acc -= 0.55 * (1 - pierce);
  return clamp(acc, 0.05, 1);
}

function addStatus(f, key, data = {}) {
  const cur = f.statuses[key];
  if (!cur) {
    f.statuses[key] = {
      stacks: data.stacks || 0,
      turns: data.turns || 0,
      amount: data.amount || 0,
      charges: data.charges || 0,
    };
  } else {
    if (data.stacks) cur.stacks = Math.min(5, (cur.stacks || 0) + data.stacks);
    if (data.turns) cur.turns = Math.max(cur.turns || 0, data.turns);
    if (data.amount) cur.amount = (cur.amount || 0) + data.amount;
    if (data.charges) cur.charges = (cur.charges || 0) + data.charges;
  }
  renderAll();
}

/* ---------------- 技能结算 ---------------- */
async function performSkill(actor, skill) {
  const foe = other(actor);

  if (skill.type === 'domain') {
    await openDomain(actor, skill);
    return;
  }

  actor._mods = collectMods(actor);
  actor._pendingSelf = [];

  if (skill.gain) {
    actor.spirit = Math.min(100, actor.spirit + skill.gain);
    floatText(actor.side, `+${skill.gain} 灵力`, 'spirit');
    Sfx.spirit();
  }

  log(`<b class="who ${actor.side}">${actor.hero.name}</b> 施展 <b class="skill-name">${skill.name}</b>`);
  renderAll();
  await wait(260);

  let success = true;
  let attacked = false;

  for (const eff of skill.effects) {
    if (eff.kind === 'attack') attacked = true;
    const ok = await resolveEffect(actor, foe, eff, skill);
    if (ok === false) success = false;
    renderAll();
    if (G.over) return;
  }

  if (attacked) {
    delete actor.statuses.valor;
    delete actor.statuses.insight;
    if ((actor.statuses.bind?.stacks || 0) >= 3) {
      delete actor.statuses.bind;
      log('「水缚」绞紧，技能威力被大幅削弱。', 'dim');
    }
  }

  (actor._pendingSelf || []).forEach((s) => addStatus(actor, s.status, s));
  actor._pendingSelf = [];

  await afterActionHooks(actor, foe, skill, success);
  renderAll();
  checkDeath(foe);
}

async function resolveEffect(actor, foe, eff, skill) {
  switch (eff.kind) {
    case 'attack': {
      const chance = hitChance(actor, foe, eff.acc ?? 0.95, eff.pierce || 0);
      Sfx.slash();
      Effects.hit(actor.side, actor.hero.element, false);

      if (Math.random() > chance) {
        await wait(260);
        floatText(foe.side, '闪避', 'miss');
        Sfx.miss();
        log(`这一击被 ${foe.hero.name} 闪开。`, 'dim');
        if (foe.evadeStance) log('阵眼移形 · 身形难测。', 'dim');
        return false;
      }

      if (foe.domain?.key === 'changban' && foe.domain.charges > 0) {
        foe.domain.charges -= 1;
        await wait(220);
        floatText(foe.side, '七进护主', 'block');
        Effects.block(foe.side);
        Sfx.block();
        log(`长坂之域挡下了这一击（剩余 ${foe.domain.charges} 次）。`, 'dim');
        renderAll();
        return true;
      }

      let dmg = eff.power * rnd(0.92, 1.12) * outgoingMultiplier(actor, actor._mods) * incomingMultiplier(foe);
      const crit = Math.random() < 0.16;
      if (crit) dmg *= 1.65;
      dmg = Math.max(1, Math.round(dmg));

      const shield = foe.statuses.shield;
      if (shield && shield.amount > 0) {
        const absorbed = Math.min(shield.amount, dmg);
        shield.amount -= absorbed;
        dmg -= absorbed;
        if (shield.amount <= 0) delete foe.statuses.shield;
        if (absorbed > 0) log(`护盾吸收了 ${absorbed} 点伤害。`, 'dim');
      }

      await wait(150);
      foe.hp = Math.max(0, foe.hp - dmg);
      actor.stats.dealt += dmg;
      foe.stats.taken += dmg;

      floatText(foe.side, `${dmg}`, crit ? 'crit' : 'dmg');
      Effects.hit(foe.side, actor.hero.element, true);
      hitFlash(foe);
      shake(crit ? 0.75 : 0.45);
      Sfx.hit(crit);
      log(`对 <b>${foe.hero.name}</b> 造成 <b class="dmg">${dmg}</b> 点伤害${crit ? '（暴击）' : ''}。`);

      if (eff.onHit) applyCombatStatus(foe, eff.onHit, actor);
      if (eff.onSelf) actor._pendingSelf.push(eff.onSelf);

      renderAll();
      await wait(260);
      checkDeath(foe);
      return true;
    }

    case 'heal': {
      const before = actor.hp;
      actor.hp = Math.min(actor.maxHp, actor.hp + eff.amount);
      const healed = Math.round(actor.hp - before);
      Sfx.heal();
      Effects.heal(actor.side);
      floatText(actor.side, `+${healed}`, 'heal');
      log(`${actor.hero.name} 回复了 ${healed} 点生命。`, 'dim');
      renderAll();
      await wait(240);
      return true;
    }

    case 'cleanse': {
      const order = ['fog', 'weak', 'burn', 'bind'];
      let removed = 0;
      for (const k of order) {
        if (removed >= (eff.count || 1)) break;
        if (actor.statuses[k]) {
          delete actor.statuses[k];
          removed += 1;
        }
      }
      if (removed) log(`${actor.hero.name} 清除了 ${removed} 个负面状态。`, 'dim');
      renderAll();
      return true;
    }

    case 'self': {
      addStatus(actor, eff.status, { charges: eff.charges || 1, turns: eff.turns || 1 });
      Sfx.buff();
      if (eff.status === 'insight') log(`${actor.hero.name} 获得「洞察」。`, 'dim');
      return true;
    }

    case 'enemyStatus': {
      addStatus(foe, eff.status, { turns: eff.turns || 1 });
      log(`${foe.hero.name} 被施加「${STATUS[eff.status]?.name || eff.status}」。`, 'dim');
      Effects.hit(foe.side, actor.hero.element, false);
      return true;
    }

    case 'shield': {
      addStatus(actor, 'shield', { amount: eff.amount });
      floatText(actor.side, '护盾', 'block');
      Effects.block(actor.side);
      Sfx.block();
      log(`${actor.hero.name} 获得 ${eff.amount} 点护盾。`, 'dim');
      return true;
    }

    case 'stance': {
      actor.evadeStance = true;
      floatText(actor.side, '移形', 'buff');
      Sfx.buff();
      log('阵眼移形 · 身形难测。', 'dim');
      return true;
    }

    case 'drainSpirit': {
      foe.spirit = Math.max(0, foe.spirit - eff.amount);
      floatText(foe.side, `-${eff.amount} 灵力`, 'spirit');
      log(`${foe.hero.name} 被削去 ${eff.amount} 点灵力。`, 'dim');
      return true;
    }

    default:
      return true;
  }
}

function applyCombatStatus(f, s, src) {
  addStatus(f, s.status, { stacks: s.stacks || 1, turns: s.turns || 0 });
  if (s.status === 'fog') log(`${f.hero.name} 陷入「迷雾」，命中率下降。`, 'dim');
  else if (s.status === 'burn') log(`${f.hero.name} 被引燃，灼烧 +${s.stacks || 1} 层。`, 'dim');
  else if (s.status === 'weak') log(`${f.hero.name} 兵刃被封。`, 'dim');
}

/* ---------------- 领域 ---------------- */
function makeDomainState(def) {
  return {
    key: def.key,
    def,
    remaining: def.duration,
    kes: 0,
    charges: def.key === 'changban' ? 3 : 0,
    cancelReady: def.key === 'yuanmen',
  };
}

async function openDomain(actor, skill) {
  const foe = other(actor);
  const def = DOMAINS[actor.hero.domain];

  actor.spirit = Math.max(0, actor.spirit - 100);
  actor.stats.domainCount += 1;
  renderAll();

  log(`<b class="who ${actor.side}">${actor.hero.name}</b> 展开领域 <b class="skill-name">「${def.name}」</b>`, 'gold');
  Sfx.domain();
  Effects.domainOpen(actor.side, def.color);

  await domainCinematic(actor, def);
  if (G.over) return;

  // 辕门射戟：叫停一次敌方领域
  if (foe.domain && foe.domain.key === 'yuanmen' && foe.domain.cancelReady) {
    foe.domain.cancelReady = false;
    Sfx.clash();
    Effects.domainFade(actor.side);
    await announce('辕门射戟 · 叫停', `${actor.hero.name}的领域展开被强行打断`);
    actor.spirit = Math.min(100, actor.spirit + 50);
    log('辕门一箭破空，领域展开被强行叫停，返还 50 灵力。', 'gold');
    renderAll();
    return;
  }

  if (foe.domain) {
    await resolveClash(actor, foe, def);
  } else {
    actor.domain = makeDomainState(def);
    Effects.domainSettle(actor.side, def.color);
    shake(0.5);
    log(`领域规则：${def.tip}`, 'dim');
    renderAll();
  }
}

async function resolveClash(actor, foe, def) {
  const foeDef = foe.domain.def;
  const aScore = def.strength + rnd(0, 15);
  const bScore = foeDef.strength + rnd(0, 15);
  const actorWins = aScore >= bScore;
  const winName = actorWins ? actor.hero.name : foe.hero.name;
  const loseName = actorWins ? foe.hero.name : actor.hero.name;

  await clashCinematic(def, foeDef, winName, loseName);
  Sfx.clash();
  shake(1);

  [actor, foe].forEach((f) => {
    f.hp = Math.max(0, f.hp - 90);
    f.stats.taken += 90;
    floatText(f.side, '90', 'clash');
  });

  if (actorWins) {
    foe.domain = null;
    actor.domain = makeDomainState(def);
    log(`领域对撞：「${def.name}」压制「${foeDef.name}」，双方受到 90 点冲击。`, 'gold');
    Effects.domainSettle(actor.side, def.color);
  } else {
    actor.domain = null;
    foe.domain.remaining = Math.max(1, foe.domain.remaining - 1);
    log(`领域对撞：「${foeDef.name}」压制「${def.name}」，${actor.hero.name} 的领域破碎，双方受到 90 点冲击。`, 'gold');
    Effects.domainSettle(foe.side, foeDef.color);
  }

  renderAll();
  const pDead = G.player.hp <= 0;
  const eDead = G.enemy.hp <= 0;
  if (pDead || eDead) {
    endBattle(pDead && eDead ? 'draw' : pDead ? 'lose' : 'win');
  }
}

async function afterActionHooks(actor, foe, skill, success) {
  // 水淹七军：对手施技叠水缚
  if (foe.domain?.key === 'shuiyan') {
    const cur = actor.statuses.bind?.stacks || 0;
    if (cur < 3) {
      addStatus(actor, 'bind', { stacks: 1 });
      if (cur + 1 >= 3) log('「水缚」叠满！下一次技能威力将被大幅削弱。', 'dim');
    }
  }

  // 赤壁焚江：对手施技即引燃
  if (foe.domain?.key === 'chibi') {
    addStatus(actor, 'burn', { stacks: 1 });
    log('赤壁火海引燃了施术者。', 'dim');
  }

  // 草庐之域：叩门计数
  if (foe.domain?.key === 'caolu') {
    const d = foe.domain;
    if (foe.evadeStance) {
      log('阵眼移形未定，此击不计入叩门。', 'dim');
    } else if (!success) {
      if (d.kes) log('叩门中断，草庐重新闭合。', 'dim');
      d.kes = 0;
    } else if (d.kes >= 2) {
      d.kes = 0;
      log('三顾之数圆满，草庐门户洞开！', 'gold');
      floatText(foe.side, '门开', 'gold');
      Sfx.bell();
    } else {
      d.kes += 1;
      log(`叩门 第 ${d.kes} 次。`, 'dim');
    }
  }

  renderAll();
}

/* ---------------- 回合结算 ---------------- */
async function endRound() {
  for (const f of [G.player, G.enemy]) {
    const burn = f.statuses.burn;
    if (burn && burn.stacks > 0) {
      const dmg = 38 * burn.stacks;
      f.hp = Math.max(0, f.hp - dmg);
      f.stats.taken += dmg;
      floatText(f.side, `${dmg}`, 'burn');
      Effects.burn(f.side);
      Sfx.burn();
      log(`灼烧灼伤了 ${f.hero.name}，造成 ${dmg} 点伤害。`, 'dim');
      renderAll();
      await wait(320);
      if (checkDeath(f)) return;
    }
  }

  for (const f of [G.player, G.enemy]) {
    for (const k of ['fog', 'weak']) {
      const s = f.statuses[k];
      if (s && s.turns) {
        s.turns -= 1;
        if (s.turns <= 0) delete f.statuses[k];
      }
    }
    f.evadeStance = false;

    if (f.domain) {
      f.domain.remaining -= 1;
      if (f.domain.remaining <= 0) {
        const expired = f.domain;
        log(`「${expired.def.name}」缓缓消散。`, 'dim');
        Effects.domainFade(f.side);
        f.domain = null;
        if (expired.key === 'shuiyan') {
          delete G.player.statuses.bind;
          delete G.enemy.statuses.bind;
        }
        if (expired.key === 'yuanmen') {
          delete G.player.statuses.weak;
          delete G.enemy.statuses.weak;
        }
      }
    }
  }

  G.round += 1;
  $('#roundBadge').textContent = `第 ${G.round} 回合`;
  renderAll();
  await wait(240);
}

/* ---------------- AI ---------------- */
function chooseSkill(actor) {
  const foe = other(actor);
  const skills = actor.hero.skills;
  const domainSkill = skills.find((s) => s.type === 'domain');

  if (actor.spirit >= 100 && !actor.domain && domainSkill) {
    const clashOk = !foe.domain || DOMAINS[actor.hero.domain].strength >= foe.domain.def.strength - 6;
    if (clashOk) return domainSkill;
  }

  const heal = skills.find((s) => s.tag === 'heal');
  if (heal && actor.hp < actor.maxHp * 0.45) return heal;

  const defend = skills.find((s) => s.type === 'defend');
  if (defend && defend !== heal && actor.hp < actor.maxHp * 0.55 && Math.random() < 0.32) return defend;

  const buff = skills.find((s) => s.type === 'buff');
  if (buff && !actor.statuses.insight && Math.random() < 0.22) return buff;

  const attacks = skills.filter((s) => s.type === 'attack');
  return pick(attacks);
}

/* ---------------- 战斗结束 ---------------- */
function checkDeath(f) {
  if (G.over) return true;
  if (f.hp <= 0) {
    const pDead = G.player.hp <= 0;
    const eDead = G.enemy.hp <= 0;
    endBattle(pDead && eDead ? 'draw' : pDead ? 'lose' : 'win');
    return true;
  }
  return false;
}

function endBattle(result) {
  if (G.over) return;
  G.over = true;
  G.auto = false;
  clearTimeout(G.autoTimer);
  $('#btnAutoToggle').classList.remove('on');
  updateSkillBar();

  if (result === 'draw') Sfx.gong();
  else Sfx[result === 'win' ? 'win' : 'lose']();

  setTimeout(() => {
    const el = document.createElement('div');
    el.className = `end-screen${result === 'lose' ? ' lose' : ''}`;
    el.innerHTML = `
      <div class="end-inner">
        <p class="end-kicker">${
          result === 'win' ? '领 域 压 制' : result === 'draw' ? '同 归 于 尽' : '败 于 领 域'
        }</p>
        <h2 class="end-title">${result === 'win' ? '胜' : result === 'draw' ? '平' : '败'}</h2>
        <p class="end-line">${G.player.hero.name} VS ${G.enemy.hero.name} · ${G.round} 回合</p>
        <div class="end-stats">
          <div><b>${Math.round(G.player.stats.dealt)}</b><span>造成伤害</span></div>
          <div><b>${Math.round(G.player.stats.taken)}</b><span>承受伤害</span></div>
          <div><b>${G.player.stats.domainCount}</b><span>领域展开</span></div>
          <div><b>${G.round}</b><span>战斗回合</span></div>
        </div>
        <div class="end-actions">
          <button class="btn btn-gold" id="endAgain">再 战</button>
          <button class="btn btn-ghost" id="endHome">重选武将</button>
        </div>
      </div>`;
    $('#overlayLayer').appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    $('#endAgain').addEventListener('click', () => {
      Sfx.click();
      startBattle(G.player.hero.id, false);
    });
    $('#endHome').addEventListener('click', () => {
      Sfx.click();
      showStart();
    });
  }, 500);
}

/* ---------------- 演出 ---------------- */
function introSplash(p, e) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'vs-splash';
    el.innerHTML = `<div class="vs-side left">${p.name}</div><div class="vs-mark">对</div><div class="vs-side right">${e.name}</div>`;
    $('#overlayLayer').appendChild(el);
    Sfx.gong();
    setTimeout(() => el.classList.add('show'), 40);
    setTimeout(() => el.classList.add('hide'), 1600);
    setTimeout(() => {
      el.remove();
      resolve();
    }, 2050);
  });
}

function domainCinematic(actor, def) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'cine domain-cine';
    el.style.setProperty('--dc', def.color);
    el.innerHTML = `
      <div class="cine-ink"></div>
      <div class="cine-glow"></div>
      <div class="cine-inner">
        <div class="cine-side">${actor.side === 'player' ? '我方' : '敌方'} · ${actor.hero.name}</div>
        <h2 class="cine-title">${def.name}</h2>
        <p class="cine-quote">「${def.quote}」</p>
        <p class="cine-rule">${def.rule}</p>
      </div>`;
    $('#overlayLayer').appendChild(el);
    setTimeout(() => el.classList.add('in'), 30);
    setTimeout(() => el.classList.add('out'), 2400);
    setTimeout(() => {
      el.remove();
      resolve();
    }, 2900);
  });
}

function clashCinematic(defA, defB, winName, loseName) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'cine clash-cine';
    el.innerHTML = `
      <div class="clash-half left" style="--dc:${defA.color}"><span>${defA.short}</span></div>
      <div class="clash-half right" style="--dc:${defB.color}"><span>${defB.short}</span></div>
      <div class="clash-flash"></div>
      <div class="clash-result"><small>领 域 对 撞</small><b>${winName} 压制 ${loseName}</b></div>`;
    $('#overlayLayer').appendChild(el);
    Effects.clash();
    setTimeout(() => el.classList.add('in'), 20);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => {
      el.remove();
      resolve();
    }, 3100);
  });
}

function announce(title, sub) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'announce';
    el.innerHTML = `<h3>${title}</h3><p>${sub}</p>`;
    $('#overlayLayer').appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => el.classList.remove('in'), 1250);
    setTimeout(() => {
      el.remove();
      resolve();
    }, 1600);
  });
}

/* ---------------- 小工具 ---------------- */
function log(html, cls = '') {
  const list = $('#logList');
  if (!list) return;
  const line = document.createElement('div');
  line.className = `log-line ${cls}`;
  line.innerHTML = html;
  list.appendChild(line);
  while (list.children.length > 6) list.firstChild.remove();
}

function floatText(side, text, cls = '') {
  const host = document.querySelector(side === 'player' ? '.fighter-player' : '.fighter-enemy');
  if (!host) return;
  const r = host.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = `float-text ${cls}`;
  node.textContent = text;
  node.style.left = `${r.left + r.width / 2 + rnd(-26, 26)}px`;
  node.style.top = `${r.top + r.height * 0.4}px`;
  $('#floatLayer').appendChild(node);
  setTimeout(() => node.remove(), 1250);
}

function hitFlash(f) {
  const el = f.side === 'player' ? $('#playerFighter') : $('#enemyFighter');
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  setTimeout(() => el.classList.remove('hit'), 430);
}

function shake(power = 0.5) {
  const el = $('#battleScreen');
  el.style.setProperty('--shake', power);
  el.classList.remove('shaking');
  void el.offsetWidth;
  el.classList.add('shaking');
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toastLayer').appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 320);
  }, 1300);
}

init();
