/* ============================================================
   三国 · 领域 — 角色 / 技能 / 领域数据
   ============================================================ */

const IMG = (prompt, size) =>
  `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=${size}`;

const INK_STYLE =
  'traditional chinese ink wash painting, cinematic dramatic rim lighting, highly detailed, dark atmospheric background, oriental art style';

const BG_PROMPT =
  'ancient chinese battlefield at dusk, ink wash painting, distant misty mountains, huge red sun, drifting fog, broken banners, empty center, wide cinematic landscape, dark tones';

const BATTLE_BG = IMG(BG_PROMPT, 'landscape_16_9');

/* ---------------- 领域 ---------------- */
const DOMAINS = {
  caolu: {
    key: 'caolu',
    name: '三顾・草庐之域',
    short: '草庐之域',
    duration: 3,
    strength: 96,
    color: '#7fd4c0',
    quote: '三顾频烦天下计，两朝开济老臣心',
    rule: '对手必须连续三次成功施展技能，才能造成有效伤害；技能落空或被闪避，叩门计数立即归零。',
    tip: '叩门未满时，受到的伤害 -75%',
  },
  shuiyan: {
    key: 'shuiyan',
    name: '水淹七军之域',
    short: '水淹七军',
    duration: 3,
    strength: 93,
    color: '#5aa4e6',
    quote: '水淹七军，威震华夏',
    rule: '对手每施展一次技能便叠加一层「水缚」，叠至 3 层时，其下一次技能伤害 -60%；关羽的攻击附带溃水增伤。',
    tip: '关羽攻击 +25%，对手受水缚削弱',
  },
  changban: {
    key: 'changban',
    name: '长坂七进之域',
    short: '长坂七进',
    duration: 3,
    strength: 90,
    color: '#c3d0dd',
    quote: '一身都是胆，七进又七出',
    rule: '领域展开后，前三次受到的伤害全部被挡下，三次之后恢复正常扣血。',
    tip: '前三次受击完全免疫',
  },
  chibi: {
    key: 'chibi',
    name: '赤壁焚江之域',
    short: '赤壁焚江',
    duration: 3,
    strength: 94,
    color: '#e8763f',
    quote: '谈笑间，樯橹灰飞烟灭',
    rule: '对手每次施展技能都会被引燃，回合结束时受到持续灼烧伤害，灼烧可叠加。',
    tip: '对手施技即引燃，持续灼烧',
  },
  yuanmen: {
    key: 'yuanmen',
    name: '辕门射戟之域',
    short: '辕门射戟',
    duration: 3,
    strength: 99,
    color: '#e6bd62',
    quote: '辕门射戟，一箭定纷争',
    rule: '领域存在期间，可强制叫停一次敌方领域展开；被叫停的领域直接破碎。',
    tip: '可叫停一次敌方领域',
  },
};

/* ---------------- 武将 ---------------- */
const HERO_LIST = [
  {
    id: 'zhuge',
    name: '诸葛亮',
    title: '卧龙',
    element: 'wind',
    color: '#74c9ba',
    hp: 950,
    domain: 'caolu',
    art: IMG(
      `Zhuge Liang from Romance of the Three Kingdoms, elegant white and silver hanfu robe, holding a white feather fan, calm confident expression, standing full body, misty bamboo forest, ${INK_STYLE}`,
      'portrait_16_9'
    ),
    portrait: IMG(
      `Zhuge Liang portrait, white hanfu robe, white feather fan, calm wise expression, ${INK_STYLE}`,
      'square_hd'
    ),
    skills: [
      {
        id: 'fog',
        name: '羽扇拂雾',
        glyph: '扇',
        type: 'attack',
        element: 'wind',
        gain: 25,
        desc: '挥扇卷起漫天迷雾：造成 170 点伤害，命中后使对手陷入「迷雾」，命中率 -35%，持续 2 回合。迷雾中的攻击落空，会中断草庐的叩门计数。',
        effects: [{ kind: 'attack', power: 170, acc: 0.96, onHit: { status: 'fog', turns: 2 } }],
      },
      {
        id: 'shadow',
        name: '阵眼移形',
        glyph: '阵',
        type: 'defend',
        element: 'wind',
        gain: 30,
        desc: '借阵眼挪移身形：本回合 55% 概率闪避攻击，回复 50 点生命，清除 1 个负面状态。身处草庐之域时，即使被击中也不计入对手叩门。',
        effects: [{ kind: 'heal', amount: 50 }, { kind: 'cleanse', count: 1 }, { kind: 'stance' }],
      },
      {
        id: 'stars',
        name: '星象窥机',
        glyph: '星',
        type: 'buff',
        element: 'wind',
        gain: 20,
        desc: '夜观星象，推演战机：清除自身 1 个负面状态，获得「洞察」——下一次攻击必定命中，且伤害 +40%。',
        effects: [{ kind: 'cleanse', count: 1 }, { kind: 'self', status: 'insight', charges: 1 }],
      },
      {
        id: 'domain',
        name: '三顾・草庐之域',
        glyph: '庐',
        type: 'domain',
        element: 'wind',
        domainKey: 'caolu',
        desc: '展开草庐之域，改写战场规则：对手必须连续三次成功施展技能，才能造成有效伤害；技能落空或被闪避，叩门计数立即归零。',
        effects: [],
      },
    ],
  },
  {
    id: 'guan',
    name: '关羽',
    title: '武圣',
    element: 'water',
    color: '#5aa4e6',
    hp: 1050,
    domain: 'shuiyan',
    art: IMG(
      `Guan Yu from Romance of the Three Kingdoms, long black beard, green robe with golden armor, holding a green dragon crescent guandao, imposing stance, full body, storm flood water, ${INK_STYLE}`,
      'portrait_16_9'
    ),
    portrait: IMG(
      `Guan Yu portrait, long black beard, green robe, golden armor, fierce expression, ${INK_STYLE}`,
      'square_hd'
    ),
    skills: [
      {
        id: 'slash',
        name: '青龙劈斩',
        glyph: '斩',
        type: 'attack',
        element: 'water',
        gain: 25,
        desc: '青龙偃月刀当头劈落：造成 185 点伤害，命中后获得 1 层「武勇」，使下一次攻击伤害 +20%（最多 3 层）。',
        effects: [{ kind: 'attack', power: 185, acc: 0.95, onSelf: { status: 'valor', stacks: 1 } }],
      },
      {
        id: 'charge',
        name: '千里奔袭',
        glyph: '袭',
        type: 'attack',
        element: 'water',
        gain: 30,
        desc: '纵马突进，无视半数闪避：造成 150 点伤害，命中率极高。',
        effects: [{ kind: 'attack', power: 150, acc: 0.98, pierce: 0.5 }],
      },
      {
        id: 'bones',
        name: '刮骨明志',
        glyph: '志',
        type: 'defend',
        element: 'water',
        gain: 20,
        tag: 'heal',
        desc: '刮骨疗毒，神色自若：回复 130 点生命，清除全部负面状态，并保留「武勇」层数。',
        effects: [{ kind: 'heal', amount: 130 }, { kind: 'cleanse', count: 9 }],
      },
      {
        id: 'domain',
        name: '水淹七军之域',
        glyph: '淹',
        type: 'domain',
        element: 'water',
        domainKey: 'shuiyan',
        desc: '展开水淹七军之域：对手每施展一次技能便叠加一层「水缚」，叠至 3 层时下一次技能伤害 -60%；关羽的所有攻击附带溃水增伤。',
        effects: [],
      },
    ],
  },
  {
    id: 'zhao',
    name: '赵云',
    title: '常山赵子龙',
    element: 'silver',
    color: '#cfd9e4',
    hp: 1000,
    domain: 'changban',
    art: IMG(
      `Zhao Yun from Romance of the Three Kingdoms, young general in silver armor and white cape, holding a silver spear, full body, battlefield smoke and broken banners, ${INK_STYLE}`,
      'portrait_16_9'
    ),
    portrait: IMG(
      `Zhao Yun portrait, silver armor, white cape, silver spear, determined young general, ${INK_STYLE}`,
      'square_hd'
    ),
    skills: [
      {
        id: 'thrust',
        name: '银枪突刺',
        glyph: '枪',
        type: 'attack',
        element: 'silver',
        gain: 25,
        desc: '银枪如龙，直取要害：造成 175 点伤害，命中后获得 1 层「胆气」，每层使造成的伤害 +12%（不消耗）。',
        effects: [{ kind: 'attack', power: 175, acc: 0.96, onSelf: { status: 'gall', stacks: 1 } }],
      },
      {
        id: 'guard',
        name: '孤胆护主',
        glyph: '护',
        type: 'defend',
        element: 'silver',
        gain: 25,
        desc: '横枪护住身前：获得 140 点护盾，回复 50 点生命，清除 1 个负面状态。',
        effects: [{ kind: 'shield', amount: 140 }, { kind: 'heal', amount: 50 }, { kind: 'cleanse', count: 1 }],
      },
      {
        id: 'break',
        name: '破阵突围',
        glyph: '突',
        type: 'attack',
        element: 'silver',
        gain: 30,
        desc: '单骑破阵，无可阻挡：造成 140 点伤害，必定命中且无视闪避，命中后获得 1 层「胆气」。',
        effects: [{ kind: 'attack', power: 140, acc: 1, pierce: 1, onSelf: { status: 'gall', stacks: 1 } }],
      },
      {
        id: 'domain',
        name: '长坂七进之域',
        glyph: '坂',
        type: 'domain',
        element: 'silver',
        domainKey: 'changban',
        desc: '展开长坂七进之域：领域内前三次受到的伤害全部被挡下，三次之后才恢复正常扣血。',
        effects: [],
      },
    ],
  },
  {
    id: 'zhou',
    name: '周瑜',
    title: '美周郎',
    element: 'fire',
    color: '#e8763f',
    hp: 900,
    domain: 'chibi',
    art: IMG(
      `Zhou Yu from Romance of the Three Kingdoms, handsome young commander in crimson and gold robe, holding a sword, full body, burning river and warships, ember sparks, ${INK_STYLE}`,
      'portrait_16_9'
    ),
    portrait: IMG(
      `Zhou Yu portrait, crimson and gold robe, handsome young commander, burning ships behind, ${INK_STYLE}`,
      'square_hd'
    ),
    skills: [
      {
        id: 'firearrow',
        name: '流火箭',
        glyph: '焰',
        type: 'attack',
        element: 'fire',
        gain: 25,
        desc: '连珠火箭破空：造成 165 点伤害，命中后施加 1 层「灼烧」，回合结束时持续灼烧对手。',
        effects: [{ kind: 'attack', power: 165, acc: 0.95, onHit: { status: 'burn', stacks: 1 } }],
      },
      {
        id: 'wind',
        name: '风势借调',
        glyph: '风',
        type: 'buff',
        element: 'fire',
        gain: 25,
        desc: '借东南风势，火势大盛：清除自身 1 个负面状态，获得「洞察」——下一次攻击必定命中，且伤害 +40%。',
        effects: [{ kind: 'cleanse', count: 1 }, { kind: 'self', status: 'insight', charges: 1 }],
      },
      {
        id: 'burnfleet',
        name: '焚船计',
        glyph: '焚',
        type: 'attack',
        element: 'fire',
        gain: 25,
        desc: '火船冲阵：造成 110 点伤害并施加 2 层「灼烧」，同时削减敌方 15 点灵力。',
        effects: [
          { kind: 'attack', power: 110, acc: 0.96, onHit: { status: 'burn', stacks: 2 } },
          { kind: 'drainSpirit', amount: 15 },
        ],
      },
      {
        id: 'domain',
        name: '赤壁焚江之域',
        glyph: '壁',
        type: 'domain',
        element: 'fire',
        domainKey: 'chibi',
        desc: '展开赤壁焚江之域：对手每次施展技能都会被引燃，回合结束时受到持续灼烧伤害，灼烧可叠加。',
        effects: [],
      },
    ],
  },
  {
    id: 'lvbu',
    name: '吕布',
    title: '飞将',
    element: 'gold',
    color: '#e6bd62',
    hp: 1100,
    domain: 'yuanmen',
    art: IMG(
      `Lu Bu from Romance of the Three Kingdoms, fearsome warrior in black and gold armor with red plume, holding a sky-piercing halberd, full body, arrows and dust, ${INK_STYLE}`,
      'portrait_16_9'
    ),
    portrait: IMG(
      `Lu Bu portrait, black and gold armor, red plume, sky-piercing halberd, fearsome warrior, ${INK_STYLE}`,
      'square_hd'
    ),
    skills: [
      {
        id: 'halberd',
        name: '方天横扫',
        glyph: '戟',
        type: 'attack',
        element: 'gold',
        gain: 25,
        desc: '方天画戟横扫千军：造成 200 点伤害，并削减敌方 15 点灵力。',
        effects: [{ kind: 'attack', power: 200, acc: 0.9 }, { kind: 'drainSpirit', amount: 15 }],
      },
      {
        id: 'redhare',
        name: '赤兔奔袭',
        glyph: '骑',
        type: 'attack',
        element: 'gold',
        gain: 25,
        desc: '赤兔踏阵，迅疾如风：造成 150 点伤害，无视半数闪避，命中后获得 1 层「无双」，每层伤害 +12%（不消耗）。',
        effects: [{ kind: 'attack', power: 150, acc: 0.98, pierce: 0.5, onSelf: { status: 'peer', stacks: 1 } }],
      },
      {
        id: 'seal',
        name: '定戟之箭',
        glyph: '箭',
        type: 'buff',
        element: 'gold',
        gain: 25,
        desc: '一箭钉住敌将兵刃：使敌方陷入「封戟」，造成的技能伤害 -45%，持续 2 回合；自身清除 1 个负面状态。',
        effects: [{ kind: 'cleanse', count: 1 }, { kind: 'enemyStatus', status: 'weak', turns: 2 }],
      },
      {
        id: 'domain',
        name: '辕门射戟之域',
        glyph: '辕',
        type: 'domain',
        element: 'gold',
        domainKey: 'yuanmen',
        desc: '展开辕门射戟之域：领域存在期间，可强制叫停一次敌方领域展开，被叫停的领域直接破碎。',
        effects: [],
      },
    ],
  },
];

const HEROES = {};
HERO_LIST.forEach((h) => (HEROES[h.id] = h));
