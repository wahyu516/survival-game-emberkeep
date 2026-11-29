// Emberkeep: the game loop, the input, and the state machine.
const Game = {
  state: 'title', // 'title' | 'playing' | 'won' | 'lost'
  input: { left: false, right: false, up: false, down: false, gather: false },
  lastPhase: 'day',
  lastTime: 0,

  init() {
    const canvas = document.getElementById('game');
    Render.init(canvas);
    const shot = Shots.parse();
    if (shot) {
      Shots.stage(shot);
      this.state = 'playing';
      this.lastPhase = World.phase;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.frame(t));
      return;
    }
    World.generate(1);
    Wolves.reset();
    Player.reset(CONFIG.worldW / 2, CONFIG.worldH / 2);
    Render.camera.x = clamp(Player.x - CONFIG.canvasW / 2, 0, CONFIG.worldW - CONFIG.canvasW);
    Render.camera.y = clamp(Player.y - CONFIG.canvasH / 2, 0, CONFIG.worldH - CONFIG.canvasH);
    this.bindInput(canvas);
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  },

  bindInput(canvas) {
    const key = (code) => {
      if (code === 'KeyA' || code === 'ArrowLeft') return 'left';
      if (code === 'KeyD' || code === 'ArrowRight') return 'right';
      if (code === 'KeyW' || code === 'ArrowUp') return 'up';
      if (code === 'KeyS' || code === 'ArrowDown') return 'down';
      if (code === 'KeyE') return 'gather';
      return null;
    };
    window.addEventListener('keydown', (e) => {
      AudioFX.ensure();
      const dir = key(e.code);
      if (dir) {
        this.input[dir] = true;
        e.preventDefault();
      }
      if (this.state === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        this.start();
        e.preventDefault();
        return;
      }
      if ((this.state === 'won' || this.state === 'lost') && e.code === 'KeyR') {
        this.restart();
        return;
      }
      if (this.state !== 'playing') return;
      if (e.code === 'Digit1') this.tryCraft('campfire');
      if (e.code === 'Digit2') this.tryCraft('shelter');
      if (e.code === 'Digit3') this.tryCraft('spear');
      if (e.code === 'KeyQ') {
        const msg = Player.eat();
        if (msg) Render.notice(msg);
      }
    });
    window.addEventListener('keyup', (e) => {
      const dir = key(e.code);
      if (dir) this.input[dir] = false;
    });
    canvas.addEventListener('mousedown', (e) => {
      AudioFX.ensure();
      if (this.state === 'title') {
        this.start();
        return;
      }
      if (this.state !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      Player.facing = mx < CONFIG.canvasW / 2 ? -1 : 1;
      const hits = Player.attack();
      if (hits > 0) Render.notice(hits > 1 ? `Struck ${hits} wolves` : 'Wolf struck');
    });
    window.addEventListener('blur', () => {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
      this.input.gather = false;
    });
  },

  start() {
    this.state = 'playing';
    Render.setToast('Gather by day. Craft before dark. Survive the night.', 6);
  },

  restart() {
    World.generate(Math.floor(Math.random() * 100000) + 1);
    Wolves.reset();
    Player.reset(CONFIG.worldW / 2, CONFIG.worldH / 2);
    this.state = 'playing';
    this.lastPhase = 'day';
    Render.setToast('A new island, a new chance.', 5);
  },

  tryCraft(kind) {
    if (!Player.alive) return;
    if (kind === 'campfire' && World.hasStructure('campfire')) {
      Render.notice('A campfire already burns here');
      return;
    }
    if (kind === 'shelter' && World.hasStructure('shelter')) {
      Render.notice('A shelter already stands here');
      return;
    }
    const msg = Player.craft(kind);
    if (msg) Render.notice(msg);
    else {
      const r = CONFIG.recipes[kind];
      Render.notice(`Need ${r.wood} wood and ${r.stone} stone for that`);
    }
  },

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    // A staged screenshot is a frozen moment: the clock, the hunger and the
    // wolves hold still so the shot shows exactly what was staged.
    if (this.state === 'playing' && !Shots.name) {
      const phaseEvent = World.tick(dt);
      if (phaseEvent === 'dusk') Render.setToast('Dusk — night is coming. Get back to the fire.', 5);
      if (phaseEvent === 'night') {
        Render.setToast('Night — the wolves are out', 5);
        AudioFX.howl();
      }
      if (phaseEvent === 'dawn') {
        AudioFX.dawn();
        if (World.day > CONFIG.daysToWin) {
          this.state = 'won';
          AudioFX.win();
        } else {
          Render.setToast(`Day ${World.day} — you made it through the night`, 5);
        }
      }
      Player.update(dt, this.input);
      if (this.input.gather) {
        const msg = Player.gather(dt);
        if (msg) Render.notice(msg);
      }
      Wolves.update(dt);
      if (!Player.alive) {
        this.state = 'lost';
        Render.flash = 1;
      }
      Render.update(dt);
    }
    Render.draw(this.state);
    requestAnimationFrame((t) => this.frame(t));
  },
};

window.addEventListener('DOMContentLoaded', () => Game.init());
