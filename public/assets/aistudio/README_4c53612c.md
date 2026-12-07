# CODE RED — Combat Medic (Babylon.js browser prototype)

An original playable first-person 3D medical rescue mission built with Babylon.js, HTML, CSS, and JavaScript.

## What's implemented

- Full-screen Babylon.js 3D urban rescue area with buildings, lighting, barriers, dust, and helicopter extraction landmark
- First-person mouse-look, WASD, Shift sprint, collider-enabled movement
- Radio briefing, mission timer, objectives, E interactions and medical-kit menu
- Casualty assessment; a simplified patient-state model tracking blood volume, pulse, BP and SpO₂
- Choice consequences: hemorrhage control versus premature suturing/IV selection
- Extraction, scoring, debrief and replay

## What's NOT implemented yet

- Full playable missions 2–5 (CPR, IV, emergency medication, wound care/multi-casualty). These are specified for Google AI Studio in GOOGLE_AI_STUDIO_PROMPT.txt.
- Professional character models, animation, voice acting, combat, advanced terrain or validated clinical physiology.

This is a student-friendly proof of concept, NOT an AAA game or validated medical training tool.

## Run locally

Internet is needed for the Babylon.js CDN scripts and a particle texture.

Option A: Open `index.html` in Chrome or Edge. Depending on browser security settings, pointer lock or asset loading might work better when served by HTTP.

Option B (recommended): In this directory, run:

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080` in Chrome or Edge.

## Controls

WASD = move; mouse = look; Shift = sprint; E = assess/interact/extract; M = medical kit; Esc = release mouse.

## Use with Google AI Studio

1. Visit https://aistudio.google.com/ and open Build mode.
2. Import or attach `index.html` (and optionally `GOOGLE_AI_STUDIO_PROMPT.txt`) if the interface permits. Otherwise paste the prompt into Build mode first, then give the project the code in a follow-up request.
3. Paste the contents of `GOOGLE_AI_STUDIO_PROMPT.txt`.
4. Tell AI Studio to preserve Babylon.js and to make Mission 1 playable before expanding Missions 2–5.
5. Run and test the app after every modification. Use specific follow-up prompts to report issues.

Google AI Studio may scaffold React by default; it must still use Babylon.js to render the 3D canvas.

## Medical accuracy note

Values and time evolution are illustrative. Severe blood loss may impair oxygen delivery even if pulse oximetry reads normal. Bleeding control does not restore already lost blood. The game does not provide real-world treatment instructions.
