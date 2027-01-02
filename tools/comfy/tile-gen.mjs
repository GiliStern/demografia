// usage: node tile-gen.mjs <outDir> <prefix> <count> <prompt>   (seamless pixel-art ground tile, Z-Image Turbo + SpriteKiln seamless nodes)
import fs from "node:fs"; import path from "node:path";
const [outDir, prefix, countS, prompt] = process.argv.slice(2); const API = "http://127.0.0.1:8188";
const ART = +(process.env.ART || 256), PX = +(process.env.PX || 1024), COLORS = +(process.env.COLORS || 24);
const graph = (seed) => ({
  "3": { class_type: "UNETLoader", inputs: { unet_name: "z_image_turbo_nvfp4.safetensors", weight_dtype: "default" } },
  "4": { class_type: "LoraLoaderModelOnly", inputs: { model: ["3", 0], lora_name: "pixel_art_style_z_image_turbo.safetensors", strength_model: +(process.env.LORA_STRENGTH || 0.9) } },
  "5": { class_type: "ModelSamplingAuraFlow", inputs: { model: ["4", 0], shift: 3.0 } },
  "6": { class_type: "CLIPLoader", inputs: { clip_name: "qwen_3_4b_fp4_mixed.safetensors", type: "lumina2", device: "default" } },
  "7": { class_type: "VAELoader", inputs: { vae_name: "ae.safetensors" } },
  "8": { class_type: "SK_SeamlessTiling", inputs: { model: ["5", 0], axes: "both", align: 2 } },
  "9": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["6", 0] } },
  "10": { class_type: "ConditioningZeroOut", inputs: { conditioning: ["9", 0] } },
  "11": { class_type: "EmptySD3LatentImage", inputs: { width: PX, height: PX, batch_size: 1 } },
  "12": { class_type: "KSampler", inputs: { model: ["8", 0], seed, steps: 8, cfg: 1.0, sampler_name: "res_multistep", scheduler: "simple", positive: ["9", 0], negative: ["10", 0], latent_image: ["11", 0], denoise: 1.0 } },
  "13": { class_type: "SK_SeamlessVAEDecode", inputs: { samples: ["12", 0], vae: ["7", 0], axes: "both", pad_latent: 8 } },
  "14": { class_type: "SK_PixelPerfect", inputs: { image: ["13", 0], mode: "fixed_size", width: ART, height: ART, scale: 4, method: "dominant", pre_colors: 64 } },
  "15": { class_type: "SK_Palette", inputs: { image: ["14", 0], source: "auto", colors: COLORS, preset: "PICO-8", dither: "none", dither_strength: 0.5, shared_palette: true } },
  "16": { class_type: "SaveImage", inputs: { filename_prefix: "demografia/tiles/" + prefix, images: ["15", 0] } },
});
fs.mkdirSync(outDir, { recursive: true });
for (let i = 1; i <= +countS; i++) {
  const seed = Math.floor(Math.random() * 1e15);
  const j = await (await fetch(API + "/prompt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: graph(seed) }) })).json();
  if (!j.prompt_id) { console.error(JSON.stringify(j).slice(0, 2000)); process.exit(1); }
  for (;;) { await new Promise((s) => setTimeout(s, 1500)); const h = (await (await fetch(API + "/history/" + j.prompt_id)).json())[j.prompt_id]; if (!h) continue;
    if (h.status?.status_str === "error") { console.error(JSON.stringify(h.status).slice(0, 2000)); process.exit(1); }
    const img = h.outputs?.["16"]?.images?.[0]; if (!img) continue;
    fs.writeFileSync(path.join(outDir, `${prefix}-${i}.png`), Buffer.from(await (await fetch(`${API}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder)}&type=${img.type}`)).arrayBuffer())); console.log("saved", `${prefix}-${i}.png`, "seed", seed); break; }
}
