# יצירת ספרייטים עם ComfyUI: מה למדנו

מסמך עבודה חי. מתעדכן בכל פעם שמגלים משהו חדש. עודכן לאחרונה: 2027-01-02.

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

## סקריפט אחד לדמות שלמה: `tools/comfy/char-sheet.sh`

אחרי שנהוראי ושימי נבנו ידנית, כל השלבים נארזו לסקריפט אחד. מנדל וחנמאל נבנו איתו מהרצה אחת, בלי תיקונים ידניים.

```
bash tools/comfy/char-sheet.sh <שם> <מאסטר בתוך art-drafts> "<תיאור העיצוב>" ["<עריכת עמידה, או ריק>"]
```

- הסקריפט מריץ: תנוחות ב-Klein (הליכה, ראש למעלה, הליכה עם ראש למעלה) ← ציור מחדש בפיקסלים מול `style-pitaking.png` ← `post.mjs` (`scale_factor` 6, 40 צבעים) ← `fill-holes.py` ← `assemble.py` לגיליון 2×2 של 200px.
- הפרמטר הרביעי מתקן את המאסטר לפני התנוחות. אצל מנדל המאסטר היה עם יד מורמת, והעריכה "הורד את היד וסובב לשלושת־רבעי ימינה" נתנה עמידה נקייה.
- הנתיבים בתוך הסקריפט (scratchpad, ComfyUI) קבועים למחשב הזה; לעדכן אותם לפני הרצה במקום אחר.
- זמן: כ־4–5 דקות לדמות על ה-RTX 5070.

לקחים מהסבב הזה:

- **פריט ראש מורכב משתנה בין פריימים.** הכיפה הסרוגה של חנמאל יצאה בדוגמה אחרת בכל אחד מארבעת הפריימים (בעיקר בשני פריימי "ראש למעלה"). כובע חלק (המגבעת של מנדל, המצחייה של נהוראי) נשאר עקבי. לפריט עם דוגמה צפופה כדאי לתאר דוגמה פשוטה מאוד, או לתקן ידנית אחרי.
- **אייקון לפריט** (צנצנת העמבה): Z-Image ב-512, ואז `post.mjs` עם `SCALE=8` ו-24 צבעים, חיתוך ל-bbox והגדלה פי 3 ב-NEAREST.
- תיאור העיצוב שנשלח ל-Klein צריך למנות כל פריט לבוש, אחרת פריטים נעלמים בין התנוחות (הציציות, האבנט).

## יישור דמויות ישנות לסגנון (שרוליק, מלך הפיתות)

- **דמות שכבר בסגנון** (מלך הפיתות): חותכים את ארבעת הפריימים הקיימים, מגדילים ל-768 על רקע לבן, ומעבירים כל אחד רק בשלב "ציור מחדש בפיקסלים" + `post.mjs`. התנוחות נשמרות והרשת/הפלטה מתיישרות עם השאר.
- **דמות שטוחה בלי הצללה** (שרוליק המקורי): ציור מחדש רגיל משאיר אותה שטוחה. מה שעבד: עריכת Klein עם `KLORA_STRENGTH=1.0` ופרומפט שמבקש במפורש "rich multi-tone shading… darker shadow tones and lighter highlight tones on the hat, face, shirt…" ומונה את כל פרטי העיצוב. את התוצאה נותנים כמאסטר ל-`char-sheet.sh`.
- **לא עבד:** לייצר את שרוליק מאפס ב-Z-Image לפי תיאור. יצא ילד עם כובע מכשפה והתלתל בצד הלא נכון. לדמות מוכרת חייבים להתחיל מהציור הקיים.
- **ציצית:** "tzitzit strings at the waist" נותן שורת פרנזים לאורך כל השוליים. הניסוח שעבד: "plain straight hem like a simple white t-shirt" ועוד "long thin tassels of white and light-blue strings hanging from the bottom corners… one at the front corner and one at the back corner".
- **כיפה סרוגה:** פסים אופקיים פשוטים נשארים זהים בכל הפריימים; דוגמה צבעונית מורכבת משתנה מפריים לפריים.

## חפצי רקע (מכשולים) ותיבה

- פרומפט שעבד ב-Z-Image + LoRA בעוצמה 1, 768×768: `Pixel art style. chunky square pixels, limited color palette, dark outline, 16-bit retro game prop sprite, three-quarter top-down view, single object centered, plain white background, no shadow, no text.` ואחריו משפט אחד שמתאר את החפץ. שתי גרסאות לכל חפץ הספיקו כדי לבחור.
- "no text" לא מספיק לקיוסק: גרסה אחת יצאה עם שלט בג'יבריש. בוחרים את הגרסה בלי שלט.
- עיבוד: `post.mjs` עם `MODE=scale_factor SCALE=8` ו-24 צבעים, כל חפץ בנפרד (פלטה משותפת לשישה חפצים שונים דלה מדי). יוצא 96×96.
- ניקוי: פיקסלים עם אלפא מתחת ל-200 נמחקים והשאר הופכים לאטומים. זה מסיר את ההילה הוורדרדה שהסרת הרקע משאירה. לא למחוק "פיקסלים בהירים" לפי צבע: זה אוכל חלקים לבנים של החפץ.
- האטלס `src/assets/sprites/obstacles.png` הוא שורה של פריימים בגודל 96, וכל חפץ מיושר לתחתית הפריים, כדי שעיגול ההתנגשות יישב על בסיס החפץ.

## אויבים בסגנון המשותף (היפסטר, רוכב קורקינט)

- **אויב שנגזר מדמות קיימת** (רוכב הקורקינט = נהוראי): חותכים את פריים העמידה מהגיליון הסופי של הדמות, מגדילים פי 5 ב-NEAREST על רקע לבן 1024, ומבקשים מ-Klein "The same character from the image now rides a black electric kick scooter, full side view facing right…" עם רשימת כל פרטי העיצוב. הדמות נשמרת היטב.
- **אויב ישן ברזולוציה נמוכה** (היפסטר של 26 פיקסלים): נותנים את הספרייט המוגדל כייחוס ומתארים את הדמות מחדש במילים ("Redraw this tiny low resolution sprite as a detailed character…"). יוצא ציור חלק; הפיקסלים מגיעים בשלב הציור מחדש מול `style-pitaking.png`.
- פריים שני: עריכת "Change only the body pose…" (הליכה להיפסטר; רכינה קדימה ודחיפה ברגל לרוכב).
- גיליון אויב הוא שורה של שני פריימים בגודל 200, מיושרים לתחתית.
- **זהירות עם `fill-holes.py` כשיש חפץ ביד:** הוא מילא בלבן את הרווח הסגור בין הרוכב למוט הכידון. התיקון: למחוק רכיבים קשירים של צבע המילוי שגדולים מ-60 פיקסלים (רווח אמיתי), ולהשאיר את הקטנים (עיניים, סוליות).
- קנה המידה במשחק נקבע לפי גובה הדמות המצוירת ולא לפי הפריים: היפסטר 2.6, קורקינט 3.3 (הגלגלים תופסים חלק מהגובה).
- **עדכון:** רוכב הקורקינט שונה לחולצה לבנה ובלי כובע, כדי שלא יתבלבל עם נהוראי כשחקן. עריכת Klein אחת ("Change two things about the rider… remove his baseball cap… change his black t-shirt to a plain white t-shirt") שמרה על כל השאר. חולצה לבנה על רקע לבן שרדה את הסרת הרקע בזכות קו המתאר.
- במקום `fill-holes.py` ואז ניקוי, עדיף לעשות את זה בצעד אחד: למלא רק חורים סגורים של עד 60 פיקסלים ולהשאיר את הגדולים פתוחים.

### חתול, תייר וטיקטוקרית

- אותו תהליך כמו ההיפסטר: ספרייט ישן מוגדל כייחוס + תיאור מילולי → פריים שני ("Change only the leg pose…") → ציור מחדש מול `style-pitaking.png` → `post.mjs` → מילוי חורים קטנים בלבד.
- **החלפת דמות שלמה** (התייר הפך מ"מדריך טיולים" בחאקי לתייר סיני): "Replace the character in the image with a different one, same cartoon style, same proportions…" על הציור הקיים שומר על הסגנון והגודל. לבוש תיירותי חד-משמעי: כובע שמש לבן, חולצת הוואי אדומה, מצלמה על רצועה, פאוץ'.
- **תיקון פנים בלבד:** "Change only the face…: much lighter pale fair skin, a small button nose, small narrow dark eyes, clean-shaven" ואחריו רשימת "Everything else stays exactly the same". חובה להוסיף את אותם פרטי פנים גם לתיאור בשלב הציור מחדש, אחרת הם נסחפים חזרה.
- Klein נוטה להוסיף שפם ואף אדום ל"middle-aged tourist"; צריך לכתוב במפורש "no moustache"/"clean-shaven".
- חיה על ארבע: פריים ריצה עם "front legs stretched forward and back legs stretched backward". הפריים רחב מגבוה, אז קנה המידה נמוך (חתול 1.7).
- קני מידה: חתול 1.7, תייר 2.6, טיקטוקרית 2.8 (מקל הסלפי תופס חלק מהגובה).

### עורב (אויב מעופף)

- ייחוס: ציור החתול + "Replace the cat in the image with a different animal in the same cartoon style: a hooded crow bird in flight, full side view facing right…". העורב האפור (ראש, כנפיים וזנב שחורים, גוף אפור) הוא העורב של תל אביב.
- **Klein לא מצליח להוריד כנפיים:** שלושה ניסוחים שונים ("wings swept down", "bottom of the wingbeat, pointing straight DOWN") החזירו שוב כנפיים מורמות. הפתרון: פריים הנפנוף נוצר ידנית — כיווץ אנכי ל-35% של השורות שמעל הראש (הכנפיים בלבד), מעוגן לתחתית החיתוך. ב-8 פריימים לשנייה זה נקרא כנפנוף.
- ספרייט מעופף ממורכז בפריים (לא מיושר לתחתית כמו ההולכים).

## Bosses and the protester (2027-01-02)

- Non-human subjects work from the same character reference: "Replace the character in the image with something else entirely: <description>. It fills most of the image." gave a usable excavator and a missile villain on the first try.
- Bosses are posted at `SCALE=4` with size 48 (256 px frames) instead of `SCALE=6` / 40, so they keep more detail at their large in-game scale.
- A second frame that changes only part of a machine (the excavator arm) mostly comes back unchanged. The missile's "stomp with fists up" frame worked.
- A white object inside the sprite (the protester's sign) is removed with the background. It is an enclosed transparent region, so fill enclosed regions over ~400 px as well as the specks of 60 px or less; regions in between (gaps between limbs) stay transparent.
- When the second walking frame comes back identical, the sheet uses the first frame again drawn 5 px higher, which reads as a marching bob.

## Pickup icons without the ComfyUI post step (2027-01-02)

The shofar and the red traffic light (`passive-items/shofar.png`,
`red_light.png`) came straight from `comfy-gen.mjs` (Z-Image Turbo, 768x768,
no LoRA) with a prompt that starts "16-bit pixel art game item icon, a single
..." and asks for a "flat plain magenta background, no text, no shadow".
One draft of three was usable for each.

- For a single object on a flat colour the BiRefNet + SpriteKiln post step is
  not needed. A few lines of PIL do it: shrink to 96x96 with `Image.BOX`, key
  out everything close to the corner pixel's colour, quantize to 24 colours,
  centre on the canvas and scale x2 with `NEAREST` (192 px icon).
- The key leaves a magenta fringe on the outline. Repainting every remaining
  pixel whose hue is 0.78-0.97 (saturation above 0.3) with the outline colour
  removes it; nothing in a brown or grey object lives in that hue range.
- Z-Image lights all three lamps whatever the prompt says about the yellow and
  green ones being dark. Dimming by hue afterwards (hue 0.1-0.45: value x0.28,
  saturation x0.7) gives a proper red light.

## Title art and app icon (2027-01-02)

- Z-Image Turbo, 1216x688 for the menu banner and 1024x1024 for the icon, one image each, about 20 s per image.
- The model cannot be trusted with Hebrew lettering, so the prompt says "no text, no letters, no logo" and the title is drawn by the page in the game font over the picture (`BannerTitle` in `MainMenu.tsx`). It stays sharp at every size and can be edited.
- Style prefix that gave real-looking pixel art without a LoRA: "detailed 16-bit pixel art, chunky square pixels, limited vivid color palette, crisp dark outlines, arcade game title screen key art".
- Asking for "empty dark space in the upper third" did not leave room for a title; a dark gradient under the title does the job instead.
- The hero comes out as a generic boy in a tembel hat, not as our Srulik sprite. For a closer match use Klein with the sprite as reference.
- Icon prompt: "app icon ... head and shoulders portrait ... starburst on a deep purple background ... readable at tiny size, fills the whole square". The subject sits in the middle 70%, so the same file works as a maskable icon.
- Icons are resized with Pillow (LANCZOS) to 512, 192, 180 (apple-touch) and 48 (favicon) into `public/icons/`; the banner is saved as WebP quality 90 (110 KB).

## פריטים ואייקונים קטנים (נוסף 2027-01-02)

המדחן, פריטי האיסוף והאייקונים של החנות צוירו מחדש, כי הציורים הקודמים היו מפורטים מדי ונמרחו בגודל של 20 עד 40 פיקסלים על המסך. הסקריפט: `tools/comfy/item-icons.py`.

התהליך:

1. **ציור:** Z-Image Turbo + LoRA פיקסל ארט בעוצמה 1, 512×512, שתי גרסאות לכל פריט. 16 פריטים (32 תמונות) לקחו כ-5 דקות.
2. **הסרת רקע בלי מודל:** מילוי הצפה (flood fill) של הלבן שנוגע בשולי התמונה. הקו השחור העבה עוצר את ההצפה, ולכן לבן שבתוך הפריט (קובייה, רכב לבן, צלב על לב) נשאר. מודל הסרת הרקע מוחק אותו.
3. **הקטנה:** חיתוך לפי הפריט, ריבוע, הקטנה ל-62 פיקסלים בשיטת BOX, פלטה של 24 צבעים, ופיקסל ריק מסביב. התוצאה 64×64.

הפרומפט שעובד לפריט קטן: `Pixel art style. A single <פריט>, game item icon, centered, chunky square pixels, thick black outline, bright saturated colors, limited color palette, simple bold readable shapes, flat plain white background, no shadow, no text, no letters`.

לקחים:

- מה שנקרא בקטן: צורה אחת גדולה, קו שחור עבה, שניים עד שלושה צבעים רוויים. מה שלא נקרא: מרקם (שטרות עם הדפס, צלחת עם עיטור), צבעים אפורים, ופריטים דקים.
- חייבים לבדוק את התוצאה בגודל האמיתי (24 ו-40 פיקסלים) ועל רקע הרצפה, לא בתמונה המוגדלת. `item-icons.py` מייצר `preview.png` עם שלושת הגדלים.
- "horseshoe magnet" נתן טבעת סגורה. מה שעבד: "U-shaped horseshoe magnet standing upright like the letter U with the opening at the top, the left arm is red, the right arm is blue, both tips are silver grey".
- "no text, no letters" מונע מהמודל לכתוב על שטרות ועל המדחן.
- שתי גרסאות לכל פריט הספיקו; ברוב הפריטים אחת מהן הייתה טובה מיד.
- שינוי גודל הקובץ מחייב לעדכן את `spriteFrameSize` ב-`floorPickups.ts` וב-`meters.ts` (עכשיו 64 בכולם).

הטיוטות הגולמיות נמצאות ב-`art-drafts/items/`.

### שירה: לקחים (2027-01-02)

- דמות אישה: `char-sheet.sh` כבר לא כותב "his/he", והתיאור נכנס דרך הפרמטר. הפרומפט הכללי עובד לכל דמות.
- `facing right` לא תמיד נשמר: כל הטיוטות פנו שמאלה. אם ארבע התנוחות פונות לאותו צד, פשוט הופכים את קובצי ה-`px` במראה לפני `assemble.py`. אין צורך לצייר שוב.
- חפץ ביד נעלם בתנוחת ההליכה. ב-`upwalk` הוא חזר, ולכן ההליכה צוירה ממנו בעריכה של הראש בלבד. בדמות עם חפץ כדאי לכתוב אותו גם בפקודת ההליכה עצמה.
- `fill-holes.py` סותם גם רווחים אמיתיים, כמו הרווח בין הזרוע לגוף כשיד על המותן. אחרי ההרכבה מוחקים את הפיקסלים שצבעם בדיוק `240,240,236`.
- אייקון פנים: חיתוך 72×72 מסביב לראש מתוך פריים העמידה, מוגדל פי 2 ב-`NEAREST` ל-144.
- תמונת אדם אמיתי משמשת רק כדי לכתוב תיאור כללי במילים. היא לא נכנסת ל-ComfyUI ולא ל-git.
