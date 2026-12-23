import { CREW, mascotSvg, bringToLife } from "./crew.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

/* Hero machine */
const stage = $(".stage");
let machine = null, early = null;
const boot = async () => {
  try {
    await Promise.race([document.fonts.load('800 60px "DM Sans"'), new Promise((r) => setTimeout(r, 1500))]);
    const { startMachine } = await import("./machine.js");
    machine = startMachine({ canvas: $("#machine"), bubble: $("#bubble"), still });
    stage.classList.add("on");
    if (early) machine.drop(early);
  } catch (e) {
    console.warn("The 3D machine could not start", e);
    stage.classList.add("off");
  }
};
boot();

$("#drop").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#task");
  const task = (input.value.trim() || input.placeholder).slice(0, 32);
  if (machine) machine.drop(task); else early = task;
  $("#end-line").textContent = `Shall we take "${task}" off your plate?`;
  input.value = "";
  input.blur();
  const r = stage.getBoundingClientRect();
  if (r.top > innerHeight * 0.45) stage.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
});

/* Each demo is an async story. Starting it again cancels the run before it. */
class Stop extends Error {}
const runs = {};
const demo = (name, story) => {
  const play = async () => {
    const id = (runs[name] = (runs[name] || 0) + 1);
    const wait = (ms) => new Promise((ok, no) => setTimeout(() => (runs[name] === id ? ok() : no(new Stop())), still ? 0 : ms));
    try { await story(wait); } catch (e) { if (!(e instanceof Stop)) throw e; }
  };
  $(`[data-play="${name}"]`).addEventListener("click", play);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); play(); } }, { threshold: 0.45 }).observe($(`#${name}-scene`));
};

/* 1. Page checker */
const FIXES = ["Add a caption under the desk photo", "Change Deskly to Standly", "Point the size chart link to its new address"];
{
  const scene = $("#check-scene"), ticket = $(".ticket", scene), state = $(".state", scene), list = $("ul", ticket);
  const bar = $(".bar i", scene), fix = $(".fix", scene), bugs = $$("[data-bug]", scene), btn = $('[data-play="check"]');
  let fixed = false, pressed = null;
  const scan = async (wait) => {
    ticket.dataset.lane = 0;
    list.replaceChildren();
    bar.style.width = "0";
    state.textContent = "Picked up from the board";
    await wait(700);
    scene.classList.remove("scanning");
    void scene.offsetWidth;
    scene.classList.add("scanning");
    for (let i = 1; i <= 18; i++) {
      await wait(130);
      bar.style.width = `${(i / 18) * 100}%`;
      state.textContent = `Check ${i} of 18`;
      if (!fixed) bugs.forEach((b, n) => { if (i >= [8, 12, 16][n]) b.classList.add("found"); });
    }
    scene.classList.remove("scanning");
    await wait(350);
  };
  demo("check", async (wait) => {
    fixed = false;
    fix.hidden = true;
    btn.textContent = "Publish it again";
    bugs.forEach((b) => b.classList.remove("found", "fixed"));
    await scan(wait);
    ticket.dataset.lane = 1;
    state.textContent = "15 passed, 3 to fix";
    for (const f of FIXES) { await wait(380); list.append(el("li", "", f)); }
    await wait(300);
    fix.hidden = false;
    if (still) return;
    await Promise.race([new Promise((r) => { pressed = r; }), wait(9000)]);
    await wait(0);
    fix.hidden = true;
    for (const b of bugs) { b.classList.add("fixed"); await wait(420); }
    fixed = true;
    await scan(wait);
    ticket.dataset.lane = 2;
    state.textContent = "All 18 passed";
    list.replaceChildren(el("li", "ok", "Team told in the group chat"));
  });
  fix.addEventListener("click", () => {
    if (still) { bugs.forEach((b) => b.classList.add("fixed")); fix.hidden = true; ticket.dataset.lane = 2; state.textContent = "All 18 passed"; list.replaceChildren(); }
    pressed?.();
  });
}

/* 2. Payout alerts */
{
  const people = [["Asha Rao", 250], ["Tom Becker", 410], ["Lena Fischer", 180], ["Marco Silva", 320], ["Priya Nair", 275], ["Owen Clarke", 560]];
  const why = ["The bank account is closed", "The account name does not match", "The bank could not find this account"];
  const ul = $("#pay-scene ul"), chat = $("#pay-scene .chat"), phone = $("#pay-scene .phone");
  const row = ([name, sum]) => {
    const li = el("li");
    li.append(el("span", "", name), el("span", "sum", `$${sum}`), el("b", "", "Waiting"));
    return li;
  };
  ul.append(...people.map(row));
  let n = 0;
  demo("pay", async (wait) => {
    const bad = [3, 1, 4][n % 3], reason = why[n % 3];
    n++;
    ul.replaceChildren(...people.map(row));
    chat.replaceChildren(el("p", "hint", "All quiet"));
    phone.classList.remove("buzz");
    await wait(500);
    for (const [i, li] of [...ul.children].entries()) {
      li.className = "now";
      $("b", li).textContent = "Sending";
      await wait(480);
      const failed = i === bad;
      li.className = failed ? "bad" : "ok";
      $("b", li).textContent = failed ? "Failed" : "Paid";
      if (failed) {
        await wait(420);
        const card = el("div", "msg");
        card.append(el("strong", "", "Payout failed"), el("span", "who", `${people[i][0]}, $${people[i][1]}`), el("span", "why", reason), el("small", "", "Weekly payout, first try"));
        chat.replaceChildren(card);
        phone.classList.add("buzz");
        await wait(700);
      }
    }
    await wait(700);
    chat.append(el("p", "reply", "On it, asking for new details now"));
  });
}

/* 3. Shop pipeline */
{
  const scene = $("#shop-scene"), typed = $(".typed", scene), deal = $(".deal", scene), title = $(".listing strong", scene);
  const theme = "Haunted laboratory at sea", name = "Frankenstein Lab and Nautical Voyage Junk Journal Kit";
  const cards = ["025", "037", "049", "061", "073", "013"].map((p, i) => {
    const im = el("img");
    Object.assign(im, { src: `assets/zygara/page-${p}.webp`, alt: "", width: 520, height: 673 });
    im.style.setProperty("--i", i);
    deal.append(im);
    return im;
  });
  title.textContent = name;
  const type = async (node, text, wait, ms) => {
    node.textContent = "";
    for (const c of text) { node.textContent += c; await wait(ms); }
  };
  demo("shop", async (wait) => {
    scene.className = "scene fresh";
    title.textContent = "";
    cards.forEach((c) => c.classList.remove("in"));
    await type(typed, theme, wait, 38);
    await wait(300);
    for (const c of cards) { c.classList.add("in"); await wait(260); }
    await wait(500);
    scene.classList.add("pack");
    await wait(650);
    scene.classList.add("list");
    await wait(300);
    await type(title, name, wait, 20);
    await wait(250);
    scene.classList.add("done");
    await wait(1100);
    scene.classList.remove("pack");
  });
}

/* Product film: silent and only while on screen, until someone asks for sound */
{
  const film = $("#film"), btn = $("#sound");
  const tall = matchMedia("(max-width: 600px)").matches;
  if (tall) { film.poster = "assets/proctor/forty-papers-tall.webp"; film.width = 720; film.height = 1280; }
  const load = () => { if (!film.src) film.src = `assets/proctor/forty-papers-${tall ? "tall" : "wide"}.mp4`; };
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return film.pause();
    if (still && film.muted) return;
    load();
    film.play().catch(() => {});
  }, { threshold: 0.35 }).observe(film);
  btn.addEventListener("click", () => {
    load();
    film.muted = !film.muted;
    if (!film.muted) film.currentTime = 0;
    film.play().catch(() => {});
    btn.textContent = film.muted ? "Play with sound" : "Mute";
  });
}

/* The crew */
$("#crew").append(...CREW.map((m) => {
  const f = el("figure");
  f.innerHTML = mascotSvg(m.id, 120);
  const c = el("figcaption");
  c.append(el("b", "", m.name), el("span", "", m.role));
  f.append(c);
  return f;
}));
if (!still) bringToLife();
