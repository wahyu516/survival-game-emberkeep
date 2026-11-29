// The island of Veyra: its terrain, its resources, and its day-night cycle.
const World = {
  seed: 1,
  trees: [],
  rocks: [],
  bushes: [],
  flowers: [],
  tufts: [],
  pond: null,
  structures: [], // { kind: 'campfire'|'shelter', x, y }
  timeOfDay: 0.08, // 0..1 across one day; 0 is dawn
  day: 1,
  phase: 'day', // 'day' | 'dusk' | 'night'
  nightAnnounced: false,

  generate(seed) {
    this.seed = seed;
    const rng = mulberry32(seed);
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this.flowers = [];
    this.tufts = [];
    this.structures = [];
    this.timeOfDay = 0.08;
    this.day = 1;
    this.phase = 'day';
    this.nightAnnounced = false;
    const cx = CONFIG.worldW / 2;
    const cy = CONFIG.worldH / 2;
    this.pond = { x: cx + 480, y: cy - 320, rx: 220, ry: 130 };
    const clearOfPond = (x, y, r) => {
      const dx = (x - this.pond.x) / (this.pond.rx + r);
      const dy = (y - this.pond.y) / (this.pond.ry + r);
      return dx * dx + dy * dy > 1;
    };
    const clearOfCenter = (x, y, r) => dist(x, y, cx, cy) > r;
    const place = (list, count, minR, kind) => {
      let tries = 0;
      while (list.length < count && tries < count * 30) {
        tries++;
        const x = range(rng, 80, CONFIG.worldW - 80);
        const y = range(rng, 80, CONFIG.worldH - 80);
        if (!clearOfPond(x, y, 60) || !clearOfCenter(x, y, 170)) continue;
        if (list.some((o) => dist(o.x, o.y, x, y) < minR)) continue;
        const item = { x, y, kind, amount: 0, id: list.length };
        if (kind === 'tree') { item.amount = CONFIG.woodPerTree; item.variant = pick(rng, ['pine', 'oak']); item.size = range(rng, 0.85, 1.25); }
        if (kind === 'rock') { item.amount = CONFIG.stonePerRock; item.size = range(rng, 0.8, 1.3); }
        if (kind === 'bush') { item.amount = CONFIG.berriesPerBush; item.size = range(rng, 0.9, 1.2); }
        list.push(item);
      }
    };
    place(this.trees, CONFIG.treeCount, 90, 'tree');
    place(this.rocks, CONFIG.rockCount, 80, 'rock');
    place(this.bushes, CONFIG.bushCount, 80, 'bush');
    for (let i = 0; i < CONFIG.flowerCount; i++) {
      const x = range(rng, 60, CONFIG.worldW - 60);
      const y = range(rng, 60, CONFIG.worldH - 60);
      if (!clearOfPond(x, y, 20)) continue;
      this.flowers.push({ x, y, color: pick(rng, ['#e86a8a', '#f2c94c', '#9b7ede', '#ffffff']) });
    }
    for (let i = 0; i < CONFIG.grassTuftCount; i++) {
      const x = range(rng, 40, CONFIG.worldW - 40);
      const y = range(rng, 40, CONFIG.worldH - 40);
      if (!clearOfPond(x, y, 10)) continue;
      this.tufts.push({ x, y, sway: rng() * Math.PI * 2 });
    }
  },

  // Advance the clock by dt seconds; returns 'dusk' | 'night' | 'dawn' when a phase turns, else null.
  tick(dt) {
    const before = this.phase;
    this.timeOfDay += dt / CONFIG.dayLength;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.day += 1;
      this.nightAnnounced = false;
      return 'dawn';
    }
    const dayEnd = CONFIG.dayFraction;
    const duskEnd = CONFIG.dayFraction + CONFIG.duskFraction;
    this.phase = this.timeOfDay < dayEnd ? 'day' : this.timeOfDay < duskEnd ? 'dusk' : 'night';
    if (this.phase !== before) return this.phase;
    return null;
  },

  // 0 = full daylight, 1 = full night darkness.
  darkness() {
    const dayEnd = CONFIG.dayFraction;
    const duskEnd = CONFIG.dayFraction + CONFIG.duskFraction;
    if (this.timeOfDay < dayEnd) return 0;
    if (this.timeOfDay < duskEnd) return (this.timeOfDay - dayEnd) / CONFIG.duskFraction;
    return 1;
  },

  nearestResource(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    const consider = (list, kind) => {
      for (const o of list) {
        if (o.amount <= 0) continue;
        const d = dist(x, y, o.x, o.y);
        if (d < bestD) { bestD = d; best = { kind, obj: o, d }; }
      }
    };
    consider(this.trees, 'tree');
    consider(this.rocks, 'rock');
    consider(this.bushes, 'bush');
    return best;
  },

  nearestFire(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const s of this.structures) {
      if (s.kind !== 'campfire') continue;
      const d = dist(x, y, s.x, s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best ? { fire: best, d: bestD } : null;
  },

  hasStructure(kind) {
    return this.structures.some((s) => s.kind === kind);
  },

  addStructure(kind, x, y) {
    const s = { kind, x: clamp(x, 60, CONFIG.worldW - 60), y: clamp(y, 60, CONFIG.worldH - 60) };
    this.structures.push(s);
    return s;
  },
};
