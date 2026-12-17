# Master Prompt: Video WITH Character (final)

Final reusable prompt. The 30 ready-made scripts for this style are in `03-with-character-30-scripts.md`.

## How to use

1. Open Gemini (Veo) and choose video generation from an image.
2. For every clip: attach the SAME reference image of the presenter, paste the MASTER PROMPT, then paste that clip's CLIP BLOCK below it.
3. Generate and download 5 clips per video (name them `a 1.mp4` to `a 5.mp4`).
4. Never edit a single word of the Master Prompt. Only the clip block changes (icon, 2-line title, Hindi dialogue).
5. If a clip's card size, font, position or voice differs, re-generate that clip (usually 2-3 tries).
6. Give the 5 clips to Claude and ask it to merge and upscale (message below).

## MASTER PROMPT (paste first, every time, unchanged)

```text
Vertical 9:16 video, 8 seconds, photorealistic. Use the attached reference image as the exact first frame and as the strict visual reference.

CHARACTER LOCK: The man must be IDENTICAL to the reference image in every frame: young Indian man, around 28, same face, thick wavy black hair swept up, full trimmed dark beard, thin rectangular metal glasses, off-white textured blazer with black pocket square, black buttoned shirt, black smartwatch on his left wrist. No change in face, hairstyle, clothing, skin tone or age.

CAMERA LOCK: Fixed locked-off tripod shot. NO zoom, NO pan, NO tilt, NO dolly, NO handheld shake, NO camera cuts, NO scene changes. Framing is exactly the same as the reference image: waist-up, man centered horizontally in the lower two-thirds of the frame, head at the same height, same distance from camera, same scale. He does NOT step, sway, lean, shift or drift in any direction. Only natural movement of lips, eyebrows, head and hands.

POSE LOCK: The clip starts with his hands clasped in front of his waist, exactly as in the reference image. While speaking he makes small natural gestures (open palms, light pointing), and in the last 1 second he returns to the SAME clasped-hands pose, facing the camera, at the SAME position and scale as the first frame, so the next clip can continue seamlessly.

BACKGROUND LOCK: Same deep royal-blue gradient background as the reference image, with the same soft translucent circles and thin glowing light rings in the same positions, drifting only very slowly. Same clean studio lighting, same color grading and brightness throughout. No new objects.

TITLE CARD LOCK (must be IDENTICAL in every clip, never change): One frosted-glass rounded card in the upper third of the frame, horizontally centered, fixed size of 78% of the frame width and 11% of the frame height, top edge at 6% from the top of the frame. Same corner radius, same transparency and same glass style in every clip. Inside the card, a glossy 3D blue icon sits above the title, and the title is always exactly TWO lines, centered, in the SAME bold white geometric sans-serif font (Poppins Bold style), the SAME fixed font size, same line spacing, same letter spacing, same white color. Never shrink, enlarge, resize or restyle the text or the card to fit the words. The card fades in smoothly in the first second and then stays completely still until the end of the clip.

TEXT RULE: Show only the two-line title given in the clip block, spelled exactly as written, crisp and perfectly readable. No other words, no subtitles, no watermarks, no logos.

VOICE LOCK (identical in every clip): A single fixed narrator voice: an adult Indian male, around 30 years old, medium-deep baritone pitch, warm and smooth tone, calm and confident, friendly finance-teacher delivery. Clear standard Hindi accent with natural Hinglish, steady moderate pace of about 2 words per second, even volume, no emotional exaggeration, no change in pitch or character between clips. Use exactly the same voice, timbre, pitch, speed and accent as every other clip in this series. Do not change the voice. Speech starts about 0.3 seconds after the clip begins and ends about 0.7 seconds before it ends, leaving a calm pause at the end. No background music, no sound effects, no subtitles.
```

## CLIP BLOCK TEMPLATE (paste below the master prompt)

```text
CARD: Icon: a glossy 3D blue [ICON]. Title text, two lines exactly: line 1 "[LINE 1]", line 2 "[LINE 2]"
He says in Hindi: "[DIALOGUE, 18-24 words]"
```

## Message to give Claude after all 5 clips are ready

```text
Merge these 5 clips smoothly with no lag or jump between them. Trim silent gaps at the start and end of each clip, keep the audio in sync and use a clean transition. Then upscale the final video to 1080p (1080x1920).
```

## Tips

- Keep the reference image identical in every clip.
- Keep each dialogue 18-24 words so a clip stays within 8-10 seconds and the body does not drift.
- If a clip's position drifts, use the last frame of the previous clip as the starting image for the next clip.
- For a 100% same voice: replace the VOICE LOCK paragraph with `AUDIO: No voice, no speech, no music, completely silent video.`, remove the dialogue line, generate the full script once with a TTS tool, and give Claude the silent clips plus the audio to merge.
- For a 100% same card font: put `leave the title area completely empty` in the clip block and add titles in Canva/CapCut with one fixed font.
