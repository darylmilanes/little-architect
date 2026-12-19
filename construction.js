"use strict";
const materials = {
  Wood: [null, 0.001, 0.35, 0.05, "Light and easy to stack"],
  Steel: ["#7797b5", 0.003, 0.28, 0.03, "Heavy and smooth"],
  Stone: ["#ac978a", 0.002, 0.85, 0.02, "Heavy with a rough surface"],
  Rubber: ["#9767bf", 0.00085, 1, 0.74, "Grippy and bouncy"],
};
let material = "Wood",
  joining = null;
function finishBody(b, p) {
  if (p.t === 6) {
    b.friction = 0.95;
    b.frictionAir = 0.002;
    b.restitution = 0.15;
    return;
  }
  if (!p.mat || p.mat === "Wood") return;
  const [, density, friction, restitution] = materials[p.mat];
  Body.setDensity(b, density);
  b.friction = friction;
  b.restitution = restitution;
}
function wheel(c) {
  c.fillStyle = "#24344b";
  c.beginPath();
  c.arc(0, 0, 20, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#ffbe3a";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 13, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 12);
    c.stroke();
  }
  c.fillStyle = "white";
  c.beginPath();
  c.arc(0, 0, 4, 0, Math.PI * 2);
  c.fill();
}
function workshop() {
  dialog("Construction",workshop);
  const p = parts()[selected];
  if (p) button("Motion & ramps", () => motionOptions(p)).className = "primary";
  else button("Explore worlds", worlds);
  if (!p || p.t !== 6) {
    panel.append(
      p ? "Change this piece’s material" : "Material for new pieces",
    );
    for (let [m, spec] of Object.entries(materials)) {
      let b = button(m + " · " + spec[4], () => {
        if (p)
          change(
            parts().map((q) => (q === p ? { ...q, mat: m } : q)),
            selected,
          );
        else material = m;
        modal.close();
        ui(
          p
            ? "Material changed to " + m + "."
            : "New pieces will use " + m + ".",
        );
      });
      b.setAttribute("aria-pressed", (p ? p.mat || "Wood" : material) === m);
    }
  }
  if (p) {
    panel.append("Join this piece to another");
    for (let [kind, desc] of [
      ["Fixed", "Lock together"],
      ["Hinge", "Pivot or attach a wheel"],
      ["Rope", "Allow slack"],
      ["Breakable", "Snap under strain"],
    ])
      button(kind + " · " + desc, () => {
        joining = kind;
        modal.close();
        ui();
      });
    if (edges().some((e) => e.i === selected || e.j === selected))
      button("Remove this piece’s connections", () => {
        let next = clone(parts());
        for (let [i, q] of next.entries())
          if (q.links)
            q.links = q.links.filter((e) => i !== selected && e.j !== selected);
        change(next, selected);
        modal.close();
      });
  } else
    panel.append(
      "Tap a piece, then Join to connect it. Hinge a wheel to a beam for a rolling axle.",
    );
  button("Try a rolling cart", () =>
    replace({
      name: "Rolling cart",
      parts: [
        {
          ...piece(2, 0, -50),
          mat: "Steel",
          links: [
            { kind: "Hinge", j: 1 },
            { kind: "Hinge", j: 2 },
            { kind: "Fixed", j: 3 },
          ],
        },
        piece(6, -40, -20),
        piece(6, 40, -20),
        piece(4, 0, -80),
      ],
    }),
  );
  modal.scrollTop = 0;
}
function edges() {
  return parts().flatMap((p, i) => (p.links || []).map((e) => ({ ...e, i })));
}
function connect(j) {
  let i = selected,
    kind = joining;
  joining = null;
  if (j < 0 || j === i) return ui("Connection canceled.");
  if (mounted(parts()[i]) || mounted(parts()[j]))
    return ui("Switch pinned pieces to Free motion before joining.");
  let next = clone(parts());
  for (let [a, b] of [
    [i, j],
    [j, i],
  ])
    next[a].links = (next[a].links || []).filter((e) => e.j !== b);
  next[i].links.push({ kind, j });
  change(next, i);
  ui(kind + " connected. Tap Test to try it.");
}
function removePiece() {
  let next = clone(parts());
  next.splice(selected, 1);
  for (let p of next)
    if (p.links)
      p.links = p.links
        .filter((e) => e.j !== selected)
        .map((e) => ({ ...e, j: e.j > selected ? e.j - 1 : e.j }));
  change(next);
}
function constructionUI() {
  if (engine || lesson || challenge >= 0 || selected < 0) joining = null;
  $("join").hidden = !!lesson || challenge >= 0;
  $("tools").hidden = !!engine || !!lesson || challenge >= 0;
  $("tools").textContent = material;
  $("tray").children[6].hidden = !!lesson || challenge >= 0;
  if (joining) {
    $("tip").textContent =
      joining + " · Tap the second piece, or the sky to cancel.";
    $("edit").hidden = true;
  }
}
// Project joint errors after contact resolution. Include the lever arm in
// the effective mass so long beams cannot amplify a small anchor error.
function assemble() {
  power(engine);
  const links = edges();
  if (!links.length) return;
  const V = Matter.Vector,
    sim = engine;
  sim.enableSleeping = false;
  sim.connections = links.map(({ kind, i, j }) => {
    const a = sim.world.bodies[i],
      b = sim.world.bodies[j];
    const mid = V.mult(V.add(a.position, b.position), 0.5);
    const pin =
      kind === "Hinge" && parts()[i].t === 6
        ? a.position
        : kind === "Hinge" && parts()[j].t === 6
          ? b.position
          : mid;
    const local = (o) => V.rotate(V.sub(pin, o.position), -o.angle);
    return {
      kind,
      i,
      j,
      a,
      b,
      ra: local(a),
      rb: local(b),
      angle: b.angle - a.angle,
      span: V.magnitude(V.sub(a.position, b.position)),
      broken: Infinity,
    };
  });
  Matter.Events.on(sim, "afterUpdate", () => {
    for (let k = 0; k < 10; k++)
      for (const link of sim.connections) {
        if (link.broken !== Infinity) continue;
        const { a, b, kind, span } = link;
        const m = a.inverseMass + b.inverseMass,
          ia = a.inverseInertia,
          ib = b.inverseInertia;
        const ra = V.rotate(link.ra, a.angle),
          rb = V.rotate(link.rb, b.angle);
        const delta = V.sub(V.add(b.position, rb), V.add(a.position, ra));
        const move = (o, v, angle) => {
          // Keep the previous pose intact so the correction updates velocity too.
          const prev = { ...o.positionPrev },
            prevAngle = o.anglePrev;
          Body.translate(o, v);
          Body.setAngle(o, o.angle + angle);
          Object.assign(o.positionPrev, prev);
          o.anglePrev = prevAngle;
          Body.updateVelocities(o);
        };
        if (kind === "Rope") {
          const d = V.sub(b.position, a.position),
            len = V.magnitude(d);
          if (len > span * 1.12) {
            const pull = V.mult(d, (len - span * 1.12) / (m * len));
            move(a, V.mult(pull, a.inverseMass), 0);
            move(b, V.mult(pull, -b.inverseMass), 0);
          }
          continue;
        }
        if (kind === "Breakable" && V.magnitude(delta) > 2.5) {
          link.broken = lab ? lab.age : 0;
          continue;
        }
        if (kind === "Hinge") {
          const xx = m + ia * ra.y ** 2 + ib * rb.y ** 2,
            yy = m + ia * ra.x ** 2 + ib * rb.x ** 2,
            xy = -ia * ra.x * ra.y - ib * rb.x * rb.y;
          const det = xx * yy - xy * xy;
          const impulse = {
            x: (yy * delta.x - xy * delta.y) / det,
            y: (xx * delta.y - xy * delta.x) / det,
          };
          move(a, V.mult(impulse, a.inverseMass), ia * V.cross(ra, impulse));
          move(b, V.mult(impulse, -b.inverseMass), -ib * V.cross(rb, impulse));
        } else {
          // Fit both pieces to a shared rigid pose about their center of mass.
          const error = b.angle - a.angle - link.angle;
          const arm = V.sub(ra, rb),
            separation = V.sub(b.position, a.position);
          const theta =
            (V.cross(arm, separation) + m * b.inertia * error) /
            (V.dot(arm, arm) + m * (a.inertia + b.inertia));
          const goal = V.sub(V.rotate(ra, theta), V.rotate(rb, theta - error));
          const shift = V.mult(V.sub(separation, goal), 1 / m);
          move(a, V.mult(shift, a.inverseMass), theta);
          move(b, V.mult(shift, -b.inverseMass), theta - error);
        }
      }
  });
}
function drawLinks(c, live) {
  const links = live ? engine.connections || [] : edges();
  function point(i) {
    if (!live)
      return ghost && c === ctx && drag?.index === i ? ghost : parts()[i];
    return lab ? pose(i).position : engine.world.bodies[i].position;
  }
  for (let link of links) {
    if (
      live &&
      link.broken <= (lab ? lab.cursor : Infinity) &&
      link.broken !== Infinity
    )
      continue;
    let { i, j, kind } = link,
      a = point(i),
      b = point(j),
      x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2;
    c.save();
    c.lineWidth = 3;
    c.strokeStyle = {
      Fixed: "#173957",
      Hinge: "#027368",
      Rope: "#90541c",
      Breakable: "#cd3633",
    }[kind];
    if (kind === "Breakable") c.setLineDash([6, 4]);
    c.beginPath();
    c.moveTo(a.x, a.y);
    if (kind === "Rope") {
      const span = live ? link.span : Math.hypot(a.x - b.x, a.y - b.y);
      let sag =
        Math.sqrt(
          Math.max(0, (span * 1.12) ** 2 - (a.x - b.x) ** 2 - (a.y - b.y) ** 2),
        ) * 0.55;
      c.quadraticCurveTo(x, y + sag, b.x, b.y);
    } else c.lineTo(b.x, b.y);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#fffaf0";
    if (kind === "Hinge" && (parts()[i].t === 6 || parts()[j].t === 6))
      ({ x, y } = parts()[i].t === 6 ? a : b);
    if (kind !== "Rope") {
      c.beginPath();
      if (kind === "Hinge") c.arc(x, y, 5, 0, 7);
      else c.rect(x - 4, y - 4, 8, 8);
      c.fill();
      c.stroke();
    }
    c.restore();
  }
}
