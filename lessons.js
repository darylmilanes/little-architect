// Each tuple describes a piece type and its center in canvas world units.
const lessons = [
  [
    "Garden Wall",
    "Offset the seams so each upper brick rests on two pieces.",
    [
      [4, -80, -20],
      [4, 0, -20],
      [4, 80, -20],
      [4, -40, -60],
      [4, 40, -60],
    ],
  ],
  [
    "Little House",
    "Build the walls before adding the roof.",
    [
      [0, -20, -20],
      [0, 20, -20],
      [4, 0, -60],
      [3, 0, -110],
    ],
  ],
  [
    "Lookout Tower",
    "Keep each new layer centered above the wide base.",
    [
      [4, 0, -20],
      [1, 0, -80],
      [1, 0, -160],
      [4, 0, -220],
      [3, 0, -270],
    ],
  ],
  [
    "Park Steps",
    "Make each column one block taller than its neighbor.",
    [
      ...Array.from({ length: 4 }, (_, i) =>
        Array.from({ length: i + 1 }, (_, j) => [0, i * 40 - 60, -20 - j * 40]),
      ).flat(),
    ],
  ],
  [
    "Sun Pyramid",
    "Bring each layer in from both edges to balance the weight.",
    [
      [4, -80, -20],
      [4, 0, -20],
      [4, 80, -20],
      [4, -40, -60],
      [4, 40, -60],
      [4, 0, -100],
      [3, 0, -150],
    ],
  ],
  [
    "Garden Arch",
    "Leave a doorway. Rest the top beam on both pillars.",
    [
      [1, -40, -40],
      [1, 40, -40],
      [2, 0, -90],
      [4, 0, -120],
      [3, 0, -170],
    ],
  ],
  [
    "River Bridge",
    "Share the center support between the two spans.",
    [
      [1, -100, -40],
      [4, 0, -20],
      [4, 0, -60],
      [1, 100, -40],
      [2, -60, -90],
      [2, 60, -90],
      [0, -100, -120],
      [0, 100, -120],
    ],
  ],
  [
    "Playground",
    "Build a raised platform and keep the ball between the stops.",
    [
      [1, -40, -40],
      [1, 40, -40],
      [2, 0, -90],
      [0, -40, -120],
      [0, 40, -120],
      [0, 100, -20],
      [0, 100, -60],
      [5, 0, -120],
    ],
  ],
  [
    "Twin Castle",
    "Balance the gate between two matching towers.",
    [
      [1, -40, -40],
      [1, 40, -40],
      [2, 0, -90],
      [4, 0, -120],
      ...[-100, 100].flatMap((x) => [
        [4, x, -20],
        [4, x, -60],
        [1, x, -120],
        [3, x, -190],
      ]),
      [3, 0, -170],
    ],
  ],
  [
    "Skyline Spire",
    "Start wide. Narrow the upper floors to keep the spire centered.",
    [
      [2, 0, -10],
      [1, -40, -60],
      [1, 40, -60],
      [2, 0, -110],
      [1, -40, -160],
      [1, 40, -160],
      [2, 0, -210],
      [4, 0, -240],
      [1, 0, -300],
      [4, 0, -360],
      [3, 0, -410],
    ],
  ],
].map(([name, lesson, steps]) => ({
  name,
  lesson,
  steps: steps.map(([t, x, y]) => ({ t, x, y, a: 0 })),
}));
