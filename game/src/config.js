// Starlog: every number the game runs on. Planets are fictional, but their data cards
// use real astronomy units and plausible values (diameter, orbital period, mean
// temperature, atmosphere, dominant mineral), so a scanned card reads like a survey.
export const WORLD = {
  width: 3600,
  height: 3600,
  starX: 1800,
  starY: 1800,
};

export const SHIP = {
  radius: 11,
  thrust: 260,
  turnRate: 3.4,
  drag: 0.35,
  maxSpeed: 320,
  fuelBurnPerSecond: 4.5,
  scanCost: 2,
  mineSeconds: 5,
  mineFuel: 4,
  scanRange: 190,
  dockRange: 110,
  startFuel: 120,
  startHull: 100,
  startCredits: 30,
};

export const ECONOMY = {
  refuelCreditsPerFuel: 0.5,
  prices: { 'helium-3': 14, 'water-ice': 9, iron: 6, xenocrystal: 40 },
  upgrades: {
    tank: { name: '副油箱', cost: 40, desc: '燃料上限 +50' },
    scanner: { name: '长程扫描仪', cost: 30, desc: '扫描距离 +90' },
    plating: { name: '加固船体', cost: 35, desc: '船体上限 +40，修满' },
  },
};

export const MINERALS = {
  'helium-3': { label: '氦-3', color: '#E8B84B' },
  'water-ice': { label: '水冰', color: '#7FB8C9' },
  iron: { label: '铁镍矿', color: '#C9A227' },
  xenocrystal: { label: '异晶', color: '#4FB3A9' },
};

// Eight worlds of the Changgeng Reach. orbitRadius is in world units from the star;
// radius is the drawn size. surveyNote is what the captain writes on first scan.
export const PLANETS = [
  {
    id: 'fushi', name: '燧石', latin: 'FUSHI', type: '岩质行星', color: '#C98A4B',
    orbitRadius: 336, radius: 26, angle: 0.6,
    diameterKm: 4872, orbitDays: 88, tempC: 167, atmosphere: '稀薄 CO2',
    mineral: 'iron', richness: 3,
    surveyNote: '表面布满撞击坑，铁镍矿露头随处可见，像有人把矿脉直接摊在了地上。',
  },
  {
    id: 'qingming', name: '清明', latin: 'QINGMING', type: '海洋行星', color: '#5E8FB0',
    orbitRadius: 512, radius: 34, angle: 2.1,
    diameterKm: 12742, orbitDays: 365, tempC: 15, atmosphere: '氮氧混合',
    mineral: 'water-ice', richness: 4,
    surveyNote: '整颗星球七成是海。极地冰盖下测到水冰层，厚度足够补满三个船队。',
  },
  {
    id: 'chixiao', name: '赤霄', latin: 'CHIXIAO', type: '熔岩行星', color: '#C65D3B',
    orbitRadius: 680, radius: 24, angle: 3.6,
    diameterKm: 6720, orbitDays: 210, tempC: 412, atmosphere: '硫磺蒸汽',
    mineral: 'iron', richness: 2,
    surveyNote: '熔岩河在夜里发光。船体隔热层只能撑一小会儿，挖矿得快进快出。',
  },
  {
    id: 'hanlu', name: '寒露', latin: 'HANLU', type: '冰封卫星', color: '#B9C9D6',
    orbitRadius: 864, radius: 20, angle: 5.0,
    diameterKm: 3474, orbitDays: 27, tempC: -153, atmosphere: '无',
    mineral: 'water-ice', richness: 3,
    surveyNote: '冰原下有液态水震动的回声。钻头下去三米，水冰纯得像玻璃。',
  },
  {
    id: 'huangdao', name: '黄道', latin: 'HUANGDAO', type: '气态巨行星', color: '#D8B25C',
    orbitRadius: 1064, radius: 58, angle: 1.2,
    diameterKm: 139820, orbitDays: 4333, tempC: -110, atmosphere: '氢氦',
    mineral: 'helium-3', richness: 5,
    surveyNote: '云顶之下氦-3 浓度超标。大红斑似的风暴眼里，读数跳得像心跳。',
  },
  {
    id: 'youlan', name: '幽兰', latin: 'YOULAN', type: '苔原行星', color: '#7A9B7E',
    orbitRadius: 1248, radius: 30, angle: 4.4,
    diameterKm: 9530, orbitDays: 687, tempC: -63, atmosphere: '稀薄氮气',
    mineral: 'helium-3', richness: 2,
    surveyNote: '苔原上长着发光的地衣，孢子在风里像雪。扫描仪说这里没有危险，只有安静。',
  },
  {
    id: 'guihu', name: '归墟', latin: 'GUIXU', type: '环状行星', color: '#B08E7A',
    orbitRadius: 1448, radius: 40, angle: 2.8,
    diameterKm: 120536, orbitDays: 10759, tempC: -178, atmosphere: '氢氦',
    mineral: 'xenocrystal', richness: 4,
    surveyNote: '光环是碎掉的月亮。环缝里卡着异晶，晶体自己会发光，频率像在数数。',
  },
  {
    id: 'changye', name: '长夜', latin: 'CHANGYE', type: '暗行星', color: '#5C6B7A',
    orbitRadius: 1640, radius: 28, angle: 0.2,
    diameterKm: 12104, orbitDays: 9050, tempC: -201, atmosphere: '甲烷雾',
    mineral: 'xenocrystal', richness: 5,
    surveyNote: '它几乎不反光，是靠引力找到的。雾里有东西在发信号，规律得不像自然。',
  },
];

export const ANOMALIES = [
  { id: 'signal', name: '规律信号源', text: '一段重复 7 次的脉冲，间隔精确到毫秒。自然现象不会这么守时。' },
  { id: 'wreck', name: '远古残骸', text: '一截船体，合金成分不在任何数据库里。它比我们早到了一百年。' },
  { id: 'bloom', name: '孢子云', text: '一片发光的孢子云，飘过船舷时像下了一场倒着的雪。' },
];

export const STATION = { name: '灯塔站', latin: 'BEACON', x: 1800, y: 2520 };

export const WIN = { planetsToChart: 8, logEntriesToWin: 12 };
