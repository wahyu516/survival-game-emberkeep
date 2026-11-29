// The wolves of Veyra: they come out at night, circle the firelight,
// and hunt the keeper. A spear and a lit campfire are the answers.
const Wolves = {
  list: [],
  spawnTimer: 0,
  spawnCount: 0,

  reset() {
    this.list = [];
    this.spawnTimer = 0;
    this.spawnCount = 0;
  },

  countForDay(day) {
    return Math.min(CONFIG.wolvesMax, CONFIG.wolvesBase + (day - 1) * CONFIG.wolvesPerDay);
  },

  spawnOne(x, y) {
    const w = {
      x, y,
      hp: CONFIG.wolfHealth,
      dead: false,
      biteCooldown: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 0,
      growlTimer: 2 + Math.random() * 4,
      speed: CONFIG.wolfSpeed * (0.9 + Math.random() * 0.25),
      variant: Math.random() < 0.25 ? 'shadow' : 'grey',
    };
    this.list.push(w);
    return w;
  },

  spawnAtEdge() {
    const side = Math.floor(Math.random() * 4);
    const m = 60;
    let x;
    let y;
    if (side === 0) { x = Math.random() * CONFIG.worldW; y = m; }
    else if (side === 1) { x = Math.random() * CONFIG.worldW; y = CONFIG.worldH - m; }
    else if (side === 2) { x = m; y = Math.random() * CONFIG.worldH; }
    else { x = CONFIG.worldW - m; y = Math.random() * CONFIG.worldH; }
    return this.spawnOne(x, y);
  },

  update(dt) {
    const night = World.phase === 'night';
    const want = night ? this.countForDay(World.day) : 0;
    const alive = this.list.filter((w) => !w.dead).length;
    if (night && alive < want) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 2.2;
        this.spawnAtEdge();
        if (Math.random() < 0.4) AudioFX.howl();
      }
    }
    for (const w of this.list) {
      if (w.dead) continue;
      w.biteCooldown = Math.max(0, w.biteCooldown - dt);
      w.growlTimer -= dt;
      if (w.growlTimer <= 0) {
        w.growlTimer = 6 + Math.random() * 8;
        if (dist(w.x, w.y, Player.x, Player.y) < 500) AudioFX.howl();
      }
      const d = dist(w.x, w.y, Player.x, Player.y);
      // The firelight is a wall: a wolf paces at its edge instead of entering.
      const fire = World.nearestFire(w.x, w.y);
      const fireBlocks = fire && fire.d < CONFIG.fireLightRadius + 10;
      let tx;
      let ty;
      if (Player.alive && d < 900 && !fireBlocks) {
        tx = Player.x;
        ty = Player.y;
      } else if (fireBlocks) {
        // Circle the fire, looking for a way in.
        const a = Math.atan2(w.y - fire.fire.y, w.x - fire.fire.x) + dt * 0.5;
        tx = fire.fire.x + Math.cos(a) * (CONFIG.fireLightRadius + 24);
        ty = fire.fire.y + Math.sin(a) * (CONFIG.fireLightRadius + 24);
      } else {
        w.wanderTimer -= dt;
        if (w.wanderTimer <= 0) {
          w.wanderTimer = 1.5 + Math.random() * 2;
          w.wanderAngle = Math.random() * Math.PI * 2;
        }
        tx = w.x + Math.cos(w.wanderAngle) * 120;
        ty = w.y + Math.sin(w.wanderAngle) * 120;
      }
      const dx = tx - w.x;
      const dy = ty - w.y;
      const len = Math.hypot(dx, dy) || 1;
      const speed = Player.alive && d < 900 ? w.speed : w.speed * 0.45;
      w.x += (dx / len) * speed * dt;
      w.y += (dy / len) * speed * dt;
      w.x = clamp(w.x, 30, CONFIG.worldW - 30);
      w.y = clamp(w.y, 30, CONFIG.worldH - 30);
      if (Player.alive && d < CONFIG.wolfAttackRange && w.biteCooldown <= 0) {
        w.biteCooldown = CONFIG.wolfBiteCooldownSec;
        Player.hurt(CONFIG.wolfBiteDamage);
      }
    }
    // The dead are cleared once the player moves on.
    this.list = this.list.filter((w) => !w.dead || dist(w.x, w.y, Player.x, Player.y) > 700);
  },
};
