# PAD - Phuoc An Depot: Brand Identity Debut

Videos for PAD's new identity, built with [Remotion](https://www.remotion.dev).
All on-screen copy is Vietnamese.

| Composition             | Size      | FPS | Frames | Length | What it is |
| ----------------------- | --------- | --- | ------ | ------ | ---------- |
| `PADDebutFilm`          | 1080x1920 | 30  | 900    | 30 s   | Social logo debut, live-action AI footage (main version) |
| `PADDebutFilm-4x5`      | 1080x1350 | 30  | 900    | 30 s   | Same film for Facebook, Instagram, LinkedIn feed |
| `PADSocialDebut`        | 1080x1920 | 30  | 900    | 30 s   | Social logo debut, 2D (Reels, TikTok, Shorts) |
| `PADSocialDebut-4x5`    | 1080x1350 | 30  | 900    | 30 s   | Same film for Facebook, Instagram, LinkedIn feed |
| `PADBrandDebut`         | 1920x1080 | 30  | 1350   | 45 s   | Brand identity film (guideline walkthrough) |
| `PADBrandDebutVertical` | 1080x1920 | 30  | 1350   | 45 s   | Same, vertical |
| `PADLogoDebut`          | 1080x1920 | 30  | 900    | 30 s   | 3D style prototype (scenes 4 to 6 only) |
| `CncExplainer`          | 1920x1080 | 30  | 3394   | 113 s  | Unbranded explainer: how a CNC machine works (3D, Vietnamese narration) |
| `RailExplainer`         | 1920x1080 | 30  | 3396   | 113 s  | Unbranded explainer: CNC machining for rail (3D, English narration) |
| `RailExplainerTransMachine` | 1920x1080 | 30 | 3679 | 123 s | Same film with the Trans Machine logo, closing lines and contact card |

Both compositions use the same scenes. Every scene reads the frame size with
`useVideoConfig()` and switches to a vertical layout (60px margins instead of 120px).

## Commands

```console
npm install
npm run dev                                                 # Remotion Studio
npx remotion render PADDebutFilm out/PAD-debut-film-9x16.mp4
npx remotion render PADDebutFilm-4x5 out/PAD-debut-film-4x5.mp4
npx remotion render PADSocialDebut out/PAD-logo-debut-9x16.mp4
npx remotion render PADSocialDebut-4x5 out/PAD-logo-debut-4x5.mp4
npx remotion render PADBrandDebut out/pad-16x9.mp4
npx remotion render PADBrandDebutVertical out/pad-9x16.mp4
npm run lint                                                # ESLint + TypeScript
```

## Scenes

| #   | Scene                      | Frames      | File                                    |
| --- | -------------------------- | ----------- | --------------------------------------- |
| 1   | Signal                     | 0 to 90     | `src/scenes/Scene1Signal.tsx`           |
| 2   | Logo Construction (hero)   | 90 to 300   | `src/scenes/Scene2LogoConstruction.tsx` |
| 3   | Brand Idea                 | 300 to 450  | `src/scenes/Scene3BrandIdea.tsx`        |
| 4   | Color Palette              | 450 to 600  | `src/scenes/Scene4ColorPalette.tsx`     |
| 5   | Typography                 | 600 to 735  | `src/scenes/Scene5Typography.tsx`       |
| 6   | Graphic System and Pattern | 735 to 885  | `src/scenes/Scene6GraphicSystem.tsx`    |
| 7   | Icon System                | 885 to 1005 | `src/scenes/Scene7IconSystem.tsx`       |
| 8   | Applications Montage       | 1005 to 1230| `src/scenes/Scene8Applications.tsx`     |
| 9   | Outro                      | 1230 to 1350| `src/scenes/Scene9Outro.tsx`            |

All colours, fonts, timings, BPM, copy and asset names live in `src/brand.ts`.

## File tree

```
public/
  logo-vertical.svg          approved vertical lockup (groups: P, A, D, PHUOC_AN, DEPOT)
  logo-horizontal.svg        approved horizontal lockup (same groups)
  music.mp3                  PLACEHOLDER music bed, 120 BPM (replace)
  whoosh.mp3, hit.mp3,       PLACEHOLDER sound effects (replace)
  click.mp3
src/
  index.ts                   entry point
  Root.tsx                   registers both compositions, loads fonts
  PADBrandDebut.tsx          scene timeline and soundtrack
  brand.ts                   brand tokens, fonts, motion, timings, BPM, assets
  fonts.ts                   Montserrat + fallbacks, licensed fonts when present
  audio/Soundtrack.tsx       music with fades, whoosh/hit/click cues
  logo/
    paths.ts                 logo path data (wordmark traced from the artwork)
    monogram.ts              parametric P, A, D: primitive shape to final letter
    Logo.tsx                 LogoGroup (animatable) and static Logo
  components/
    RouteLines.tsx           route lines (60 degree kink, strokeDashoffset draw)
    ModuleBlock.tsx          parallelogram module blocks (-20 degree skew)
    GlassPanels.tsx          translucent parallax panels
    AccentDash.tsx           40x4 orange dash above headlines
    Headline.tsx             two-tone display headline with mask reveal
    SceneChrome.tsx          header logo, footer index label, page background
    ParaMask.tsx             parallelogram image mask
    Media.tsx                photo with Ken Burns, or built-in illustration
    TextEffects.tsx          type-on, letter fade, hex scramble
    BentoCollage.tsx         applications collage (Scene 8 and 9)
  illustrations/             vector stand-ins for photos and mockups, icons, pattern
  scenes/                    one component per scene
  transitions/skewedWipe.tsx custom @remotion/transitions presentation
  lib/                       layout, motion, geometry, montage timing, asset checks
```

## Assets to supply

The film renders out of the box. Each asset below is picked up automatically
as soon as the file is added to `public/` (checked with `getStaticFiles()`).

| File                                   | Used in           | Until supplied                         |
| -------------------------------------- | ----------------- | -------------------------------------- |
| `SVN-Harabaras.otf`                    | all headlines     | Be Vietnam Pro ExtraBold               |
| `UTM-Micra.ttf`                        | sub-headlines     | Chakra Petch SemiBold                  |
| `photo-modern.jpg`                     | Scene 3 card 1    | vector container stack                 |
| `photo-precise.jpg`                    | Scene 3 card 2    | vector container door close-up         |
| `photo-connected.jpg`                  | Scene 3 card 3    | vector aerial yard with route          |
| `photo-port.jpg`                       | Scene 3 backdrop  | vector port panorama                   |
| `app-stationery.jpg` ... `app-digital.jpg` | Scene 8       | vector mockups with the real logo      |

Both fallback fonts have full Vietnamese coverage. After adding the licensed
fonts, check the headline widths in the Studio (Scene 3, 4 and 6 headlines are
120px in landscape, 104px in vertical).

**Audio:** `music.mp3`, `whoosh.mp3`, `hit.mp3` and `click.mp3` are synthesized
placeholders so the edit can be timed and previewed. Replace them with licensed
audio using the same file names. If the new track is not 120 BPM, set `BPM` in
`src/brand.ts`; the Scene 8 montage cuts are derived from it and always land on
a beat.

## Logo

- `src/logo/monogram.ts` rebuilds P, A and D as exact geometry measured from the
  approved artwork. One parameter morphs each letter from its primitive shape
  (rounded rectangle, triangle) into the final letterform, which drives the
  construction in Scene 2.
- The PHUOC AN and DEPOT wordmarks are vector traces of the supplied artwork.
  If the original vector file is available, paste its path data into
  `src/logo/paths.ts` and the SVGs in `public/`.
- Grid used by the construction guides: x = monogram height / 3. Monogram
  height 3x, P stem x, monogram to wordmark 0.55x, PHUOC AN to DEPOT 0.4x.
- Only the full-colour and reversed (white + orange) versions are used. The
  logo is never rotated, recoloured or distorted after construction.

## Logo debut film (`PADDebutFilm`, live action)

The same 30 s cut, message and sound design as the 2D debut below, built on
footage generated in Higgsfield (keyframes from PAD's own fleet photos with GPT
Image 2.5, animated with Kling 3.0 Pro). The logo itself is never AI-made: on
drop 1 the orange box filling the frame match-cuts to the orange D, and the
camera pulls back to the exact vector logo.

| File in `public/debut/footage/` | Used for |
| --- | --- |
| `door.mp4` | Opening: doors unlock and open |
| `lane.mp4` | Fly-through between stacks, montage, drop 2 (until `convoy.mp4` exists) |
| `truck.mp4` | Three truck cuts, montage, drop 2 (until `convoy.mp4` exists) |
| `worker.mp4` | "TỪNG CON NGƯỜI.", montage |
| `stacker.mp4` | Reach stacker lifting a PAD box, montage |
| `orange-drop.mp4` | Box lowered onto camera; impact at 3.25 s lands on drop 1 |
| `aerial.mp4` | "CÙNG NHAU,", montage |
| `convoy.mp4` | Optional. When present it replaces the stand-ins on drop 2 |

Shot timing (clip start, speed, push and focus) is in `src/film/timeline.ts`.

## Social logo debut (`PADSocialDebut`, 2D)

30 seconds, cut to the supplied track (`public/debut/impact-reveal.mp3`,
100 BPM, beats every 18 frames, drops on frames 324 and 612). The message
follows the tagline LOGISTICS / PEOPLE / FORWARD TOGETHER:

> TỪNG CONTAINER. TỪNG CHUYẾN XE. TỪNG CON NGƯỜI. ĐỀU ĐƯỢC NÂNG TẦM.
> [logo] DIỆN MẠO MỚI. CÙNG NHAU, TIẾN VỀ PHÍA TRƯỚC.

| Time | Scene | File |
| --- | --- | --- |
| 0 to 2.2 s | Container doors unlock and swing open | `src/social/scenes/S01Doors.tsx` |
| 2.2 to 3.6 s | Fly-through of a container lane | `S02Corridor.tsx` |
| 3.6 to 4.8 s | Truck, three cuts on three accents | `S03Truck.tsx` |
| 4.8 to 6.0 s | Yard worker signalling | `S04Worker.tsx` |
| 6.0 to 8.4 s | Reach stacker skids in, picks up a box | `S05Stacker.tsx` |
| 8.4 to 14.4 s | Boxes build P and A, the orange D slams on drop 1, logo, "DIỆN MẠO MỚI" | `S06LogoBuild.tsx` |
| 14.4 to 18.0 s | Logo in the world, one shot per beat | `S07Montage.tsx` |
| 18.0 to 20.4 s | Yard lamps switch on, "CÙNG NHAU," | `S08Together.tsx` |
| 20.4 to 25.2 s | Drop 2, convoy, "TIẾN VỀ PHÍA TRƯỚC." | `S09Forward.tsx` |
| 25.2 to 30 s | End card | `S10EndCard.tsx` |

- `src/social/timeline.ts`: cue frames, scene ranges, copy, palette, machine
  colours and every sound-effect cue (frame, file, level).
- `src/social/art/`: blue-hour backdrop, perspective container lane, and the
  rigs (reach stacker with working boom and spreader, truck, worker, doors).
- Text stays inside the platform-safe band: 9:16 keeps clear of the top 250px,
  the bottom 400px and the right 150px.
- The reach stacker uses PAD's machine colours (red body, black boom). For a
  brand-colour machine, change `STACKER` in `timeline.ts`.

**Sound effects** in `public/debut/sfx/` are synthesized placeholders (25
files). Replace any of them with a licensed file of the same name; a missing
file is skipped, not an error.

## 3D style prototype (`PADLogoDebut`)

A separate 30 second, 9:16 film that debuts the new logo for Reels, TikTok and
Facebook, built in 3D with Three.js (`@remotion/three`). Message:
**"ĐIỂM TỰA CHO MỌI HÀNH TRÌNH"**.

Status: style prototype. Scenes 4 to 6 (7.0 s to 13.0 s) are built: the reach
stacker lifts the orange block, P and A drop on the snare hits, the D slams
down on drop 1, the container-letters carve into the monogram and a
dolly-zoom flattens them into the exact flat logo.

```console
npx remotion render PADLogoDebut out/debut-prototype.mp4 --frames=210-389
```

| Path | Content |
| --- | --- |
| `src/debut/config.ts` | Music cue frames (measured from the track), message, colours, world scale |
| `src/debut/three/` | Yard, instanced container stacks, reach stacker (with boom IK), container-letters, camera rig, dust |
| `src/debut/scenes/` | `HeroBuild` (3D), `LogoReveal` (2D handoff) |
| `public/debut/impact-reveal.mp3` | Music, 136 BPM |
| `public/debut/sfx/` | PLACEHOLDER sound effects, synthesized; replace with a licensed pack using the same names |

The 3D renders need WebGL; `remotion.config.ts` sets the `angle` OpenGL renderer.

## CNC explainer (`CncExplainer`)

"Máy CNC hoạt động thế nào?" One 3D milling machine, one real tool path, and a
Vietnamese narration that drives the timing.

```console
npx remotion render CncExplainer out/cnc-16x9.mp4
npx remotion render CncExplainer out/cnc-no-subs.mp4 --props='{"subtitles":false}'
```

| Path | Content |
| --- | --- |
| `scripts/cnc/script.json` | Narration text, one entry per line |
| `scripts/cnc/takes/`, `takes.json` | The narration as recorded: two long takes, one retake, and where each line starts and ends |
| `scripts/cnc/voice_takes.py` | Cuts the takes into `public/cnc/vo/` and writes `src/cnc/voice.json` |
| `scripts/cnc/voice.py` | Alternative: a free offline voice (Piper) |
| `scripts/cnc/sfx.py` | Synthesizes the music bed and effects in `public/cnc/sfx/` |
| `src/cnc/timeline.ts` | Turns the measured voice lengths into cue frames; a new voice retimes the film |
| `src/cnc/toolpath.ts` | The part, the tool path and its G-code |
| `src/cnc/rig.ts` | Machine position at every frame |
| `src/cnc/camera.ts` | Shots, and the projection that pins labels to the 3D scene |
| `src/cnc/three/`, `src/cnc/overlays/` | 3D machine, on-screen text and diagrams |
| `public/cnc/recap-*.jpg` | Stills from the film for the closing recap |

Voice: ElevenLabs, preset "Julian", generated through Higgsfield. It is an AI
voice, so follow each platform's rules on labelling AI content. If you switch to
the Piper voice instead, credit "VAIS-1000 (CC BY 4.0)" when publishing.
Music and effects are generated from scratch and need no licence.

With software WebGL, each browser renders 3D on about one CPU core. Rendering
separate `--frames` ranges side by side and joining them is much faster than
raising `--concurrency`.

## Rail explainer (`RailExplainer`)

"Look past the paint." A railcar turns see-through and its machined parts light
up. Then one axle is turned, one brake valve is milled and cut open, a casting
and a forging are finished only where they touch other parts, and three pins
show why size matters. Orange always marks a surface cut by CNC.

```console
npx remotion render RailExplainer out/rail-16x9.mp4
npx remotion render RailExplainer out/rail-no-subs.mp4 --props='{"subtitles":false}'
```

| Path | Content |
| --- | --- |
| `scripts/rail/script.json` | Narration text, one entry per line |
| `scripts/rail/takes/`, `takes.json` | The narration as recorded, and where each line starts and ends |
| `scripts/cnc/voice_takes.py rail` | Cuts the take into `public/rail/vo/` and writes `src/rail/voice.json` |
| `scripts/rail/sfx.py` | Synthesizes the music bed and effects in `public/rail/sfx/` |
| `src/rail/timeline.ts` | Cue frames, taken from the measured voice lengths |
| `src/rail/story.ts` | What moves when: train, scanner, lathe, mill, drills, air, pins |
| `src/rail/camera.ts` | Shots |
| `src/rail/three/`, `src/rail/overlays/` | 3D scenes and on-screen text |
| `src/lib/narration.ts`, `src/lib/shots.ts` | Timing and camera helpers shared with `CncExplainer` |

### Trans Machine version

`RailExplainerTransMachine` is the same film with `brand: true`: the logo over the
opening shot, three closing lines and a contact card while the train rolls past.
Every claim on the card comes from the company's own rail page and contact page
and lives in `src/rail/brand.ts`. The logo in `public/rail/` belongs to Trans
Machine Technologies.

Same voice and credits as above. The models are illustrative, not drawings of a
specific product. "0.001 in" is a common order of size for bearing seats, not a
quoted rail standard: use the tolerance on the part's own drawing.

## License

Remotion is free for individuals and companies of up to 3 people. Larger teams
need a company license: https://www.remotion.pro/license
