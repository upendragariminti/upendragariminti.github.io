// The DoThis crew for the landing page. Same drawing as the app's Mascot.tsx:
// one flat shape, two round eyes, pupils that move only inside the whites.

const INK = "#17171A";

export const CREW = [
  { id: "dot", line: "I'll get everyone on it.", name: "Dot", role: "Chief of Staff", color: "#FF5B2E", shape: "circle", gaze: [0.25, 0.1] },
  { id: "scout", line: "Ooh, let me dig into that.", name: "Scout", role: "Research", color: "#14B8A6", shape: "arch", gaze: [0.35, -0.65] },
  { id: "hype", line: "This is going to look so good.", name: "Hype", role: "Marketing", color: "#FF4D94", shape: "star", gaze: [0, 0.15] },
  { id: "closer", line: "Leave the follow-ups to me.", name: "Closer", role: "Sales", color: "#FFC226", shape: "tile", gaze: [0.75, 0] },
  { id: "forge", line: "Give me an hour. It'll be solid.", name: "Forge", role: "Product & Eng", color: "#3D6BFF", shape: "dome", gaze: [-0.1, 0.7] },
  { id: "penny", line: "I've counted. Twice.", name: "Penny", role: "Finance", color: "#22C066", shape: "stadium", gaze: [-0.6, 0.35] },
  { id: "knox", line: "Nothing leaves without my look.", name: "Knox", role: "Security", color: "#7C5CFF", shape: "shield", gaze: [-0.7, -0.1] },
];

const FACE = {
  circle: { l: [39, 47], r: [61, 47], er: 10 },
  arch: { l: [40, 44], r: [60, 44], er: 9 },
  star: { l: [41, 53.5], r: [59, 53.5], er: 8.4 },
  tile: { l: [39, 48], r: [60, 46], er: 9.5 },
  dome: { l: [39, 60], r: [61, 60], er: 9.5 },
  stadium: { l: [38, 52], r: [62, 52], er: 9.5 },
  shield: { l: [40, 43], r: [60, 43], er: 9 },
};

function star(cx, cy, o, i) {
  const p = [];
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const r = k % 2 ? i : o;
    p.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${p.join(" L")} Z`;
}

function body(shape, fill) {
  switch (shape) {
    case "circle":
      return `<circle cx="50" cy="52" r="37" fill="${fill}"/>`;
    case "arch":
      return `<path d="M21 46 A29 29 0 0 1 79 46 V79 Q79 88 70 88 H30 Q21 88 21 79 Z" fill="${fill}"/>`;
    case "star":
      return `<path d="${star(50, 54, 37, 21)}" fill="${fill}" stroke="${fill}" stroke-width="11" stroke-linejoin="round"/>`;
    case "tile":
      return `<rect x="17" y="19" width="66" height="66" rx="20" fill="${fill}" transform="rotate(-7 50 52)"/>`;
    case "dome":
      return `<path d="M13 78 A37 37 0 0 1 87 78 Q87 86 79 86 H21 Q13 86 13 78 Z" fill="${fill}"/>`;
    case "stadium":
      return `<rect x="9" y="27" width="82" height="52" rx="26" fill="${fill}"/>`;
    case "shield":
      return `<path d="M50 16 L79 26 V52 C79 70 66 81 50 87 C34 81 21 70 21 52 V26 Z" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/>`;
  }
}

export function mascotSvg(id, size = 64, { state = "idle", shadow = size >= 44 } = {}) {
  const m = CREW.find((c) => c.id === id);
  const f = FACE[m.shape];
  const pr = f.er * 0.5;
  const travel = f.er - pr - 1.2;
  const [gx, gy] = m.gaze;
  const rest = `translate(${(gx * travel).toFixed(2)} ${(gy * travel).toFixed(2)})`;
  const delay = `${(id.charCodeAt(0) % 7) * 0.7}s`;
  const eye = ([x, y], side) =>
    `<g class="eye ${side}"><circle cx="${x}" cy="${y}" r="${f.er}" fill="#fff"/><g class="look" transform="${rest}"><g class="glance"><circle cx="${x}" cy="${y}" r="${pr}" fill="${INK}"/></g></g></g>`;
  return `<svg class="mascot ${state}" data-m="${id}" data-travel="${travel}" data-rest="${rest}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${m.name}" style="--blink-delay:${delay}">
    ${shadow ? `<ellipse class="shadow" cx="50" cy="96" rx="24" ry="2.6" fill="${INK}" opacity="0.1"/>` : ""}
    <g class="body-g">${body(m.shape, m.color)}${eye(f.l, "l")}${eye(f.r, "r")}</g>
  </svg>`;
}

/** Make every mascot on the page follow the pointer, settle back into its own habits when the
 * pointer rests, squint happily on hover, and wobble and say something in character when poked. */
export function bringToLife(root = document) {
  let raf = 0;
  let rest = 0;
  window.addEventListener("pointermove", (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      root.querySelectorAll("svg.mascot").forEach((svg) => {
        const r = svg.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const travel = Number(svg.dataset.travel);
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 260);
        const t = `translate(${((dx / d) * travel * k).toFixed(2)} ${((dy / d) * travel * k).toFixed(2)})`;
        svg.querySelectorAll(".look").forEach((g) => g.setAttribute("transform", t));
        svg.classList.add("following");
      });
    });
    // When the pointer rests, each one goes back to its own habits.
    clearTimeout(rest);
    rest = setTimeout(() => {
      root.querySelectorAll("svg.mascot.following").forEach((svg) => {
        svg.classList.remove("following");
        svg.querySelectorAll(".look").forEach((g) => g.setAttribute("transform", svg.dataset.rest));
      });
    }, 2600);
  });
  let bubble = null;
  root.addEventListener("pointerdown", (e) => {
    const svg = e.target.closest?.("svg.mascot");
    if (!svg) return;
    svg.classList.remove("poked");
    void svg.getBoundingClientRect();
    svg.classList.add("poked");
    setTimeout(() => svg.classList.remove("poked"), 700);
    const m = CREW.find((c) => c.id === svg.dataset.m);
    const r = svg.getBoundingClientRect();
    if (!m || r.width < 30) return;
    bubble?.remove();
    const b = document.createElement("div");
    b.className = `say${svg.closest(".hero, .plan.pro") ? " on-dark" : ""}`;
    b.textContent = m.line;
    b.style.left = `${Math.min(innerWidth - 120, Math.max(120, r.left + r.width / 2)) + scrollX}px`;
    b.style.top = `${Math.max(r.top + scrollY + Math.min(r.height * 0.12, 40), scrollY + 70) - 8}px`;
    document.body.append(b);
    bubble = b;
    setTimeout(() => b.classList.add("out"), 2200);
    setTimeout(() => b.remove(), 2500);
  });
}
