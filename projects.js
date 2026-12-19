"use strict";
function portable(data) {
  const check = (ok) => {
    if (!ok) throw Error("Please select a valid Little Architect project.");
  };
  check(
    data?.app === "Little Architect" &&
      [1, 2].includes(data.version) &&
      typeof data.name === "string" &&
      Array.isArray(data.parts),
  );
  if (data.parts.length > 1000)
    throw Error("Transfer supports up to 1,000 pieces.");
  const pairs = new Set();
  let items = data.parts.map((p, i) => {
    check(
      p &&
        Number.isInteger(p.t) &&
        shapes[p.t] &&
        [p.x, p.y, p.a].every(
          (n) => Number.isFinite(n) && Math.abs(n) <= 100000,
        ),
    );
    let q = { t: p.t, x: p.x, y: p.y, a: p.a };
    if (p.motion !== undefined) {
      check(data.version === 2 && validMode(p.t, p.motion));
      q.motion = p.motion;
    }
    if (p.mat !== undefined) {
      check(typeof p.mat === "string" && Object.hasOwn(materials, p.mat));
      q.mat = p.mat;
    }
    if (p.links !== undefined) {
      check(Array.isArray(p.links));
      q.links = p.links.map((e) => {
        check(
          e &&
            Number.isInteger(e.j) &&
            e.j >= 0 &&
            e.j < data.parts.length &&
            i !== e.j &&
            ["Fixed", "Hinge", "Rope", "Breakable"].includes(e.kind),
        );
        let key = [i, e.j].sort().join("-");
        check(!pairs.has(key) && pairs.size < 3000);
        pairs.add(key);
        return { kind: e.kind, j: e.j };
      });
    }
    return q;
  });
  for (const p of items)
    for (const e of p.links || []) check(!mounted(p) && !mounted(items[e.j]));
  if (data.theme !== undefined)
    check(typeof data.theme === "string" && Object.hasOwn(themes, data.theme));
  return {
    theme: data.theme,
    name: data.name.trim().slice(0, 100) || "Imported build",
    parts: items,
  };
}
async function exportBuild(p, share = false) {
  try {
    let data = {
      app: "Little Architect",
      version: 2,
      theme: p.theme,
      name: p.name,
      parts: p.parts,
    };
    portable(data);
    let a = document.createElement("a");
    a.download =
      (p.name.replace(/[^a-zA-Z0-9_-]+/g, "-") || "build") +
      ".little-architect.json";
    const file = new File([JSON.stringify(data)], a.download, {
      type: "application/json",
    });
    if (share && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: p.name });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    a.href = URL.createObjectURL(file);
    document.body.append(a);
    a.click();
    a.remove();
    if (share) {
      dialog("Share your build");
      panel.append(
        "Send the downloaded project file to a friend. They can open Menu → Import project in Little Architect. Only your build and its name are included.",
      );
    }
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) {
    dialog("Cannot export");
    panel.append(e.message);
  }
}
function importBuild() {
  dialog("Import project",importBuild);
  panel.append(
    "Choose a .little-architect.json file. It will be saved as a new copy in My Creations.",
  );
  let input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.setAttribute("aria-label", "Choose a project");
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 2000000) throw Error("Choose a file smaller than 2 MB.");
      let p = portable(JSON.parse(await file.text()));
      if (!input.isConnected || !modal.open) return;
      dialog("Import this build?");
      let title = document.createElement("b");
      title.textContent = p.name;
      title.style.overflowWrap = "anywhere";
      panel.append(
        title,
        p.parts.length +
          " pieces · " +
          p.parts.reduce((n, q) => n + (q.links?.length || 0), 0) +
          " connections",
      );
      let saveCopy = button("Save a copy", async () => {
        saveCopy.disabled = true;
        p.id = Date.now();
        if (await store("add", p)) {
          dialog("Saved in My Creations");
          panel.append("Your current build is unchanged.");
          button("Open imported build", () => replace(p));
          button("Keep building", () => modal.close());
        }
      });
      saveCopy.className = "primary";
    } catch (e) {
      dialog("Cannot import");
      panel.append(
        e instanceof SyntaxError
          ? "This file does not contain valid project data."
          : e.message,
      );
      button("Choose another file", importBuild);
    }
  };
  panel.append(input);
}
