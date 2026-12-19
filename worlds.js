"use strict";
const themes = {
  Meadow: ["#bce8ff", "#fff8dd", "#bfe4bd", "#99d9b5", "#ebc18a", "#56b48a"],
  Harbor: ["#98dafa", "#fdf7d7", "#86cde0", "#49adc8", "#2189bb", "#bbf0ff"],
  City: ["#ffb294", "#fff0cc", "#af95ad", "#756e99", "#525970", "#374059"],
  Alpine: ["#84c7f6", "#f0fcff", "#b1ccdc", "#83b4c7", "#c1e6ee", "#fff"],
  Space: ["#222249", "#705689", "#514f83", "#373563", "#807299", "#ac9fcc"],
};
function scenery(theme, palette) {
  if (theme === "Meadow") return;
  const horizon = ground + 1;
  ctx.save();
  for (let n = 0; n < 24; n++) {
    const x = (W * n) / 23,
      h = 30 + ((n * 83) % 91);
    ctx.fillStyle = palette[2 + (n % 2)];
    if (theme === "City") {
      ctx.fillRect(x, horizon - h, W / 22, h);
      ctx.fillStyle = "#ffe7a1";
      for (let y = horizon - h + 10; y < horizon - 6; y += 17)
        ctx.fillRect(x + 4, y, 5, 7);
    } else if (theme === "Space") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(x, (n * 61) % Math.max(1, ground), 2, 2);
    } else if (theme === "Alpine" && n % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(x - 90, horizon);
      ctx.lineTo(x, horizon - h - 30);
      ctx.lineTo(x + 90, horizon);
      ctx.fill();
      ctx.fillStyle = "#fff";
      let y = horizon - h - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 20, y + ((h + 30) * 2) / 9);
      ctx.lineTo(x + 20, y + ((h + 30) * 2) / 9);
      ctx.fill();
    } else if (theme === "Harbor") {
      ctx.fillStyle = "#c9f5ff";
      ctx.fillRect(x, horizon + 16 + ((n * 17) % 86), 14, 2);
    }
  }
  ctx.restore();
}
const modes = {
  Anchor: "Pin in place",
  Drive: "Motorized wheel",
  Lift: "Drawbridge · left pivot",
  Swing: "Drawbridge · right pivot",
  Spin: "Rotating paddle",
  Rock: "Seesaw",
  Slide: "Moving platform",
};
function validMode(t, m) {
  return (
    m === "Anchor" ||
    (m === "Drive" && t === 6) ||
    (t === 2 && ["Lift", "Swing", "Spin", "Rock", "Slide"].includes(m))
  );
}
const mounted = (p) => p.motion && p.motion !== "Drive";
function blueprints() {
  const part = (t, x, y, motion, a = 0) => ({ ...piece(t, x, y), motion, a });
  const rail = (x, y, a = 0) => part(2, x, y, "Anchor", a);
  const wall = (x, y) => part(1, x, y, "Anchor");
  const car = (truck) => [
    {
      ...piece(2, 0, -50),
      mat: "Steel",
      links: [
        { kind: "Hinge", j: 1 },
        { kind: "Hinge", j: 2 },
        { kind: "Fixed", j: 3 },
        ...(truck ? [{ kind: "Fixed", j: 4 }] : []),
      ],
    },
    part(6, -40, -20, "Drive"),
    part(6, 40, -20, "Drive"),
    piece(truck ? 0 : 4, truck ? 40 : 0, -80),
    ...(truck ? [{ ...piece(4, -20, -80), mat: "Stone" }] : []),
  ];
  const run = [
    rail(-30, -260, 0.21),
    rail(30, -160, -0.21),
    rail(-30, -60, 0.21),
    piece(5, -69, -320),
    wall(110, -190),
    wall(-110, -90),
    wall(110, -40),
  ];
  return [
    ["City cruiser", "City", car(false), "Drive with powered wheels."],
    ["Quarry truck", "Alpine", car(true), "Reverse a loaded truck."],
    [
      "Zigzag marble run",
      "Alpine",
      run,
      "Follow the ball through three turns.",
    ],
    [
      "Moon chute",
      "Space",
      [
        rail(-48, -184, 0.24),
        rail(39, -75, -0.25),
        wall(116, -105),
        wall(-110, -40),
        piece(5, -93, -245),
      ],
      "Catch a marble on the lower ramp.",
    ],
    [
      "Harbor crossing",
      "Harbor",
      [wall(-80, -40), wall(80, -40), part(2, 0, -90, "Lift")],
      "Raise and lower the bridge.",
    ],
    [
      "Twin drawbridge",
      "Harbor",
      [
        wall(-140, -40),
        wall(140, -40),
        part(2, -60, -90, "Lift"),
        part(2, 60, -90, "Swing"),
      ],
      "Open two spans together.",
    ],
    [
      "Paddle mill",
      "Meadow",
      [
        part(2, 0, -100, "Spin"),
        piece(5, -37, -182),
        wall(121, -40),
        wall(-121, -40),
      ],
      "Turn the paddle to move a ball.",
    ],
    [
      "Cargo lift",
      "City",
      [
        part(2, 0, -16, "Slide"),
        piece(4, 0, -46),
        wall(-90, -40),
        wall(90, -40),
      ],
      "Carry a crate up and down.",
    ],
    [
      "Seesaw",
      "Meadow",
      [part(0, 0, -20, "Anchor"), part(2, 0, -54, "Rock"), piece(5, -35, -99)],
      "Tip the board either way.",
    ],
    [
      "Playground slide",
      "Meadow",
      [
        rail(-22, -102, 0.48),
        wall(-80, -55),
        piece(5, -60, -184),
        wall(126, -40),
      ],
      "Roll down a sloping beam.",
    ],
  ].map(([name, theme, parts, tip]) => ({ name, theme, parts, tip }));
}
function worlds() {
  dialog("A World of Possibilities",worlds);
  modal.scrollTop = 0;
  panel.append(
    "Choose a build, then tap Test. Select a piece and tap Join to change its motion.",
  );
  button("Change scenery", chooseTheme);
  for (const { name, theme, parts, tip } of blueprints()) {
    const b = button(name, () => replace({ name, theme, parts }));
    b.className = "topic";
    const info = document.createElement("small");
    info.textContent = tip;
    b.append(info);
  }
}
function chooseTheme() {
  dialog("Construction worlds");
  for (const theme in themes) {
    const b = button(theme, () => {
      project.theme = theme;
      draft();
      modal.close();
      draw();
    });
    b.setAttribute("aria-pressed", (project.theme || "Meadow") === theme);
    b.style.backgroundImage =
      "linear-gradient(90deg,transparent 68%, " + themes[theme][3] + ")";
  }
  panel.append("Scenery changes the view. Gravity stays the same.");
}
function motionOptions(p) {
  dialog("Motion & ramps");
  function edit(fields) {
    change(
      parts().map((q) => (q === p ? { ...q, ...fields } : q)),
      selected,
    );
    modal.close();
  }
  button("Free motion", () => edit({ motion: undefined }));
  if (p.t === 2)
    for (const [label, a] of [
      ["Slope left", -0.22],
      ["Level", 0],
      ["Slope right", 0.22],
    ]) {
      button(label, () => {
        const q = { ...p, a };
        if (blocked(q, selected)) {
          modal.close();
          return ui("Move the beam into an open space first.");
        }
        edit({ a });
      });
    }
  for (const [m, label] of Object.entries(modes))
    if (validMode(p.t, m)) {
      let b = button(label, () => {
        if (
          m !== "Drive" &&
          edges().some((e) => e.i === selected || e.j === selected)
        ) {
          modal.close();
          return ui("Remove this piece’s connections before pinning it.");
        }
        edit({ motion: m });
      });
      b.setAttribute("aria-pressed", p.motion === m);
    }
  panel.append(
    "Pin sloped beams to make ramps. Powered wheels can use hinges. Other motors have their own fixed supports.",
  );
}
function power(sim) {
  const list = parts()
    .map((p, i) => ({ p, b: sim.world.bodies[i], step: 0 }))
    .filter((o) => o.p.motion);
  if (!list.length) return;
  sim.enableSleeping = false;
  sim.motor = { drive: 1, open: false, running: true, reverse: 1 };
  for (const { p, b } of list) if (mounted(p)) Body.setStatic(b, true);
  Matter.Events.on(sim, "beforeUpdate", () => {
    const m = sim.motor;
    for (let o of list) {
      const { p, b } = o;
      if (p.motion === "Anchor") continue;
      if (p.motion === "Drive") {
        Body.setAngularVelocity(b, 0.105 * m.drive);
        continue;
      }
      let angle = p.a,
        x = p.x,
        y = p.y;
      if (["Lift", "Swing"].includes(p.motion)) {
        const sign = p.motion === "Lift" ? 1 : -1;
        o.step = Math.max(
          0,
          Math.min(1.28, o.step + (m.open ? 0.022 : -0.022)),
        );
        angle -= sign * o.step;
        x += sign * 60 * (Math.cos(angle) - Math.cos(p.a));
        y += sign * 60 * (Math.sin(angle) - Math.sin(p.a));
      } else {
        if (m.running) o.step += 0.035 * m.reverse;
        if (p.motion === "Spin") angle += o.step;
        if (p.motion === "Rock") angle += Math.sin(o.step) * 0.36;
        if (p.motion === "Slide") y -= 55 * (1 - Math.cos(o.step));
      }
      Body.setPosition(b, { x, y }, true);
      Body.setAngle(b, angle, true);
    }
  });
}
function motorBar() {
  const bar = $("motors"),
    m = !lab && engine?.motor;
  bar.hidden = true;
  bar.replaceChildren();
  if (!m) return;
  const has = (...k) => parts().some((p) => k.includes(p.motion));
  if (has("Drive"))
    for (const [name, d] of [
      ["←", -1],
      ["Brake", 0],
      ["→", 1],
    ]) {
      let b = button(
        name,
        () => {
          m.drive = d;
          motorBar();
        },
        bar,
      );
      b.setAttribute("aria-pressed", m.drive === d);
      b.setAttribute(
        "aria-label",
        d === 0 ? "Brake" : d > 0 ? "Drive right" : "Drive left",
      );
    }
  if (has("Lift", "Swing"))
    button(
      m.open ? "Lower" : "Raise",
      () => {
        m.open = !m.open;
        motorBar();
      },
      bar,
    );
  if (has("Spin", "Rock", "Slide")) {
    button(
      m.running ? "Stop motor" : "Start motor",
      () => {
        m.running = !m.running;
        motorBar();
      },
      bar,
    );
    button("Reverse", () => (m.reverse *= -1), bar);
  }
  if (bar.childElementCount) {
    bar.hidden = false;
    $("tray").hidden = true;
    $("tip").textContent = "Try the controls below. Build resets your design.";
  }
}
function followDrive() {
  if (!engine?.motor || lab) return;
  let i = parts().findIndex((p) => p.motion === "Drive");
  if (i < 0) return;
  let x = engine.world.bodies[i].position.x * z + cx;
  cx += Math.max(W * 0.34, Math.min(W * 0.66, x)) - x;
}
function mountDetails() {
  for (const p of parts()) {
    if (!["Lift", "Swing", "Spin", "Rock"].includes(p.motion)) continue;
    const dx = p.motion === "Lift" ? -60 : p.motion === "Swing" ? 60 : 0;
    const x = p.x + dx * Math.cos(p.a),
      y = p.y + dx * Math.sin(p.a);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#234361";
    if (dx) {
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(-14, 15);
      ctx.lineTo(14, 15);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd15b";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
function road() {
  if (!parts().some((p) => p.motion === "Drive")) return;
  ctx.fillStyle = "#fff9cf";
  const period = Math.max(24, 42 * z);
  for (let x = cx % period; x < W; x += period)
    ctx.fillRect(x, ground + 13, period * 0.5, 3);
}
