"use strict";

const actions = {
  danser: {
    key: "a", label: "Danser", stamp: "A", icon: "♪", symbol: "♪ ♫",
    line: "Un coup de patte, deux bonds et une pirouette. Bravo, Dindin !",
    frames: [
      [0, "pas", "pas-gauche"], [365, "clin"], [550, "pas", "pas-droit", true],
      [930, "saut", "hop"], [1430, "clin"], [1740, "pas", "pas-gauche"],
      [2120, "saut", "hop", true], [2630, "salut-deux", "finale"],
      [3160, "rire"], [3760, "face"]
    ], duration: 4000
  },
  manger: {
    key: "b", label: "Manger", stamp: "B", icon: "✿",
    line: "Pic, pic, pic ! Quelques grains volent au-dessus de l’écuelle verte.",
    frames: [
      [0, "profil"], [300, "picore", "picore", false, 1], [655, "profil"],
      [910, "picore", "picore", false, 2], [1255, "profil"],
      [1510, "picore", "picore", false, 3], [1850, "profil"], [2180, "clin"],
      [2730, "face"]
    ], duration: 2980
  },
  jouer: {
    key: "x", label: "Jouer", stamp: "X", icon: "✦",
    line: "Dindin brandit sa poignée de paille…",
    frames: [
      [0, "profil"], [250, "prepare", "élan"], [810, "lance", "lance"],
      [1190, "rire", "rit"], [1490, "rire", "surpris", false, 0, "Oh ! Gripolain sursaute. Dindin éclate de rire !"],
      [2030, "rire", "rit"], [2620, "salut-deux"], [3180, "face"]
    ], duration: 3550
  },
  dodo: {
    key: "y", label: "Dodo", stamp: "Y", icon: "☾", symbol: "z z z",
    line: "Dindin se blottit dans son nid avec Dindoudou serré contre lui.",
    frames: [
      [0, "nid-eveille", "installe"], [1160, "nid-endormi", "endormi"]
    ], duration: 6550, after: "Dindin ouvre les yeux. Dindoudou peut encore dormir."
  },
  coucou: {
    key: "l", label: "Coucou", stamp: "L", icon: "♥",
    line: "« Coucou ! » Dindin vous salue de face avec ses petites ailes.",
    frames: [
      [0, "salut-deux"], [330, "salut", "salue"], [740, "salut-deux"],
      [945, "salut", "salue", true], [1355, "clin"], [1580, "salut", "salue"],
      [1970, "salut-deux"], [2490, "face"]
    ], duration: 2880
  },
  boire: {
    key: "r", label: "Boire", stamp: "R", icon: "≈",
    line: "Dindin plonge son bec dans le seau. Glouglou, glouglou !",
    frames: [
      [0, "profil"], [365, "boit", "gorgée"], [850, "profil"],
      [1100, "boit", "gorgée"], [1550, "profil"], [1780, "boit", "gorgée"],
      [2170, "clin"], [2690, "face"]
    ], duration: 2940
  },
  bidou: {
    key: " ", label: "Petit Coin Bidou", stamp: "♥", icon: "♥", symbol: "✦",
    line: "Hop, derrière le poulailler… Dindin revient dans un instant !",
    frames: [
      [0, "profil", "aller"], [1090, "face", "dans-cabane"],
      [2260, "profil", "retour", true], [3350, "clin"]
    ], duration: 3870, after: "Dindin est de retour dans la cour !"
  }
};

const storageKey = "coco-feutre-dindin-v1";
const soundKey = "coco-feutre-dindin-sound";
const screen = document.getElementById("screen");
const speech = document.getElementById("speech");
const dindin = document.getElementById("dindin");
const flight = document.getElementById("flight");
const speechIcon = document.getElementById("speech-icon");
const symbol = document.getElementById("symbol");
const count = document.getElementById("count");
const stampList = document.getElementById("stamps");
const sound = document.getElementById("sound");
const soundStatus = document.getElementById("sound-status");
const buttons = Object.fromEntries(Array.from(document.querySelectorAll("button[data-action]"), button => [button.dataset.action, button]));
const keys = new Map(Object.entries(actions).map(([id, action]) => [action.key, id]));

let sceneTimers = [];
let currentButton;
let soundOn = readSoundPreference();
let activeSound;
let poseRequest = 0;

const poses = new Map();
const poseNames = new Set(["face", ...Object.values(actions).flatMap(action => action.frames.map(frame => frame[1]))]);
for (const pose of poseNames) {
  const image = new Image();
  image.src = "images/" + pose + ".webp";
  poses.set(pose, image);
}

const sounds = new Map();
for (const id of [...Object.keys(actions), "confirmation"]) {
  const clip = new Audio();
  clip.preload = "auto";
  clip.volume = id === "dodo" ? 0.45 : 0.65;
  clip.src = "sounds/" + id + ".mp3";
  document.body.append(clip);
  sounds.set(id, clip);
}

const straw = Array.from({ length: 26 }, (_, index) => {
  const piece = document.createElement("i");
  const variation = (index * 37) % 29;
  piece.style.setProperty("--len", (1.7 + variation / 12) + "%");
  piece.style.setProperty("--delay", (index % 7) * 21 + "ms");
  piece.style.setProperty("--color", index % 3 ? "#ffe13c" : "#ffb42d");
  piece.style.setProperty("--arc", (29 + variation * 0.72) + "%");
  piece.style.setProperty("--hit", (70 + index % 8) + "%");
  piece.style.setProperty("--muzzle", (49 + index % 9) + "%");
  piece.style.setProperty("--land", (62 + variation * 1.1) + "%");
  piece.style.setProperty("--rotation", variation * 17 + "deg");
  return piece;
});
flight.append(...straw);

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return new Set(Array.isArray(saved) ? saved.filter(id => Object.hasOwn(actions, id)) : []);
  } catch {
    return new Set();
  }
}

const found = readProgress();
const stamps = {};
for (const [id, action] of Object.entries(actions)) {
  const stamp = document.createElement("li");
  stamp.textContent = action.stamp;
  stampList.append(stamp);
  stamps[id] = stamp;
}

function showProgress() {
  count.textContent = found.size + " / " + Object.keys(actions).length;
  for (const [id, stamp] of Object.entries(stamps)) {
    const unlocked = found.has(id);
    stamp.classList.toggle("found", unlocked);
    stamp.setAttribute("aria-label", actions[id].label + (unlocked ? " · découverte" : " · à découvrir"));
    stamp.title = stamp.getAttribute("aria-label");
  }
}

function remember(id) {
  if (found.has(id)) return;
  found.add(id);
  showProgress();
  try {
    localStorage.setItem(storageKey, JSON.stringify([...found]));
  } catch {
    // The console still works when local storage is blocked.
  }
}

function readSoundPreference() {
  try {
    return localStorage.getItem(soundKey) !== "off";
  } catch {
    return true;
  }
}

function stopSound() {
  if (!activeSound) return;
  activeSound.pause();
  activeSound.currentTime = 0;
  activeSound = undefined;
}

function playSound(id) {
  stopSound();
  if (!soundOn) return;
  activeSound = sounds.get(id);
  activeSound.play().catch(() => {
    // Keep the animation available if audio playback is blocked.
  });
}

function showSound() {
  sound.setAttribute("aria-pressed", String(soundOn));
  soundStatus.textContent = soundOn ? "ON" : "OFF";
}

sound.addEventListener("click", () => {
  soundOn = !soundOn;
  showSound();
  if (soundOn) playSound("confirmation");
  else stopSound();
  try {
    localStorage.setItem(soundKey, soundOn ? "on" : "off");
  } catch {
    // The control still works for this visit when storage is blocked.
  }
});

function showPose(pose, flip = false) {
  const image = poses.get(pose);
  const request = ++poseRequest;
  function display() {
    if (request !== poseRequest || !image.naturalWidth) return;
    dindin.src = image.src;
    dindin.style.transform = flip ? "scaleX(-1)" : "";
  }
  if (image.complete) display();
  else image.addEventListener("load", display, { once: true });
}

function showFrame([, pose, phase = "", flip = false, servings = 0, line]) {
  showPose(pose, flip);
  screen.dataset.phase = phase;
  if (servings) screen.dataset.servings = servings;
  if (phase === "lance") screen.dataset.throw = "true";
  if (line) speech.textContent = line;
}

function clearScene() {
  sceneTimers.forEach(clearTimeout);
  sceneTimers = [];
  delete screen.dataset.phase;
  delete screen.dataset.throw;
  delete screen.dataset.servings;
  currentButton?.classList.remove("active");
  currentButton = undefined;
}

function activate(id) {
  const action = actions[id];
  clearScene();
  currentButton = buttons[id];
  currentButton.classList.add("active");

  delete screen.dataset.action;
  void screen.offsetWidth;
  symbol.textContent = action.symbol ?? "";
  screen.dataset.action = id;
  speech.textContent = action.line;
  speechIcon.textContent = action.icon;
  remember(id);
  playSound(id);

  const [first, ...later] = action.frames;
  showFrame(first);
  for (const frame of later) {
    sceneTimers.push(setTimeout(() => showFrame(frame), frame[0]));
  }
  sceneTimers.push(setTimeout(() => {
    clearScene();
    showPose("face");
    screen.dataset.action = "idle";
    if (action.after) speech.textContent = action.after;
  }, action.duration));
}

for (const [id, button] of Object.entries(buttons)) {
  button.addEventListener("click", () => activate(id));
}

document.addEventListener("keydown", event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === " " && event.target.closest("button, a")) return;
  const id = keys.get(event.key.toLowerCase());
  if (!id) return;
  event.preventDefault();
  activate(id);
});

showProgress();
showSound();
