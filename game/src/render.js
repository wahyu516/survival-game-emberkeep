// Everything the player sees: the island, the keeper, the wolves, and the HUD.
const Render = {
  canvas: null,
  ctx: null,
  camera: { x: 0, y: 0 },
  messages: [], // { text, t } floating notices
  flash: 0, // red hurt flash, 0..1
  toast: '', // one-line hint under the HUD
  toastTimer: 0,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  },

  notice(text) {
    this.messages.push({ text, t: 4 });
    if (this.messages.length > 4) this.messages.shift();
  },

  setToast(text, seconds) {
    this.toast = text;
    this.toastTimer = seconds || 4;
  },

  update(dt) {
    for (const m of this.messages) m.t -= dt;
    this.messages = this.messages.filter((m) => m.t > 0);
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    this.flash = Math.max(0, this.flash - dt * 2);
    // The camera follows the keeper, clamped to the island.
    const tx = clamp(Player.x - CONFIG.canvasW / 2, 0, CONFIG.worldW - CONFIG.canvasW);
    const ty = clamp(Player.y - CONFIG.canvasH / 2, 0, CONFIG.worldH - CONFIG.canvasH);
    this.camera.x = lerp(this.camera.x, tx, 1 - Math.pow(0.001, dt));
    this.camera.y = lerp(this.camera.y, ty, 1 - Math.pow(0.001, dt));
  },

  draw(state) {
    const ctx = this.ctx;
    const cam = this.camera;
    ctx.save();
    ctx.clearRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
    this.drawGround(ctx, cam);
    this.drawPond(ctx, cam);
    this.drawStructures(ctx, cam);
    this.drawResources(ctx, cam);
    this.drawPlayer(ctx, cam);
    this.drawWolves(ctx, cam);
    this.drawNight(ctx, cam);
    ctx.restore();
    this.drawHud(ctx, state);
  },

  drawGround(ctx, cam) {
    // Grass base with soft patches.
    ctx.fillStyle = '#3d6b35';
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
    const rng = mulberry32(7);
    for (let i = 0; i < 40; i++) {
      const wx = rng() * CONFIG.worldW;
      const wy = rng() * CONFIG.worldH;
      const x = wx - cam.x;
      const y = wy - cam.y;
      if (x < -160 || x > CONFIG.canvasW + 160 || y < -160 || y > CONFIG.canvasH + 160) continue;
      ctx.fillStyle = rng() < 0.5 ? 'rgba(70,110,55,0.5)' : 'rgba(46,90,44,0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y, 90 + rng() * 90, 60 + rng() * 60, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts sway gently.
    ctx.strokeStyle = '#5d8a48';
    ctx.lineWidth = 2;
    for (const t of World.tufts) {
      const x = t.x - cam.x;
      const y = t.y - cam.y;
      if (x < -10 || x > CONFIG.canvasW + 10 || y < -10 || y > CONFIG.canvasH + 10) continue;
      const sway = Math.sin(performance.now() / 900 + t.sway) * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway - 3, y - 9);
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway + 3, y - 10);
      ctx.stroke();
    }
    for (const f of World.flowers) {
      const x = f.x - cam.x;
      const y = f.y - cam.y;
      if (x < -8 || x > CONFIG.canvasW + 8 || y < -8 || y > CONFIG.canvasH + 8) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(x, y - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Island edge: sand, then the sea beyond.
    ctx.strokeStyle = '#c9b078';
    ctx.lineWidth = 26;
    ctx.strokeRect(13 - cam.x, 13 - cam.y, CONFIG.worldW - 26, CONFIG.worldH - 26);
  },

  drawPond(ctx, cam) {
    const p = World.pond;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.fillStyle = '#3f7d9e';
    ctx.beginPath();
    ctx.ellipse(x, y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(x - 40, y - 30, 90, 26, -0.3, 0, Math.PI * 2);
    ctx.fill();
  },

  drawStructures(ctx, cam) {
    for (const s of World.structures) {
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      if (s.kind === 'campfire') {
        ctx.fillStyle = '#5b4636';
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        const flick = 0.85 + Math.sin(performance.now() / 90) * 0.15;
        ctx.fillStyle = '#f08c1e';
        ctx.beginPath();
        ctx.moveTo(x, y - 34 * flick);
        ctx.quadraticCurveTo(x + 12, y - 8, x, y + 4);
        ctx.quadraticCurveTo(x - 12, y - 8, x, y - 34 * flick);
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.moveTo(x, y - 20 * flick);
        ctx.quadraticCurveTo(x + 7, y - 4, x, y + 4);
        ctx.quadraticCurveTo(x - 7, y - 4, x, y - 20 * flick);
        ctx.fill();
      } else {
        // A little A-frame shelter of lashed logs and leaves.
        ctx.fillStyle = '#7a5a34';
        ctx.beginPath();
        ctx.moveTo(x - 34, y + 16);
        ctx.lineTo(x, y - 30);
        ctx.lineTo(x + 34, y + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4e7a3a';
        ctx.beginPath();
        ctx.moveTo(x - 30, y + 10);
        ctx.lineTo(x, y - 26);
        ctx.lineTo(x + 30, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2c1e12';
        ctx.beginPath();
        ctx.moveTo(x - 10, y + 16);
        ctx.lineTo(x, y - 4);
        ctx.lineTo(x + 10, y + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
  },

  drawResources(ctx, cam) {
    for (const t of World.trees) {
      const x = t.x - cam.x;
      const y = t.y - cam.y;
      if (x < -60 || x > CONFIG.canvasW + 60 || y < -90 || y > CONFIG.canvasH + 60) continue;
      const s = t.size;
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 4 * s, y - 6, 8 * s, 14);
      if (t.variant === 'pine') {
        ctx.fillStyle = t.amount > 0 ? '#2f6b2f' : '#5a6b4a';
        ctx.beginPath();
        ctx.moveTo(x, y - 58 * s);
        ctx.lineTo(x - 24 * s, y - 6);
        ctx.lineTo(x + 24 * s, y - 6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = t.amount > 0 ? '#3f7a33' : '#6b7a52';
        ctx.beginPath();
        ctx.arc(x, y - 26 * s, 24 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      if (t.amount <= 0) {
        ctx.fillStyle = '#c9b078';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('stump', x, y + 26);
      }
    }
    for (const r of World.rocks) {
      const x = r.x - cam.x;
      const y = r.y - cam.y;
      if (x < -50 || x > CONFIG.canvasW + 50 || y < -40 || y > CONFIG.canvasH + 40) continue;
      ctx.fillStyle = r.amount > 0 ? '#8d8d94' : '#6f6f76';
      ctx.beginPath();
      ctx.ellipse(x, y, 22 * r.size, 15 * r.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(x - 6, y - 5, 8, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of World.bushes) {
      const x = b.x - cam.x;
      const y = b.y - cam.y;
      if (x < -40 || x > CONFIG.canvasW + 40 || y < -40 || y > CONFIG.canvasH + 40) continue;
      ctx.fillStyle = '#2c5d2a';
      ctx.beginPath();
      ctx.arc(x, y, 20 * b.size, 0, Math.PI * 2);
      ctx.fill();
      if (b.amount > 0) {
        ctx.fillStyle = '#d6455a';
        for (let i = 0; i < Math.min(4, b.amount); i++) {
          const a = (i / 4) * Math.PI * 2 + 0.5;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 10, y + Math.sin(a) * 8 - 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },

  drawPlayer(ctx, cam) {
    const x = Player.x - cam.x;
    const y = Player.y - cam.y;
    const bob = Player.moving ? Math.sin(Player.walkPhase) * 2 : 0;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: a hooded keeper in ember orange.
    ctx.fillStyle = '#c65a1e';
    ctx.beginPath();
    ctx.arc(x, y + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b34a';
    ctx.beginPath();
    ctx.arc(x + Player.facing * 4, y - 4 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    // Hood point.
    ctx.fillStyle = '#c65a1e';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 10 + bob);
    ctx.lineTo(x + Player.facing * 2, y - 20 + bob);
    ctx.lineTo(x + 8, y - 9 + bob);
    ctx.closePath();
    ctx.fill();
    // Spear, when crafted, carried over the shoulder; swung on attack.
    if (Player.hasSpear) {
      const swing = Player.swing > 0 ? Math.sin((0.28 - Player.swing) / 0.28 * Math.PI) * 1.1 : 0;
      const ang = Player.facing > 0 ? -0.6 - swing : Math.PI + 0.6 + swing;
      ctx.strokeStyle = '#8a6a3f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 6, y + Math.sin(ang) * 6 + bob);
      ctx.lineTo(x + Math.cos(ang) * 34, y + Math.sin(ang) * 34 + bob);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 34, y + Math.sin(ang) * 34 + bob);
      ctx.lineTo(x + Math.cos(ang + 0.3) * 26, y + Math.sin(ang + 0.3) * 26 + bob);
      ctx.lineTo(x + Math.cos(ang - 0.3) * 26, y + Math.sin(ang - 0.3) * 26 + bob);
      ctx.closePath();
      ctx.fill();
    }
    // Gather progress ring.
    if (Player.gatherTarget && Player.gatherProgress > 0) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y - 26, 12, -Math.PI / 2, -Math.PI / 2 + Player.gatherProgress * Math.PI * 2);
      ctx.stroke();
    }
  },

  drawWolves(ctx, cam) {
    for (const w of Wolves.list) {
      if (w.dead) continue;
      const x = w.x - cam.x;
      const y = w.y - cam.y;
      if (x < -60 || x > CONFIG.canvasW + 60 || y < -60 || y > CONFIG.canvasH + 60) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y + 10, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = w.variant === 'shadow' ? '#2b2b33' : '#6f6f78';
      ctx.beginPath();
      ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      const dir = Player.x >= w.x ? 1 : -1;
      ctx.beginPath();
      ctx.arc(x + dir * 16, y - 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + dir * 12, y - 10);
      ctx.lineTo(x + dir * 16, y - 18);
      ctx.lineTo(x + dir * 20, y - 9);
      ctx.closePath();
      ctx.fill();
      // Glowing eyes: the threat reads at a glance, even in the dark.
      ctx.fillStyle = w.variant === 'shadow' ? '#ff5a3c' : '#ffd23e';
      ctx.beginPath();
      ctx.arc(x + dir * 18, y - 6, 2, 0, Math.PI * 2);
      ctx.fill();
      if (w.hp < CONFIG.wolfHealth) {
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(x - 14, y - 26, 28, 4);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(x - 14, y - 26, 28 * (w.hp / CONFIG.wolfHealth), 4);
      }
    }
  },

  drawNight(ctx, cam) {
    const dark = World.darkness();
    if (dark <= 0) return;
    // Night falls as a blue veil; the moon and the fires glow back through it.
    ctx.fillStyle = `rgba(8,12,38,${0.5 * dark})`;
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
    // Moon glow, top right of the view.
    const mx = CONFIG.canvasW - 120;
    const my = 90;
    const moonGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
    moonGlow.addColorStop(0, `rgba(240,240,210,${0.5 * dark})`);
    moonGlow.addColorStop(1, 'rgba(240,240,210,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.fillStyle = `rgba(235,235,205,${0.9 * dark})`;
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    // Firelight: warm light added back over the veil, so the camp, the keeper
    // and the wolves near it stay readable in the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of World.structures) {
      if (s.kind !== 'campfire') continue;
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      const flick = CONFIG.fireLightRadius * (0.95 + Math.sin(performance.now() / 120) * 0.05);
      const g = ctx.createRadialGradient(x, y, 10, x, y, flick);
      g.addColorStop(0, `rgba(255,190,90,${0.55 * dark})`);
      g.addColorStop(0.55, `rgba(255,140,50,${0.28 * dark})`);
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, flick, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawHud(ctx, state) {
    const W = CONFIG.canvasW;
    const H = CONFIG.canvasH;
    // Top bar: day, clock, phase.
    ctx.fillStyle = 'rgba(10,16,10,0.72)';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${World.day} / ${CONFIG.daysToWin}`, 16, 29);
    const phaseLabel = World.phase === 'day' ? 'Daylight' : World.phase === 'dusk' ? 'Dusk — night is coming' : 'Night — wolves hunt';
    ctx.font = '16px sans-serif';
    ctx.fillStyle = World.phase === 'night' ? '#ffb3a0' : '#f2e8c9';
    ctx.textAlign = 'center';
    ctx.fillText(phaseLabel, W / 2, 29);
    // Clock: a sun/moon arc across the top bar.
    const cx = W - 180;
    const cy = 30;
    ctx.strokeStyle = '#f2e8c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 16, Math.PI, 0);
    ctx.stroke();
    const ang = Math.PI + World.timeOfDay * Math.PI;
    const bx = cx + Math.cos(ang) * 16;
    const by = cy + 8 + Math.sin(ang) * 16;
    ctx.fillStyle = World.phase === 'night' ? '#e8e8c8' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e8c9';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Emberkeep', W - 120, 29);

    // Health and hunger bars, top left under the bar.
    this.bar(ctx, 16, 56, 220, 18, Player.health / CONFIG.maxHealth, '#c0392b', '#e74c3c', `Health ${Math.ceil(Player.health)}`);
    this.bar(ctx, 16, 82, 220, 18, Player.hunger / CONFIG.maxHunger, '#7a4a12', '#e8a33d', `Hunger ${Math.ceil(Player.hunger)}`);

    // Inventory: a small pack of slots, bottom left.
    const slots = [
      { label: 'Wood', value: Player.wood, icon: '🪵', key: '' },
      { label: 'Stone', value: Player.stone, icon: '🪨', key: '' },
      { label: 'Berries', value: Player.berries, icon: '🫐', key: 'Q eat' },
      { label: 'Meat', value: Player.meat, icon: '🍖', key: 'Q eat' },
      { label: 'Spear', value: Player.hasSpear ? 1 : 0, icon: '🗡️', key: '3 craft' },
    ];
    const slotW = 86;
    const slotH = 52;
    const sx = 16;
    const sy = H - slotH - 14;
    ctx.font = '13px sans-serif';
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const x = sx + i * (slotW + 8);
      ctx.fillStyle = 'rgba(10,16,10,0.72)';
      ctx.fillRect(x, sy, slotW, slotH);
      ctx.strokeStyle = s.value > 0 ? '#e8b34a' : 'rgba(242,232,201,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, sy + 0.5, slotW - 1, slotH - 1);
      ctx.fillStyle = '#f2e8c9';
      ctx.textAlign = 'center';
      ctx.fillText(`${s.icon} ${s.label}`, x + slotW / 2, sy + 20);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(String(s.value), x + slotW / 2, sy + 40);
      ctx.font = '13px sans-serif';
    }
    // Craft recipes, bottom right.
    const recipes = [
      { key: '1', name: 'Campfire', cost: '5 wood + 3 stone', ok: Player.canCraft('campfire') },
      { key: '2', name: 'Shelter', cost: '8 wood', ok: Player.canCraft('shelter') },
      { key: '3', name: 'Spear', cost: '2 wood + 1 stone', ok: Player.canCraft('spear') },
    ];
    ctx.textAlign = 'right';
    ctx.font = '14px sans-serif';
    let ry = H - 96;
    ctx.fillStyle = '#f2e8c9';
    ctx.fillText('Craft:  [1] Campfire   [2] Shelter   [3] Spear', W - 16, ry);
    ry += 20;
    ctx.font = '13px sans-serif';
    for (const r of recipes) {
      ctx.fillStyle = r.ok ? '#8fd07a' : 'rgba(242,232,201,0.55)';
      ctx.fillText(`${r.key} ${r.name}: ${r.cost}${r.ok ? '  ✓' : ''}`, W - 16, ry);
      ry += 18;
    }
    // Controls hint, bottom center.
    ctx.fillStyle = 'rgba(242,232,201,0.75)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Move WASD / arrows · Hold E to gather · Click to strike · Q to eat', W / 2, H - 20);

    // Floating notices.
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px sans-serif';
    let ny = 130;
    for (const m of this.messages) {
      ctx.globalAlpha = Math.min(1, m.t);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(m.text, W / 2, ny);
      ny += 24;
    }
    ctx.globalAlpha = 1;
    if (this.toastTimer > 0 && this.toast) {
      ctx.globalAlpha = Math.min(1, this.toastTimer);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '15px sans-serif';
      ctx.fillText(this.toast, W / 2, 108);
      ctx.globalAlpha = 1;
    }

    // Hurt flash.
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(192,30,20,${this.flash * 0.25})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Title / end screens.
    if (state === 'title') {
      ctx.fillStyle = 'rgba(8,14,9,0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EMBERKEEP', W / 2, 260);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '21px sans-serif';
      ctx.fillText('A lone keeper. One island. Five days of hunger, cold and wolves.', W / 2, 310);
      ctx.font = '17px sans-serif';
      ctx.fillText('Gather wood, stone and berries by day. Craft a campfire, a shelter, a spear.', W / 2, 350);
      ctx.fillText('At night the wolves come — the firelight is the only safe ground.', W / 2, 378);
      ctx.fillStyle = '#8fd07a';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Press ENTER or click to begin', W / 2, 450);
      ctx.fillStyle = 'rgba(242,232,201,0.7)';
      ctx.font = '15px sans-serif';
      ctx.fillText('WASD move · E gather · 1/2/3 craft · Q eat · Click strike', W / 2, 500);
    }
    if (state === 'won') {
      ctx.fillStyle = 'rgba(8,20,10,0.8)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE ISLAND IS YOURS', W / 2, 300);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '20px sans-serif';
      ctx.fillText(`You survived ${CONFIG.daysToWin} days on Veyra — fed, warm, and unbitten.`, W / 2, 350);
      ctx.fillText('Press R to play again', W / 2, 400);
    }
    if (state === 'lost') {
      ctx.fillStyle = 'rgba(20,6,6,0.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff8a70';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE ISLAND KEEPS YOU', W / 2, 300);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '20px sans-serif';
      ctx.fillText(`You lasted ${World.day} day${World.day > 1 ? 's' : ''} on Veyra.`, W / 2, 350);
      ctx.fillText('Press R to try again', W / 2, 400);
    }
  },

  bar(ctx, x, y, w, h, frac, bg, fg, label) {
    ctx.fillStyle = 'rgba(10,16,10,0.72)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fg;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
  },
};
