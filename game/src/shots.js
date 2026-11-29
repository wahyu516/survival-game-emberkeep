// Screenshot staging: ?shot=day|build|night|dusk sets the island to a
// fixed, readable moment, so each screenshot shows the game at its best.
const Shots = {
  name: null,
  seed: 1,

  parse() {
    const q = new URLSearchParams(window.location.search);
    this.name = q.get('shot');
    this.seed = parseInt(q.get('seed') || '1', 10) || 1;
    return this.name;
  },

  stage(name) {
    const cx = CONFIG.worldW / 2;
    const cy = CONFIG.worldH / 2;
    World.generate(this.seed);
    Wolves.reset();
    Player.reset(cx, cy);
    // A campfire and a shelter stand at the camp in every shot.
    World.addStructure('campfire', cx - 40, cy + 40);
    World.addStructure('shelter', cx + 120, cy + 90);
    if (name === 'day') {
      World.timeOfDay = 0.25;
      World.phase = 'day';
      Player.wood = 4;
      Player.stone = 2;
      Player.berries = 3;
      // The keeper stands at a pine near the camp, mid-gather, in the middle
      // of the view so the camera frames them, the tree and the camp together.
      const inView = World.trees.filter((t) => t.x > 700 && t.x < 1500 && t.y > 450 && t.y < 1150);
      const pool = inView.length > 0 ? inView : World.trees;
      const tree = pool.sort((a, b) => dist(a.x, a.y, cx - 260, cy - 60) - dist(b.x, b.y, cx - 260, cy - 60))[0];
      Player.x = tree.x + 40;
      Player.y = tree.y + 24;
      Player.gatherTarget = { kind: 'tree', obj: tree, d: 40 };
      Player.gatherProgress = 0.6;
      Render.setToast('Gather wood, stone and berries — then craft before dark', 30);
    }
    if (name === 'build') {
      World.timeOfDay = 0.35;
      World.phase = 'day';
      Player.wood = 9;
      Player.stone = 4;
      Player.berries = 5;
      Player.hasSpear = true;
      Player.x = cx + 30;
      Player.y = cy + 110;
      Render.setToast('Campfire lit · Shelter raised · Spear in hand', 30);
      Render.notice('Shelter raised — rest here at night');
    }
    if (name === 'night') {
      World.timeOfDay = 0.82;
      World.phase = 'night';
      World.day = 2;
      Player.wood = 2;
      Player.stone = 1;
      Player.berries = 1;
      Player.meat = 2;
      Player.hasSpear = true;
      Player.health = 62;
      Player.hunger = 48;
      Player.x = cx - 20;
      Player.y = cy + 30;
      Player.swing = 0.2;
      Wolves.spawnOne(cx - 260, cy - 60);
      Wolves.spawnOne(cx - 320, cy + 160);
      Wolves.spawnOne(cx + 300, cy - 120);
      Wolves.spawnOne(cx + 210, cy + 120);
      Render.setToast('Night — the wolves are circling the firelight', 30);
      Render.notice('A wolf is circling the firelight');
    }
    if (name === 'dusk') {
      World.timeOfDay = 0.62;
      World.phase = 'dusk';
      World.day = 1;
      Player.wood = 6;
      Player.stone = 3;
      Player.berries = 2;
      Player.hasSpear = true;
      Player.x = cx - 10;
      Player.y = cy + 20;
      const w = Wolves.spawnOne(cx + 420, cy - 40);
      w.variant = 'shadow';
      Render.setToast('Dusk — night is coming. Get back to the fire.', 30);
    }
    Render.camera.x = clamp(Player.x - CONFIG.canvasW / 2, 0, CONFIG.worldW - CONFIG.canvasW);
    Render.camera.y = clamp(Player.y - CONFIG.canvasH / 2, 0, CONFIG.worldH - CONFIG.canvasH);
  },
};
