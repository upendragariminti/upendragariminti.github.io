// The hero: a sorting machine. Tasks drop in, get checked, and either finish on
// their own or wait on the red stand until a person decides. Nothing else stops.
import {
  AmbientLight, BoxGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry,
  RepeatWrapping, SRGBColorSpace, Scene, ShadowMaterial, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const INK = "#17150F", WHITE = "#FFFFFF", RED = "#EF3E2A", BLUE = "#2546E0", YELLOW = "#FFCB2B";
const BELT_Y = 1.7, HALF = 0.62, START = -7.6, SCAN = -2.4, FORK = 2.2, BACK_IN = 4.6, END = 8.1, STAND_Z = 4.1;
const SPEED = 2.05, GAP = 2.05;

const ROUTINE = ["New order", "Invoice paid", "Page is live", "New lead", "Weekly report", "Form filled in", "Meeting booked", "File received"];
const ASKS = [
  { label: "Refund $420", ask: "A customer wants $420 back. That is over your limit, so I stopped to ask.", yes: "Approve it", no: "Decline it" },
  { label: "Payout failed", ask: "A bank rejected a payment: account closed. Shall I ask for new details?", yes: "Yes, ask them", no: "I'll call them" },
  { label: "Odd invoice", ask: "This invoice is three times the usual amount. Pay it?", yes: "Pay it", no: "Hold it" },
];

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function labelTexture(text, bg, fg) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const words = text.split(/\s+/);
  let size = 62, lines = [];
  for (; size > 20; size -= 2) {
    g.font = `800 ${size}px "DM Sans", sans-serif`;
    lines = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (g.measureText(next).width > 214 && line) { lines.push(line); line = w; } else line = next;
    }
    lines.push(line);
    if (lines.length * size * 1.08 < 214 && lines.every((l) => g.measureText(l).width <= 218)) break;
  }
  lines.forEach((l, i) => g.fillText(l, 128, 130 + (i - (lines.length - 1) / 2) * size * 1.08));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function startMachine({ canvas, bubble, onCount, still }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new OrthographicCamera(-10, 10, 6, -6, 0.1, 120);

  scene.add(new AmbientLight("#fff4d6", 1.1), new HemisphereLight("#ffffff", "#ffd968", 1.25));
  const sun = new DirectionalLight("#ffffff", 2.3);
  sun.position.set(-7, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 45 });
  scene.add(sun);

  const mat = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...extra });
  const M = { white: mat(WHITE), ink: mat("#2A271E"), red: mat(RED), blue: mat(BLUE), steel: mat("#D9D4C4") };
  const add = (geo, m, x, y, z, parent = scene) => {
    const o = new Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const rbox = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 4, r);

  const floor = new Mesh(new PlaneGeometry(80, 80), new ShadowMaterial({ color: "#8A5B00", opacity: 0.34 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Belts
  const stripes = (() => {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#2A271E"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#474234"; g.fillRect(0, 0, 9, 64);
    const t = new CanvasTexture(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = SRGBColorSpace;
    return t;
  })();
  const beltTop = (len, width) => {
    const t = stripes.clone();
    t.repeat.set(len / 0.8, 1);
    const p = new Mesh(new PlaneGeometry(len, width), new MeshStandardMaterial({ map: t, roughness: 0.9 }));
    p.rotation.x = -Math.PI / 2;
    p.receiveShadow = true;
    return [p, t];
  };
  const len = 16.6;
  add(rbox(len, 0.62, 1.9, 0.3), M.white, 0.1, BELT_Y - 0.36, 0);
  const [mainTop, mainTex] = beltTop(len - 0.5, 1.5);
  mainTop.position.set(0.1, BELT_Y - 0.035, 0);
  scene.add(mainTop);
  for (const x of [-7.3, -4.4, 0.1, 5.1, 7.6]) for (const z of [-0.65, 0.65]) add(new CylinderGeometry(0.13, 0.13, 1.2, 16), M.ink, x, 0.6, z);
  for (let x = -7.2; x <= 7.6; x += 1.48) {
    const r = add(new CylinderGeometry(0.17, 0.17, 0.1, 20), M.ink, x, BELT_Y - 0.36, 0.96);
    r.rotation.x = Math.PI / 2;
  }

  // Side ramp and the stand where a task waits for a person
  const sideLen = 2.4;
  add(rbox(1.9, 0.62, sideLen, 0.28), M.white, FORK, BELT_Y - 0.36, 0.95 + sideLen / 2);
  const [sideTop, sideTex] = beltTop(sideLen - 0.1, 1.5);
  sideTop.rotation.z = -Math.PI / 2;
  sideTop.position.set(FORK, BELT_Y - 0.03, 0.88 + sideLen / 2);
  scene.add(sideTop);
  add(new CylinderGeometry(1.28, 1.42, BELT_Y - 0.06, 48), M.red, FORK, (BELT_Y - 0.06) / 2, STAND_Z + 0.12);
  add(new CylinderGeometry(1.1, 1.1, 0.1, 48), M.white, FORK, BELT_Y - 0.06, STAND_Z + 0.12);
  add(new CylinderGeometry(0.07, 0.07, 3.1, 12), M.ink, FORK + 1.75, 1.55, STAND_Z - 0.7);
  const lampMat = mat(RED, { emissive: new Color(RED), emissiveIntensity: 0.1 });
  add(new CylinderGeometry(0.36, 0.36, 0.16, 28), M.ink, FORK + 1.75, 3.12, STAND_Z - 0.7);
  const lamp = add(new SphereGeometry(0.33, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), lampMat, FORK + 1.75, 3.2, STAND_Z - 0.7);

  // The pusher behind the belt
  const pusher = new Group();
  add(rbox(1.35, 0.95, 0.26, 0.1), M.blue, 0, 0, 0, pusher);
  const rod = add(new CylinderGeometry(0.13, 0.13, 2.4, 16), M.steel, 0, 0, -1.25, pusher);
  rod.rotation.x = Math.PI / 2;
  pusher.position.set(FORK, BELT_Y + 0.62, -1.02);
  scene.add(pusher);
  add(rbox(1.6, 2.5, 1.5, 0.22), M.blue, FORK, 1.25, -2.35);

  // The checker: an arch with a face that watches the work
  const head = new Group();
  for (const z of [-1.35, 1.35]) add(rbox(1.1, 3.9, 0.56, 0.2), M.blue, SCAN, 1.95, z);
  add(rbox(1.75, 1.75, 3.7, 0.42), M.blue, 0, 0, 0, head);
  const eyes = [];
  const pupilMat = new MeshBasicMaterial({ color: INK });
  const eyeMat = new MeshBasicMaterial({ color: WHITE });
  for (const x of [-0.4, 0.4]) {
    const e = new Group();
    const w = new Mesh(new CylinderGeometry(0.33, 0.33, 0.06, 36), eyeMat);
    const p = new Mesh(new CylinderGeometry(0.17, 0.17, 0.06, 28), pupilMat);
    w.rotation.x = p.rotation.x = Math.PI / 2;
    p.position.z = 0.04;
    e.add(w, p);
    e.position.set(x, 0.12, 1.87);
    head.add(e);
    eyes.push({ e, p });
  }
  head.position.set(SCAN, 4.5, 0);
  scene.add(head);
  const antenna = add(new CylinderGeometry(0.05, 0.05, 0.8, 10), M.ink, 0, 1.2, 0, head);
  const bulbMat = mat(YELLOW, { emissive: new Color("#ffffff"), emissiveIntensity: 0 });
  add(new SphereGeometry(0.2, 20, 16), bulbMat, 0, 0.5, 0, antenna);
  const beamMat = new MeshBasicMaterial({ color: "#6D86FF", transparent: true, opacity: 0, depthWrite: false });
  const beam = new Mesh(new BoxGeometry(0.1, 2, 2.1), beamMat);
  beam.position.set(SCAN, BELT_Y + 1, 0);
  scene.add(beam);

  // Inlet tube
  const tube = add(new CylinderGeometry(1.08, 1.08, 1.7, 48, 1, true), mat(WHITE, { side: 2 }), START, 5.7, 0);
  const lip = add(new TorusGeometry(1.08, 0.14, 16, 48), M.red, START, 4.88, 0);
  lip.rotation.x = Math.PI / 2;
  add(new CylinderGeometry(0.16, 0.16, 6, 16), M.ink, START - 0.2, 3, -1.75);
  add(rbox(0.34, 0.34, 1.2, 0.08), M.ink, START - 0.1, 5.7, -1.3);
  add(new CylinderGeometry(0.85, 0.95, 0.2, 32), M.ink, START - 0.2, 0.1, -1.75);

  // Gears
  const gears = [];
  const gear = (r, teeth, m, x, y, z, dir) => {
    const g = new Group();
    const disc = add(new CylinderGeometry(r, r, 0.26, 40), m, 0, 0, 0, g);
    disc.rotation.x = Math.PI / 2;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const t = add(new BoxGeometry(r * 0.32, r * 0.34, 0.24), m, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0, g);
      t.rotation.z = a;
    }
    const hub = add(new CylinderGeometry(r * 0.32, r * 0.32, 0.34, 24), M.white, 0, 0, 0, g);
    hub.rotation.x = Math.PI / 2;
    g.position.set(x, y, z);
    scene.add(g);
    gears.push({ g, s: (dir * 1.1) / r });
  };
  gear(0.78, 10, M.red, -5.9, 0.95, 1.2, 1);
  gear(0.5, 8, M.ink, -4.52, 0.72, 1.2, -1);

  // The done crate
  const cx = END + 1.75;
  const crate = new Group();
  add(rbox(2.7, 0.2, 2.7, 0.08), M.ink, 0, 0.12, 0, crate);
  const wall = (w, d, x, z) => add(rbox(w, 1.55, d, 0.09), M.white, x, 0.85, z, crate);
  wall(2.8, 0.18, 0, -1.31); wall(0.18, 2.8, -1.31, 0); wall(0.18, 2.8, 1.31, 0);
  const frontWall = wall(2.8, 0.18, 0, 1.31);
  crate.position.set(cx, 0, 0);
  scene.add(crate);
  const signC = document.createElement("canvas");
  signC.width = 512; signC.height = 256;
  const signT = new CanvasTexture(signC);
  signT.colorSpace = SRGBColorSpace;
  signT.anisotropy = 8;
  const sign = new Mesh(new PlaneGeometry(2.3, 1.15), new MeshBasicMaterial({ map: signT, transparent: true }));
  sign.position.set(0, 0, 0.1);
  frontWall.add(sign);
  let done = 0, asked = 0;
  const drawSign = () => {
    const g = signC.getContext("2d");
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = INK;
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.font = '800 128px "DM Sans", sans-serif';
    g.fillText(`${done} done`, 256, 134);
    signT.needsUpdate = true;
    onCount?.(done, asked);
  };
  drawSign();
  const pile = [];
  const pileSpot = (n) => new Vector3(((n % 2) - 0.5) * 1.2, 0.72 + Math.floor((n % 8) / 4) * 1.05, ((Math.floor(n / 2) % 2) - 0.5) * 1.2);

  // Tasks
  const boxGeo = rbox(HALF * 2, HALF * 2, HALF * 2, 0.13);
  const faceGeo = new PlaneGeometry(HALF * 1.66, HALF * 1.66);
  const boxes = [];
  const paint = (b, bg, fg) => {
    b.body.material.color.set(bg);
    b.face.map?.dispose();
    b.face.map = labelTexture(b.label, bg, fg);
    b.face.needsUpdate = true;
  };
  const makeBox = (spec) => {
    const g = new Group();
    const body = add(boxGeo, mat(WHITE, { roughness: 0.7 }), 0, 0, 0, g);
    const face = new MeshBasicMaterial({ color: "#ffffff" });
    const front = new Mesh(faceGeo, face), top = new Mesh(faceGeo, face);
    front.position.z = HALF + 0.006;
    top.position.y = HALF + 0.006;
    top.rotation.x = -Math.PI / 2;
    g.add(front, top);
    scene.add(g);
    const b = { ...spec, g, body, face, state: "drop", t: 0, x: START };
    paint(b, spec.own ? INK : WHITE, spec.own ? YELLOW : INK);
    b.g.position.set(START, 7.4, 0);
    boxes.push(b);
    return b;
  };
  const remove = (b) => {
    scene.remove(b.g);
    b.face.map?.dispose();
    b.face.dispose();
    b.body.material.dispose();
  };

  const queue = [];
  let made = 0, askN = 0, sinceDrop = 0, waiting = null, push = 0, scanFlash = 0;
  const nextSpec = () => {
    if (queue.length) return queue.shift();
    made++;
    const busy = boxes.some((b) => b.ask && b.state !== "return" && !b.cleared);
    if (made % 4 === 2 && !busy) return { ...ASKS[askN++ % ASKS.length] };
    return { label: ROUTINE[made % ROUTINE.length] };
  };

  const showBubble = (b) => {
    bubble.querySelector("p").textContent = b.ask;
    const [yes, no] = bubble.querySelectorAll("button");
    const link = bubble.querySelector("a");
    yes.hidden = no.hidden = !!b.own;
    link.hidden = !b.own;
    yes.textContent = b.yes || "";
    no.textContent = b.no || "";
    bubble.hidden = false;
  };
  const release = () => {
    if (!waiting || waiting.state !== "wait") return;
    waiting.state = "ready";
    waiting.t = 0;
    paint(waiting, BLUE, WHITE);
    bubble.hidden = true;
  };
  bubble.querySelectorAll("button").forEach((x) => x.addEventListener("click", release));

  // Framing: the belt climbs away to the upper right. Narrow screens turn the camera so it stands upright.
  let w = 0, h = 0;
  const pts = [];
  for (const [x, y, z] of [[-9.2, 0, -2.6], [-9, 6.6, 0], [-7.6, 0, 2], [cx + 1.6, 0, 1.5], [cx + 1.6, 2.6, -1.5], [FORK, 0, STAND_Z + 1.7], [FORK + 2.2, 3.7, STAND_Z], [SCAN, 6.4, 0]]) pts.push(new Vector3(x, y, z));
  const frame = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w = r.width; h = r.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.75));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const az = -(clamp(1.02 - (aspect - 0.7) * 0.42, 0.42, 1.02));
    const el = clamp(0.62 - (aspect - 0.7) * 0.07, 0.46, 0.62);
    camera.position.set(Math.sin(az) * Math.cos(el) * 50, Math.sin(el) * 50, Math.cos(az) * Math.cos(el) * 50);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      const v = p.clone().applyMatrix4(camera.matrixWorldInverse);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const s = Math.max((x1 - x0) / w, (y1 - y0) / h) * 1.03;
    const mx = (x0 + x1) / 2;
    const my = w < 700 ? y1 + s * 6 - (s * h) / 2 : (y0 + y1) / 2; // phones: machine on top, question below
    Object.assign(camera, { left: mx - (s * w) / 2, right: mx + (s * w) / 2, top: my + (s * h) / 2, bottom: my - (s * h) / 2 });
    camera.updateProjectionMatrix();
  };

  const mouse = { x: 0, y: 0, at: -1e9 };
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
    mouse.at = performance.now();
  }, { passive: true });

  const v = new Vector3();
  const project = (x, y, z) => {
    v.set(x, y, z).project(camera);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
  };

  let clock = 0;
  const step = (dt) => {
    clock += dt;
    sinceDrop += dt;
    const mouthClear = !boxes.some((b) => b.state === "drop" || (b.state === "ride" && b.x < START + 1.7));
    if (mouthClear && (sinceDrop > GAP || (queue.length && sinceDrop > 0.9))) {
      sinceDrop = 0;
      makeBox(nextSpec());
    }
    mainTex.offset.x -= (SPEED * dt) / 0.8;
    sideTex.offset.x -= (SPEED * dt) / 0.8;
    for (const { g, s } of gears) g.rotation.z -= s * dt;

    let target = null;
    push = Math.max(0, push - dt * 2.4);
    scanFlash = Math.max(0, scanFlash - dt * 2.2);
    for (const b of boxes) {
      const p = b.g.position;
      b.t += dt;
      const sit = BELT_Y + HALF;
      if (b.state === "drop") {
        const k = b.t / 0.55;
        if (k < 1) p.y = 7.4 + (sit - 7.4) * k * k;
        else {
          const q = clamp((k - 1) / 0.7);
          p.y = sit + Math.sin(q * Math.PI) * 0.42 * (1 - q);
          const sq = Math.sin(clamp((k - 1) / 0.35) * Math.PI) * 0.16;
          b.g.scale.set(1 + sq, 1 - sq, 1 + sq);
          b.x += SPEED * dt * 0.7;
          if (q === 1) { b.state = "ride"; b.g.scale.setScalar(1); }
        }
        p.x = b.x;
      } else if (b.state === "ride") {
        b.x += SPEED * dt;
        p.set(b.x, sit, 0);
        if (!b.seen && b.x > SCAN) {
          b.seen = true;
          b.pop = 1;
          scanFlash = 1;
          if (!b.own) paint(b, b.ask ? RED : BLUE, WHITE);
        }
        if (b.ask && !b.cleared && b.x >= FORK) { b.state = "push"; b.t = 0; }
        else if (b.x >= END + 0.1) { b.state = "fall"; b.t = 0; b.from = p.clone(); b.spot = pileSpot(done).add(crate.position); }
      } else if (b.state === "push") {
        const k = clamp(b.t / 0.95);
        push = Math.max(push, k < 0.55 ? ease(k / 0.55) : 1 - (k - 0.55) / 0.45);
        p.set(FORK, sit + (k > 0.8 ? 0.02 : 0), ease(k) * (STAND_Z + 0.12));
        if (k === 1) { b.state = "wait"; waiting = b; asked++; drawSign(); showBubble(b); }
      } else if (b.state === "wait") {
        p.y = sit + Math.abs(Math.sin(b.t * 3.2)) * 0.13;
        b.g.rotation.y = Math.sin(b.t * 1.6) * 0.07;
        if (b.own && b.t > 14) release();
      } else if (b.state === "ready") {
        const free = !boxes.some((o) => o !== b && o.state === "ride" && o.x > BACK_IN - 2.9 && o.x < BACK_IN + 0.9);
        if (free || b.t > 2.5) { b.state = "return"; b.t = 0; b.from = p.clone(); }
      } else if (b.state === "return") {
        const k = clamp(b.t / 0.8), e = ease(k);
        p.set(b.from.x + (BACK_IN - b.from.x) * e, sit + Math.sin(k * Math.PI) * 2.3, b.from.z * (1 - e));
        b.g.rotation.y = e * Math.PI * 2;
        if (k === 1) { b.cleared = true; b.state = "ride"; b.x = BACK_IN; b.g.rotation.y = 0; waiting = null; }
      } else if (b.state === "fall") {
        const k = clamp(b.t / 0.55);
        p.lerpVectors(b.from, b.spot, k);
        p.y = b.from.y + (b.spot.y - b.from.y) * k * k + Math.sin(k * Math.PI) * 0.5;
        b.g.rotation.z = -k * Math.PI * 0.5;
        b.g.scale.setScalar(1 - 0.12 * k);
        if (k === 1) {
          b.state = "in";
          b.g.rotation.z = 0;
          done++;
          drawSign();
          pile.push(b);
          if (pile.length > 8) remove(pile.shift());
        }
      }
      if (b.pop) {
        b.pop = Math.max(0, b.pop - dt * 3);
        b.g.scale.setScalar(1 + Math.sin(b.pop * Math.PI) * 0.16);
      }
      if (b.state === "ride" && !b.seen && (!target || b.x > target.x)) target = b;
    }
    for (let i = boxes.length - 1; i >= 0; i--) if (boxes[i].state === "in") boxes.splice(i, 1);

    pusher.position.z = -1.02 + push * 1.5;
    beamMat.opacity = scanFlash * 0.55;
    beam.position.x = SCAN - 0.55 + scanFlash * 1.1;
    bulbMat.emissiveIntensity = scanFlash;
    head.position.y = 4.5 + Math.sin(clock * 2.1) * 0.05 - scanFlash * 0.16;
    head.rotation.z = Math.sin(clock * 1.3) * 0.015;
    lampMat.emissiveIntensity = waiting?.state === "wait" ? 0.55 + Math.sin(clock * 7) * 0.45 : 0.05;
    lamp.scale.setScalar(waiting?.state === "wait" ? 1.05 + Math.sin(clock * 7) * 0.07 : 1);

    // Where the face looks: the pointer if it just moved, else the waiting task, else the next one in.
    let lx = 0, ly = -0.6;
    const hx = project(SCAN, 4.5, 1.8);
    if (performance.now() - mouse.at < 1600) { lx = mouse.x * w - hx[0]; ly = hx[1] - mouse.y * h; }
    else {
      const o = waiting?.state === "wait" && Math.sin(clock * 0.9) > 0 ? waiting.g.position : target?.g.position;
      if (o) { const q = project(o.x, o.y, o.z); lx = q[0] - hx[0]; ly = hx[1] - q[1]; }
    }
    const d = Math.hypot(lx, ly) || 1, blink = clock % 4.3 < 0.13 ? 0.08 : 1;
    for (const { e, p } of eyes) {
      p.position.x += ((lx / d) * 0.13 - p.position.x) * Math.min(1, dt * 9);
      p.position.y += ((ly / d) * 0.13 - p.position.y) * Math.min(1, dt * 9);
      e.scale.y += (blink - e.scale.y) * Math.min(1, dt * 30);
    }
  };

  // Under the stand when there is room, so it never hides the crate; above the task otherwise.
  const placeBubble = () => {
    if (bubble.hidden || !waiting) return;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    const [ux, uy] = project(FORK, 0, STAND_Z + 1.5);
    const below = uy + 18 + bh + 8 < h;
    const [bx, by] = below ? [ux, uy + 18] : project(FORK, BELT_Y + HALF * 2 + 0.35, STAND_Z);
    const left = clamp(bx - bw * 0.5, 12, w - bw - 12);
    bubble.classList.toggle("below", below);
    bubble.style.transform = `translate(${left}px, ${below ? by : Math.max(6, by - bh - 14)}px)`;
    bubble.style.setProperty("--tip", `${clamp(bx - left, 24, bw - 24)}px`);
  };

  frame();
  new ResizeObserver(() => { frame(); renderer.render(scene, camera); placeBubble(); }).observe(canvas);

  // Open mid-shift, never on an empty belt.
  for (let i = 0; i < 60 * 11.5; i++) step(1 / 60);

  let visible = true, last = 0, raf = 0;
  const loop = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = clamp((now - last) / 1000, 0, 0.05); // a frame stamp can predate wake(), so never step backwards
    last = now;
    step(dt);
    renderer.render(scene, camera);
    placeBubble();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  renderer.render(scene, camera);
  placeBubble();
  wake();

  return {
    drop(text) {
      const label = text.trim().slice(0, 32);
      if (!label) return;
      if (waiting?.state === "wait") release();
      queue.push({ label, own: true, ask: `"${label}" sounds like a job for a machine. Shall we talk it through?` });
      if (still) { for (let i = 0; i < 60 * 7; i++) step(1 / 60); renderer.render(scene, camera); placeBubble(); }
    },
  };
}
