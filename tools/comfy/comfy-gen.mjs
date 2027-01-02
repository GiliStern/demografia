// Usage: node comfy-gen.mjs <outDir> <prefix> <count> <width> <height> <prompt>
import fs from "node:fs";
import path from "node:path";
const [outDir, prefix, countS, wS, hS, ...p] = process.argv.slice(2);
const prompt = p.join(" ");
const LORA = process.env.LORA || "";
const STRENGTH = +(process.env.LORA_STRENGTH || 0.8);
const FIXED_SEED = process.env.SEED ? +process.env.SEED : null;
const API = "http://127.0.0.1:8188";
fs.mkdirSync(outDir, { recursive: true });
const graph = (seed) => ({
  "28": { class_type: "UNETLoader", inputs: { unet_name: process.env.UNET || "z_image_turbo_nvfp4.safetensors", weight_dtype: "default" } },
  "30": { class_type: "CLIPLoader", inputs: { clip_name: process.env.CLIP || "qwen_3_4b_fp4_mixed.safetensors", type: "lumina2", device: "default" } },
  "29": { class_type: "VAELoader", inputs: { vae_name: "ae.safetensors" } },
  "27": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["30", 0] } },
  "33": { class_type: "ConditioningZeroOut", inputs: { conditioning: ["27", 0] } },
  "13": { class_type: "EmptySD3LatentImage", inputs: { width: +wS, height: +hS, batch_size: 1 } },
  ...(LORA ? { "40": { class_type: "LoraLoaderModelOnly", inputs: { lora_name: LORA, strength_model: STRENGTH, model: ["28", 0] } } } : {}),
  "11": { class_type: "ModelSamplingAuraFlow", inputs: { shift: 3, model: [LORA ? "40" : "28", 0] } },
  "3": { class_type: "KSampler", inputs: { seed, steps: 8, cfg: 1, sampler_name: "res_multistep", scheduler: "simple", denoise: 1, model: ["11", 0], positive: ["27", 0], negative: ["33", 0], latent_image: ["13", 0] } },
  "8": { class_type: "VAEDecode", inputs: { samples: ["3", 0], vae: ["29", 0] } },
  "9": { class_type: "SaveImage", inputs: { filename_prefix: `demografia/${prefix}`, images: ["8", 0] } },
});
for (let i = 0; i < +countS; i++) {
  const seed = FIXED_SEED ?? Math.floor(Math.random() * 1e15);
  const r = await fetch(`${API}/prompt`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: graph(seed) }) });
  const j = await r.json();
  if (!j.prompt_id) { console.error("submit failed", JSON.stringify(j).slice(0, 800)); process.exit(1); }
  let hist;
  for (;;) {
    await new Promise((s) => setTimeout(s, 1500));
    hist = (await (await fetch(`${API}/history/${j.prompt_id}`)).json())[j.prompt_id];
    if (hist?.status?.completed || hist?.status?.status_str === "error") break;
  }
  if (hist.status.status_str === "error") { console.error("run failed", JSON.stringify(hist.status).slice(0, 1200)); process.exit(1); }
  for (const img of Object.values(hist.outputs).flatMap((o) => o.images ?? [])) {
    const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder, type: img.type });
    const buf = Buffer.from(await (await fetch(`${API}/view?${q}`)).arrayBuffer());
    const file = path.join(outDir, `${prefix}-${i + 1}.png`);
    fs.writeFileSync(file, buf);
    console.log("saved", file, "seed", seed);
  }
}
