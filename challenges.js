"use strict";
// Kits use tray indices. Goals are checked against the settled physics bodies.
const missions = [
  [
    "First Stack",
    "Stack two blocks.",
    [0, 0],
    "Place one block directly on the other.",
    (s) => s.high(80),
  ],
  [
    "Wide Base",
    "Balance a block across two ground blocks.",
    [0, 0, 0],
    "Center the top block over the seam.",
    (s) => s.on(0, 0, 2),
  ],
  [
    "High Seat",
    "Stand a pillar on a brick and put a block on top.",
    [4, 1, 0],
    "Start with the orange brick lying flat.",
    (s) => s.chain(4, 1, 0),
  ],
  [
    "Low Bridge",
    "Span two blocks with a beam. Leave a block-wide gap.",
    [0, 0, 2],
    "Leave 40 units between the feet. A beam is three blocks long.",
    (s) => s.bridge(0),
  ],
  [
    "Front Door",
    "Build a bridge on two upright pillars with a block-wide gap.",
    [1, 1, 2],
    "Place the pillars under opposite ends of the beam.",
    (s) => s.bridge(1),
  ],
  [
    "Tiny Home",
    "Rest a roof across two blocks.",
    [0, 0, 3],
    "Put the two walls side by side beneath the roof.",
    (s) => s.on(3, 0, 2),
  ],
  [
    "Bell Tower",
    "Lift the roof to 220 units with two pillars.",
    [1, 1, 3],
    "Stack both upright pillars, then add the roof.",
    (s) => s.high(220) && s.chain(1, 1, 3),
  ],
  [
    "Three Steps",
    "Make three neighboring columns of 1, 2 and 3 blocks.",
    [0, 0, 0, 0, 0, 0],
    "Build a row of three, then two, then one at the end.",
    (s) => s.steps(),
  ],
  [
    "Brick Pyramid",
    "Build three rows of 3, 2 and 1 flat bricks. Offset every row.",
    [4, 4, 4, 4, 4, 4],
    "Each upper brick should rest on two lower bricks.",
    (s) => s.pyramid(),
  ],
  [
    "Ball Stand",
    "Hold a ball on a beam above an upright pillar.",
    [1, 2, 5],
    "Center the beam on the pillar and the ball on the beam.",
    (s) => s.chain(1, 2, 5),
  ],
  [
    "Ball Pen",
    "Trap a ball on a beam between two blocks.",
    [0, 0, 5, 2],
    "Lay the beam flat. Put one block at each end.",
    (s) => s.pen(),
  ],
  [
    "Twin Peaks",
    "Build two separate roofed towers, each on an upright pillar.",
    [1, 1, 3, 3],
    "Leave room for both roofs. Use one pillar per roof.",
    (s) => s.towers(),
  ],
  [
    "Gatehouse",
    "Add a roof over a pillar bridge with a block-wide opening.",
    [1, 1, 2, 3],
    "Build Front Door first. Center the roof on its beam.",
    (s) => s.bridge(1) && s.on(3, 2),
  ],
  [
    "Double Deck",
    "Build two floors. Each beam needs two upright pillars below it.",
    [1, 1, 1, 1, 2, 2],
    "Put a pair of pillars on the first beam, then add the second beam.",
    (s) => s.high(200) && s.on(2, 1, 2, 2),
  ],
  [
    "Cloud Castle",
    "Reach 320 units with a roof on a brick using the entire kit.",
    [4, 1, 2, 1, 4, 3],
    "Stack a brick, pillar, beam, pillar, brick and roof. Keep their centers aligned.",
    (s) => s.high(320) && s.on(3, 4) && s.roofTop(),
  ],
  [
    "Courtyard Gate",
    "Give two brick footings a pillar each. Span them with a beam and leave a doorway.",
    [4, 4, 1, 1, 2],
    "Put two bricks side by side and a pillar centered on each.",
    (s) => s.on(1, 4, 1, 2) && s.bridge(1) && s.high(140),
  ],
  [
    "Rooftop Studio",
    "Make two block walls on a brick floor. Add a flat beam and a roof.",
    [4, 0, 0, 2, 3],
    "Place two blocks side by side on one flat brick.",
    (s) => s.on(0, 4, 1, 2) && s.on(2, 0, 2) && s.on(3, 2) && s.high(160),
  ],
  [
    "Twin Lighthouses",
    "Build two separate towers. Each needs a brick, an upright pillar and a roof.",
    [4, 4, 1, 1, 3, 3],
    "Leave a gap between two brick bases. Center each tower on its base.",
    (s) => s.twinBases() && s.on(1, 4, 1, 2) && s.on(3, 1, 1, 2) && s.high(180),
  ],
  [
    "Water Tower",
    "Hold a ball on a beam above two upright pillars standing on another beam.",
    [2, 1, 1, 2, 5],
    "Use a wide bottom beam. Place pillars under the ends of the upper beam.",
    (s) => s.on(1, 2, 1, 2) && s.on(2, 1, 2) && s.on(5, 2) && s.high(160),
  ],
  [
    "Clock Tower",
    "Build a brick, two upright pillars, a beam, a block and a roof in that order.",
    [4, 1, 1, 2, 0, 3],
    "Stack the pillars end to end. Keep the clock block centered.",
    (s) => s.chain(4, 1, 1, 2, 0, 3) && s.high(320),
  ],
  [
    "Grand Pavilion",
    "Stack two open pillar bridges with a roof on top.",
    [1, 1, 2, 1, 1, 2, 3],
    "Start with Double Deck. Space each pair of pillars one block apart.",
    (s) => s.openFloors() && s.on(3, 2) && s.high(260),
  ],
];
function structure(bodies, kit) {
  const items = bodies.map((b, i) => ({
    t: kit[i].t,
    x: b.position.x,
    y: b.position.y,
    a: b.angle,
    top: b.bounds.min.y,
    bottom: b.bounds.max.y,
    left: b.bounds.min.x,
    right: b.bounds.max.x,
  }));
  const upright = (p) =>
    p.t === 5 ||
    (p.t === 3
      ? Math.cos(p.a) > 0.998
      : Math.abs(Math.sin(p.a)) < 0.06 || p.t === 0);
  const type = (t) => items.filter((p) => p.t === t && upright(p));
  const below = (p, t) =>
    type(t).filter(
      (q) =>
        Math.abs(q.top - p.bottom) < 3 &&
        Math.min(q.right, p.right) - Math.max(q.left, p.left) > 3,
    );
  const row = (a) => a.sort((p, q) => p.x - q.x);
  const chain = (...ts) =>
    ts
      .reverse()
      .reduce(
        (tops, t) => (tops ? tops.flatMap((p) => below(p, t)) : type(t)),
        null,
      ).length > 0;
  return {
    twinBases: () => {
      let a = row(type(4));
      return (
        a.length === 2 &&
        a[0].bottom > -2 &&
        a[1].bottom > -2 &&
        a[1].left - a[0].right > 3 &&
        a.every((b) =>
          type(1).some(
            (p) =>
              below(p, 4).includes(b) &&
              type(3).some((r) => below(r, 1).includes(p)),
          ),
        )
      );
    },
    openFloors: () =>
      type(2).filter((p) => {
        const a = row(below(p, 1));
        return a.length === 2 && a[1].left - a[0].right >= 38;
      }).length === 2,
    roofTop: () => type(3).some((p) => items.every((q) => q.top >= p.top)),
    high: (h) => items.some((p) => -p.top >= h - 3),
    on: (a, b, n = 1, count = 1) =>
      type(a).filter((p) => below(p, b).length >= n).length >= count,
    chain,
    bridge: (t) =>
      type(2).some((p) => {
        let a = row(below(p, t));
        return a.length === 2 && a[1].left - a[0].right >= 38;
      }),
    steps: () => {
      let base = row(items.filter((p) => p.bottom > -2));
      if (base.length !== 3) return false;
      let heights = base
        .map((p) => items.filter((q) => Math.abs(q.x - p.x) < 4).length)
        .join("");
      return (
        ["123", "321"].includes(heights) &&
        base.slice(1).every((p, i) => Math.abs(p.x - base[i].x - 40) < 3)
      );
    },
    pyramid: () =>
      type(4).length === 6 &&
      items.filter((p) => p.bottom > -2).length === 3 &&
      items.filter((p) => below(p, 4).length === 2).length === 3 &&
      items.some((p) => p.top < -117),
    pen: () => {
      let ball = type(5)[0],
        walls = row(type(0));
      return (
        walls[0].x < ball.x &&
        ball.x < walls[1].x &&
        [...walls, ball].every((p) => below(p, 2).length)
      );
    },
    towers: () =>
      type(3).length === 2 &&
      type(3).every((p) => below(p, 1).length === 1) &&
      new Set(type(3).map((p) => below(p, 1)[0])).size === 2 &&
      type(1).every((p) => p.bottom > -2),
  };
}
let challenge = -1,
  sandbox,
  ticks = 0,
  results = {},
  localOK = true;
const challengeKey = "little-architect-challenges-v1";
try {
  results = JSON.parse(localStorage.getItem(challengeKey)) || {};
} catch {
  localOK = false;
}
function remaining(t) {
  return (
    missions[challenge][2].filter((i) => i === t).length -
    parts().filter((p) => p.t === t).length
  );
}
function keep() {
  results[challenge] = { ...results[challenge], parts: parts() };
  try {
    localStorage.setItem(challengeKey, JSON.stringify(results));
  } catch {
    localOK = false;
  }
}
function badges() {
  let wins = missions.map((_, i) => !!results[i]?.won),
    n = wins.filter(Boolean).length;
  return [
    ["First success", n >= 1, "Solve one challenge"],
    [
      "Bridge builder",
      wins[3] && wins[4] && wins[12],
      "Finish both bridges and Gatehouse",
    ],
    ["Balance pro", wins[9] && wins[10], "Finish both ball challenges"],
    ["Halfway up", n >= 8, "Solve eight challenges"],
    ["Sky builder", wins[14], "Finish Cloud Castle"],
    [
      "City planner",
      wins.slice(15).every(Boolean),
      "Solve all six new architecture challenges",
    ],
    [
      "Master architect",
      wins.slice(0, 15).every(Boolean),
      "Solve the first fifteen",
    ],
  ];
}
function awards() {
  dialog("Achievements",awards);
  for (let [name, won, goal] of badges()) {
    let line = document.createElement("b");
    line.textContent = (won ? "★ " : "☆ ") + name;
    panel.append(line, goal);
  }
  button("Challenges", challenges);
}
function challenges() {
  if (challenge >= 0) stop();
  dialog("Challenge Yourself",challenges);
  modal.scrollTop = 0;
  let n = missions.filter((_, i) => results[i]?.won).length;
  panel.append(
    n +
      " of " +
      missions.length +
      " complete" +
      (localOK ? " · Saved on this device" : " · Session only"),
  );
  if (challenge >= 0 && parts().length)
    button("Restart " + project.name, () => {
      dialog("Clear this challenge build?");
      panel.append("You keep all earned badges and completed goals.");
      button("Keep building", () => modal.close());
      button("Clear pieces", () => {
        project.parts = [];
        keep();
        begin(challenge);
      });
    });
  button(
    "Achievements · " +
      badges().filter((b) => b[1]).length +
      "/" +
      badges().length,
    awards,
  ).className = "primary";
  missions.forEach(([name, , kit], i) =>
    button(
      (results[i]?.won ? "✓ " : "") +
        (i + 1) +
        ". " +
        name +
        " · " +
        (results[i]?.parts?.length || 0) +
        "/" +
        kit.length +
        " pieces",
      () => begin(i),
    ),
  );
  button("Free Build", exitChallenge);
}
function begin(i) {
  if (challenge < 0) sandbox = { project, past, future };
  challenge = i;
  project = { name: missions[i][0], parts: clone(results[i]?.parts || []) };
  past = [];
  future = [];
  document.body.classList.add("challenge");
  stop();
  fit();
  modal.close();
}
function exitChallenge() {
  if (challenge >= 0) {
    challenge = -1;
    document.body.classList.remove("challenge");
    ({ project, past, future } = sandbox);
    stop();
    fit();
  }
  modal.close();
}
function taskUI(message) {
  $("help").hidden = challenge < 0;
  [...$("tray").children].forEach((b, t) => {
    b.lastChild.textContent =
      shapes[t][0] + (challenge < 0 ? "" : " ×" + remaining(t));
    if (challenge >= 0) b.disabled = !!engine || remaining(t) <= 0;
  });
  if (challenge < 0) return;
  $("save").hidden = true;
  $("grid").hidden = $("snap").hidden = true;
  $("title").textContent =
    project.name + " · " + parts().length + "/" + missions[challenge][2].length;
  $("tip").textContent =
    message ||
    (engine ? "Checking stability under gravity…" : missions[challenge][1]);
  $("help").hidden = !!engine;
  $("test").textContent = engine ? "↶ Build" : "▶︎ Test";
  $("copy").disabled = selected >= 0 && remaining(parts()[selected].t) <= 0;
}
function checkGoal() {
  let [, goal, , hint, validate] = missions[challenge];
  let bodies = engine.world.bodies.slice(0, -1);
  let stable = bodies.every(
    (b, i) =>
      b.speed < 0.12 &&
      b.angularSpeed < 0.01 &&
      Math.abs(b.position.x - parts()[i].x) < 5 &&
      Math.abs(b.position.y - body(parts()[i]).position.y) < 5,
  );
  let pass = stable && validate(structure(bodies, parts()));
  stop();
  if (!pass) {
    dialog(stable ? "Try a new arrangement" : "Something moved!");
    panel.append(
      stable
        ? goal
        : "A piece shifted or fell. Give each piece a firm support.",
    );
    button("Show hint", () => {
      modal.close();
      ui(hint);
    });
    button("Keep building", () => modal.close());
    return;
  }
  let old = badges();
  results[challenge] = { won: true };
  keep();
  beep(880);
  dialog(project.name + " complete!");
  let star = document.createElement("div");
  star.className = "award";
  star.textContent = "★ ★ ★";
  panel.prepend(star);
  badges().forEach(([name, won], i) => {
    if (won && !old[i][1]) panel.append("Badge earned · " + name);
  });
  if (!localOK) panel.append("Progress is available for this session only.");
  let next = missions.findIndex((m, i) => i > challenge && !results[i]?.won);
  if (next >= 0)
    button("Next · " + missions[next][0], () => begin(next)).className =
      "primary";
  button("All challenges", challenges);
  button("Achievements", awards);
}
