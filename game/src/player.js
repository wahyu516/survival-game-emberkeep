// The keeper of Emberkeep: movement, hunger and health, the pack, and crafting.
const Player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  facing: 1, // -1 left, 1 right
  health: 100,
  hunger: 100,
  wood: 0,
  stone: 0,
  berries: 0,
  meat: 0,
  hasSpear: false,
  spearCooldown: 0,
  gatherTarget: null,
  gatherProgress: 0,
  swing: 0, // spear swing animation timer
  walkPhase: 0,
  moving: false,
  alive: true,

  reset(cx, cy) {
    this.x = cx;
    this.y = cy;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.health = CONFIG.maxHealth;
    this.hunger = CONFIG.maxHunger;
    this.wood = 0;
    this.stone = 0;
    this.berries = 0;
    this.meat = 0;
    this.hasSpear = false;
    this.spearCooldown = 0;
    this.gatherTarget = null;
    this.gatherProgress = 0;
    this.swing = 0;
    this.walkPhase = 0;
    this.moving = false;
    this.alive = true;
  },

  update(dt, input) {
    if (!this.alive) return;
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    const len = Math.hypot(mx, my);
    this.moving = len > 0;
    if (this.moving) {
      mx /= len;
      my /= len;
      this.x += mx * CONFIG.playerSpeed * dt;
      this.y += my * CONFIG.playerSpeed * dt;
      if (mx !== 0) this.facing = mx > 0 ? 1 : -1;
      this.walkPhase += dt * 10;
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }
    this.x = clamp(this.x, 30, CONFIG.worldW - 30);
    this.y = clamp(this.y, 30, CONFIG.worldH - 30);
    this.spearCooldown = Math.max(0, this.spearCooldown - dt);
    this.swing = Math.max(0, this.swing - dt);

    // Hunger drains; an empty belly eats health.
    this.hunger = Math.max(0, this.hunger - CONFIG.hungerDrainPerSec * dt);
    if (this.hunger <= 0) this.health -= CONFIG.starveDamagePerSec * dt;
    // A campfire's warmth slowly mends the keeper.
    const fire = World.nearestFire(this.x, this.y);
    if (fire && fire.d < CONFIG.fireHealRadius) {
      this.health = Math.min(CONFIG.maxHealth, this.health + CONFIG.healthRegenNearFirePerSec * dt);
    }
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
    }
  },

  // Hold E near a resource to gather from it. Returns a message when a yield lands.
  gather(dt) {
    if (!this.alive || this.moving) return null;
    if (!this.gatherTarget) {
      this.gatherTarget = World.nearestResource(this.x, this.y, CONFIG.gatherRange);
      this.gatherProgress = 0;
      if (!this.gatherTarget) return null;
    }
    const target = this.gatherTarget;
    if (target.obj.amount <= 0 || dist(this.x, this.y, target.obj.x, target.obj.y) > CONFIG.gatherRange + 12) {
      this.gatherTarget = null;
      this.gatherProgress = 0;
      return null;
    }
    this.gatherProgress += dt / CONFIG.gatherTimeSec;
    if (this.gatherProgress >= 1) {
      this.gatherProgress = 0;
      this.gatherTarget = null;
      target.obj.amount -= 1;
      if (target.kind === 'tree') { this.wood += 1; AudioFX.chop(); return '+1 wood'; }
      if (target.kind === 'rock') { this.stone += 1; AudioFX.chop(); return '+1 stone'; }
      this.berries += 1;
      AudioFX.pickup();
      return '+1 berries';
    }
    return null;
  },

  canCraft(kind) {
    const r = CONFIG.recipes[kind];
    if (!r) return false;
    if (kind === 'spear' && this.hasSpear) return false;
    return this.wood >= r.wood && this.stone >= r.stone;
  },

  craft(kind) {
    if (!this.canCraft(kind)) return null;
    const r = CONFIG.recipes[kind];
    this.wood -= r.wood;
    this.stone -= r.stone;
    if (kind === 'spear') {
      this.hasSpear = true;
      AudioFX.craft();
      return 'Spear crafted — click to strike';
    }
    const s = World.addStructure(kind, this.x + this.facing * 52, this.y + 30);
    AudioFX.craft();
    return kind === 'campfire' ? 'Campfire lit — wolves fear its light' : 'Shelter raised — rest here at night';
  },

  eat() {
    if (this.berries > 0) {
      this.berries -= 1;
      this.hunger = Math.min(CONFIG.maxHunger, this.hunger + CONFIG.berryHunger);
      AudioFX.eat();
      return 'Ate berries (+hunger)';
    }
    if (this.meat > 0) {
      this.meat -= 1;
      this.hunger = Math.min(CONFIG.maxHunger, this.hunger + CONFIG.meatHunger);
      AudioFX.eat();
      return 'Ate roast meat (+hunger)';
    }
    return 'Nothing to eat — gather berries';
  },

  // A spear swing: hits every wolf in reach in front of the keeper.
  attack() {
    if (!this.alive || !this.hasSpear || this.spearCooldown > 0) return 0;
    this.spearCooldown = CONFIG.spearCooldownSec;
    this.swing = 0.28;
    AudioFX.hit();
    let hits = 0;
    for (const w of Wolves.list) {
      if (w.dead) continue;
      const d = dist(this.x, this.y, w.x, w.y);
      const inFront = (w.x - this.x) * this.facing > -10;
      if (d < CONFIG.spearReach + CONFIG.wolfRadius && inFront) {
        w.hp -= CONFIG.spearDamage;
        hits++;
        if (w.hp <= 0) {
          w.dead = true;
          this.meat += CONFIG.meatPerWolf;
          AudioFX.wolfDie();
        }
      }
    }
    return hits;
  },

  hurt(amount) {
    if (!this.alive) return;
    this.health -= amount;
    AudioFX.hurt();
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
    }
  },
};
