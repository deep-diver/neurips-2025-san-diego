# NeurIPS 2025 · San Diego in 3D

[Explore the live walkthrough](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/) · [한국어 안내](README.ko.md)

Walk through an independent, first-person reconstruction of the San Diego Convention Center during NeurIPS 2025. Start under the sails, find an accepted paper, walk to its poster board, or take a seat in an oral presentation room. Outside, follow the bayfront promenade or board the ferry toward Coronado.

[![The reconstructed Sails Pavilion at the San Diego Convention Center](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/pavilion.jpg)](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/)

## Explore the conference

- Browse 5,630 poster listings across six sessions and 87 oral presentations. Search by paper, author, topic, or board number.
- Zoom into available poster images, browse selected author slide decks, and save papers and notes in a notebook on your device.
- Listen to English or Korean AI-narrated research guides based on public abstracts. The paper view links to the original NeurIPS recordings where available.
- Visit the exhibition hall, Sails Pavilion, reception spaces, and San Diego Bay. The Ultra preset adds higher rendering resolution, more detailed shadows and reflections, and temporal anti-aliasing.

| Destination | Start here |
| --- | --- |
| Sails Pavilion | [Enter the conference](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/) |
| Exhibit hall | [Explore the booths](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/#expo) |
| Poster session | [Read poster #3610](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/#p119372) |
| Oral presentation | [Open the PlayerOne talk](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/#t118938) |
| Bayside terrace | [Look over San Diego Bay at sunset](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/#bay/sunset) |
| Ferry | [Step onto the deck](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/#ferry/sunset) |

## Run locally

Use **Node.js 22** and a browser with WebGL 2 and hardware acceleration. The checkout contains about **2.5 GB** of assets, including models, poster images, slide decks, and narration. A local build uses those files directly.

```sh
git clone https://github.com/deep-diver/neurips-2025-san-diego.git
cd neurips-2025-san-diego
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:5196/](http://127.0.0.1:5196/). The server listens on this machine. English is the default language. Press **H** and choose **Language → 한국어** to switch the interface, guide audio, and captions.

For the native app, use **macOS 14 or later** with the Xcode command line tools. After `npm ci`, run `npm run macos` and open the locally signed `NeurIPS 2025.app`.

## Controls

| Action | Control |
| --- | --- |
| Walk and look | **W A S D** to move, **Shift** to walk faster, drag to look, **L** for pointer lock |
| Explore | **E** to interact, **M** for the map, **T** to change sessions |
| Find and save papers | **/** for papers, **O** for talks, **X** for exhibitors, **B** for your notebook |
| Read a poster | Scroll or press **+** or **−** to zoom, drag to pan, **0** to fit |
| Hear a poster guide | **G** to start, **P** for a closer view of the presenter, **Z** to show the whole poster |
| Listen in a talk room | **Space** to pause or resume, **C** for captions, **1–3** for chapters, **S** for available author slides |
| Adjust graphics | **H** for settings and the Low, Balanced, High, and Ultra presets |

On touchscreens, use the left stick to walk, drag to look, and pinch an open poster to read the details.

## Development

- `npm run dev` starts the Vite development server.
- `npm run validate` checks TypeScript, runs the automated tests and animation checks, and builds the web app.
- `npm run test:browser` runs the interactive walkthrough checks with an installed copy of Chrome.
- The [camera and encoding notes](tools/cinema.md) cover rendering the 48-second tour in 4K and 8K.

The web app is in [src](src), the macOS wrapper is in [native](native), and the build assets are in [static](static) and [content](content). Build, validation, and asset preparation tools live in [tools](tools).

## Sources and attribution

The official San Diego program supplies the paper titles, authors, session times, and board assignments. Venue plans and public reference material informed the 3D reconstruction. Walking distances and some placements are approximate. Attendees and presenters are simulated, and the synthesized guides summarize research in their own words. [Official conference program](https://neurips.cc/virtual/2025/loc/san-diego/papers.html)

Research materials, logos, and third-party assets retain their respective rights and terms. The credits identify the original sources and asset licenses. [Credits and sources](https://neurips-2025-san-diego.chansung18797164.chatgpt.site/credits.html) · [Local credits](static/credits.html) · [Third-party notices](static/notices.txt)
