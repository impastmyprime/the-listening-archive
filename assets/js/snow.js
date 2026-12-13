(() => {
  const shell = document.getElementById("appShell");
  const canvas = document.getElementById("archiveSnow");
  const player = document.getElementById("playerBar");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame, last, width, height;
  let flakes = [];
  let bank = [];
  const step = 3;
  const buildRate = 1.3;
  let backgroundTimer, lastTick;
  let floorY = 0;
  let cascade = null;
  let playerOpen = false;

  // Keep the settled depths intact. Each small patch follows its own path
  // back to the same column, so closing the player never creates extra snow.
  function releaseSnow() {
    const pieces = [];
    let delay = 0, gravity = 0, end = 0;
    for (let i = 0; i < bank.length; i++) {
      if (i >= end) {
        end = i + 2 + Math.floor(Math.random() * 6);
        delay = Math.random() * 0.16;
        gravity = 2000 + Math.random() * 2100;
      }
      const depth = 2 * Math.round(bank[i] / 2);
      for (let y = 0; y < depth; y += 4) {
        const loose = Math.random() < 0.22;
        pieces.push({
          x: i * step, y, size: Math.min(4, depth - y),
          delay: delay + y * 0.002 + Math.random() * (loose ? 0.13 : 0.025),
          gravity: gravity * (loose ? 0.52 : 0.92 + Math.random() * 0.16),
          drift: (Math.random() - 0.5) * (loose ? 52 : 9),
          shade: y < depth * 0.32
        });
      }
    }
    return { pieces, start: floorY, elapsed: 0 };
  }

  function moveFloor(dt) {
    const open = player && !player.hidden && player.classList.contains("is-visible");
    if (playerOpen && !open && floorY < height) cascade = releaseSnow();
    playerOpen = open;
    if (open) cascade = null;
    const edge = player && !player.hidden
      ? Math.max(0, Math.min(height, Math.round(player.getBoundingClientRect().top)))
      : height;
    floorY = edge;
    if (cascade) {
      cascade.elapsed += dt;
      const duration = Math.sqrt(2 * (height - cascade.start) / 1040) + 0.4;
      if (cascade.elapsed >= duration) cascade = null;
    }
  }

  function drawCascade() {
    const { start, elapsed, pieces } = cascade;
    for (const piece of pieces) {
      const t = Math.max(0, elapsed - piece.delay);
      const drop = Math.min(height - start, 0.5 * piece.gravity * t * t);
      const sway = Math.sin(Math.PI * drop / (height - start)) * piece.drift;
      const base = Math.min(floorY, start + drop);
      ctx.fillStyle = piece.shade ? "#deefff" : "#fff";
      ctx.fillRect(Math.round(piece.x + sway), Math.round(base) - piece.y, step, -piece.size);
    }
  }

  const palette = {
    W: "#fffefa", S: "#dceef1", B: "#bedce7", K: "#423942",
    T: "#725e57", H: "#8f7180", L: "#ad8c99", D: "#695060",
    R: "#e96d7e", C: "#bf4e68", P: "#ffb9b7", A: "#87bde0", N: "#283653"
  };
  const snowman = [
    "........K",
    ".......T",
    ".......TK",
    ".......T",
    ".......K....LLLL",
    "........K.HHHHHHH",
    ".......LLLLHHHHHHD......T",
    "......HHDLLLHHHHHD.....T",
    "......WWWHHLLLDDDD...T.T",
    ".....WWWWWHHHLLDDD....K",
    "....WWWWWWWHHHHDDDTTKK",
    "....WWKWWWWWHHHHHD",
    "...WWWKWWWKWWWWSDD",
    "...WWWWWWWKWWWSS",
    "...WPPWWWWWWPPS",
    "...SWWWKWWWWSSS",
    "....SSWWWWWSSS",
    "....CRSSSSSCC",
    "T...CRRRRRRCCS",
    "KT.SWCCCCCRCSWS",
    ".KWWWWWWWWRCWWSS",
    ".WWWWWWWWWRCSWWST",
    "WWWWWWWWWWRSWWTKKK",
    "WWWWWWWWWWWWWSSS",
    "WWWWWWWWWWWWWWSS",
    "WWWWWWWWWWWSWWSS",
    "WWWWWWWWWWWWWSSS",
    ".WWWWWWWWWWSSSS",
    ".SWWWWWWWWWWSSS",
    "..SWWWWWWWSSSS",
    "...SSWWWWSSSS",
    "....SSSSSSSS",
    ".....BBBBBB"
  ];
  const snowCat = [
    "....W.........W",
    "....WW.......WW",
    "....WPW.....WPW",
    "....WPPWAAAWPPW",
    "....WWWAWWAWWWW",
    "...WWWWWWWWWWWWW",
    "...WWWNNWWWNNWWW",
    "...WWWNNWWWNNWWW",
    ".SSWWWWWWPWWWWWSSS",
    "...WPPWWKWKWWPPS",
    "SSSWWWWWWWWWWWWSSSS",
    "..SSWWWWWWWWWWSS",
    "....SSWWWWWWWSS",
    ".....WWWWWWSSSA",
    "....WWWWWWWWWWAA.......WWWW",
    "....WWWWWWWWWWAAA.....WWWWWS",
    "....WWWWWWWWWWAAAA....WSSSAAA",
    "....WWWWWWWWWWAWWS.....SSAAAA",
    ".....WSWWWWWSWWWWSS.....AAABB",
    ".....WWWSWWWSWWWAAA.....AABBB",
    "......WWSWWSWWWAAAA....BBBAAA",
    "......WWSWWSWWWAAAAS..BBAAAA",
    "......WWSWWSWWWWAAASBAAAAAAS",
    ".....WWSWWWSWWWWWWSSAAAAASS",
    "....WWWSWWWSWWWWWSSSSSSSS",
    "....SSSSSSSSSSSSSSSSSSS"
  ];

  // Each pose gives the paw's left edge and height, then the head tilt and lick.
  const wash = [
    [4, 17, 0, false], [3, 14, 0, false], [4, 12, 1, false],
    [5, 12, 2, true], [5, 12, 1, false], [5, 12, 2, true],
    [4, 10, 1, false], [3, 7, 0, false], [3, 5, 0, false],
    [3, 7, 1, false], [4, 9, 1, false], [4, 11, 2, false],
    [4, 9, 1, false], [3, 6, 0, false], [3, 7, 0, false],
    [4, 10, 1, false], [4, 12, 1, false], [4, 15, 0, false],
    [4, 18, 0, false]
  ];

  function paintPaw(pen, [x, y, nod, lick]) {
    if (lick) {
      pen.fillStyle = palette.R;
      pen.fillRect(8, 10 + nod, 2, 2);
    }
    for (let row = 18; row > y; row--) {
      const left = Math.round(x + (5 - x) * (row - y) / (18 - y));
      pen.fillStyle = palette.B;
      pen.fillRect(left - 1, row, 5, 1);
      pen.fillStyle = palette.W;
      pen.fillRect(left, row, 3, 1);
    }
    ["BWWWB", "SWWWW", "SWWWS", ".SSS."].forEach((line, dy) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] === ".") continue;
        pen.fillStyle = palette[line[i]];
        pen.fillRect(x + i - 1, y + dy, 1, 1);
      }
    });
  }

  function createFigure(rows, cat) {
    const centerX = cat ? 12 : 8;
    const friend = document.createElement("button");
    friend.id = cat ? "snowCat" : "snowFriend";
    friend.className = "snow-figure";
    friend.type = "button";
    friend.disabled = true;
    friend.setAttribute("aria-label", cat ? "Scatter the cat into snowflakes" : "Scatter the snowman into snowflakes");
    const portrait = document.createElement("canvas");
    portrait.width = Math.max(...rows.map(row => row.length)) + (cat ? 2 : 0);
    portrait.height = rows.length;
    friend.append(portrait);
    canvas.after(friend);
    const pen = portrait.getContext("2d");
    let originX, originY, unit, ground = 0;
    let hopX = 0, hopY = 0, vx = 0, vy = 0;
    function jump(push, strength) {
      if (!settled.length) return;
      vx = push * (cat ? 1.35 : 1.05);
      vy = (cat ? 510 : 420) * strength;
    }
    function bounce(dt) {
      if (!vx && !vy && !hopX && !hopY) return;
      vx += (-46 * hopX - 10 * vx) * dt;
      hopX = Math.max(-originX, Math.min(width - originX - unit * portrait.width, hopX + vx * dt));
      if (vy || hopY) {
        hopY += (vy - 800 * dt) * dt;
        vy -= 1600 * dt;
      }
      if (hopY <= 0) {
        hopY = 0;
        vy = vy < -120 ? -vy * 0.31 : 0;
        if (Math.abs(hopX) < 0.5 && Math.abs(vx) < 3) hopX = vx = 0;
      }
      friend.style.transform = hopX || hopY
        ? "translate(" + Math.round(hopX) + "px," + -Math.round(hopY) + "px) rotate(" + hopX * 0.32 + "deg)"
        : "";
    }
    function positionFriend() {
      hopX = hopY = vx = vy = 0;
      friend.style.transform = "";
      const rect = friend.getBoundingClientRect();
      unit = rect.width / portrait.width;
      originX = Math.round(rect.left);
      originY = height - ground - portrait.height * unit;
    }

    // Seat the base below the lowest part of the drift under its feet.
    function anchorFriend() {
      const left = Math.floor((originX + (cat ? 4 : 5) * unit) / step);
      const right = Math.floor((originX + (cat ? 23 : 11) * unit) / step);
      let depth = Infinity;
      for (let i = left; i <= right; i++) depth = Math.min(depth, bank[i] || 0);
      let support = floorY;
      if (cascade) {
        const t = Math.max(0, cascade.elapsed - (cat ? 0.17 : 0.045));
        const distance = height - cascade.start;
        const gravity = cat ? 2250 : 2950;
        const flight = Math.sqrt(2 * distance / gravity);
        const progress = Math.min(1, t / flight);
        const landing = Math.min(1, Math.max(0, (t - flight) / 0.17));
        const bounce = Math.sin(Math.PI * landing);
        support = Math.min(floorY, cascade.start + distance * progress ** 2 - bounce * (cat ? 5 : 3));
        const tilt = Math.sin(Math.PI * progress) * (cat ? 7 : -5);
        portrait.style.transform = "rotate(" + tilt + "deg) scaleY(" + (1 - bounce * 0.08) + ")";
      } else if (portrait.style.transform) {
        portrait.style.transform = "";
      }
      const bottom = height - Math.round(support) + Math.max(0, Math.floor(depth) - unit);
      if (bottom !== ground) {
        ground = bottom;
        friend.style.bottom = ground + "px";
        originY = height - ground - portrait.height * unit;
      }
      return depth >= 2 * unit;
    }
    // Fill rows from the base up, with a different order inside each row.
    const cells = [];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== ".") cells.push({ x, y, color: palette[row[x]] });
      }
    });
    const settled = [];
    let groomingClock = 0;
    let reserved = 0;
    let credit = 0;
    let extra = 0;
    function resetFriend(scattered = false) {
      friend.disabled = scattered;
      friend.style.clipPath = "";
      settled.length = 0;
      groomingClock = 0;
      extra = credit = reserved = 0;
      for (const f of flakes) {
        if (f.target?.land === land) delete f.target;
      }
      for (const cell of cells) cell.order = cell.y + Math.random();
      cells.sort((a, b) => b.order - a.order);
      if (!scattered) {
        settled.push(...cells);
        reserved = cells.length;
      }
      pen.clearRect(0, 0, portrait.width, portrait.height);
    }

    function update(dt, now, paint) {
      bounce(dt);
      if (anchorFriend() && reserved < cells.length) {
        const rate = Math.min(3.6, width / 175);
        credit = Math.min(2, credit + dt * rate);
        // Give the faster build its own extra flakes instead of taking more
        // from the ordinary snowfall that feeds the bank on narrow screens.
        extra += dt * rate * (buildRate - 1);
        if (extra >= 1) {
          extra--;
          const f = flake(-6);
          f.buildOnly = true;
          assignCell(f);
          flakes.push(f);
        }
      }
      if (!paint || !settled.length) return;
      const phase = now / (cat ? 680 : 570);
      const blink = !reduced.matches && now % (cat ? 4900 : 6100) < 155;
      if (cat && settled.length === cells.length && !reduced.matches) {
        groomingClock = (groomingClock + dt) % 9;
      }
      const pose = wash[Math.floor((groomingClock - 1.4) / 0.15)];
      pen.clearRect(0, 0, portrait.width, portrait.height);
      for (const cell of settled) {
        // Move the upper rows a pixel at a time while keeping the feet planted.
        const lift = cat && cell.y < 13 ? 0.8 : 1 - cell.y / (rows.length - 1);
        const tail = cat && cell.x >= 21;
        const head = cat && cell.y < 13;
        let sway = reduced.matches || pose ? 0 : Math.round(lift * (cat ? 1.1 : 1.7) * Math.sin(phase));
        if (tail && !reduced.matches) sway = Math.round((24 - cell.y) * 0.18 * Math.sin(phase * 1.4));
        if (pose && head) sway = -1;
        if (pose && cell.y >= 19 && cell.x < 8) continue;
        const dx = Math.max(-cell.x, Math.min(portrait.width - 1 - cell.x, sway));
        const eye = cat ? cell.y === 7 : cell.y === 12;
        pen.fillStyle = (blink || pose) && eye && (cell.color === palette.N || cell.color === palette.K)
          ? palette.W : cell.color;
        pen.fillRect(cell.x + dx, cell.y + (pose && head ? pose[2] : 0), 1, 1);
      }
      if (pose) paintPaw(pen, pose);
    }

    function reserve(f) {
      if (credit < 1 || reserved >= cells.length) return false;
      credit--;
      assignCell(f);
      return true;
    }

    function assignCell(f) {
      f.target = { cell: cells[reserved++], land };
      f.x = Math.max(0, Math.min(width - 1,
        originX + centerX * unit + (Math.random() - 0.5) * Math.min(width, 520)));
    }

    function land(f, drift, dt) {
      const cell = f.target.cell;
      const goalX = originX + hopX + (cell.x + 0.5) * unit;
      const goalY = originY - hopY + (cell.y + 0.5) * unit;
      const remaining = Math.max(0, goalY - f.y);
      const descent = 58 * buildRate * dt;
      const pull = Math.min(1, descent / Math.max(remaining, 1));
      f.x += (goalX - f.x) * pull + drift * dt * Math.min(1, remaining / 100);
      f.y += descent;
      if (f.y < goalY) return false;
      settled.push(cell);
      const top = Math.max(0, cell.y - 1) * 100 / portrait.height;
      friend.style.clipPath = "inset(" + top + "% 0 0)";
      friend.disabled = cell.y >= rows.length - 2;
      return true;
    }

    friend.addEventListener("click", () => {
      // Scatter the visible pose, including the raised paw and swishing tail.
      const pixels = pen.getImageData(0, 0, portrait.width, portrait.height).data;
      for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue;
        const x = (i / 4) % portrait.width;
        const y = Math.floor(i / 4 / portrait.width);
        const f = flake(originY - hopY + (y + 0.5) * unit);
        f.x = originX + hopX + (x + 0.5) * unit;
        f.sprite = null;
        f.size = unit;
        f.radius = unit / 2;
        f.color = "rgb(" + pixels[i] + "," + pixels[i+1] + "," + pixels[i+2] + ")";
        f.age = 0;
        f.vx = (x - centerX) * 12 + (Math.random() - 0.5) * 240;
        f.vy = -55 - Math.random() * 175 - (rows.length - y) * 2;
        flakes.push(f);
      }
      resetFriend(true);
    });
    resetFriend();
    return { friend, update, reserve, positionFriend, resetFriend, jump };
  }

  const figures = [createFigure(snowman, false), createFigure(snowCat, true)];
  let nextFigure = 0;
  function recycle() {
    const f = flake(-6);
    // Share ordinary snowfall fairly even on narrow screens.
    if (figures[nextFigure].reserve(f)) nextFigure = 1 - nextFigure;
    else figures[1 - nextFigure].reserve(f);
    return f;
  }

  // Keep the silhouettes on a whole-pixel grid like the archive's pixel board.
  const crystals = [
    ["..#..", "..#..", "#####", "..#..", "..#.."],
    ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
    ["..#..", ".###.", "#####", ".###.", "..#.."],
    ["...#...", "...#...", "..###..", "###.###", "..###..", "...#...", "...#..."],
    ["#..#..#", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "#..#..#"],
    ["....#....", ".#..#..#.", "..#.#.#..", "#..###..#", ".###.###.", "#..###..#", "..#.#.#..", ".#..#..#.", "....#...."],
    [".....#.....", "...#.#.#...", ".#..###..#.", "..#..#..#..", "...#.#.#...", "###########", "...#.#.#...", "..#..#..#..", ".#..###..#.", "...#.#.#...", ".....#....."]
  ].map(rows => {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = rows.length;
    const brush = sprite.getContext("2d");
    brush.fillStyle = "#fff";
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === "#") brush.fillRect(x, y, 1, 1);
      }
    });
    return sprite;
  });

  function flake(y) {
    const depth = Math.random();
    const size = depth < 0.23 ? 1 : depth < 0.55 ? 2 : 3;
    const sprite = depth > 0.68 ? crystals[Math.floor(Math.random() * crystals.length)] : null;
    return {
      x: Math.random() * width, y, size, sprite,
      radius: (sprite ? sprite.width : size) / 2,
      speed: 23 + depth * 48 + Math.random() * 22,
      sway: 5 + depth * 18 + Math.random() * 9,
      frequency: 0.65 + Math.random() * 1.55,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.36 + depth * 0.53
    };
  }

  function resize() {
    width = canvas.width = canvas.clientWidth;
    height = canvas.height = canvas.clientHeight;
    floorY = height;
    cascade = null;
    for (const figure of figures) figure.positionFriend();
    const columns = Math.ceil(width / step);
    bank = Array.from({ length: columns }, (_, i) => {
      if (bank.length) return bank[Math.floor(i * bank.length / columns)];
      // Start with scattered pixel patches. Only landings deepen the snow.
      return Math.sin(i / 9) + Math.cos(i / 4) > 0.65 ? 2 : 0;
    });
    const count = Math.min(210, Math.ceil(width * height / 5300));
    // Preserve airborne pixels on mobile when the browser chrome changes height.
    const incoming = flakes.filter(f => f.target);
    const ordinary = incoming.filter(f => !f.buildOnly).length;
    flakes = incoming.concat(Array.from({ length: Math.max(0, count - ordinary) },
      () => flake(Math.random() * height)));
  }

  // Spread each landing over nearby columns, tapering toward the drift edges.
  function settle(column, size, powder) {
    const radius = powder ? 2 : size * 3;
    // The triangular weights sum to radius. A brushed particle can only
    // return the amount it removed, even when it lands on several columns.
    const peak = powder ? powder / radius : 2.5;
    for (let i = Math.max(0, column - radius); i <= Math.min(bank.length - 1, column + radius); i++) {
      const limit = Math.min(48, height * 0.064) * (0.72 + 0.18 * Math.sin(i / 15) + 0.1 * Math.cos(i / 6));
      bank[i] = Math.min(limit, bank[i] + peak * (1 - Math.abs(i - column) / radius));
    }
  }

  // Lift powder from the surface without capturing clicks or page scrolling.
  function brush(x, y, push, power = 1) {
    const col = Math.floor(x / step);
    for (let i = col - 7; i <= col + 7; i++) {
      if (!(bank[i] > 0)) continue;
      const surface = floorY - bank[i];
      const force = 1 - ((i - col) / 8) ** 2;
      const amount = Math.min(bank[i], 8 * force * power, y + 10 * force - surface);
      if (amount < 0.5) continue;
      bank[i] -= amount;
      const count = Math.ceil(amount / 4);
      for (let n = 0; n < count; n++) {
        const f = flake(surface + Math.random() * amount);
        const size = 2 + Math.floor(Math.random() * 2);
        Object.assign(f, {
          x: (i + 0.5) * step, sprite: null, size, radius: size / 2,
          powder: amount / count, opacity: 0.9, speed: 220,
          vx: push + (i - col) * 17 + Math.random() * 70 - 35,
          vy: (-75 - force * (55 + Math.random() * 100)) * Math.sqrt(power)
        });
        flakes.push(f);
      }
    }
  }

  let previous;
  window.addEventListener("pointermove", event => {
    if (canvas.hidden || reduced.matches || cascade) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    if (y < floorY - 60 || y > floorY) {
      previous = null;
      return;
    }
    const from = previous && time - previous.time < 100 ? previous : { x, y, time };
    const dx = x - from.x, dy = y - from.y;
    const distance = Math.hypot(dx, dy);
    if (from === previous && distance < 3) return;
    previous = { x, y, time };
    const push = Math.max(-155, Math.min(155, dx * 95 / Math.max(8, time - from.time)));
    const steps = Math.min(16, Math.max(1, Math.ceil(distance / 10)));
    for (let i = 1; i <= steps; i++) {
      brush(from.x + dx * i / steps, from.y + dy * i / steps, push);
    }
  }, { passive: true });

  let gustX = 0, gustY = 0, lastShake = -Infinity, lastGravity;
  function onMotion(event) {
    if (canvas.hidden || document.hidden || reduced.matches || cascade || !bank.length) return;
    let a = event.acceleration;
    if (a?.x == null) {
      // Some devices only supply readings that include gravity.
      const g = event.accelerationIncludingGravity;
      if (g?.x == null) return;
      const prev = lastGravity;
      lastGravity = g;
      if (!prev) return;
      a = { x: g.x - prev.x, y: g.y - prev.y, z: g.z - prev.z };
    }
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
    const x = a.x * Math.cos(angle) + a.y * Math.sin(angle);
    const y = a.y * Math.cos(angle) - a.x * Math.sin(angle);
    const force = Math.hypot(x, y, a.z ?? 0);
    if (force < 9 || event.timeStamp - lastShake < 280) return;
    lastShake = event.timeStamp;
    const strength = Math.min(1.2, force / 23);
    // Let snow lag behind the phone, in screen coordinates.
    gustX = -x / force * strength * 330;
    gustY = y / force * strength * 230;
    for (const figure of figures) figure.jump(gustX, strength);
    for (let i = 0; i < bank.length; i += 10) {
      brush(i * step, floorY, gustX * 0.75, strength * 2);
    }
  }

  const motion = window.DeviceMotionEvent;
  let motionAllowed = !!motion && !motion.requestPermission;
  if (motion?.requestPermission && navigator.maxTouchPoints) {
    const enable = document.createElement("button");
    enable.className = "text-button";
    enable.type = "button";
    enable.textContent = "ENABLE SHAKE";
    document.getElementById("footerArchiveSummary")?.after(enable);
    enable.addEventListener("click", async () => {
      try {
        motionAllowed = await motion.requestPermission() === "granted";
      } catch {
        motionAllowed = false;
      }
      if (motionAllowed) {
        enable.remove();
        sync();
      } else {
        enable.textContent = "MOTION BLOCKED";
      }
    });
    const showMotionControl = () => { enable.hidden = reduced.matches; };
    reduced.addEventListener("change", showMotionControl);
    showMotionControl();
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (!cascade && now - last < 32) return;
    tick(now);
  }

  // Use the same clock in foreground and background. If Chrome freezes a
  // tab or skips timer callbacks, the next tick includes the missing time.
  function tick(now = performance.now()) {
    const wallTime = Date.now();
    let ms = Math.min(600000, Math.max(0, wallTime - lastTick));
    lastTick = wallTime;
    last = now;
    moveFloor(ms / 1000);
    while (ms > 100) {
      advance(0.1, now - ms, false);
      ms -= 100;
    }
    advance(ms / 1000, now, true);
  }

  function advance(dt, now, paint) {
    if (paint) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
    }
    for (const figure of figures) figure.update(dt, now, paint);
    gustX *= Math.exp(-4 * dt);
    gustY *= Math.exp(-4 * dt);
    const wind = 12 * Math.sin(now / 3900) + 6 * Math.sin(now / 1350);
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.phase += dt * f.frequency;
      const drift = f.sway * Math.sin(f.phase) + wind;
      if (f.target) {
        if (f.target.land(f, drift, dt)) {
          if (f.buildOnly) flakes.splice(i, 1);
          else flakes[i] = recycle();
          continue;
        }
      } else if (f.vy !== undefined) {
        if (!f.powder) f.age += dt;
        f.vy = Math.min(f.speed, f.vy + 320 * dt);
        f.vx *= Math.exp(-1.65 * dt);
        f.x += (f.vx + drift) * dt;
        f.y += f.vy * dt;
        if (f.x < 0 || f.x >= width) {
          flakes.splice(i, 1);
          continue;
        }
      } else {
        f.x = (f.x + dt * (drift + gustX) + width) % width;
        f.y += dt * (f.speed * (1 + 0.1 * Math.cos(f.phase)) + gustY);
      }
      const column = Math.floor(f.x / step);
      if (!f.target && !(f.vy < 0) && f.y + f.radius >= floorY - bank[column]) {
        settle(column, f.size, f.powder);
        if (f.vy !== undefined || f.buildOnly) {
          flakes.splice(i, 1);
        } else {
          flakes[i] = recycle();
        }
        continue;
      }
      if (!paint) continue;
      const x = Math.round(f.x - f.radius), y = Math.round(f.y - f.radius);
      ctx.globalAlpha = f.opacity + 0.1 * Math.sin(f.phase * 1.5);
      if (f.sprite) {
        ctx.drawImage(f.sprite, x, y);
      } else {
        ctx.fillRect(x, y, f.size, f.size);
        if (f.age < 0.7) {
          ctx.fillStyle = f.color;
          ctx.globalAlpha = 1 - f.age / 0.7;
          ctx.fillRect(x, y, f.size, f.size);
          ctx.fillStyle = "#fff";
        }
      }
    }
    if (!paint) return;
    ctx.globalAlpha = 0.97;
    if (cascade) return drawCascade();
    const base = Math.round(floorY);
    for (let i = 0; i < bank.length; i++) {
      const depth = 2 * Math.round(bank[i] / 2);
      if (!depth) continue;
      ctx.fillStyle = "#fff";
      ctx.fillRect(i * step, base - depth, step, depth);
      ctx.fillStyle = "#deefff";
      ctx.fillRect(i * step, base, step, -2 * Math.floor(depth * 0.16));
    }
  }

  function sync() {
    const visible = !reduced.matches && shell.getAttribute("aria-hidden") === "false";
    canvas.hidden = !visible;
    for (const figure of figures) figure.friend.hidden = !visible;
    cancelAnimationFrame(frame);
    clearInterval(backgroundTimer);
    window.removeEventListener("resize", resize);
    window.removeEventListener("devicemotion", onMotion);
    lastGravity = null;
    if (!visible) {
      lastTick = undefined;
      bank = [];
      flakes = [];
      for (const figure of figures) figure.resetFriend();
      return;
    }
    if (!bank.length || width !== canvas.clientWidth || height !== canvas.clientHeight) resize();
    lastTick ??= Date.now();
    tick();
    if (document.hidden) {
      backgroundTimer = setInterval(tick, 1000);
      return;
    }
    window.addEventListener("resize", resize);
    if (motionAllowed) window.addEventListener("devicemotion", onMotion);
    frame = requestAnimationFrame(draw);
  }

  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
  new MutationObserver(sync).observe(shell, { attributeFilter: ["aria-hidden"] });
  sync();
})();
