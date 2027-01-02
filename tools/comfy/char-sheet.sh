#!/bin/bash
# usage: char-sheet.sh <name> <master-in-art-drafts.png> "<design description>" ["<idle edit or empty>"]
# Full pipeline: poses with Klein -> pixel redraw with the Pita King style ref -> background removal/grid -> fill holes -> 2x2 sheet
set -e
S="C:/Users/Gili/AppData/Local/Temp/claude/s/517584602682/scratchpad"; A="C:/Users/Gili/projects/demografia/.claude/worktrees/demography-game-dev-30d1e0/art-drafts"
CU="E:/downloads 12.2026/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/ComfyUI"; PY="/e/downloads 12.2026/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
n="$1"; D="$3"; K="Keep exactly the same character design: $D, same pixel art style, same size, plain white background, no ground shadow."
cp "$A/$2" "$CU/input/$n-m0.png"
if [ -n "$4" ]; then node "$S/klein-edit.mjs" "$A" "$n-idle" 1 "$n-m0.png" "$4 $K"; cp "$A/$n-idle-1.png" "$CU/input/$n.png"; else cp "$A/$2" "$CU/input/$n.png"; fi
node "$S/klein-edit.mjs" "$A" "$n-walk" 1 "$n.png" "Change only the body pose of the character in the image: the character is walking to the right, side view, mid-stride, one leg forward and one leg back, arms swinging. The head and face stay completely unchanged. $K"
cp "$A/$n-walk-1.png" "$CU/input/$n-walk.png"
node "$S/klein-edit.mjs" "$A" "$n-up" 1 "$n.png" "Change only the head of the character in the image: the head is tilted back, chin raised, face turned up toward the sky. Body stays standing still in the same pose. $K"
cp "$A/$n-up-1.png" "$CU/input/$n-up.png"
node "$S/klein-edit.mjs" "$A" "$n-upwalk" 1 "$n-walk.png" "Change only the head of the walking character in the image: the head is tilted back, chin raised, face turned up toward the sky. The body keeps walking in exactly the same stride. $K"
cp "$A/$n-upwalk-1.png" "$CU/input/$n-upwalk.png"
Q="Redraw the character from image 1 as a retro 16-bit pixel art video game sprite in the exact pixel art style, pixel size, outline and shading of image 2. Keep the character from image 1 exactly: same pose, same head angle, $D. Do not copy the man from image 2. Plain white background, no ground shadow."
export REF2=style-pitaking.png KLORA=spritekiln_klein_pixel_art.safetensors KLORA_STRENGTH=0.8 SEED=771522213602835
for f in "idle $n.png" "walk $n-walk.png" "up $n-up.png" "upwalk $n-upwalk.png"; do set -- $f; node "$S/klein-edit.mjs" "$A" "$n-x-$1" 1 "$2" "$Q"; cp "$A/$n-x-$1-1.png" "$CU/input/$n-x-$1.png"; done
unset REF2 KLORA KLORA_STRENGTH SEED
MODE=scale_factor SCALE=6 node "$S/post.mjs" "$A" "$n-px" 40 "$n-x-idle.png" "$n-x-walk.png" "$n-x-up.png" "$n-x-upwalk.png"
"$PY" -I "$S/fill-holes.py" 240,240,236 "$A/$n-px-1.png" "$A/$n-px-2.png" "$A/$n-px-3.png" "$A/$n-px-4.png"
"$PY" -I "$S/assemble.py" "$A/$n-sheet.png" 200 "$A/$n-px-1.png" "$A/$n-px-2.png" "$A/$n-px-3.png" "$A/$n-px-4.png"
