# PixelReel

Make a vertical video where coloured particles rise from scrolling JavaScript, form each picture, then resolve into a clear photo. A blue butterfly follows the reveal. All editing and rendering happen locally.

## Fast start on Windows

1. Extract the entire ZIP. Double-click **index.html** (also works standalone) in desktop Chrome or Edge.
2. Use the **Photos** file picker or drop images into the page. Your first photo replaces the built-in demo. Use the arrows to change the order and × to remove a photo.
3. Use **Soundtrack** to select a local audio file or optionally drag it onto the page and choose its starting second. Set seconds per photo, the code label, framing and butterfly.
4. Press **Preview**. The slider lets you inspect individual frames. Preview starts from the beginning.
5. Click **Export video**, leave the tab visible and wait for **Save MP4** or **Save WebM**. Save before changing settings or closing the page.

No account or install is required for this path. Browser settings reset on reload. The browser records in real time. On slower devices use the command below for consistent frame timing. If the soundtrack ends early the rest is silent.

## Full HD MP4 in VS Code

Use this separate workflow for predictable 1080 × 1920, 30 fps H.264 output. It reads local folders, independently of browser selections.

1. Install Node.js 20 or newer with npm. Open this folder in VS Code.
2. Add photos to **photos/** as 01.jpg, 02.jpg, etc. JPG, PNG and WebP are supported. Files are sorted by name in numeric order.
3. Optionally add one MP3, WAV, M4A, AAC, OGG, FLAC or MP4 with audio to **music/**. Only the first matching file is used.
4. Change **settings.json** if needed. In Terminal run the following commands.

```sh
npm install
npm test
npm run render
```

The first install downloads the canvas and FFmpeg dependencies. Subsequent renders only need `npm run render`. Find the new MP4 in **output/**. If you have FFmpeg on PATH and its automatic download fails, use PowerShell:

```powershell
npm install --ignore-scripts
$env:FFMPEG_PATH = "ffmpeg"
npm run render
```

| Setting | Effect |
|---|---|
| seconds | 2 to 15 seconds per photo, including the reveal |
| start | Seconds to skip at the start of the soundtrack |
| title | Label above the scrolling code, up to 32 characters |
| fit | contain (default) preserves every edge without zoom, with warm ivory padding. cover crops to a square and slowly zooms in |
| wings | true shows the butterfly, false hides it |

For example, 8 photos at 3.5 seconds give a 28-second reel. Use shorter batches for large collections. The animation samples existing images. It does not generate faces or automatically detect musical beats.

## Source

- engine.js samples each image into 32,400 coloured points and draws the animation.
- editor.js and index.html handle local files, preview and browser recording.
- demo.js contains one generated sample illustration. No soundtrack is bundled.
- render.cjs streams uncompressed frames to FFmpeg.
- test.cjs checks timing and final image clarity.

The Git ignore rules exclude local photos, music, exports and dependencies. When publishing, check the staged files first. Avoid uploading a filled project folder through a web form.
After editing template.html or the JavaScript files, run `node bundle.cjs` to regenerate the self-contained index.html.
