"use strict";
const $ = (id) => document.getElementById(id),
  board = $("board"),
  ctx = board.getContext("2d"),
  { Bodies, Body, Engine, Composite, Collision } = Matter;
const shapes = [
  ["Block", 40, 40, "#ffbb46"],
  ["Pillar", 40, 80, "#25b9ac"],
  ["Beam", 120, 20, "#589bf0"],
  ["Roof", 80, 60, "#ff7358"],
  ["Brick", 80, 40, "#ffa34b"],
  ["Ball", 40, 40, "#a084ec"],
  ["Wheel", 40, 40, "#24344b"],
];
const piece = (t, x, y) => ({ t, x, y, a: 0 });
function castle() {
  let list = [piece(2, 0, -90), piece(4, 0, -120), piece(3, 0, -170)];
  for (let x of [-1, 1])
    list.push(
      piece(1, x * 40, -40),
      piece(4, x * 100, -20),
      piece(4, x * 100, -60),
      piece(1, x * 100, -120),
      piece(3, x * 100, -190),
    );
  return list;
}
let project = { name: "Sunny Castle", parts: castle() },
  selected = -1,
  past = [],
  future = [],
  engine,
  paused = false,
  sound = true,
  snap = true,
  grid = true;
let W,
  H,
  z,
  cx,
  ground,
  drag,
  ghost,
  invalid,
  points = new Map(),
  pinch;
const clone = (o) => JSON.parse(JSON.stringify(o)),
  parts = () => project.parts;
function body(p) {
  let [, w, h] = shapes[p.t],
    b =
      p.t >= 5
        ? Bodies.circle(p.x, p.y, 20, { restitution: 0.45 })
        : p.t === 3
          ? Bodies.fromVertices(p.x, p.y + 10, [
              { x: 0, y: -30 },
              { x: 40, y: 30 },
              { x: -40, y: 30 },
            ])
          : Bodies.rectangle(p.x, p.y, w, h);
  finishBody(b, p);
  Body.rotate(b, p.a, p);
  return b;
}
function paint(c, p, active = false) {
  let [, w, h, color] = shapes[p.t],
    x = -w / 2,
    y = -h / 2;
  if (p.mat) color = materials[p.mat][0] || color;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.a);
  c.beginPath();
  if (p.t === 3) {
    c.moveTo(0, y);
    c.lineTo(w / 2, h / 2);
    c.lineTo(x, h / 2);
    c.closePath();
  } else if (p.t >= 5) c.arc(0, 0, 20, 0, 7);
  else c.roundRect(x, y, w, h, 4);
  c.fillStyle = color;
  c.fill();
  c.lineJoin = "round";
  c.strokeStyle = active ? "#103354" : "#572a183d";
  c.lineWidth = active ? 4 : 1.5;
  c.stroke();
  c.clip();
  if (p.t === 6) {
    wheel(c);
    c.restore();
    return;
  }
  c.fillStyle = "#52211429";
  c.fillRect(x, h / 2 - 6, w, 6);
  c.fillStyle = "#ffffff55";
  c.fillRect(x, y, w, 4);
  if (p.t >= 5) {
    c.beginPath();
    c.arc(-6, -7, 5, 0, 7);
    c.fill();
  } else {
    c.strokeStyle = "#61290721";
    c.lineWidth = 1.3;
    for (let i = y + 10; i < h / 2 - 4; i += 12) {
      c.beginPath();
      c.moveTo(x, i);
      c.bezierCurveTo(x + w * 0.4, i - 5, w * 0.19, i + 6, w / 2, i);
      c.stroke();
    }
    c.beginPath();
    c.ellipse(-w * 0.14, h * 0.13, 5, 2, 0, 0, 7);
    c.stroke();
  }
  c.restore();
}
function draw() {
  const theme = project.theme || "Meadow",
    palette = themes[theme];
  let bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, palette[0]);
  bg.addColorStop(1, palette[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  function oval(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, 7);
    ctx.fill();
  }
  oval(W * 0.82, H * 0.21, 29, 29, "#ffda71");
  for (let x of [W * 0.13, W * 0.88])
    for (let i of [-1, 0, 1])
      oval(
        x + i * 24,
        H * 0.26 + Math.abs(i) * 9,
        25,
        i ? 12 : 21,
        "#ffffffd9",
      );
  oval(0, ground + 15, W * 0.63, 105, palette[2]);
  oval(W, ground + 20, W * 0.69, 92, palette[3]);
  ctx.fillStyle = palette[4];
  ctx.fillRect(0, ground, W, H);
  ctx.fillStyle = palette[5];
  ctx.fillRect(0, ground, W, 9);
  scenery(theme, palette);
  road();
  if (grid && !engine) {
    ctx.fillStyle = "#23527642";
    let step = z * 20;
    for (let x = cx % step; x < W; x += step)
      for (
        let y = Math.min(
          ground - step,
          (ground % step) + Math.floor(H / step) * step,
        );
        y > 0;
        y -= step
      )
        ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  ctx.save();
  ctx.translate(cx, ground);
  ctx.scale(z, z);
  parts().forEach((p, i) => {
    if (engine) {
      let b = lab ? pose(i) : engine.world.bodies[i],
        d = p.t === 3 ? 10 : 0;
      paint(ctx, {
        ...p,
        x: b.position.x + d * Math.sin(b.angle),
        y: b.position.y - d * Math.cos(b.angle),
        a: b.angle,
      });
    } else if (!ghost || i !== drag?.index) paint(ctx, p, i === selected);
  });
  drawLinks(ctx, !!engine);
  mountDetails();
  if (lab) effects();
  if (lesson) outline();
  if (ghost && drag?.touch) {
    ctx.save();
    ctx.strokeStyle = "#153958";
    ctx.lineWidth = 2 / z;
    ctx.setLineDash([4 / z, 3 / z]);
    ctx.beginPath();
    ctx.moveTo(ghost.x, ghost.y);
    ctx.lineTo(drag.touch.x, drag.touch.y);
    ctx.stroke();
    ctx.restore();
  }
  if (ghost) {
    ctx.globalAlpha = invalid ? 0.45 : 0.9;
    paint(ctx, ghost, true);
    if (invalid) {
      ctx.fillStyle = "#ba1822";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText("×", ghost.x - 10, ghost.y + 10);
    }
  }
  ctx.restore();
}
function fit() {
  let bounds =
      lab?.bounds || (lesson?.steps || parts()).map((p) => body(p).bounds),
    lo = Math.min(-100, ...bounds.map((b) => b.min.x)),
    hi = Math.max(100, ...bounds.map((b) => b.max.x)),
    height = Math.max(160, ...bounds.map((b) => -b.min.y));
  ground = H - (H < 350 ? 60 : 125);
  z = Math.max(
    0.05,
    Math.min(2, (W - 54) / (hi - lo), (ground - (H < 350 ? 55 : 88)) / height),
  );
  cx = W / 2 - ((lo + hi) * z) / 2;
  draw();
}
new ResizeObserver(() => {
  W = board.clientWidth;
  H = board.clientHeight;
  let r = Math.min(devicePixelRatio, 3);
  board.width = W * r;
  board.height = H * r;
  ctx.scale(r, r);
  fit();
}).observe(board);
function ui(message) {
  for (const button of $("tray").children) button.disabled = !!engine;
  $("title").textContent = project.name + " · " + parts().length + " pieces";
  $("edit").hidden = selected < 0 || !!engine;
  $("undo").disabled = !!engine || !past.length;
  $("redo").disabled = !!engine || !future.length;
  $("save").disabled = !!engine;
  $("test").textContent = engine ? "↶ Build" : "▶︎ Test";
  $("pause").hidden = !engine;
  $("pause").textContent = paused ? "Resume" : "Pause";
  for (let id of ["grid", "snap"]) {
    $(id).hidden = !!engine;
    $(id).setAttribute("aria-pressed", id === "grid" ? grid : snap);
  }
  $("tip").textContent =
    message ||
    (engine
      ? "Watch what moves. Build restores your design."
      : selected >= 0
        ? "Drag to move, or tap the sky to let go."
        : "Drag a piece. On touchscreens it floats above your finger.");
  $("save").hidden = false;
  $("copy").disabled = false;
  guideUI(message);
  taskUI(message);
  labUI();
  constructionUI();
  motorBar();
  const inActivity = !!lesson || challenge >= 0 || !!lab;
  $("playHome").hidden = !inActivity;
  $("menu").textContent = inActivity ? "‹ Back" : "☰";
  $("menu").setAttribute("aria-label", inActivity ? "Back" : "Menu");
  const portrait = $("hint").firstElementChild;
  const mood = engine
    ? "surprised"
    : message
      ? "encouraging"
      : lesson || challenge >= 0
        ? "thinking"
        : "";
  if (mood) portrait.replaceWith(archie(mood));
  else if (portrait.tagName !== "IMG") {
    const img = new Image();
    img.src = "icon-192.png";
    img.alt = "Archie";
    portrait.replaceWith(img);
  }
  draw();
}
let audio;
function beep(freq = 480) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = freq;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.value = 0.05;
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.13);
  o.start();
  o.stop(audio.currentTime + 0.14);
}
function change(next, index = -1) {
  past.push(parts());
  if (past.length > 80) past.shift();
  future = [];
  project.parts = next;
  selected = index;
  beep();
  ui();
  draft();
}
function historyMove(from, to) {
  if (!from.length) return;
  to.push(parts());
  project.parts = from.pop();
  selected = -1;
  ui();
  draft();
}
$("undo").onclick = () => historyMove(past, future);
$("redo").onclick = () => historyMove(future, past);
$("grid").onclick = () => {
  grid = !grid;
  ui();
};
$("snap").onclick = () => {
  snap = !snap;
  ui();
};
$("fit").onclick = fit;
function zoom(scale, x = W / 2, y = H / 2) {
  if (lesson) return;
  let ratio = Math.min(4, Math.max(0.05, z * scale)) / z;
  cx = x + (cx - x) * ratio;
  ground = y + (ground - y) * ratio;
  z *= ratio;
  draw();
}
$("plus").onclick = () => zoom(1.25);
$("minus").onclick = () => zoom(0.8);
board.onwheel = (e) => {
  e.preventDefault();
  zoom(e.deltaY > 0 ? 0.9 : 1.1, e.offsetX, e.offsetY);
};
function blocked(p, index) {
  let b = body(p);
  return (
    b.bounds.max.y > 0.01 ||
    parts().some(
      (q, i) =>
        i !== index && (Collision.collides(b, body(q))?.depth || 0) > 0.05,
    )
  );
}
function place(p, index) {
  if (challenge >= 0 && index < 0 && remaining(p.t) <= 0)
    return ui("You have used all of that piece.");
  if (blocked(p, index)) return ui("That space is taken. Try another spot.");
  let next = parts().slice(),
    i = index < 0 ? next.length : index;
  next[i] = p;
  change(next, i);
}
function add(p) {
  let start = p.y;
  for (let i = 0; i < 80; i++) {
    p.y = start - i * 20;
    if (!blocked(p, -1)) {
      place(p, -1);
      if (ground + p.y * z < 60 || cx + p.x * z < 0 || cx + p.x * z > W) fit();
      return;
    }
  }
  ui("Try dragging a piece into open space.");
}
$("copy").onclick = () => {
  let p = parts()[selected];
  add({ ...p, links: [], x: p.x + 40 });
};
$("remove").onclick = removePiece;
$("rotate").onclick = () => {
  let p = parts()[selected],
    q = { ...p, a: p.a + Math.PI / 2 };
  q.y -= Math.max(0, body(q).bounds.max.y);
  place(q, selected);
};
function offset(e) {
  let r = board.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function world(s) {
  return { x: (s.x - cx) / z, y: (s.y - ground) / z };
}
function distance() {
  let [a, b] = points.values();
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
}
function down(e, t) {
  if (e.button !== 0 || points.size >= 2) return;
  if (lesson && (!target() || points.size)) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  let s = offset(e),
    w = world(s);
  points.set(e.pointerId, s);
  if (points.size === 2) {
    drag = ghost = null;
    pinch = distance();
    return;
  }
  if (engine && t !== undefined) return;
  let index =
    t === undefined && !engine && !lesson
      ? parts().findLastIndex((p) =>
          Matter.Vertices.contains(body(p).vertices, w),
        )
      : -1;
  if (joining && t === undefined) {
    points.delete(e.pointerId);
    return connect(index);
  }
  joining = null;
  let p =
    index >= 0 ? parts()[index] : t === undefined ? null : piece(t, w.x, w.y);
  if (t !== undefined && !lesson && challenge < 0 && t !== 6) p.mat = material;
  drag = { s, w, index, p, cx, ground, t };
}
board.onpointerdown = (e) => down(e);
shapes.forEach(([name, w, h], t) => {
  let b = document.createElement("button"),
    c = document.createElement("canvas");
  c.width = 144;
  c.height = 88;
  let g = c.getContext("2d");
  g.translate(72, 44);
  let scale = Math.min(122 / w, 72 / h);
  g.scale(scale, scale);
  paint(g, piece(t, 0, 0));
  b.append(c, name);
  $("tray").append(b);
  b.onpointerdown = (e) => down(e, t);
  b.onclick = (e) => {
    if (!e.detail && !engine) quick(t);
  };
});
function quick(t) {
  if (lesson) return attempt(t);
  let h = shapes[t][2];
  const p = piece(t, Math.round((W / 2 - cx) / z / 20) * 20, -h / 2);
  if (challenge < 0 && t !== 6) p.mat = material;
  add(p);
}
window.onpointermove = (e) => {
  if (!points.has(e.pointerId)) return;
  let s = offset(e);
  points.set(e.pointerId, s);
  if (points.size === 2) {
    let d = distance();
    zoom(d / pinch);
    pinch = d;
    return;
  }
  if (!drag) return;
  let { p, w, index } = drag,
    dx = s.x - drag.s.x,
    dy = s.y - drag.s.y;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true;
  if (!p) {
    if (lesson) return;
    cx = drag.cx + dx;
    ground = drag.ground + dy;
    return draw();
  }
  ghost = { ...p, x: p.x + dx / z, y: p.y + dy / z };
  if (e.pointerType === "touch") {
    drag.touch = world(s);
    // Keep the piece above the contact point, including when moving an existing piece.
    let b = body(ghost).bounds;
    let lift = Math.min(110, 32 + (b.max.y - ghost.y) * z);
    ghost.x = drag.touch.x;
    ghost.y = Math.max(
      -ground / z + ghost.y - b.min.y,
      drag.touch.y - lift / z,
    );
    if (lesson && near(drag.touch) && !near(ghost))
      ghost = { ...target(), t: p.t };
    if (!lesson && (snap || challenge >= 0)) {
      // Favor block-width increments on touch, with finer steps for narrow beams.
      const step = ghost.t === 2 ? 10 : 20;
      ghost.x = Math.round(ghost.x / step) * step;
      const bottom = body(ghost).bounds.max.y;
      let snapped = Math.round(bottom / 20) * 20;
      for (let [i, q] of parts().entries()) {
        if (i === index) continue;
        let support = body(q).bounds;
        if (
          ghost.x >= support.min.x - 10 &&
          ghost.x <= support.max.x + 10 &&
          Math.abs(bottom - support.min.y) * z < 14
        )
          snapped = support.min.y;
      }
      ghost.y += snapped - bottom;
    }
    if (
      !lesson &&
      (snap || challenge >= 0) &&
      Math.abs(body(ghost).bounds.max.y * z) < 12
    )
      ghost.y -= body(ghost).bounds.max.y;
  }
  if (lesson) {
    invalid = ghost.t !== target().t || !near(ghost);
    return draw();
  }
  if (snap || challenge >= 0) {
    let bounds = body(ghost).bounds;
    for (let axis of ["x", "y"]) {
      let v = bounds.min[axis],
        delta = Math.round(v / 10) * 10 - v;
      for (let [i, q] of parts().entries()) {
        if (index === i) continue;
        let b = body(q).bounds;
        for (let d of [b.max[axis] - v, b.min[axis] - bounds.max[axis]])
          if (Math.abs(d) < Math.abs(delta) + 0.001) delta = d;
      }
      ghost[axis] += delta;
    }
  }
  ghost.y -= Math.max(0, body(ghost).bounds.max.y);
  invalid = blocked(ghost, index);
  if (drag.touch && invalid && (snap || challenge >= 0)) {
    // A small overlap is often the finger overshooting the top of a support.
    let b = body(ghost).bounds;
    for (let q of parts()) {
      let rise = b.max.y - body(q).bounds.min.y;
      if (
        rise > 0 &&
        rise * z <= 16 &&
        !blocked({ ...ghost, y: ghost.y - rise }, index)
      ) {
        ghost.y -= rise;
        invalid = false;
        break;
      }
    }
  }
  draw();
};
window.onpointercancel = () => {
  points.clear();
  drag = ghost = null;
  draw();
};
window.onpointerup = (e) => {
  if (!points.delete(e.pointerId) || !drag) return;
  let d = drag,
    p = ghost;
  drag = ghost = null;
  if (lesson) {
    if (d.t !== undefined) return attempt(d.t, p);
    if (chosen) return attempt(target().t, world(offset(e)));
    return ui("Choose the matching piece below first.");
  }
  if (p) {
    let s = offset(e);
    if (s.y < 0 || s.y > H + (d.touch ? 55 : 0) || s.x < 0 || s.x > W)
      return draw();
    return place(p, d.index);
  }
  if (!d.moved && d.t !== undefined) return quick(d.t);
  if (!d.moved) selected = d.index;
  ui();
};
let frame, last;
$("help").onclick = () => ui(missions[challenge][3]);
function tick(time) {
  if (!engine || paused) return;
  if (lab) return labTick(time);
  if (time - last >= 15) {
    Engine.update(engine, 1000 / 60);
    followDrive();
    if (challenge >= 0 && ++ticks >= 150) return checkGoal();
    last = time;
    draw();
  }
  frame = requestAnimationFrame(tick);
}
function stop() {
  cancelAnimationFrame(frame);
  if (lab) {
    ({ cx, z, ground } = lab.view);
    lab = null;
  }
  const tracked = engine?.motor && parts().some((p) => p.motion === "Drive");
  engine = null;
  if (tracked) fit();
  paused = false;
  selected = -1;
  ui();
}
$("test").onclick = () => {
  if (engine) return stop();
  ticks = 0;
  if (challenge >= 0 && parts().length !== missions[challenge][2].length)
    return ui("Use every piece in your kit, then tap Test.");
  if (!parts().length) return ui("Add your first piece before testing.");
  selected = -1;
  engine = Engine.create({ enableSleeping: true, positionIterations: 12 });
  Composite.add(engine.world, [
    ...parts().map(body),
    Bodies.rectangle(0, 100, 1000000, 200, { isStatic: true }),
  ]);
  assemble();
  last = 0;
  beep(720);
  ui();
  frame = requestAnimationFrame(tick);
};
$("pause").onclick = () => {
  if (
    lab &&
    paused &&
    lab.cursor === lab.frames.length - 1 &&
    (lab.replay || lab.age === 360)
  )
    return replayLab();
  last = 0;
  paused = !paused;
  if (paused) cancelAnimationFrame(frame);
  else frame = requestAnimationFrame(tick);
  ui();
};
const modal = $("modal"),
  panel = $("panel");
let openedAt = 0;
// Keep return destinations as functions so progress and saved builds are fresh.
let route = null,
  trail = [],
  restoring = false,
  groupName = "";
function dialog(title, render = null) {
  if (!modal.open) {
    trail = [];
    route = null;
  }
  if (!restoring && route && route.render !== render) {
    const old = trail.findIndex((r) => r.render === render);
    if (old >= 0) trail.length = old;
    else trail.push({ ...route, scroll: modal.scrollTop });
  }
  if (render === menu) {
    trail = [];
    groupName = restoring ? groupName : "";
  }
  route = render ? { render } : null;
  $("home").hidden = render === menu;
  $("menuTitle").hidden = render !== menu;
  $("back").hidden = render === menu;
  $("close").setAttribute(
    "aria-label",
    render === menu ? "Close menu" : "Close",
  );
  panel.className = render === menu ? "mainMenu" : "";
  modal.scrollTop = 0;

  panel.replaceChildren();
  let h = document.createElement("h2");
  h.textContent = title;
  panel.append(h);
  if (!modal.open) {
    modalPointerDown = false;
    openedAt = performance.now();
    modal.showModal();
  }
}
function button(text, fn, parent = panel) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  parent.append(b);
  return b;
}
$("close").onclick = () => modal.close();
modal.addEventListener(
  "click",
  (e) => {
    if (
      e.isTrusted &&
      e.detail &&
      performance.now() - openedAt < 350 &&
      !modalPointerDown
    ) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
    modalPointerDown = false;
  },
  true,
);
let modalPointerDown = false;
modal.addEventListener("pointerdown", () => (modalPointerDown = true));
modal.onclick = (e) => {
  if (e.target === modal) {
    let r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
function draft() {
  if (challenge >= 0) return keep();
  try {
    localStorage.setItem("little-architect-draft", JSON.stringify(project));
  } catch {
    $("tip").textContent =
      "Auto-save unavailable. Use Save or download a picture.";
  }
}
function openProject(p) {
  project = clone(p);
  past = [];
  future = [];
  stop();
  fit();
  draft();
  modal.close();
}
function replace(p) {
  if (parts().length) {
    dialog("Replace the current build?");
    panel.append("Save first to keep a copy in My Creations.");
    button("Save first", save);
    button("Replace", () => openProject(p));
  } else openProject(p);
}
function image() {
  let c = document.createElement("canvas");
  c.width = 960;
  c.height = 720;
  let g = c.getContext("2d"),
    boxes = parts().map((p) => body(p).bounds);
  let lo = Math.min(0, ...boxes.map((b) => b.min.x)),
    hi = Math.max(0, ...boxes.map((b) => b.max.x)),
    top = Math.min(-100, ...boxes.map((b) => b.min.y));
  let k = Math.min(4, 860 / (hi - lo), 590 / -top);
  g.fillStyle = "#d6f2ff";
  g.fillRect(0, 0, 960, 720);
  g.fillStyle = "#8fcc98";
  g.fillRect(0, 640, 960, 80);
  g.translate(480 - (k * (lo + hi)) / 2, 640);
  g.scale(k, k);
  parts().forEach((p) => paint(g, p));
  drawLinks(g, false);
  return c.toDataURL();
}
const db = new Promise((resolve, reject) => {
  let req = indexedDB.open("little-architect", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("builds", { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = reject;
});
db.catch(() => {});
async function store(action, value) {
  try {
    let database = await db;
    return await new Promise((resolve, reject) => {
      let tx = database.transaction("builds", "readwrite"),
        table = tx.objectStore("builds"),
        req = action === "getAll" ? table.getAll() : table[action](value);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = reject;
    });
  } catch {
    dialog("Storage unavailable");
    panel.append("Check browser storage or use Download PNG in the menu.");
    return null;
  }
}
function save() {
  dialog("Save creation");
  let input = document.createElement("input");
  input.maxLength = 42;
  input.value = project.name;
  input.setAttribute("aria-label", "Project name");
  panel.append(input);
  async function write(id) {
    let p = {
      name: input.value.trim() || "My build",
      parts: parts(),
      theme: project.theme,
      id: id || Date.now(),
    };
    if (await store("put", p)) {
      project = p;
      draft();
      modal.close();
      ui("Saved in My Creations on this device.");
    }
  }
  button(project.id ? "Update creation" : "Save to My Creations", () =>
    write(project.id),
  ).className = "primary";
  if (project.id) button("Save a copy", () => write());
}
$("save").onclick = save;
async function gallery() {
  dialog("My Creations", gallery);
  const page = route;
  let list = await store("getAll");
  if (route !== page || !modal.open) return;
  if (!list) return;
  if (!list.length) panel.append("Tap Save to keep your first creation here.");
  for (let p of list.reverse()) {
    let row = document.createElement("article"),
      name = document.createElement("b"),
      img = document.createElement("img");
    name.textContent = p.name;
    let current = project;
    project = p;
    img.src = image();
    project = current;
    row.append(img, name);
    panel.append(row);
    button("Open", () => replace(p), row);
    button("Share", () => exportBuild(p, true), row);
    button("Export", () => exportBuild(p), row);
    button(
      "Duplicate",
      async () => {
        if (
          await store("put", { ...p, id: Date.now(), name: p.name + " copy" })
        )
          gallery();
      },
      row,
    );
    button(
      "Delete",
      () => {
        dialog("Delete " + p.name + "?");
        button("Cancel", gallery);
        button("Delete", async () => {
          if ((await store("delete", p.id)) !== null) {
            if (project.id === p.id) {
              delete project.id;
              draft();
            }
            gallery();
          }
        });
      },
      row,
    );
  }
}
function goHome() {
  joining = null;
  if (lesson) leave();
  else if (challenge >= 0) exitChallenge();
  else if (engine) stop();
  selected = -1;
  ui();
  menu();
}
function goBack() {
  const dest = trail.pop();
  if (!dest) {
    if (lesson || challenge >= 0) {
      if (route?.render === library || route?.render === challenges)
        return goHome();
      return lesson ? library() : challenges();
    }
    if (lab) {
      stop();
      return modal.close();
    }
    return goHome();
  }
  restoring = true;
  try {
    dest.render();
  } finally {
    restoring = false;
  }
  modal.scrollTop = dest.scroll;
}
$("home").onclick = $("playHome").onclick = goHome;
$("back").onclick = goBack;
$("menu").onclick = () => {
  if (lab) {
    stop();
    return;
  }
  if (lesson) return library();
  if (challenge >= 0) return challenges();
  goHome();
};
function menu() {
  dialog("Little Architect", menu);
  let quick = document.createElement("div");
  quick.className = "quick";
  panel.append(quick);
  const shortcut = (name, icon, fn) => {
    const b = button(name, fn, quick),
      mark = document.createElement("span");
    mark.setAttribute("aria-hidden", "true");
    if (icon) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
        path = document.createElementNS(svg.namespaceURI, "path");
      svg.setAttribute("viewBox", "0 0 32 32");
      path.setAttribute("d", icon);
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "2.3");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("fill", "none");
      svg.append(path);
      mark.append(svg);
    }
    b.prepend(mark);
  };
  shortcut("Free Build", "M3 15L16 4L29 15H26V28H19V19H13V28H6V15Z", () =>
    modal.close(),
  );
  shortcut("Learn with Archie", "", library);
  shortcut(
    "Challenges",
    "M9 4H23V12C23 23 9 23 9 12ZM9 7H3Q3 16 10 16M23 7H29Q29 16 22 16M16 20V27M9 28H23",
    challenges,
  );
  shortcut(
    "My Creations",
    "M3 8Q3 6 5 6H13L16 10H27Q29 10 29 12V25Q29 27 27 27H5Q3 27 3 25ZM3 14H29",
    gallery,
  );
  const groups = [];
  function group(label, items) {
    const box = document.createElement("details"),
      summary = document.createElement("summary");
    summary.textContent = label;
    box.append(summary);
    panel.append(box);
    groups.push(box);
    box.open = label === groupName;
    for (const [name, action] of items) button(name, action, box);
    box.ontoggle = () => {
      if (!box.isConnected) return;
      if (box.open) {
        for (const other of groups) if (other !== box) other.open = false;
        groupName = label;
        if (
          box.getBoundingClientRect().bottom >
          modal.getBoundingClientRect().bottom
        )
          modal.scrollTop +=
            box.getBoundingClientRect().top -
            $("way").getBoundingClientRect().bottom -
            6;
      } else if (groupName === label) groupName = "";
    };
  }
  group("Build & explore", [
    ["New build", () => replace({ name: "My build", parts: [] })],
    ["A World of Possibilities", worlds],
    ["Change scenery", chooseTheme],
    ["Advanced Construction", workshop],
    [
      "Try Sunny Castle",
      () => replace({ name: "Sunny Castle", parts: castle() }),
    ],
  ]);
  group("Learn & experiment", [
    ["Learning Center", center],
    ["Physics Lab", () => configureLab()],
    ["Achievements", awards],
  ]);
  group("Save & share", [
    ["Save creation", save],
    ["Share project", () => exportBuild(project, true)],
    ["Import project", importBuild],
    ["Export project", () => exportBuild(project)],
    [
      "Download PNG",
      () => {
        const a = document.createElement("a");
        a.download = project.name + ".png";
        a.href = image();
        a.click();
        modal.close();
      },
    ],
  ]);
  group("Help & settings", [
    ["How to play", welcome],
    [
      "Sound " + (sound ? "on" : "off"),
      (e) => {
        sound = !sound;
        try {
          localStorage.setItem("la-muted", sound ? "no" : "yes");
        } catch {}
        beep();
        e.currentTarget.textContent = "Sound " + (sound ? "on" : "off");
      },
    ],
    [
      "Install app",
      () => {
        dialog("Install Little Architect");
        panel.append(
          "On iPhone, open in Safari, tap Share and choose Add to Home Screen. On Android, choose Install app or Add to Home screen in the browser menu. Open once online for offline play. Saves stay in this browser or installed app.",
        );
      },
    ],
    ["Refresh", hardRefresh],
  ]);
  const version = document.createElement("small");
  version.textContent = "Little Architect · v2.1";
  panel.append(version);
}
function welcome() {
  dialog("How to play", welcome);
  let img = document.createElement("img");
  img.src = "icon-192.png";
  panel.prepend(img);
  panel.append(
    "Hi, I’m Archie! Can you make a taller castle? Tap or drag pieces onto the grid. Tap a block to change it. Drag the sky to move around and pinch to zoom.",
  );
  let p = document.createElement("p");
  p.textContent =
    "Tap Test to turn on gravity. Tap Build to get all your pieces back.";
  panel.append(p);
  button("Let’s build", () => modal.close()).className = "primary";
  button("Learn with Archie", library);
  button("See all activities", goHome);
}
let lesson = null,
  freeSession,
  chosen = false,
  records = {},
  persistent = true;
const progressKey = "little-architect-lessons-v1";
try {
  records = JSON.parse(localStorage.getItem(progressKey)) || {};
} catch {
  persistent = false;
}
const target = () => lesson?.steps[parts().length];
function track() {
  const old = records[lesson.name];
  records[lesson.name] = { step: parts().length, done: old?.done || !target() };
  try {
    localStorage.setItem(progressKey, JSON.stringify(records));
  } catch {
    persistent = false;
  }
}
function library() {
  dialog("Learn with Archie", library);
  modal.scrollTop = 0;
  const n = lessons.filter((l) => records[l.name]?.done).length;
  panel.append(
    n +
      " of 10 complete" +
      (persistent ? " · Saved on this device" : " · Session only"),
  );
  let meter = document.createElement("progress");
  meter.max = 10;
  meter.value = n;
  meter.setAttribute("aria-label", "Projects completed");
  panel.append(meter);
  lessons.forEach((l, i) => {
    let r = records[l.name],
      step = r?.step || 0,
      total = l.steps.length;
    let b = button("", () => start(l, step === total ? 0 : step));
    b.className = "lesson";
    let c = document.createElement("canvas");
    c.width = 120;
    c.height = 94;
    let g = c.getContext("2d"),
      s = Math.min(
        0.39,
        84 / Math.max(...l.steps.map((p) => -body(p).bounds.min.y)),
      );
    g.translate(60, 90);
    g.scale(s, s);
    l.steps.forEach((p) => paint(g, p));
    let title = document.createElement("span"),
      status = document.createElement("small");
    title.textContent = i + 1 + ". " + l.name;
    status.textContent =
      (r?.done ? "✓ Complete · " : "") +
      (step === total
        ? "Play again"
        : step
          ? "Resume · " + step + "/" + total
          : total + " steps");
    title.append(status);
    b.append(c, title);
  });
  button("Back to Free Build", leave);
}
function start(l, count = 0) {
  if (!lesson) freeSession = { project, past, future };
  lesson = l;
  chosen = false;
  document.body.classList.add("guided");
  project = { name: l.name, parts: l.steps.slice(0, count) };
  past = [];
  future = [];
  stop();
  fit();
  modal.close();
}
function leave() {
  if (lesson) {
    lesson = null;
    document.body.classList.remove("guided");
    ({ project, past, future } = freeSession);
    stop();
    fit();
  }
  modal.close();
}
function guideUI(message) {
  let p = target();
  for (let id of ["projects", "clue"]) $(id).hidden = !lesson;
  for (let id of ["undo", "redo", "save", "zoom", "test"])
    $(id).hidden = !!lesson;
  if (!lesson) {
    for (let b of $("tray").children) b.classList.remove("chosen");
    return;
  }
  for (let id of ["grid", "snap", "pause"]) $(id).hidden = true;
  $("title").textContent =
    lesson.name + " · " + parts().length + "/" + lesson.steps.length;
  $("tip").textContent =
    message ||
    (!p
      ? "You did it! Try gravity or pick another project."
      : chosen
        ? "Tap the dashed shape to place your piece."
        : "Step " +
          (parts().length + 1) +
          " · Find the " +
          shapes[p.t][0].toLowerCase() +
          " and drag it to the outline.");
  $("clue").textContent = p ? "Hint" : engine ? "↶ Build" : "▶︎ Test";
  [...$("tray").children].forEach((b, i) => {
    b.disabled = !p;
    b.classList.toggle("chosen", chosen && i === p?.t);
  });
}
function outline() {
  let p = target();
  if (!p) return;
  ctx.save();
  ctx.globalAlpha = 0.38;
  paint(ctx, p);
  ctx.globalAlpha = 1;
  let [, w, h] = shapes[p.t];
  ctx.translate(p.x, p.y);
  ctx.beginPath();
  if (p.t === 3) {
    ctx.moveTo(0, -30);
    ctx.lineTo(40, 30);
    ctx.lineTo(-40, 30);
    ctx.closePath();
  } else if (p.t >= 5) ctx.arc(0, 0, 20, 0, 7);
  else ctx.rect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 2 / z;
  ctx.strokeStyle = "#133555";
  ctx.setLineDash([6 / z, 4 / z]);
  ctx.stroke();
  ctx.restore();
}
function near(p) {
  let q = target();
  if (!q) return false;
  let [, w, h] = shapes[q.t];
  return (
    Math.abs(p.x - q.x) <= Math.max(w * 0.54, 22 / z) &&
    Math.abs(p.y - q.y) <= Math.max(h * 0.54, 22 / z)
  );
}
function attempt(t, pos) {
  let p = target();
  if (!p) return;
  if (t !== p.t) {
    chosen = false;
    return ui(
      "That’s a " +
        shapes[t][0].toLowerCase() +
        ". Look for the " +
        shapes[p.t][0].toLowerCase() +
        " instead.",
    );
  }
  chosen = true;
  if (!pos) return ui();
  if (!near(pos)) return ui("Right piece! Tap inside the dashed outline.");
  parts().push(p);
  chosen = false;
  track();
  beep(440 + parts().length * 30);
  ui();
  if (target()) return;
  dialog(lesson.name + " complete!");
  let stars = document.createElement("div");
  stars.className = "award";
  stars.textContent = "★ ★ ★";
  panel.prepend(stars);
  panel.prepend(archie("celebrating"));
  panel.append(lesson.lesson);
  const count = lessons.filter((l) => records[l.name]?.done).length;
  panel.append(
    count === 10
      ? "You built all ten projects!"
      : count + " of 10 projects complete.",
  );
  if (!persistent) panel.append("Progress is available only for this session.");
  let next = lessons
    .slice(lessons.indexOf(lesson) + 1)
    .concat(lessons)
    .find((l) => !records[l.name]?.done);
  button("Test my build", () => {
    modal.close();
    $("test").click();
  }).className = "primary";
  if (next)
    button("Next · " + next.name, () =>
      start(next, records[next.name]?.step || 0),
    );
  button("All projects", library);
}
$("projects").onclick = library;
$("clue").onclick = () => {
  let p = target();
  if (!p) return $("test").click();
  chosen = true;
  let where = p.x < 0 ? "left" : p.x > 0 ? "right" : "middle";
  ui(
    "I picked the " +
      shapes[p.t][0].toLowerCase() +
      ". Tap the outline " +
      (Math.abs(body(p).bounds.max.y) < 1
        ? "on the ground"
        : "above the base") +
      ", " +
      where +
      ".",
  );
};

bindLab();
$("join").onclick = workshop;
$("tools").onclick = () => {
  selected = -1;
  ui();
  workshop();
};
let first = true;
try {
  sound = localStorage.getItem("la-muted") !== "yes";
  let saved = localStorage.getItem("little-architect-draft");
  if (saved) {
    project = JSON.parse(saved);
    first = false;
  }
} catch {}
W = board.clientWidth;
H = board.clientHeight;
fit();
ui();
if (first) {
  welcome();
  draft();
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => ui("Offline setup failed. Reopen online to retry."));
async function hardRefresh() {
  dialog("Checking GitHub…");
  panel.append("Looking for the latest Little Architect files.");
  try {
    if (!navigator.serviceWorker?.controller)
      throw Error("Open the game online once, then try Refresh again.");
    const reg = await navigator.serviceWorker.getRegistration();
    const channel = new MessageChannel();
    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(Error("Refresh timed out. Please try again.")),
        45000,
      );
      channel.port1.onmessage = (e) => {
        clearTimeout(timeout);
        resolve(e.data);
      };
      navigator.serviceWorker.controller.postMessage("refresh", [
        channel.port2,
      ]);
    });
    if (result.error) throw Error(result.error);
    await reg.update().catch(() => {});
    location.replace("./?revision=" + result.sha);
  } catch (error) {
    dialog("Couldn’t refresh");
    panel.append(error.message + " Your builds are still here.");
    button("Try again", hardRefresh);
    button("Keep playing", () => modal.close());
  }
}
