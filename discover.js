"use strict";
const topics = [
  [
    "Gravity",
    "Drop a ball from the same height twice. Which pull gets it down faster?",
    "Pull",
    ["Gentle", "Strong"],
    1,
    "Gravity accelerates the ball downward. A stronger pull makes it cover the same distance sooner.",
  ],
  [
    "Balance",
    "Two equal weights sit on a seesaw. Where does the right weight keep it level?",
    "Right weight",
    ["Same distance", "Farther out"],
    0,
    "A weight turns a beam more when it sits farther from the pivot. Equal weights balance at equal distances.",
  ],
  [
    "Foundations",
    "The red dot marks the center of mass. Which base keeps the tower upright?",
    "Base",
    ["Narrow", "Wide"],
    1,
    "Gravity pulls through the center of mass. A wider base can keep that line inside the supporting edges.",
  ],
  [
    "Center of mass",
    "A heavy box slides along a light platform. Where can it stay without tipping?",
    "Box position",
    ["Middle", "Right edge"],
    0,
    "Most of the weight is in the box. Moving it beyond the support shifts the combined center of mass past the tipping point.",
  ],
  [
    "Friction",
    "Launch the same sled with the same push. Which surface lets it travel farther?",
    "Surface",
    ["Rough", "Smooth"],
    1,
    "Sliding friction pushes against motion. More friction slows the sled sooner.",
  ],
  [
    "Triangle braces",
    "Push the top of a frame with hinged corners. Which frame keeps its shape?",
    "Frame",
    ["Braced", "Open"],
    0,
    "Hinges let a rectangle lean. A rigid diagonal makes two triangles that resist the change in shape.",
  ],
  [
    "Compression",
    "Press down on a spring. Which load squeezes it farther?",
    "Load",
    ["Light", "Heavy"],
    1,
    "Compression means squeezing. A heavier load exerts a larger downward force and shortens this spring more.",
  ],
  [
    "Tension",
    "The ropes share a steady load equally. When does each rope carry less force?",
    "Ropes",
    ["One", "Two"],
    1,
    "Tension is a pulling force. Two identical vertical ropes sharing a centered load each carry half its weight.",
  ],
  [
    "Momentum",
    "Two carts roll at the same speed. Which needs a bigger push to stop in the same time?",
    "Cart",
    ["Loaded", "Empty"],
    0,
    "Momentum depends on mass and speed. At equal speeds a heavier cart has more momentum, so stopping it in the same time takes more force.",
  ],
  [
    "Simple machines",
    "Lift the box with a lever. Where can you push with less force?",
    "Push point",
    ["Far from pivot", "Near pivot"],
    0,
    "A longer lever arm means less force can turn the beam. Your hand travels farther as the box rises.",
  ],
];
const discoveryKey = "little-architect-discovery-1";
let learned = new Set(),
  canTrack = true;
try {
  learned = new Set(
    JSON.parse(localStorage.getItem(discoveryKey) || "[]").filter(
      (i) => Number.isInteger(i) && topics[i],
    ),
  );
} catch {
  canTrack = false;
}
function archie(mood) {
  const face = document.createElement("span");
  face.className = "archie " + mood;
  face.role = "img";
  face.setAttribute("aria-label", "Archie " + mood);
  return face;
}
function center() {
  dialog("Learning Center",center);
  modal.scrollTop = 0;
  panel.append(
    learned.size +
      " of " +
      topics.length +
      " discoveries" +
      (canTrack ? " · Saved here" : " · This session"),
  );
  const meter = document.createElement("progress");
  meter.max = topics.length;
  meter.value = learned.size;
  meter.setAttribute("aria-label", "Discoveries");
  panel.append(meter);
  topics.forEach(
    ([name], i) =>
      (button((learned.has(i) ? "✓ " : "") + (i + 1) + ". " + name, () =>
        discover(i),
      ).className = "topic"),
  );
}
function discover(i) {
  const [name, question, label, choices, correct, reason] = topics[i];
  dialog(name);
  modal.scrollTop = 0;
  let face = archie("thinking"),
    intro = document.createElement("div"),
    canvas = document.createElement("canvas"),
    tabs = document.createElement("div"),
    feedback = document.createElement("div"),
    observed = new Set(),
    frame;
  intro.className = "intro";
  intro.append(face, question);
  canvas.width = 640;
  canvas.height = 288;
  canvas.className = "demo";
  canvas.setAttribute("aria-label", name + " demonstration");
  tabs.className = "experiments";
  feedback.className = "feedback";
  feedback.setAttribute("aria-live", "polite");
  panel.append(intro, canvas, label, tabs, feedback);
  const g = canvas.getContext("2d");
  g.scale(2, 2);
  const show = (j, t) => diagram(g, i, j, t);
  show(0, 0);
  function quiz() {
    feedback.replaceChildren("Choose your answer to Archie’s question.");
    choices.forEach((choice, k) =>
      button(
        choice,
        () => {
          if (k !== correct) {
            face.className = "archie encouraging";
            face.setAttribute("aria-label", "Archie encouraging");
            quiz();
            feedback.firstChild.textContent =
              "Try the other setting and look again.";
            return;
          }
          learned.add(i);
          try {
            localStorage.setItem(discoveryKey, JSON.stringify([...learned]));
          } catch {
            canTrack = false;
          }
          face.className = "archie celebrating";
          face.setAttribute("aria-label", "Archie celebrating");
          beep(740);
          feedback.replaceChildren("You got it! " + reason);
          const next = topics.findIndex((_, n) => !learned.has(n));
          if (next >= 0)
            button(
              "Next · " + topics[next][0],
              () => discover(next),
              feedback,
            ).className = "primary";
          else feedback.append("All ten discoveries complete!");
        },
        feedback,
      ),
    );
  }
  choices.forEach((choice, j) =>
    button(
      choice,
      () => {
        cancelAnimationFrame(frame);
        [...tabs.children].forEach((b, n) =>
          b.setAttribute("aria-pressed", n === j),
        );
        face.className = "archie surprised";
        face.setAttribute("aria-label", "Archie surprised");
        feedback.replaceChildren("Watch closely…");
        const start = performance.now(),
          short = matchMedia("(prefers-reduced-motion: reduce)").matches;
        function animate(now) {
          if (!canvas.isConnected || !modal.open) return;
          let t = short ? 1 : Math.min(1, (now - start) / 1400);
          show(j, t);
          if (t < 1) {
            frame = requestAnimationFrame(animate);
            return;
          }
          observed.add(j);
          if (observed.size === 2) quiz();
          else
            feedback.replaceChildren(
              "Now try " + choices[1 - j].toLowerCase() + ".",
            );
        }
        animate(start);
      },
      tabs,
    ),
  );
  feedback.append("Tap each setting to run the experiment.");
  button("All discoveries", center);
}
function diagram(c, i, j, t) {
  const navy = "#173554",
    gold = "#ffb839",
    green = "#00877b",
    red = "#ef6147";
  const box = (x, y, w, h, color = gold) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, Math.min(4, w / 2, h / 2));
    c.fill();
  };
  const dot = (x, y, r, color = red) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const line = (x, y, a, b, color = navy, w = 4) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = w;
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  };
  const text = (str, x, y) => {
    c.font = "bold 12px system-ui";
    c.fillStyle = navy;
    c.textAlign = "center";
    c.fillText(str, x, y);
  };
  const u = Math.min(t * 1.4, 1);
  box(0, 0, 320, 144, "#dff3ff");
  box(0, 126, 320, 18, "#9bd7ba");
  c.save();
  switch (i) {
    case 0: {
      let f = Math.min(1, t * (j ? 2 : 1));
      dot(160, 18 + 96 * f * f, 12);
      text(f === 1 ? (j ? "0.7 s" : "1.4 s") : "Falling", 230, 72);
      break;
    }
    case 1:
    case 9: {
      box(148, 82, 24, 44, green);
      c.translate(160, 80);
      c.rotate(u * (i === 1 ? j * 0.25 : 0.23));
      box(-120, -4, 240, 8, navy);
      dot(0, 0, 6);
      box(-68, -32, 28, 28);
      if (i === 1) box((j ? 94 : 54) - 14, -32, 28, 28);
      else {
        let x = j ? 27 : 108;
        line(x, -40, x, -8, red);
        line(x, -8, x - 6, -16, red);
        line(x, -8, x + 6, -16, red);
        text(j ? "2× force" : "½ force", x, -49);
      }
      break;
    }
    case 2:
    case 3: {
      let width = i === 2 && j ? 150 : 66,
        dx = i === 2 ? 46 : 48 * j;
      box(160 - width / 2, 102, width, 24, green);
      c.translate(160 + width / 2, 102);
      c.rotate((dx > width / 2 ? 0.63 : 0) * u);
      c.translate(-width / 2, 0);
      box(-65, -10, 130, 10, navy);
      box(dx - 17, -83, 34, 73);
      dot(dx, -46, 6);
      c.setLineDash([3, 3]);
      line(dx, -40, dx, 10, red, 2);
      break;
    }
    case 4: {
      for (let x = 15; x < 315; x += j ? 25 : 7) dot(x, 128, 2, navy);
      const duration = j ? 1 : 0.4,
        f = Math.min(1, t / duration);
      box(14 + 248 * duration * (2 * f - f * f), 96, 44, 30);
      break;
    }
    case 5: {
      const d = 42 * j * u,
        y = 123 - Math.sqrt(86 ** 2 - d * d);
      line(97, 123, 97 + d, y);
      line(97 + d, y, 205 + d, y);
      line(205 + d, y, 205, 123);
      line(97, 123, 205, 123);
      if (!j) line(97, 123, 205, y, green, 7);
      for (let x of [97, 205]) {
        dot(x, 123, 5);
        dot(x + d, y, 5);
      }
      break;
    }
    case 6: {
      let y = 47 + (j ? 53 : 17) * u;
      box(128, y - (j ? 38 : 20), 64, j ? 38 : 20);
      for (let k = 0; k < 12; k++)
        line(
          160 + (k % 2 ? 18 : -18),
          y + ((126 - y) * k) / 12,
          160 + (k % 2 ? -18 : 18),
          y + ((126 - y) * (k + 1)) / 12,
          navy,
          3,
        );
      break;
    }
    case 7:
      box(60, 9, 200, 10, navy);
      box(100, 92, 120, 30);
      for (let x of j ? [125, 195] : [160]) {
        line(x, 19, x, 92, green, 3 + u * (j ? 2 : 6));
        text(j ? "½" : "1", x + 16, 56);
      }
      break;
    case 8: {
      let x = 20 + 198 * (2 * t - t * t);
      box(x, 89, 74, 18, green);
      if (!j) box(x + 15, 55, 44, 34);
      dot(x + 15, 116, 10, navy);
      dot(x + 59, 116, 10, navy);
      line(x + 62, 39, x + (j ? 34 : 6), 39, red, 6);
      text(j ? "1× push" : "2× push", x + 31, 23);
      break;
    }
  }
  c.restore();
}
