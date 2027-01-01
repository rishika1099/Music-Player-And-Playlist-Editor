import * as api from "./engine.js";
api.main([]);
const $ = (id) => document.getElementById(id);
const clean = (value) =>
  String(value)
    .replace(/[\x00-\x1f]/g, " ")
    .trim();
const html = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
let timer;
function notify(message) {
  $("notice").textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($("notice").textContent = ""), 3400);
}
function exportFile(name, rows) {
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function persist(key, init) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      api.restore(saved);
      return;
    }
  } catch {}
  init();
}
function save(key) {
  try {
    localStorage.setItem(key, api.state());
  } catch {
    notify("Local storage unavailable. Changes last for this tab only.");
  }
}

const audio = $("audio"),
  files = new Map(),
  palette = ["#c3a7fc", "#87dace", "#f8b898", "#99bdf5"];
let sequence = 0,
  active = "";
// Original nonmusical filtered noise. Generate locally with a PCM WAV header.
function noise(index) {
  const rate = 22050,
    n = rate * 30,
    buffer = new ArrayBuffer(44 + n * 2),
    v = new DataView(buffer);
  function label(at, s) {
    for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i));
  }
  const word = (i, x) => v.setUint16(i, x, true),
    long = (i, x) => v.setUint32(i, x, true);
  label(0, "RIFF");
  long(4, 36 + 2 * n);
  label(8, "WAVEfmt ");
  long(16, 16);
  word(20, 1);
  word(22, 1);
  long(24, rate);
  long(28, rate * 2);
  word(32, 2);
  word(34, 16);
  label(36, "data");
  long(40, n * 2);
  // Independent envelopes, filter bands and random transients give each texture a distinct profile.
  let low = 0,
    deep = 0,
    mid = 0,
    crackle = 0,
    flutter = 0,
    rumble = 0;
  for (let k = 0; k < n; k++) {
    const t = k / rate,
      white = Math.random() * 2 - 1;
    low += 0.052 * (white - low);
    mid += 0.41 * (white - mid);
    deep += 0.009 * (low - deep);
    flutter += 0.00016 * (white - flutter);
    crackle = Math.random() < 0.0008 ? Math.random() * 0.5 : crackle * 0.982;
    rumble = Math.random() < 0.00005 ? 0.9 : rumble * 0.99996;
    let sample;
    switch (index) {
      case 0:
        sample = (low + 0.17 * mid) * (0.58 + 0.32 * Math.sin(t * 0.91));
        break;
      case 1:
        sample = mid * 0.25 + crackle * white * 0.3;
        break;
      case 2:
        sample = deep * (1.8 + Math.sin(t * 1.8) * 0.7);
        break;
      case 3:
        sample = white * 0.115;
        break;
      case 4:
        sample = deep * 2.15;
        break;
      case 5:
        sample = 0.55 * low + white * 0.04 + deep * 0.6;
        break;
      case 6:
        sample = low * 0.36 + crackle * white * 1.4;
        break;
      case 7:
        sample = (white - mid) * 0.14;
        break;
      case 8:
        sample = low * 0.5 + deep * (0.2 + rumble * 3);
        break;
      case 9:
        sample = (mid - low) * (0.18 + 0.12 * Math.sin(t * 6));
        break;
      case 10:
        sample = low * (0.5 + Math.max(-0.4, Math.min(0.4, flutter * 55)));
        break;
      default:
        sample = deep * 1.5 + low * (0.3 + 0.22 * Math.sin(t * 31));
        break;
    }
    const fade = Math.min(1, k / 2000, (n - k) / 2000);
    v.setInt16(44 + 2 * k, Math.tanh(sample) * 14500 * fade, true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}
function track(name, url, source) {
  const id = String(sequence++);
  files.set(id, { name, url, source });
  return id;
}
const samples = [
  "Shore wash",
  "Soft rain",
  "Low wind",
  "White noise",
  "Brown noise",
  "Pink haze",
  "Fire crackle",
  "High air",
  "Distant thunder",
  "Sprinkler",
  "Rustling leaves",
  "Cabin hum",
].map((name, i) => track(name, noise(i), "Ambient sample"));
api.add(samples.join(","));
const time = (seconds) =>
  Number.isFinite(seconds)
    ? Math.floor(seconds / 60) +
      ":" +
      String(Math.floor(seconds % 60)).padStart(2, "0")
    : "0:00";
function status() {
  const [list, selected, ...flags] = api.state().split("\n");
  return { ids: list ? list.split(",") : [], selected, flags };
}
function render() {
  const { ids, selected, flags } = status();
  $("count").textContent = ids.length;
  ["undo", "redo", "back", "forward"].forEach(
    (key, i) => ($(key).disabled = flags[i] !== "true"),
  );
  ["play", "next", "previous", "seek", "export"].forEach(
    (k) => ($(k).disabled = !ids.length),
  );
  $("shuffle").disabled = ids.length < 2;
  $("tracks").innerHTML =
    ids
      .map((id, i) => {
        const t = files.get(id);
        return `<div class="track"><button class="name ${selected === id ? "active" : ""}" data-action="select" data-id="${id}"><b class="tile" style="background:${palette[id % 4]}">${i + 1}</b><span>${html(t.name)}<small>${t.source}</small></span></button>
 ${["up", "down", "remove"].map((op, j) => `<button data-action="${op}" data-id="${id}" aria-label="${op} ${html(t.name)}" ${(j === 0 && !i) || (j === 1 && i === ids.length - 1) ? "disabled" : ""}>${["↑", "↓", "×"][j]}</button>`).join("")}</div>`;
      })
      .join("") || "<p>Add audio or undo the last edit.</p>";
  if (active !== selected) {
    audio.pause();
    active = selected;
    $("title").textContent = files.get(selected)?.name || "No tracks";
    $("type").textContent = files.get(selected)?.source || "Empty playlist";
    $("cover").style.filter = "hue-rotate(" + Number(selected) * 77 + "deg)";
    $("art").textContent = selected
      ? "SIDE / " + String(+selected + 1).padStart(2, "0")
      : "";
    if (selected) audio.src = files.get(selected).url;
    else audio.removeAttribute("src");
    audio.load();
    $("seek").value = 0;
    $("time").textContent = $("duration").textContent = "0:00";
  }
}
function play() {
  audio.play().catch((e) => {
    if (e.name !== "AbortError")
      notify("Could not play this file. Try MP3 or WAV.");
  });
}
function choose(id) {
  api.select(id);
  render();
  audio.currentTime = 0;
  play();
}
$("play").onclick = () => (audio.paused ? play() : audio.pause());
function playing() {
  $("play").textContent = audio.paused ? "▶" : "Ⅱ";
  $("play").setAttribute("aria-label", audio.paused ? "Play" : "Pause");
  $("cover").classList.toggle("playing", !audio.paused);
}
audio.onplay = audio.onpause = playing;
audio.onloadedmetadata = () =>
  ($("duration").textContent = time(audio.duration));
audio.ontimeupdate = () => {
  $("time").textContent = time(audio.currentTime);
  $("seek").value = audio.duration
    ? (1000 * audio.currentTime) / audio.duration
    : 0;
};
audio.onended = () => choose("next");
$("seek").oninput = (e) => {
  if (Number.isFinite(audio.duration))
    audio.currentTime = (audio.duration * e.target.value) / 1000;
};
audio.volume = 0.65;
$("volume").oninput = (e) => (audio.volume = e.target.value / 100);
$("repeat").onclick = (e) => {
  audio.loop = !audio.loop;
  e.target.textContent = audio.loop ? "Repeat on" : "Repeat off";
  e.target.setAttribute("aria-pressed", audio.loop);
};
for (const op of ["previous", "next", "back", "forward"])
  $(op).onclick = () => choose(op);
for (const op of ["undo", "redo", "shuffle"])
  $(op).onclick = () => {
    api.edit(op, "");
    render();
  };
$("tracks").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { action, id } = b.dataset;
  if (action === "select") choose(id);
  else {
    api.edit(action, id);
    render();
  }
};
function add(incoming) {
  const ids = Array.from(incoming)
    .filter(
      (f) =>
        f.type.startsWith("audio/") ||
        /\.(mp3|wav|m4a|ogg|flac)$/i.test(f.name),
    )
    .map((f) => track(f.name, URL.createObjectURL(f), "Local audio"));
  if (!ids.length) return notify("Choose audio files");
  api.add(ids.join(","));
  render();
  $("tracks").scrollTop = $("tracks").scrollHeight;
  notify(ids.length + " added");
}
$("upload").onchange = (e) => {
  add(e.target.files);
  e.target.value = "";
};
$("add").onclick = () => $("upload").click();
window.ondragover = (e) => e.preventDefault();
window.ondrop = (e) => {
  e.preventDefault();
  add(e.dataTransfer.files);
};
$("export").onclick = () =>
  exportFile("playlist", [
    ["Position", "Track"],
    ...status().ids.map((id, i) => [i + 1, files.get(id).name]),
  ]);
render();

$("more").onclick = () => $("upload").click();
$("folder").onclick = () => $("directory").click();
$("directory").onchange = (e) => {
  add(e.target.files);
  e.target.value = "";
};
$("samples").onclick = () => {
  const missing = samples.filter((id) => !status().ids.includes(id));
  if (missing.length) {
    api.add(missing.join(","));
    render();
  }
  notify(
    missing.length
      ? missing.length + " sounds restored"
      : "All 12 sounds are already in the playlist",
  );
};
