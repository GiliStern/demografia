// usage: node klein-edit.mjs <outDir> <prefix> <count> <refImageNameInComfyInput> <prompt>
import fs from "node:fs"; import path from "node:path";
const [outDir, prefix, countS, ref, prompt] = process.argv.slice(2);
const API = "http://127.0.0.1:8188"; const W = +(process.env.W || 1024), H = +(process.env.H || 1024);
const REF2 = process.env.REF2 || "";
const LORA = process.env.KLORA || "", LS = +(process.env.KLORA_STRENGTH || 0.5), STEPS = +(process.env.STEPS || 4);
const graph = (seed) => ({
  "1": { class_type: "UNETLoader", inputs: { unet_name: "flux-2-klein-4b.safetensors", weight_dtype: "default" } },
  ...(LORA ? { "2": { class_type: "LoraLoaderModelOnly", inputs: { lora_name: LORA, strength_model: LS, model: ["1", 0] } } } : {}),
  "3": { class_type: "CLIPLoader", inputs: { clip_name: "qwen_3_4b_fp4_flux2.safetensors", type: "flux2", device: "default" } },
  "4": { class_type: "VAELoader", inputs: { vae_name: "flux2-vae.safetensors" } },
  "5": { class_type: "LoadImage", inputs: { image: ref } },
  "6": { class_type: "ImageScaleToTotalPixels", inputs: { image: ["5", 0], upscale_method: "lanczos", megapixels: 1.0, resolution_steps: 16 } },
  "7": { class_type: "VAEEncode", inputs: { pixels: ["6", 0], vae: ["4", 0] } },
  "8": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["3", 0] } },
  "9": { class_type: "ConditioningZeroOut", inputs: { conditioning: ["8", 0] } },
  "10": { class_type: "ReferenceLatent", inputs: { conditioning: ["8", 0], latent: ["7", 0] } },
  "11": { class_type: "ReferenceLatent", inputs: { conditioning: ["9", 0], latent: ["7", 0] } },
  ...(REF2 ? {
    "20": { class_type: "LoadImage", inputs: { image: REF2 } },
    "21": { class_type: "ImageScaleToTotalPixels", inputs: { image: ["20", 0], upscale_method: "nearest-exact", megapixels: 1.0, resolution_steps: 16 } },
    "22": { class_type: "VAEEncode", inputs: { pixels: ["21", 0], vae: ["4", 0] } },
    "23": { class_type: "ReferenceLatent", inputs: { conditioning: ["10", 0], latent: ["22", 0] } },
    "24": { class_type: "ReferenceLatent", inputs: { conditioning: ["11", 0], latent: ["22", 0] } },
  } : {}),
  "12": { class_type: "RandomNoise", inputs: { noise_seed: seed } },
  "13": { class_type: "CFGGuider", inputs: { cfg: 1.0, model: [LORA ? "2" : "1", 0], positive: [REF2 ? "23" : "10", 0], negative: [REF2 ? "24" : "11", 0] } },
  "14": { class_type: "KSamplerSelect", inputs: { sampler_name: "euler" } },
  "15": { class_type: "Flux2Scheduler", inputs: { steps: STEPS, width: W, height: H } },
  "16": { class_type: "EmptyFlux2LatentImage", inputs: { width: W, height: H, batch_size: 1 } },
  "17": { class_type: "SamplerCustomAdvanced", inputs: { noise: ["12", 0], guider: ["13", 0], sampler: ["14", 0], sigmas: ["15", 0], latent_image: ["16", 0] } },
  "18": { class_type: "VAEDecode", inputs: { samples: ["17", 0], vae: ["4", 0] } },
  "19": { class_type: "SaveImage", inputs: { filename_prefix: "demografia/" + prefix, images: ["18", 0] } },
});
for (let i = 1; i <= +countS; i++) {
  const seed = process.env.SEED ? +process.env.SEED + i - 1 : Math.floor(Math.random() * 1e15);
  const r = await fetch(API + "/prompt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: graph(seed) }) });
  const j = await r.json(); if (!j.prompt_id) { console.error(JSON.stringify(j).slice(0, 1500)); process.exit(1); }
  for (;;) {
    await new Promise((s) => setTimeout(s, 1500));
    const h = (await (await fetch(API + "/history/" + j.prompt_id)).json())[j.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === "error") { console.error(JSON.stringify(h.status).slice(0, 1500)); process.exit(1); }
    const img = h.outputs?.["19"]?.images?.[0]; if (!img) continue;
    const b = Buffer.from(await (await fetch(`${API}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder)}&type=${img.type}`)).arrayBuffer());
    fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, `${prefix}-${i}.png`), b); console.log("saved", `${prefix}-${i}.png`, "seed", seed); break;
  }
}
