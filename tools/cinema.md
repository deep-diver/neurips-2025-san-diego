# The 48-second conference tour

The San Diego tour follows the eleven camera moves in `conference-shot.mjs`. The two MP4 files use the same 2,880 rendered frames. The HEVC Main 10 file is 7680 × 4320. The H.264 High file is 3840 × 2160. Both are 60 fps, 16∶9, SDR BT.709 with stereo AAC at 48 kHz. Each scene starts a named chapter and a new closed group of pictures. The final two chapters use higher bitrates to preserve fine rigging, reflections and foliage.

## Capture

Use the project root on an Apple Silicon Mac with 8K HEVC hardware encoding, desktop Chrome, Node.js 22, the project dependencies and the Xcode command line tools. Set `FFMPEG` to an FFmpeg binary with zscale, hevc_videotoolbox, libx264 and AAC. The scripts default to the binary supplied by `imageio_ffmpeg` in `.venv`.

Choose a fresh scratch name in place of `tour8` for a new take. Run the first command and wait for its **Started** line. Run the second command in another terminal to encode each completed shot while capture continues. Once both have completed successfully, run the last command to assemble and check the two movies. It replaces the 4K and 8K files in `gallery`.

```sh
node tools/cinema.mjs tour8 7680 8 0.18 0-2879
node tools/cinema-encode.mjs tour8 --trim
node tools/cinema-finish.mjs tour8
```

Each packed 10-bit RGB frame occupies 132,710,400 bytes. The complete uncompressed take would occupy 356 GiB. With `--trim`, FFmpeg verifies both files for each shot before the encoder removes that shot's scratch frames. It keeps representative frames for comparison. The capture process stops if free space falls below 80 GiB. Allow extra space if encoding trails the renderer.

For a short proof, select frame numbers or inclusive ranges instead of the complete range. This command writes two frames of the poster scene to `tmp/proof`.

```sh
node tools/cinema.mjs proof 7680 8 0.18 1370-1371
```

To compare a new render of an individual scene, choose a new scratch directory and supply the complete frame range for that scene. For example, the terrace runs from frame 2202 through frame 2537.

```sh
node tools/cinema.mjs terrace 7680 8 0.18 2202-2537
node tools/cinema-encode.mjs terrace --scene=10
```

## What the camera records

- A dedicated Chrome profile loads the local scene. Vite applies the detail settings in `cinema-scene.mjs` only during capture. The interactive viewer keeps its existing graphics presets.
- The camera renders eight staggered positions per frame to an offscreen 8K target. The shutter covers 18% of one frame interval. The scene clock advances independently of the computer's rendering speed. Accumulation resets on every frame.
- The camera preserves the venue's tone mapping and color grade. The stage gets a 6400 × 3600 slide canvas and a 2240 × 1880 video relay. Nearby poster sheets use locally available prints. Original texture detail varies by source.
- The encoder converts the 10-bit RGB render to BT.709 video levels. The 4K version uses a Lanczos reduction of the same source. Neither version uses frame interpolation.
- The final mix uses `tmp/conference.f32` from `conference-mix.mjs`. If absent, the finishing script regenerates it from bundled audio. The voice is an AI summary of *Artificial Hivemind*, beginning at 30.98 seconds.
- `cinema-check.swift` decodes both films through AVFoundation. It checks picture size, SDR color tags, frame timing, repeated or empty images, chapter transitions, and the audio track format and duration.
