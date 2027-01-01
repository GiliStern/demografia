import fs from "node:fs"; import path from "node:path";
const [outDir, prefix, colors, ...imgs] = process.argv.slice(2); const API = "http://127.0.0.1:8188";
const g = {}; imgs.forEach((n, i) => { g["L" + i] = { class_type: "LoadImage", inputs: { image: n } }; });
let last = ["L0", 0]; for (let i = 1; i < imgs.length; i++) { g["B" + i] = { class_type: "ImageBatch", inputs: { image1: last, image2: ["L" + i, 0] } }; last = ["B" + i, 0]; }
Object.assign(g, {
  M: { class_type: "LoadBackgroundRemovalModel", inputs: { bg_removal_name: "birefnet.safetensors" } },
  R: { class_type: "RemoveBackground", inputs: { bg_removal_model: ["M", 0], image: last } },
  K: { class_type: "SK_BackgroundRemove", inputs: { image: last, mode: "mask_and_key", remove_shadow: true, tolerance: 0.05, mask_threshold: 0.5, enabled: true, foreground_mask: ["R", 0] } },
  P: { class_type: "SK_PixelPerfect", inputs: { image: ["K", 0], mode: process.env.MODE || "auto_detect", width: 64, height: 64, scale: +(process.env.SCALE || 6), method: "dominant", pre_colors: 64 } },
  C: { class_type: "SK_Palette", inputs: { image: ["P", 0], source: "auto", colors: +colors, preset: "PICO-8", dither: "none", dither_strength: 0.5, shared_palette: true } },
  S: { class_type: "SaveImage", inputs: { filename_prefix: "demografia/" + prefix, images: ["C", 0] } },
  I: { class_type: "PreviewAny", inputs: { source: ["P", 2] } },
});
const j = await (await fetch(API + "/prompt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: g }) })).json();
if (!j.prompt_id) { console.error(JSON.stringify(j).slice(0, 2000)); process.exit(1); }
for (;;) { await new Promise((s) => setTimeout(s, 1500)); const h = (await (await fetch(API + "/history/" + j.prompt_id)).json())[j.prompt_id]; if (!h) continue;
  if (h.status?.status_str === "error") { console.error(JSON.stringify(h.status).slice(0, 2000)); process.exit(1); }
  const out = h.outputs?.S?.images; if (!out) continue; console.log("info", JSON.stringify(h.outputs?.I).slice(0, 400));
  for (const [i, img] of out.entries()) { const b = Buffer.from(await (await fetch(`${API}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder)}&type=${img.type}`)).arrayBuffer()); fs.writeFileSync(path.join(outDir, `${prefix}-${i + 1}.png`), b); console.log("saved", `${prefix}-${i + 1}.png`); } break; }
