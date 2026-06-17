# 🎨 Pixel Pad

A tiny, fast **pixel art maker** that runs entirely in your browser — no build step, no dependencies, nothing uploaded anywhere. Draw, fill, erase, and export your art as a PNG.

![Made with HTML, CSS, and vanilla JavaScript](https://img.shields.io/badge/built%20with-HTML%20%2B%20CSS%20%2B%20JS-5b8cff)

## ✨ Features

- **Four tools** — Pencil, Eraser, Fill bucket, and Eyedropper
- **Click or drag** to paint across the grid
- **Resizable canvas** — 8×8, 16×16, 24×24, or 32×32
- **Custom colors** with a built-in palette and a "recent colors" history
- **Undo / redo** (up to 60 steps)
- **Save & load** your drawing in the browser (localStorage)
- **Export to PNG** with a transparent background
- **Keyboard shortcuts** for fast switching
- Responsive layout that works on phones and tablets

## ⌨️ Shortcuts

| Key | Action |
| --- | --- |
| `B` | Pencil |
| `E` | Eraser |
| `G` | Fill bucket |
| `I` | Eyedropper (pick a color from the canvas) |
| `Ctrl` + `Z` | Undo |
| `Ctrl` + `Y` / `Ctrl` + `Shift` + `Z` | Redo |

## 🚀 Run it

It's just static files, so there's no installation. Pick either:

```bash
# Option 1 — open it directly
# double-click index.html

# Option 2 — serve it locally (any static server works)
npx serve .
# or
python -m http.server
```

Then open the page in your browser and start drawing.

## 🧱 How it's built

| File | What it does |
| --- | --- |
| `index.html` | Page structure and controls |
| `style.css` | Dark theme, layout, and the checkerboard "transparency" backdrop |
| `script.js` | All the logic — drawing, flood fill, undo/redo, save/load, PNG export |

The canvas is a CSS grid of `<div>` cells. The drawing itself is stored as a flat array of color strings (or `null` for an erased pixel). Exporting walks that array and paints each pixel onto an off-screen `<canvas>`, then downloads it as a PNG.

## 📄 License

[MIT](LICENSE) — do whatever you like with it.
