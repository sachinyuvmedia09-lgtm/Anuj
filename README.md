# Sachin Banjara portfolio

Open `index.html` directly. Design and Video are the two portfolio galleries. Home and Contact are in the shared navigation. About and Content remain available at their existing URLs. For an HTTP preview with cross-document transitions in supported browsers, run `python -m http.server 8000` from this folder and open `http://localhost:8000/`.

| Page | Content |
| --- | --- |
| `index.html` | Cinematic introduction, selected Design and Video work, and experience overview |
| `design.html` | 16:9 YouTube thumbnails |
| `video.html` | 16:9 landscape videos and 9:16 reels and shorts |
| `content.html` | YouTube publishing and educational campaign production |
| `about.html` | Professional experience, tools, education, and the portfolio introduction |
| `contact.html` | Email, phone, Instagram, Behance, location, and contact video |

The six pages share `styles.css` and `script.js`. The navigation is written directly into each page to support direct file access and static hosting. Set `aria-current="page"` on the matching header and mobile links when adding a page.

## Portfolio media

- **Home** shows five featured projects per format. Drag, swipe, or use the arrow keys on a focused carousel to browse. Dedicated pages use the same five-item loops and list the remaining projects below each carousel. Video format filters switch between landscape clips and reels and shorts.
- **Design** contains 18 thumbnails. Use the gallery to browse the artwork.
- **Video** contains 13 landscape videos and 14 reels and shorts, including motion work. Play clips directly in their tiles with native playback, volume, mute, and fullscreen controls.
- **Contact** offers direct ways to get in touch and a playable contact video.

Gallery filters display one format at a time. The URL hash remembers the selected format, and existing project links open the corresponding gallery. Without JavaScript, each page displays its default gallery and its direct file links. [ASSET_MANIFEST.json](ASSET_MANIFEST.json) records source dimensions, format, and preview assets.

Public derivatives are organized under `assets/design/`, `assets/video/`, and `assets/posters/`. Images use lazy WebP previews and full-resolution WebP copies. Video uses H.264 MP4 with fast-start metadata and lightweight WebP posters. Playback is requested only on demand. Compatible tracks were copied when re-encoding produced a larger file. The largest-resolution motion clips were scaled to fit 1080p landscape or vertical bounds while retaining their aspect ratios. The originals in Downloads are intact.

The web asset set is about **754 MB**, down from **956 MB** for the corresponding source files. This is the size on disk, not a page-load transfer. There are no video downloads on an initial page visit.

Layered Photoshop files that yielded distinct work were flattened for the gallery. The duplicate layered career export, the full carousel source sheet, After Effects project files and autosaves, editing sound effects, project footage, and downloaded reference material remain in the source folder. The separate `portrixe-enhanced/` project is independent of this portfolio.

## Git LFS and deployment

Portfolio MP4s are stored in Git LFS. Use `git lfs pull` after cloning if the files were not downloaded automatically. The Pages workflow fetches the videos and publishes the actual MP4s in its static artifact.


## Search and performance

`sitemap.xml` lists the six public pages. Each page declares its canonical URL. The homepage includes profile structured data. Update these absolute URLs if the site moves to another domain.

The site uses a local Manrope Latin WOFF2 font under the SIL Open Font License. Gallery cards use responsive WebP thumbnails. Image previews request the full-size artwork, and video files are requested only for playback. The homepage uses Canvas 2D particle typography on a pure-black background and a static heading for reduced motion.
