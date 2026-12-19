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
      p.t === 5
        ? Bodies.circle(p.x, p.y, 20, { restitution: 0.45 })
        : p.t === 3
          ? Bodies.fromVertices(p.x, p.y + 10, [
              { x: 0, y: -30 },
              { x: 40, y: 30 },
              { x: -40, y: 30 },
            ])
          : Bodies.rectangle(p.x, p.y, w, h);
  Body.rotate(b, p.a, p);
  return b;
}
function paint(c, p, active = false) {
  let [, w, h, color] = shapes[p.t],
    x = -w / 2,
    y = -h / 2;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.a);
  c.beginPath();
  if (p.t === 3) {
    c.moveTo(0, y);
    c.lineTo(w / 2, h / 2);
    c.lineTo(x, h / 2);
    c.closePath();
  } else if (p.t === 5) c.arc(0, 0, 20, 0, 7);
  else c.roundRect(x, y, w, h, 4);
  c.fillStyle = color;
  c.fill();
  c.lineJoin = "round";
  c.strokeStyle = active ? "#103354" : "#572a183d";
  c.lineWidth = active ? 4 : 1.5;
  c.stroke();
  c.clip();
  c.fillStyle = "#52211429";
  c.fillRect(x, h / 2 - 6, w, 6);
  c.fillStyle = "#ffffff55";
  c.fillRect(x, y, w, 4);
  if (p.t === 5) {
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
  let bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#bcE8ff");
  bg.addColorStop(1, "#fff8dd");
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
  oval(0, ground + 15, W * 0.63, 105, "#bfe4bd");
  oval(W, ground + 20, W * 0.69, 92, "#99d9b5");
  ctx.fillStyle = "#ebc18a";
  ctx.fillRect(0, ground, W, H);
  ctx.fillStyle = "#56b48a";
  ctx.fillRect(0, ground, W, 9);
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
      let b = engine.world.bodies[i],
        d = p.t === 3 ? 10 : 0;
      paint(ctx, {
        ...p,
        x: b.position.x + d * Math.sin(b.angle),
        y: b.position.y - d * Math.cos(b.angle),
        a: b.angle,
      });
    } else if (!ghost || i !== drag?.index) paint(ctx, p, i === selected);
  });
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
  let bounds = parts().map((p) => body(p).bounds),
    lo = Math.min(-100, ...bounds.map((b) => b.min.x)),
    hi = Math.max(100, ...bounds.map((b) => b.max.x)),
    height = Math.max(160, ...bounds.map((b) => -b.min.y));
  ground = H - (H < 350 ? 60 : 125);
  z = Math.max(
    0.05,
    Math.min(2, (W - 54) / (hi - lo), (ground - (H < 350 ? 45 : 88)) / height),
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
        : "Tap or drag a piece to build. Try Test!");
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
  add({ ...p, x: p.x + 40 });
};
$("remove").onclick = () => change(parts().filter((_, i) => i !== selected));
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
    t === undefined && !engine
      ? parts().findLastIndex((p) =>
          Matter.Vertices.contains(body(p).vertices, w),
        )
      : -1;
  let p =
    index >= 0 ? parts()[index] : t === undefined ? null : piece(t, w.x, w.y);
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
  let h = shapes[t][2];
  add(piece(t, Math.round((W / 2 - cx) / z / 20) * 20, -h / 2));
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
    cx = drag.cx + dx;
    ground = drag.ground + dy;
    return draw();
  }
  ghost = { ...p, x: p.x + dx / z, y: p.y + dy / z };
  if (snap) {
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
  if (p) {
    let s = offset(e);
    if (s.y < 0 || s.y > H || s.x < 0 || s.x > W) return draw();
    return place(p, d.index);
  }
  if (!d.moved && d.t !== undefined) return quick(d.t);
  if (!d.moved) selected = d.index;
  ui();
};
let frame, last;
function tick(time) {
  if (!engine || paused) return;
  if (time - last >= 15) {
    Engine.update(engine, 1000 / 60);
    last = time;
    draw();
  }
  frame = requestAnimationFrame(tick);
}
function stop() {
  cancelAnimationFrame(frame);
  engine = null;
  paused = false;
  selected = -1;
  ui();
}
$("test").onclick = () => {
  if (engine) return stop();
  if (!parts().length) return ui("Add your first piece before testing.");
  selected = -1;
  engine = Engine.create({ enableSleeping: true, positionIterations: 12 });
  Composite.add(engine.world, [
    ...parts().map(body),
    Bodies.rectangle(0, 100, 1000000, 200, { isStatic: true }),
  ]);
  last = 0;
  beep(720);
  ui();
  frame = requestAnimationFrame(tick);
};
$("pause").onclick = () => {
  paused = !paused;
  if (paused) cancelAnimationFrame(frame);
  else frame = requestAnimationFrame(tick);
  ui();
};
const modal = $("modal"),
  panel = $("panel");
function dialog(title) {
  panel.replaceChildren();
  let h = document.createElement("h2");
  h.textContent = title;
  panel.append(h);
  if (!modal.open) modal.showModal();
}
function button(text, fn, parent = panel) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  parent.append(b);
  return b;
}
$("close").onclick = () => modal.close();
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
  dialog("My Creations");
  let list = await store("getAll");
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
function menu() {
  dialog("Little Architect");
  panel.append("Free Build  ·  v1.0");
  button("New build", () => replace({ name: "My build", parts: [] }));
  button("My Creations", gallery);
  button("Try Sunny Castle", () =>
    replace({ name: "Sunny Castle", parts: castle() }),
  );
  button("Download PNG", () => {
    let a = document.createElement("a");
    a.download = project.name + ".png";
    a.href = image();
    a.click();
    modal.close();
  });
  button("Sound " + (sound ? "on" : "off"), () => {
    sound = !sound;
    try {
      localStorage.setItem("la-muted", sound ? "no" : "yes");
    } catch {}
    beep();
    menu();
  });
  button("How to play", welcome);
  button("Install app", () => {
    dialog("Install Little Architect");
    panel.append(
      "On iPhone, open in Safari, tap Share and choose Add to Home Screen. On Android, choose Install app or Add to Home screen in the browser menu. Open once online for offline play. Saves stay in this browser or installed app.",
    );
  });
  button("Refresh", () => location.reload());
}
$("menu").onclick = menu;
function welcome() {
  dialog("Little Architect");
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
  button("Start with an empty field", () =>
    replace({ name: "My build", parts: [] }),
  );
}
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
    .register("./sw.js")
    .catch(() => ui("Offline setup failed. Reopen online to retry."));
