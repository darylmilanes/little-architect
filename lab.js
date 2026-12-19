"use strict";
let lab = null;
const experiments = {
  Wind: [
    "Which way will the tower lean?",
    [
      "Wind",
      -5,
      5,
      1,
      3,
      (v) =>
        v === 0
          ? "Calm"
          : (v < 0 ? "← Left " : "Right → ") + Math.abs(v) + "/5",
    ],
  ],
  Earthquake: [
    "How wide should the base be to resist shaking?",
    ["Shake", 1, 5, 1, 3, (v) => v + "/5"],
  ],
  Gravity: [
    "Try a floating block. How long does it take to land?",
    ["Gravity", 0, 3, 0.1, 0.5, (v) => v + "× normal"],
  ],
  Weight: [
    "Where can your structure carry the most weight?",
    ["Load", 1, 12, 1, 4, (v) => v + " block" + (v === 1 ? "" : "s")],
    ["Position", 0, 100, 5, 50, (v) => v + "% from left"],
  ],
  Impact: [
    "Does hitting the top or bottom make a bigger difference?",
    ["Speed", 1, 5, 1, 3, (v) => v + "/5"],
    ["Height", 0, 100, 5, 50, (v) => v + "% up"],
  ],
};
const settings = {};
function configureLab(name = lab?.name || "Wind") {
  if (engine && !paused) $("pause").click();
  dialog("Physics Lab");
  const tabs = document.createElement("div");
  tabs.className = "experiments";
  panel.append(tabs);
  for (const option in experiments) {
    let b = button(option, () => configureLab(option), tabs);
    b.setAttribute("aria-pressed", name === option);
  }
  const [question, ...ranges] = experiments[name];
  panel.append(question);
  const values = (settings[name] ??= ranges.map((r) => r[4]));
  ranges.forEach(([label, min, max, step, , format], i) => {
    let wrap = document.createElement("label"),
      value = document.createElement("output"),
      slider = document.createElement("input");
    Object.assign(slider, { type: "range", min, max, step, value: values[i] });
    slider.setAttribute("aria-label", label);
    slider.oninput = () => {
      values[i] = Number(slider.value);
      value.value = format(values[i]);
      slider.setAttribute("aria-valuetext", value.value);
    };
    slider.oninput();
    wrap.className = "labRange";
    wrap.append(label, value, slider);
    panel.append(wrap);
  });
  if (name === "Impact")
    button(values[2] ? "Launch from right ←" : "Launch from left →", () => {
      values[2] = !values[2];
      configureLab(name);
    });
  if (!parts().length) {
    panel.append("Add a piece in Free Build to start.");
    button("Build", () => modal.close());
    return;
  }
  button("Run experiment", () => {
    modal.close();
    runLab(name, values.slice());
  }).className = "primary";
  modal.scrollTop = 0;
}
function runLab(name, values) {
  if (engine) stop();
  let speed = Number($("rate").value),
    objects = parts().map(body);
  const left = Math.min(...objects.map((b) => b.bounds.min.x)),
    right = Math.max(...objects.map((b) => b.bounds.max.x)),
    top = Math.min(...objects.map((b) => b.bounds.min.y));
  const [strength, position, reverse] = values;
  let extra;
  if (name === "Weight") {
    const x = left + 20 + ((right - left - 40) * position) / 100;
    const y = Math.min(
      ...objects
        .filter((b) => b.bounds.max.x >= x - 20 && b.bounds.min.x <= x + 20)
        .map((b) => b.bounds.min.y),
      0,
    );
    extra = Bodies.rectangle(x, y - 25, 40, 40, { chamfer: { radius: 2 } });
    Body.setMass(extra, 1.6 * strength);
  }
  if (name === "Impact") {
    const y = -16 + (Math.min(0, top + 32) * position) / 100;
    extra = Bodies.circle(reverse ? right + 54 : left - 54, y, 16, {
      restitution: 0.38,
      density: 0.004,
    });
    Body.setVelocity(extra, {
      x: (reverse ? -1 : 1) * (5 + strength * 2),
      y: -0.55,
    });
  }
  lab = {
    name,
    values,
    speed,
    age: 0,
    acc: 0,
    extra,
    frames: [],
    cursor: 0,
    replay: false,
    view: { cx, z, ground },
  };
  selected = -1;
  paused = false;
  last = 0;
  engine = Engine.create({ positionIterations: 12, enableSleeping: false });
  if (name === "Gravity") engine.gravity.y = strength;
  lab.floor = Bodies.rectangle(0, 100, 1000000, 200, {
    isStatic: true,
    friction: 1,
  });
  if (extra) objects.push(extra);
  Composite.add(engine.world, [...objects, lab.floor]);
  assemble();
  lab.objects = objects;
  lab.bounds = objects.map((b) => ({
    min: { ...b.bounds.min },
    max: { ...b.bounds.max },
  }));
  ui();
  fit();
  recordLab();
  frame = requestAnimationFrame(tick);
}
function recordLab() {
  let a = new Float32Array(lab.objects.length * 3 + 1);
  lab.objects.forEach((b, i) => {
    a[3 * i] = b.position.x;
    a[3 * i + 1] = b.position.y;
    a[3 * i + 2] = b.angle;
  });
  a[a.length - 1] = lab.floor.position.x;
  lab.frames.push(a);
  lab.cursor = lab.frames.length - 1;
}
function labStep() {
  const {
    name,
    values: [strength],
    objects,
    floor,
  } = lab;
  let t = ++lab.age / 60;
  if (name === "Wind") {
    for (const b of objects) {
      const area = b.bounds.max.y - b.bounds.min.y;
      Body.applyForce(b, b.position, {
        x: strength * area * 0.000005 * (1 + 0.24 * Math.sin(4 * t)),
        y: 0,
      });
    }
  }
  if (name === "Earthquake") {
    const shift =
      strength * 4 * Math.sin(t * 16) * Math.min(1, t * 3, Math.max(0, 5 - t));
    Body.setPosition(floor, { x: shift, y: 100 }, true);
  }
  Engine.update(engine, 1000 / 60);
  recordLab();
}
function labTick(time) {
  lab.acc += Math.min(100, last ? time - last : 0) * lab.speed;
  last = time;
  while (lab.acc >= 1000 / 60) {
    lab.acc -= 1000 / 60;
    if (lab.replay) lab.cursor++;
    else labStep();
    if (lab.cursor >= lab.frames.length - 1 && (lab.replay || lab.age >= 360)) {
      paused = true;
      ui();
      return;
    }
  }
  $("clock").textContent = (lab.cursor / 60).toFixed(1) + " s";
  draw();
  frame = requestAnimationFrame(tick);
}
function pose(i) {
  const data = lab.frames[lab.cursor];
  if (!data) return lab.objects[i];
  return {
    position: { x: data[3 * i], y: data[3 * i + 1] },
    angle: data[3 * i + 2],
  };
}
function effects() {
  const {
    name,
    values: [strength],
    cursor,
  } = lab;
  ctx.save();
  if (name === "Wind" && strength) {
    ctx.strokeStyle = "#28779699";
    ctx.lineWidth = 2 / z;
    for (let i = 0; i < 18; i++) {
      let x = (((((i * 137 + cursor * strength * 1.6) % W) + W) % W) - cx) / z,
        y = -((i * 71) % Math.max(1, ground)) / z,
        d = Math.sign(strength) / z;
      ctx.beginPath();
      ctx.moveTo(x - 24 * d, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x - 5 * d, y - 4 / z);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5 * d, y + 4 / z);
      ctx.stroke();
    }
  }
  if (name === "Earthquake") {
    let shift = lab.frames[cursor]?.at(-1) || 0;
    ctx.fillStyle = "#216654";
    for (let x = (cx + shift * z) % 32; x < W; x += 32)
      ctx.fillRect((x - cx) / z, 0, 10 / z, 9 / z);
  }
  if (lab.extra) {
    let b = pose(parts().length);
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = "#243856";
    ctx.beginPath();
    if (name === "Impact") ctx.arc(0, 0, 16, 0, Math.PI * 2);
    else ctx.roundRect(-20, -20, 40, 40, 3);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 14px system-ui";
    ctx.fillText(name === "Impact" ? "✦" : strength + "×", 0, 5);
  }
  ctx.restore();
}
function labUI() {
  $("lab").hidden = challenge >= 0 || !!engine || !!(lesson && target());
  $("tray").hidden = !!lab;
  $("playback").hidden = !lab;
  document.body.classList.toggle("testing", !!lab);
  if (!lab) return;
  for (const id of ["projects", "clue", "undo", "redo", "save"])
    $(id).hidden = true;
  $("pause").hidden = $("test").hidden = false;
  $("title").textContent = "Physics Lab · " + lab.name;
  $("tip").textContent = experiments[lab.name][0];
  $("clock").textContent = (lab.cursor / 60).toFixed(1) + " s";
  $("pause").disabled = false;
  if (
    paused &&
    lab.cursor === lab.frames.length - 1 &&
    (lab.replay || lab.age === 360)
  )
    $("pause").textContent = "Replay";
}
function replayLab() {
  if (!lab || lab.frames.length < 2) return;
  cancelAnimationFrame(frame);
  lab.replay = true;
  lab.cursor = lab.acc = last = 0;
  paused = false;
  ui();
  frame = requestAnimationFrame(tick);
}
function bindLab() {
  $("lab").onclick = () => configureLab();
  $("adjust").onclick = () => configureLab();
  $("rate").onchange = () => {
    if (lab) lab.speed = Number($("rate").value);
  };
  $("replay").onclick = replayLab;
}
