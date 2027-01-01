// The guide at the top of each page: a fingerprint that listens (ripples run inward as you type),
// scans (a light bar crosses it) and responds (ripples run outward with each word).
// Answers come from site.js and the rules below. Nothing typed here is sent anywhere.

const page = p => `${pages[p.kind]}#p-${p.repo}`;
const names = [
  ["Forensic-Media-Extractor", /\bfme\b|media extractor|photo|picture|image|hash store/],
  ["DVR-Forensic-Extractor", /\bdfx\b|\bdvr\b|\bnvr\b|surveillance|cctv|carv/],
  ["Forensic-Tool-Validator", /\bftv\b|validat|cfreds|cross-exam/],
  ["eaveluxos", /eave|trimlight|\blights?\b|lighting|sunset/]
];
const answer = async text => {
  const q = text.toLowerCase(), is = re => re.test(q);
  const hit = names.find(([, re]) => re.test(q)) || (is(/video/) && !is(/tutorial|watch|youtube|how to/) ? names[0] : null);
  const p = hit && projects.find(x => x.repo === hit[0]);
  const eave = projects.find(x => x.repo === "eaveluxos");

  if (is(/(how many|how often|(?<!version )number of|count|total|stats|popular).*(download|install)|most downloaded|download(s|ed)? *(count|number|total|stats)|how many (people|users)/)) {
    const asked = p ? [p] : projects;
    const got = await Promise.all(asked.map(x => loadReleases(x.repo).then(countDownloads).catch(() => null)));
    const known = asked.map((x, i) => [x, got[i]]).filter(([, n]) => n !== null), missing = asked.filter((x, i) => got[i] === null);
    if (!known.length) return { say: "I can't reach GitHub right now to read the download counts. Please try again in a few minutes.", links: asked.map(x => [`${x.short} releases`, `${gh(x)}/releases`]) };
    return { say: `GitHub's counts across all releases: ${known.map(([x, n]) => `${x.name}, ${downloads(n)}`).join("; ")}.${missing.length ? ` I couldn't read ${missing.map(x => x.name).join(" or ")} just now.` : ""} That counts program files, not people, and leaves out checksum files.`, links: asked.map(x => [x.name, page(x)]) };
  }
  if (is(/\bintel\b|\bm[1-5]\b|apple silicon/)) {
    const note = document.createElement("div"); note.innerHTML = eave.banner[1];
    try { fillIntel(note, eave, await loadReleases(eave.repo)); } catch (e) { /* GitHub unreachable: the general wording stands */ }
    return { say: `${eave.banner[0]} ${note.textContent}`, links: [["EaveLuxOS downloads", page(eave)]] };
  }
  if (is(/verif|sha-?256|checksum|certutil|shasum|\bhash(es)?\b(?! store)|tamper/)) return { say: "Download the file, run certutil on Windows or shasum -a 256 on macOS and Linux, then compare the result with the hash on the GitHub release page. If they don't match exactly, don't run it, and open an issue.", links: [["See the commands", "./#verify"]] };
  if (is(/pattern/)) return { say: "Owners share lighting patterns in the community library. In EaveLuxOS, open Patterns, then My patterns, and press Share to send in your own.", links: [["Browse patterns", "home.html#patterns"]] };
  if (is(/tutorial|youtube|walkthrough|watch|learn/)) return { say: "There are fifty one-minute EaveLuxOS walkthroughs, one for each feature, starting with setup.", links: [["Watch the tutorials", "home.html#tutorials"]] };
  if (is(/casework|court|evidence|ready|safe to use|production/)) {
    const early = projects.filter(x => x.status);
    if (p && !p.status) return { say: `${p.name} has no casework warning on this site. Validate any tool in your own lab before you rely on it.`, links: [[p.name, page(p)], ["Forensic Tool Validator", page(projects[2])]] };
    return { say: early.map(x => `${x.name}: ${x.status}`).join(" "), links: early.map(x => [x.name, page(x)]) };
  }
  if (is(/version|latest|newest|release|download|install|\bget\b/)) {
    if (!p) return { say: "Which one would you like? Each tool's page lists its newest files for Windows, macOS and Linux where they exist.", links: projects.map(x => [x.name, page(x)]) };
    try {
      const all = await loadReleases(p.repo), r = all.find(x => !x.prerelease) || all[0];
      if (r) return { say: `The latest release of ${p.name} is ${r.tag_name}, published ${new Date(r.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}.`, links: [["Go to the downloads", page(p)], ["Release notes", `${gh(p)}/releases/tag/${encodeURIComponent(r.tag_name)}`]] };
    } catch (e) { /* GitHub unreachable: fall through to the link */ }
    return { say: `I can't reach GitHub right now to read the version number. The newest ${p.name} release is always at this link.`, links: [["Latest release", `${gh(p)}/releases/latest`]] };
  }
  if (is(/licen[sc]e|\bmit\b|\bfree\b|cost|price|open.?source/)) return { say: "Everything here is free and open source under the MIT license: use it, modify it and share it. It comes without warranty.", links: [["Source on GitHub", `https://github.com/${OWNER}`]] };
  if (is(/coffee|donat|venmo|\btip\b|support you/)) return { say: "The tools are free and always will be. If one saved you time, you can buy Christopher a coffee. It never unlocks features or support.", links: [["Buy me a coffee", "https://venmo.com/u/Christopher-Tankelewicz"]] };
  if (is(/\bbugs?\b|issue|contact|feature request|\bhelp with\b|support|email/)) return { say: "Bug reports and feature requests are welcome as GitHub issues on each project.", links: (p ? [p] : projects).map(x => [`${x.short} issues`, `${gh(x)}/issues`]) };
  if (is(/privacy|cookie|terms|policy|disclaimer/)) return { say: "The policies are linked at the bottom of every page. What you type to me stays in your browser.", links: [...document.querySelectorAll("footer .legal a")].map(a => [a.textContent, a.href]) };
  if (is(/are you|your name|real ai|chatbot|jarvis|\btank\b/)) return { say: "I'm Tank, a scripted guide. I match your question to what's on this site, right here in your browser. I'm not a live AI, and nothing you type is sent anywhere.", links: [] };
  if (p) return { say: `${p.blurb}${p.status ? " " + p.status : ""}`, links: [[`Open ${p.short}`, page(p)], ["Source & docs", gh(p)]] };
  if (is(/\bwho\b|christopher|tankelewicz|author|about|agency|affiliat/)) return { say: "Christopher A. Tankelewicz is a digital forensic examiner who builds tools to remove friction from his own work, then releases them. They are independent personal projects, not affiliated with any agency or employer.", links: [["About", "./#about"]] };
  if (is(/dfir|forensic|examiner|recover/)) return { say: projects.filter(x => x.kind === "DFIR").map(x => `${x.name}: ${x.tagline.toLowerCase()}.`).join(" "), links: projects.filter(x => x.kind === "DFIR").map(x => [x.name, page(x)]) };
  if (is(/tools?\b|projects?\b|what.*(here|have|do)|list|browse/)) return { say: "Four projects. Three are for forensic examiners: Forensic Media Extractor, DVR Forensic Extractor and Forensic Tool Validator. EaveLuxOS runs Trimlight Edge lights at home.", links: projects.map(x => [x.name, page(x)]) };
  if (is(/^\s*(hi|hello|hey|good (morning|afternoon|evening))\b/)) return { say: "Hello. What would you like to find?", links: [["DFIR projects", "dfir.html"], ["Home projects", "home.html"]] };
  return { say: "I don't have an answer for that. I only know what's on this site: the tools, their releases, verifying downloads, tutorials and patterns.", links: [["DFIR projects", "dfir.html"], ["Home projects", "home.html"]] };
};

const deck = document.getElementById("assistant");
if (deck) {
  const box = deck.querySelector(".console"), cv = deck.querySelector("canvas"), g = cv.getContext("2d");
  box.innerHTML = `
    <div class="reply"><p class="state"><i></i><span id="a-state">Listening</span></p>
      <div aria-live="polite"><p id="a-you" hidden></p><p id="a-say"></p></div><div class="go" id="a-go"></div></div>
    <form id="a-form"><label for="a-q">Ask Tank</label>
      <div class="ask"><input id="a-q" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Type a question"><button class="btn solid">Ask</button></div>
      <div class="chips">${deck.dataset.chips.split("|").map(c => `<button class="chip" type="button">${esc(c)}</button>`).join("")}</div>
      <p class="fine">Scripted answers from this site. Nothing you type is sent anywhere. <button type="button" id="a-still">Pause motion</button> <button type="button" id="a-full">Play full motion</button></p></form>`;
  const $ = id => document.getElementById(id), input = $("a-q"), still = $("a-still");
  let state = "listening", paused = false, gentle = matchMedia("(prefers-reduced-motion: reduce)").matches, turn = 0, level = 0, pulses = [], lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const label = { listening: "Listening", scanning: "Scanning", responding: "Responding" };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const set = s => { state = deck.dataset.state = s; $("a-state").textContent = label[s]; if (paused) draw(0); };
  const pulse = dir => { pulses.push({ dir, t: performance.now() }); level = Math.min(1, level + .35); };

  const say = async (a, me) => {
    const el = $("a-say");
    const words = a.say.split(" ").map(w => Object.assign(document.createElement("span"), { textContent: w + " " }));
    el.replaceChildren(...words);
    $("a-go").replaceChildren(...a.links.map(([t, href]) => Object.assign(document.createElement("a"), { textContent: t, href })));
    set("responding");
    if (!paused) {
      words.forEach(w => w.className = "off");
      for (const [i, w] of words.entries()) { if (me !== turn) return; w.className = ""; if (i % 2 === 0) pulse(1); await wait(paused ? 0 : 60); }
    }
    if (me === turn) set("listening");
  };
  const ask = async text => {
    const me = ++turn;
    $("a-you").hidden = false; $("a-you").textContent = `You asked: ${text}`;
    $("a-say").textContent = ""; $("a-go").replaceChildren();
    set("scanning");
    const [a] = await Promise.all([answer(text), wait(paused ? 0 : 900)]);
    if (me === turn) say(a, me);
  };
  $("a-form").addEventListener("submit", e => { e.preventDefault(); const t = input.value.trim(); if (!t) return input.focus(); input.value = ""; ask(t); });
  box.querySelector(".chips").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) ask(b.textContent); });
  input.addEventListener("input", () => pulse(-1));
  input.addEventListener("focus", () => pulse(-1));
  deck.addEventListener("pointermove", e => { const b = cv.getBoundingClientRect(); lean.tx = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / b.width)); lean.ty = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / b.height)); });
  deck.addEventListener("pointerleave", () => { lean.tx = lean.ty = 0; });

  // The fingerprint. Each ridge is one closed curve; breaks in it are dashes.
  const N = 26, rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4106);
  const ridges = Array.from({ length: N }, (_, i) => ({ u: (i + .7) / N, dash: Array.from({ length: 6 }, (_, k) => k % 2 ? .035 + rnd() * .05 : .25 + rnd() * .9), off: rnd() * 6 }));
  const marks = Array.from({ length: 11 }, () => ({ i: 5 + Math.floor(rnd() * (N - 7)), a: rnd() * 6.283 }));
  let W = 0, H = 0;
  // With Reduce Motion on, until the visitor asks for full motion, only the light travels through the ridges: nothing shifts, spins or sweeps.
  const point = (u, a, t, R, now) => {
    const go = gentle ? 0 : 1;
    let m = 1 + .05 * Math.sin(2 * a + 5 * u) + .035 * Math.sin(3 * a - 8 * u) + .012 * Math.sin(t * .9 + u * 9);
    m += go * level * .018 * u * Math.sin(a * 7 + t * 7);
    for (const p of pulses) { const d = u - (p.dir > 0 ? 0 : 1) - p.dir * (now - p.t) / 900; m += go * .035 * Math.exp(-d * d * 120); }
    const k = 1 - u, sw = a + k * .8;
    return [W / 2 + Math.cos(sw) * u * R * .8 * m + k * R * (go * .22 * lean.x - .04), H / 2 + Math.sin(sw) * u * R * .97 * m + k * R * (go * .22 * lean.y + .06)];
  };
  const trace = (r, t, R, now) => {
    g.beginPath();
    for (let s = 0; s <= 90; s++) { const [x, y] = point(r.u, s / 90 * 6.2832, t, R, now); s ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.setLineDash(r.dash.map(d => d * R)); g.lineDashOffset = r.off * R + t * 3 * (r.u - .5); g.stroke();
  };
  const draw = now => {
    if (!W) return;
    const t = gentle ? 0 : now / 1000, R = Math.min(W, H) * .4;
    g.clearRect(0, 0, W, H); g.lineCap = "round"; g.lineWidth = R / N * .46;
    for (const r of ridges) {
      let hot = .12 * level;
      for (const p of pulses) { const d = r.u - (p.dir > 0 ? 0 : 1) - p.dir * (now - p.t) / 900; hot += .75 * Math.exp(-d * d * 90); }
      const k = Math.min(1, hot), c = (a, b) => Math.round(a + (b - a) * k), e = 1 - r.u;
      g.strokeStyle = `rgb(${c(14 + 50 * e, 214)},${c(92 + 70 * e, 236)},${c(222 + 33 * e, 255)})`;
      trace(r, t, R, now);
    }
    g.setLineDash([]);
    if (state === "scanning" && !gentle) {
      const y = H / 2 + Math.sin(t * 4.2) * R * .95, h = R * .2;
      g.save(); g.beginPath(); g.rect(0, y - h, W, h * 2); g.clip(); g.strokeStyle = "#fff"; ridges.forEach(r => trace(r, t, R, now)); g.restore(); g.setLineDash([]);
      g.fillStyle = "#e8f3ff"; g.fillRect(W / 2 - R * 1.02, y - 1, R * 2.04, 2);
    }
    // ridge markers, joined up while it is scanning or responding
    const pts = marks.map(m => point(ridges[m.i].u, m.a, t, R, now));
    if (state !== "listening") { g.strokeStyle = "rgba(226,234,243,.45)"; g.lineWidth = 1; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    g.lineWidth = Math.max(1.5, R * .009); g.strokeStyle = "#e2eaf3"; g.fillStyle = "#06080c";
    pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, R * .026, 0, 6.3); g.fill(); g.stroke(); });
    // the lens around it
    const ring = (r, w, c, a = 0, b = 6.2832) => { g.beginPath(); g.lineWidth = w; g.strokeStyle = c; g.arc(W / 2, H / 2, R * r, a, b); g.stroke(); };
    ring(1.1, Math.max(2, R * .016), "#c3cedb");
    g.strokeStyle = "#3f5168"; g.lineWidth = 1.5; g.beginPath();
    for (let i = 0; i < 120; i++) { const a = i / 120 * 6.2832, o = i % 10 ? 1.17 : 1.2; g.moveTo(W / 2 + Math.cos(a) * R * 1.14, H / 2 + Math.sin(a) * R * 1.14); g.lineTo(W / 2 + Math.cos(a) * R * o, H / 2 + Math.sin(a) * R * o); }
    g.stroke();
    const spin = t * (state === "scanning" ? 2.4 : .25);
    ring(1.155, R * .03, "#1f7dff", spin, spin + .9 + (gentle ? 0 : level)); ring(1.155, R * .03, "#1f7dff", spin + 3.14, spin + 3.6 + (gentle ? 0 : level * .5));
  };
  let seen = true, run = 0, last = 0, idle = 0;
  const loop = now => {
    run = 0; if (paused || !seen) return;
    const dt = Math.min(50, now - last); last = now;
    level *= Math.exp(-dt / 350); lean.x += (lean.tx - lean.x) * .06; lean.y += (lean.ty - lean.y) * .06;
    pulses = pulses.filter(p => now - p.t < 1300).slice(-6);
    if (state === "listening" && now - idle > 2600) { idle = now; pulses.push({ dir: -1, t: now }); }
    draw(now); run = requestAnimationFrame(loop);
  };
  const start = () => { if (!run && !paused && seen) run = requestAnimationFrame(loop); };
  const hold = v => { paused = v; still.textContent = v ? "Play motion" : "Pause motion"; if (v) { pulses = []; level = 0; draw(0); } else start(); };
  still.addEventListener("click", () => hold(!paused));
  const full = $("a-full"); full.hidden = !gentle;
  full.addEventListener("click", () => { gentle = false; full.hidden = true; hold(false); still.focus(); });
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(paused ? 0 : performance.now()); }).observe(cv);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; start(); }).observe(cv);
  start();
  say({ say: deck.dataset.hello, links: [] }, turn);
}
