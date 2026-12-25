<img src="assets/icon.svg" width="64" height="64" alt="">

# Underbridge Concerts

[Open the concert](https://afloresescarcega.github.io/underbridge-concerts/)

A solo saxophone carries through a stone arcade over the water. The lanterns, reflections and small trails of light follow the sound. The viewpoint stays still until you turn your head or drag the scene.

## Apple Vision Pro

1. Open the [live site](https://afloresescarcega.github.io/underbridge-concerts/) directly in Safari.
2. Choose **Enter VR** and allow immersive access. The concert starts as you enter.
3. Look around from the circular landing. Pinch anywhere to bring the panel back, then look at a control and pinch to select it. You can pause, change the scene, adjust the volume or leave VR. Exiting pauses playback.

To listen in a window, choose **Play**. If **Enter VR** shows instructions, the browser has no available immersive session. See Apple's [WebXR walkthrough for visionOS](https://developer.apple.com/videos/play/wwdc2024/10066/).

## Listening in a window

Drag to look around. The controls fade away during playback and return on a tap, pointer movement or key press. **Scenes** opens the four views. **Concert settings** adjusts volume, bridge reverb, background sound, automatic changes and light trails. Settings stay in local browser storage where available. Reduced motion turns off trails by default and shortens transitions.

| Key | Control |
| --- | --- |
| Space | Play or pause |
| Left / right arrow | Previous or next landscape |
| M | Mute or restore the volume |
| R | Recenter the view |
| F | Toggle full screen where supported |
| Escape | Dismiss an open dialog |

## How it changes

The player builds each set from 111 complete passages edited from 17 original Sound-generated solo performances, with 19 minutes 23 seconds of recorded material. It often continues into the next phrase of the same take. Each set uses the full collection once, with a 55-passage gap before a repeat even when sets change. The order and spaces between phrases vary. Three clips are buffered at a time. Playback needs a network connection for uncached passages.

The music is generated in advance. The browser plays the recorded performances at their original pitch. The Web Audio mix sends the dry saxophone through three early reflections and a 4.26-second stereo convolution response. Turning your head changes the position of the direct sound while the reflections surround you. **Bridge reverb** adjusts the additional reflections. **Ambient sound** controls a separate river recording. The uploaded reference video and its soundtrack are absent from the build.

The four landscapes are imagined views inspired by Lake Como, the Hudson River, Lofoten and Lake Kawaguchi. Three.js renders the vaults, landing, lanterns and water. Pairs of [generated panoramas](ART.md) cover the horizon. Wind, rain, snow, petals, passing birds, northern lights and the motion of the water are animated as you watch. Automatic changes start roughly every two minutes, favoring a lull in the music. Choosing a view leaves the concert playing.

## Development

Use Node.js 24 and npm.

```sh
npm ci --ignore-scripts
npm run dev
```

`npm test` checks the audio library and repeat rules. `npm run build` runs the type checker and writes a static site with relative URLs to `dist/`. To run the full production build and browser checks locally, install the two browser engines first.

```sh
npx playwright install chromium webkit
npm run check
```

The browser tests run under the GitHub Pages project path. The XR tests simulate two eyes and transient pinch input while the actual Three.js renderer and audio graph run. A physical headset is still needed to evaluate comfort, audio localization, permission prompts and real hand input. Run the same checks against the published build with the following command.

```sh
CONCERT_URL=https://afloresescarcega.github.io/underbridge-concerts/ npm run test:browser
```

## Publishing

[Publish concert](.github/workflows/pages.yml) installs locked dependencies, runs the library tests, builds the site and deploys only `dist/` on pushes to `main`. The GitHub Pages source is GitHub Actions. All runtime assets are served from the same origin. No accounts or API keys are needed to listen.

The project uses [Three.js](https://threejs.org/) and local copies of [DM Sans](public/DM-Sans-OFL.txt) and [Instrument Serif](public/Instrument-Serif-OFL.txt). The build also writes dependency licenses to `dist/licenses.md`.
