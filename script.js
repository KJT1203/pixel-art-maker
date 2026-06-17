/* ============================================================
   Pixel Pad — a tiny pixel art maker
   Plain JavaScript, no build step, no dependencies.
   ============================================================ */

// ---- App state -------------------------------------------------
const state = {
  cols: 16,           // grid is always square, so rows === cols
  tool: "pencil",     // pencil | eraser | fill | picker
  color: "#5b8cff",
  pixels: [],         // flat array of color strings, or null for empty
  showGrid: true,
};

const undoStack = [];
const redoStack = [];
const MAX_HISTORY = 60;

// Default palette — a friendly, balanced set of colors.
const PALETTE = [
  "#000000", "#ffffff", "#9aa3bd", "#5b8cff", "#7c5bff",
  "#ff6b6b", "#ff9f43", "#ffd93d", "#6bd36b", "#2ec4b6",
  "#ff6b9d", "#c44569", "#a0522d", "#3d3d3d", "#f5f5dc",
];

const recentColors = [];

// ---- Element references ----------------------------------------
const canvasEl = document.getElementById("canvas");
const paletteEl = document.getElementById("palette");
const recentEl = document.getElementById("recent");
const colorPicker = document.getElementById("colorPicker");
const colorHex = document.getElementById("colorHex");
const gridToggle = document.getElementById("gridToggle");

// ---- Helpers ---------------------------------------------------
const total = () => state.cols * state.cols;
const idx = (x, y) => y * state.cols + x;

function snapshot() {
  // A copy of the current pixel array, used for undo/redo.
  return state.pixels.slice();
}

function pushHistory() {
  undoStack.push(snapshot());
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack.length = 0; // any new edit invalidates the redo branch
}

// ---- Building the canvas ---------------------------------------
function buildCanvas(keepPixels = false) {
  const old = keepPixels ? state.pixels : null;

  state.pixels = new Array(total()).fill(null);
  if (old) {
    // Preserve overlapping pixels when resizing.
    for (let i = 0; i < Math.min(old.length, state.pixels.length); i++) {
      state.pixels[i] = old[i];
    }
  }

  canvasEl.style.setProperty("--cols", state.cols);
  canvasEl.innerHTML = "";

  const frag = document.createDocumentFragment();
  for (let i = 0; i < total(); i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.i = i;
    frag.appendChild(cell);
  }
  canvasEl.appendChild(frag);
  renderPixels();
}

function renderPixels() {
  const cells = canvasEl.children;
  for (let i = 0; i < cells.length; i++) {
    cells[i].style.background = state.pixels[i] || "transparent";
  }
}

// ---- Painting --------------------------------------------------
function paintCell(i) {
  if (i < 0 || i >= total()) return;

  if (state.tool === "picker") {
    const picked = state.pixels[i];
    if (picked) setColor(picked);
    return;
  }

  const newColor = state.tool === "eraser" ? null : state.color;
  if (state.pixels[i] === newColor) return; // nothing changes, skip

  state.pixels[i] = newColor;
  canvasEl.children[i].style.background = newColor || "transparent";
}

// Flood fill: replace a connected region of one color with another.
function floodFill(startIndex) {
  const target = state.pixels[startIndex];
  const replacement = state.color;
  if (target === replacement) return;

  const stack = [startIndex];
  while (stack.length) {
    const i = stack.pop();
    if (state.pixels[i] !== target) continue;

    state.pixels[i] = replacement;
    const x = i % state.cols;
    const y = Math.floor(i / state.cols);

    if (x > 0) stack.push(idx(x - 1, y));
    if (x < state.cols - 1) stack.push(idx(x + 1, y));
    if (y > 0) stack.push(idx(x, y - 1));
    if (y < state.cols - 1) stack.push(idx(x, y + 1));
  }
  renderPixels();
}

// ---- Pointer interaction (click + drag to draw) ----------------
let isDrawing = false;

function cellIndexFromEvent(e) {
  const target = document.elementFromPoint(e.clientX, e.clientY);
  if (target && target.classList.contains("cell")) {
    return Number(target.dataset.i);
  }
  return -1;
}

canvasEl.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const i = cellIndexFromEvent(e);
  if (i < 0) return;

  // The eyedropper doesn't change the drawing, so it needs no history entry.
  if (state.tool !== "picker") pushHistory();

  if (state.tool === "fill") {
    floodFill(i);
    return;
  }

  isDrawing = true;
  canvasEl.setPointerCapture(e.pointerId);
  paintCell(i);
});

canvasEl.addEventListener("pointermove", (e) => {
  if (!isDrawing) return;
  const i = cellIndexFromEvent(e);
  if (i >= 0) paintCell(i);
});

function stopDrawing() {
  isDrawing = false;
}
canvasEl.addEventListener("pointerup", stopDrawing);
canvasEl.addEventListener("pointercancel", stopDrawing);

// ---- Color handling --------------------------------------------
function setColor(hex) {
  state.color = hex;
  colorPicker.value = hex;
  colorHex.textContent = hex.toUpperCase();
  markActiveSwatch();
}

function pushRecent(hex) {
  hex = hex.toLowerCase();
  const existing = recentColors.indexOf(hex);
  if (existing !== -1) recentColors.splice(existing, 1);
  recentColors.unshift(hex);
  if (recentColors.length > 5) recentColors.pop();
  renderRecent();
}

function buildPalette() {
  paletteEl.innerHTML = "";
  PALETTE.forEach((hex) => {
    const sw = document.createElement("button");
    sw.className = "swatch";
    sw.style.background = hex;
    sw.title = hex;
    sw.addEventListener("click", () => {
      setColor(hex);
      pushRecent(hex);
    });
    paletteEl.appendChild(sw);
  });
}

function renderRecent() {
  recentEl.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const hex = recentColors[i];
    const sw = document.createElement("button");
    sw.className = "swatch";
    if (hex) {
      sw.style.background = hex;
      sw.title = hex;
      sw.addEventListener("click", () => setColor(hex));
    }
    recentEl.appendChild(sw);
  }
}

function markActiveSwatch() {
  document.querySelectorAll("#palette .swatch").forEach((sw) => {
    sw.classList.toggle(
      "is-active",
      sw.style.background && rgbToHex(sw.style.background) === state.color.toLowerCase()
    );
  });
}

// The browser reports backgrounds as "rgb(r, g, b)"; convert for comparison.
function rgbToHex(rgb) {
  const m = rgb.match(/\d+/g);
  if (!m) return rgb;
  return (
    "#" +
    m
      .slice(0, 3)
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")
  );
}

// ---- Undo / redo -----------------------------------------------
function undo() {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  state.pixels = undoStack.pop();
  renderPixels();
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  state.pixels = redoStack.pop();
  renderPixels();
}

// ---- Export to PNG ---------------------------------------------
function downloadPNG() {
  const scale = 24; // each pixel becomes a 24×24 block in the file
  const size = state.cols * scale;
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext("2d");

  for (let i = 0; i < total(); i++) {
    const color = state.pixels[i];
    if (!color) continue; // leave erased pixels transparent
    ctx.fillStyle = color;
    const x = (i % state.cols) * scale;
    const y = Math.floor(i / state.cols) * scale;
    ctx.fillRect(x, y, scale, scale);
  }

  const link = document.getElementById("downloadLink");
  link.href = cvs.toDataURL("image/png");
  link.download = `pixel-pad-${state.cols}x${state.cols}.png`;
  link.click();
}

// ---- Save / load (localStorage) --------------------------------
const STORAGE_KEY = "pixel-pad-save";

function saveDrawing() {
  const data = { cols: state.cols, pixels: state.pixels };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  flash("Saved to this browser");
}

function loadDrawing() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    flash("Nothing saved yet");
    return;
  }
  try {
    const data = JSON.parse(raw);
    pushHistory();
    state.cols = data.cols;
    state.pixels = data.pixels;
    setActiveSize(state.cols);
    buildCanvas(true);
    flash("Loaded your saved drawing");
  } catch {
    flash("Could not read saved data");
  }
}

// Tiny toast for feedback.
let flashTimer = null;
function flash(message) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.style.cssText =
      "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);" +
      "background:#232838;border:1px solid #2c3247;color:#e7e9f0;" +
      "padding:10px 18px;border-radius:10px;font-size:13px;z-index:50;" +
      "box-shadow:0 10px 30px rgba(0,0,0,.4);transition:opacity .25s ease;";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = "1";
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (el.style.opacity = "0"), 1600);
}

// ---- Toolbar / control wiring ----------------------------------
function setActiveTool(tool) {
  state.tool = tool;
  document.querySelectorAll(".tool").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.tool === tool);
  });
}

function setActiveSize(size) {
  document.querySelectorAll(".size").forEach((b) => {
    b.classList.toggle("is-active", Number(b.dataset.size) === size);
  });
}

document.querySelectorAll(".tool").forEach((btn) => {
  btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
});

document.querySelectorAll(".size").forEach((btn) => {
  btn.addEventListener("click", () => {
    const size = Number(btn.dataset.size);
    if (size === state.cols) return;
    pushHistory();
    state.cols = size;
    setActiveSize(size);
    buildCanvas(true);
  });
});

colorPicker.addEventListener("input", (e) => {
  setColor(e.target.value);
});
colorPicker.addEventListener("change", (e) => pushRecent(e.target.value));

gridToggle.addEventListener("change", (e) => {
  state.showGrid = e.target.checked;
  canvasEl.classList.toggle("show-grid", state.showGrid);
});

document.getElementById("undo").addEventListener("click", undo);
document.getElementById("redo").addEventListener("click", redo);
document.getElementById("download").addEventListener("click", downloadPNG);
document.getElementById("save").addEventListener("click", saveDrawing);
document.getElementById("load").addEventListener("click", loadDrawing);

document.getElementById("clear").addEventListener("click", () => {
  pushHistory();
  state.pixels = new Array(total()).fill(null);
  renderPixels();
});

// ---- Keyboard shortcuts ----------------------------------------
document.addEventListener("keydown", (e) => {
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === "z") {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
    return;
  }
  if (ctrl && e.key.toLowerCase() === "y") {
    e.preventDefault();
    redo();
    return;
  }

  // Ignore tool shortcuts while typing in an input.
  if (e.target.tagName === "INPUT") return;

  const shortcuts = { b: "pencil", e: "eraser", g: "fill", i: "picker" };
  const tool = shortcuts[e.key.toLowerCase()];
  if (tool) setActiveTool(tool);
});

// ---- Boot ------------------------------------------------------
buildPalette();
renderRecent();
setColor(state.color);
buildCanvas();
