# Master Prompt: Faceless Explainer Video WITHOUT Character (final)

Final reusable prompt. The 30 ready-made scripts for this style are in `04-without-character-30-scripts.md`.

## How to use

1. Open Gemini (Veo) and choose video generation (no reference image needed for this style).
2. For every scene: paste the MASTER PROMPT, then paste that scene's SCENE BLOCK below it.
3. Generate and download 5 clips per video (name them `v 1.mp4` to `v 5.mp4`).
4. Never edit a single word of the Master Prompt. Only the scene block changes (hero object, 2-line title, Hindi voiceover).
5. If a clip's card size, font or voice differs, re-generate that clip (usually 2-3 tries).
6. Give the 5 clips to Claude and ask it to merge and upscale (message below).

## MASTER PROMPT (paste first, every time, unchanged)

```text
Vertical 9:16 faceless explainer video, 8 seconds, premium 3D motion-graphics style, 4K quality. NO people, NO faces, NO hands, NO characters anywhere in the video. Only objects, icons, shapes, numbers and text.

STYLE LOCK (identical in every scene): Deep royal-blue gradient background with soft translucent circles and thin glowing light rings drifting very slowly. Glossy 3D blue icons and objects with soft reflections, clean white bold sans-serif text, small accents of green for correct/success and red for mistake/warning. Soft studio lighting, subtle depth of field, same color grading and brightness in every scene. Premium, clean, modern fintech look.

TITLE CARD LOCK (must be IDENTICAL in every scene, never change): One frosted-glass rounded card at the top of the frame, horizontally centered, fixed size of 78% of the frame width and 11% of the frame height, top edge at 6% from the top of the frame. The card has the same corner radius, same transparency and same glass style in every scene. Inside the card, the title is always exactly TWO lines, centered, in the SAME bold white geometric sans-serif font (Poppins Bold style), the SAME fixed font size (cap height about 2.2% of frame height), same line spacing, same letter spacing, same white color. Never shrink, enlarge, resize or restyle the text or the card to fit the words. The card is fully visible from the first frame and stays completely still, with no movement and no animation, until the end of the scene.

LAYOUT LOCK: One main 3D hero object centered in the middle of the frame, below the title card. Keep the bottom 20% of the frame calm and empty, with no text. Same safe margins in every scene.

MOTION: Smooth, slow, elegant animation of the hero object only: it eases in with a soft scale-up and fade, with gentle floating motion, light particles and glowing lines moving slowly. Fixed camera, NO zooms, NO shaky movement, NO hard cuts, NO flashing. In the last 1 second everything settles into a calm, still position.

TEXT RULE: Show only the two-line title given below, spelled exactly as written, crisp and perfectly readable. No other words, no labels, no subtitles, no watermarks, no logos.

VOICE LOCK (identical in every scene): A single fixed narrator voice: an adult Indian male, around 30 years old, medium-deep baritone pitch, warm and smooth tone, calm and confident, friendly finance-teacher delivery. Clear standard Hindi accent with natural Hinglish, steady moderate pace of about 2 words per second, even volume, no emotional exaggeration, no change in pitch or character between scenes. Use exactly the same voice, timbre, pitch, speed and accent as every other scene in this series. Do not change the voice. Speech starts about 0.3 seconds after the scene begins and ends about 0.7 seconds before it ends. Voiceover only, no on-screen speaker. No background music, no sound effects.
```

## CLIP BLOCK TEMPLATE (paste below the master prompt)

```text
SCENE: A glossy 3D blue [HERO OBJECT AND ITS SLOW ANIMATION].
Card title, two lines exactly: line 1 "[LINE 1]", line 2 "[LINE 2]"
Voiceover in Hindi: "[VOICEOVER, 18-24 words]"
```

## Message to give Claude after all 5 clips are ready

```text
Merge these 5 clips smoothly with no lag or jump between them. Trim silent gaps at the start and end of each clip, keep the audio in sync and use a clean transition. Then upscale the final video to 1080p (1080x1920).
```

## Tips

- Each card title is always exactly two lines, 14 characters or fewer per line, so the font size stays identical across scenes.
- Keep each voiceover 18-24 words so it fits one clip and the pace stays equal.
- Claude's merge uses a short clean slide transition (not a cross-fade), so the titles do not overlap each other.
- For a 100% same voice: replace the VOICE LOCK paragraph with `AUDIO: No voice, no speech, no music, no sound effects. Completely silent video.`, remove the voiceover line, generate the full script once with a TTS tool, and give Claude the silent clips plus the audio.
- For a 100% same card font: put `leave the title area completely empty` in the scene block and add titles in Canva/CapCut with one fixed font.
