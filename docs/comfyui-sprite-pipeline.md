# יצירת ספרייטים עם ComfyUI: מה למדנו

מסמך עבודה חי. מתעדכן בכל פעם שמגלים משהו חדש. עודכן לאחרונה: 2027-01-01.

## הסביבה

| מה | ערך |
|---|---|
| התקנת ComfyUI | `E:\downloads 12.2026\ComfyUI_windows_portable_nvidia\ComfyUI_windows_portable` (portable) |
| גרסה | 0.50.0 (עודכן מ-0.34.5 עם `update/update.py ../ComfyUI/ --stable`) |
| כתובת | `http://127.0.0.1:8188` |
| הפעלה בלי לפתוח דפדפן | `./python_embeded/python.exe -s ComfyUI/main.py --windows-standalone-build --disable-auto-launch` |
| כרטיס מסך | RTX 5070 Laptop, 8GB VRAM |
| זיכרון | 32GB RAM |
| מודלים מהירים | `C:\ComfyUI_models` (SSD פנימי) |
| הפניה לתיקייה | `ComfyUI/extra_model_paths.yaml`, עם `is_default: true` |

## הלקח החשוב ביותר: דיסק וזיכרון

כונן E הוא כונן USB חיצוני (Seagate Expansion) שקורא כ-23MB לשנייה. כשהמודלים ישבו עליו, כל שינוי פרומפט לקח 5 עד 6 דקות, כי המודלים נקראו מחדש מהדיסק. היצירה עצמה לקחה 3 שניות.

- מודל שצריך לעבוד איתו באופן שוטף חייב לשבת על `C:\ComfyUI_models`.
- בלוג של ComfyUI השורה `Model storage policy: fast_disk=True` מאשרת שהמודל נטען מה-SSD.
- WSL ו-Docker Desktop תופסים כ-9GB זיכרון כשהם רצים. עם מודלים גדולים (מעל 8GB) זה גורם למחסור בזיכרון, והממשק של ComfyUI נתקע בטעינה.
- אם הממשק נתקע: `POST /queue {"clear":true}`, `POST /interrupt`, `POST /free {"unload_models":true,"free_memory":true}`.
- מודלי הווידאו (MiniMax H3) עדיין על כונן E ויהיו איטיים.

## מודלים מותקנים ב-`C:\ComfyUI_models`

| קובץ | תיקייה | גודל | שימוש |
|---|---|---|---|
| `z_image_turbo_nvfp4.safetensors` | diffusion_models | 4.5GB | יצירה מטקסט (Z-Image Turbo דחוס) |
| `qwen_3_4b_fp4_mixed.safetensors` | text_encoders | 3.5GB | מקודד טקסט ל-Z-Image (`type: lumina2`) |
| `ae.safetensors` | vae | 0.3GB | VAE ל-Z-Image |
| `pixel_art_style_z_image_turbo.safetensors` | loras | 170MB | LoRA פיקסל ארט ל-Z-Image. טריגר: `Pixel art style.` |
| `flux-2-klein-4b.safetensors` | diffusion_models | 7.75GB | מודל עריכה לפי תמונת ייחוס |
| `qwen_3_4b_fp4_flux2.safetensors` | text_encoders | 3.85GB | מקודד טקסט ל-Klein (`type: flux2`) |
| `flux2-vae.safetensors` | vae | 0.34GB | VAE ל-Klein |
| `spritekiln_klein_pixel_art.safetensors` | loras | 325MB | LoRA פיקסל ארט ל-Klein |
| `birefnet.safetensors` | background_removal | 444MB | הסרת רקע |

כל הקבצים הגדולים מגיעים ממאגרי `Comfy-Org` ב-Hugging Face (`Comfy-Org/Z-Image-Turbo`, `Comfy-Org/Flux-2-Klein-4B`, `Comfy-Org/BiRefNet`).

הגרסאות המלאות (`z_image_turbo_bf16` 12.3GB, `qwen_3_4b` 8GB) גדולות מ-8GB של הכרטיס ורצו בכ-20 שניות לצעד. לא להשתמש בהן.

## תוספים

- **SpriteKiln** (`custom_nodes/spritekiln`, GPL-3.0, מ-`github.com/brunocpf/spritekiln`, קומיט `776274d`). הקוד נקרא לפני ההתקנה: אין בו גישה לרשת או הרצת תהליכים. מוסיף צמתים `SK_*` ו-40 תהליכי עבודה תחת Templates. גרפים בפורמט API נמצאים ב-`custom_nodes/spritekiln/workflows/api/`.
- תהליך גיליון ההליכה המובנה שלו (09b) מייצר הליכה ל-4 כיוונים ודורש את `flux-2-klein-base-4b` (עוד 7.75GB) ו-LoRA ייעודי. לא הורדנו, כי המשחק צריך מבנה אחר (ראו למטה).

## מהירויות שנמדדו (אחרי המעבר ל-SSD)

| פעולה | זמן |
|---|---|
| Z-Image Turbo nvfp4, 768×768, 8 צעדים | 7 עד 8 שניות (כ-3.3 צעדים לשנייה) |
| תמונה ראשונה אחרי הפעלה | כ-20 שניות |
| Klein 4B עריכה, 1024×1024, 4 צעדים | 10 עד 15 שניות |
| הסרת רקע + הצמדה לרשת, 4 תמונות | כ-24 שניות |

## הגרפים שעובדים

**Z-Image Turbo (טקסט לתמונה):** `UNETLoader` → (`LoraLoaderModelOnly`) → `ModelSamplingAuraFlow(shift 3)` → `KSampler(steps 8, cfg 1, res_multistep, simple)`. חיובי: `CLIPTextEncode`. שלילי: `ConditioningZeroOut`. Latent: `EmptySD3LatentImage`.

**Klein 4B (עריכה לפי ייחוס):** `LoadImage` → `ImageScaleToTotalPixels(1MP)` → `VAEEncode` → `ReferenceLatent` על החיובי ועל השלילי (`ConditioningZeroOut`). דגימה: `CFGGuider(cfg 1)` + `KSamplerSelect(euler)` + `Flux2Scheduler(steps 4)` + `EmptyFlux2LatentImage` + `SamplerCustomAdvanced`. לתמונת ייחוס שנייה (סגנון) משרשרים עוד זוג `ReferenceLatent`.

**עיבוד סופי:** `LoadBackgroundRemovalModel` + `RemoveBackground` → `SK_BackgroundRemove(mask_and_key, remove_shadow)` → `SK_PixelPerfect` → `SK_Palette(auto, shared_palette)` → `SaveImage`.

## התהליך המלא לדמות חדשה

1. **חיפוש עיצוב** ב-Z-Image Turbo עם ה-LoRA, כמה גרסאות בכל סיבוב.
2. **תמונת בסיס** אחת נבחרת (עמידה, פונה ימינה, רקע לבן).
3. **תיקונים נקודתיים** ב-Klein: "Change only X ... Keep everything else exactly the same: ...".
4. **תנוחות** ב-Klein מתמונת הבסיס: הליכה, ראש מורם. הליכה עם ראש מורם נגזרת מפריים ההליכה.
5. **ציור מחדש כפיקסל ארט** ב-Klein עם ה-LoRA (עוצמה 0.8) ותמונת סגנון שנייה (פריים של מלך הפיתות), באותו seed לכל הפריימים.
6. **עיבוד:** הסרת רקע, הצמדה לרשת, פלטה משותפת.
7. **הרכבה** לגיליון 2×2: למעלה עמידה והליכה, למטה אותם שניים עם ראש מורם. פריים של 200 פיקסלים, כמו `src/assets/sprites/king_of_pitas.png`.

## מה עובד בפרומפטים

- Z-Image Turbo עקבי מאוד לפרומפט: seed אחר כמעט לא משנה את התוצאה. כדי לקבל גיוון צריך לשנות את הניסוח.
- LoRA של Z-Image בעוצמה 0.8 נתן ציור חלק; בעוצמה 1 עם "chunky square pixels, limited color palette" נתן פיקסל ארט.
- ב-Klein, ניסוח שעובד: לפתוח ב-"Change only ..." ולסיים ברשימה מפורשת של כל מה שנשאר זהה.
- להליכה צריך לכתוב במפורש ששתי העיניים פקוחות, עם אישון בכל אחת, ומביטות לאותו כיוון. בלי זה הדמות יצאה פוזלת.
- "כחוש" עובד רק בעריכה נפרדת: "much skinnier: very thin bony arms, narrow shoulders".
- כדי שחם-צוואר לא ייראה כזקן: "fabric neck gaiter with cloth folds", צבע אפור-פחם ולא שחור, ו-"No beard".

## מה נכשל

- **ראש מורם מטקסט בלבד:** Z-Image כמעט לא מצליח, גם לא בגיליון 2×2 בתמונה אחת. ב-Klein זה עובד.
- **גיליון 2×2 בתמונה אחת מטקסט:** הדמות עקבית בערך, אבל פרטים נעלמים בין התאים.
- **"knitted skullcap":** הופך לכובע גרב. "yarmulke ... like a sticker ... not a hat and not a beanie" עבד חלקית.
- **כיפה שחורה קטנה על שיער כהה:** לא נקראת טוב, במיוחד אחרי ההמרה לפיקסלים. לכן נהוראי קיבל כובע מצחייה.
- **"big head caricature":** דוחף את הגוף להיות מלא ולא רזה.
- **הקטנה פשוטה של ציור חלק לפיקסלים:** נותנת פיקסלים מרוחים באיכות גרועה. צריך לתת למודל לצייר מחדש כפיקסל ארט (שלב 5).
- **`SK_PixelPerfect` במצב `auto_detect`:** זיהה רשת גסה מדי (28×32). הפלט של Klein הוא "פיקסל ארט מדומה" עם פיקסל של כ-6 עד 8 פיקסלים בלי רשת נקייה, אז משתמשים ב-`scale_factor` קבוע.
- **ראש מורם בזמן הליכה:** יוצא מתון יותר מבעמידה, גם עם אותו ניסוח.

## סקריפטים

בתיקייה `tools/comfy/`. כולם מניחים ש-ComfyUI רץ על 8188.

| קובץ | מה הוא עושה |
|---|---|
| `comfy-gen.mjs` | טקסט לתמונה ב-Z-Image Turbo. משתני סביבה: `LORA`, `LORA_STRENGTH`, `SEED` |
| `klein-edit.mjs` | עריכה ב-Klein לפי תמונת ייחוס מתיקיית `input` של ComfyUI. משתנים: `REF2` (תמונת סגנון), `KLORA`, `KLORA_STRENGTH`, `SEED`, `STEPS` |
| `post.mjs` | הסרת רקע, הצמדה לרשת ופלטה משותפת לכמה תמונות יחד. משתנים: `MODE`, `SCALE` |
| `assemble.py` | הרכבת ארבעה פריימים לגיליון 2×2 עם קו רגליים אחיד |
| `sheet.py` | גיליון השוואה של כמה תמונות |

את קובצי הפייתון מריצים עם הפייתון של ComfyUI (יש בו PIL, numpy ו-scipy): `python_embeded/python.exe -I <script>`.

תמונות ייחוס ל-`LoadImage` צריכות לשבת ב-`ComfyUI/input/`.

## שאלות פתוחות

- לא נבדק אם ה-LoRA של Z-Image עובד טוב יותר על המודל המלא מאשר על הדחוס.
- לא נבדק תהליך ה-tiles של SpriteKiln (12, 13) לרקע המשחק.
- גודל הפיקסל הלוגי של הספרייטים הקיימים במשחק לא נמדד; כרגע מכוונים לכ-170 פיקסלים גובה בפריים של 200.

## Tiles לרקע (נוסף 2027-01-01)

התהליך שעובד, בסקריפטים `tools/comfy/tile-gen.mjs` ו-`tools/comfy/tile-variants.py`:

1. **אריח בסיס חלק (seamless):** Z-Image Turbo + LoRA פיקסל ארט, עם `SK_SeamlessTiling(axes both)` לפני הדגימה ו-`SK_SeamlessVAEDecode` אחריה, ואז `SK_PixelPerfect(fixed_size 128)` ו-`SK_Palette`. כ-8 שניות לאריח.
2. **גרסאות:** Klein עורך את אריח הבסיס ("In the center of the image add ...") ומוסיף אובייקט אחד במרכז.
3. **הרכבה:** מכל גרסה לוקחים רק את הפיקסלים שבאמת השתנו (הפרש מול הבסיס, אחרי תיקון הזזת הגוון הכללית של המודל), וכל השאר נשאר הבסיס. כך כל האריחים חולקים אותם שוליים וכל אריח מתחבר לכל אריח.
4. **פיזור:** האריח הנקי מקבל משקל גבוה (כחצי מהמשבצות), השאר אקראיים.

לקחים:

- פרומפט בלי "Zoomed in very close" ובלי מספר אבנים מפורש ("only about five stones across") נותן דוגמה צפופה מדי שנראית כמו רעש.
- פרטים צבעוניים באריח הבסיס (אבנים אדומות) יוצרים רשת חוזרת בולטת. הבסיס צריך להיות אחיד, והצבע בא מהגרסאות.
- Klein לא תמיד מבצע "הסר את X": מתוך 4 ניסיונות להסיר אבנים אדומות, אחד נכשל. בודקים במדידה (אחוז פיקסלים אדומים) ולא בעין.
- Klein משנה מעט את הבהירות של כל התמונה, ולכן הדבקה של כל פנים האריח יוצרת ריבוע בולט. ההרכבה לפי הפרש פותרת את זה.
- פלטה משותפת צריכה להיבנות מכל האריחים יחד. פלטה מהבסיס בלבד מוחקת את כל הצבעים של האובייקטים.
- צבעים עזים וקטנים (פסי אדום-לבן של אבן שפה) עדיין דוהים בהרכבה; נושא פתוח.
- השראה מתמונות אמיתיות (חיפוש תמונות בגוגל): אבנים משתלבות אפורות, אבני שפה כחול-לבן ואדום-לבן, מכסה ביוב מרובע עם עיטור פרח, מכסה עגול עם טבעות, מכסה מים אליפטי אדום, שביל אופניים ירוק, עלי פיקוס ולכלוך.

טיוטה נוכחית: `art-drafts/tiles/telaviv/` (10 אריחים של 128 פיקסלים + אטלס + תצוגה). עדיין לא מחובר למשחק: `src/components/InfiniteBackground.tsx` מצייר טקסטורה אחת חוזרת.

### עדכון: סיבוב שני ל-tiles ולקחים נוספים (2027-01-01)

- `tile-variants.py` כבר לא מצמצם לפלטה: הצמצום מחק פרטים קטנים וצבעוניים (פסי אדום-לבן, ירוק של שביל אופניים). במקום זה יש `SOFT` (הורדת ניגודיות של הרצפה בלבד, 0.5 עובד טוב) ו-`TINT` (גוון). האובייקטים שנוספו שומרים על הצבע המלא.
- רצפה עם ניגודיות גבוהה בין האבנים נראית רועשת במשחק ומקשה לראות את הדמויות. צריך רצפה שקטה ואובייקטים בולטים.
- במשחק, 40% אריחים מקושטים היה עמוס מדי. 18% (plainWeight 0.82) נראה נכון.
- מסיר הרקע (`SK_BackgroundRemove` במצב `mask_and_key`) מוחק גם בגדים לבנים (הגופייה והכיפה של שימי). `tools/comfy/fill-holes.py` ממלא בחזרה אזורים שקופים שסגורים בתוך הדמות.
- נשק בודד (לום הברזל): Z-Image + LoRA בעוצמה 1 ב-1024×512, ואז `post.mjs` עם `MODE=scale_factor SCALE=8` נותן ספרייט נקי של 128×64.
- דמות שכבר צוירה בסגנון פיקסלי (שימי) עוברת את אותו תהליך: תנוחות ב-Klein, ציור מחדש עם תמונת הסגנון, עיבוד והרכבה. כל הגיליון לקח כ-3 דקות.
- דף הדפדפן המובנה רץ בכ-1.5 פריימים לשנייה כשהחלונית מוסתרת, ולכן אי אפשר למדוד בו ביצועים או לבדוק תחושת משחק.
