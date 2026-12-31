# Sachin Banjara portfolio

Open `index.html` directly. Home, Design, Video, and Content are independent static pages linked through the shared header and footer. For an HTTP preview with cross-document transitions in supported browsers, run `python -m http.server 8000` from this folder and open `http://localhost:8000/`.

| Page | Content |
| --- | --- |
| `index.html` | Existing homepage, experience, tools, education, and contact, with selected Design, Video, and Content summaries |
| `design.html` | Campaign visuals, thumbnails, branding, social graphics, and freelance design experience |
| `video.html` | Educational and promotional editing, freelance video, and motion graphics experience |
| `content.html` | Content planning and campaign collaboration, YouTube metadata, and social media experience |

The four pages share `styles.css` and `script.js`. The navigation is written directly into each page to support direct file access and static hosting. Set `aria-current="page"` on the matching header, mobile, and footer links when adding a page.

## Portfolio media

- **Home** shows three selected previews per category and links to the introduction and contact videos.
- **Design** contains 18 YouTube thumbnails and 8 social design pieces, including the three Aarambh carousel slides. Open any artwork for a full-resolution preview.
- **Video** contains 27 playable clips grouped by featured projects, shorts, editing, trailers, client work, motion work, samples, and portfolio introductions. Play clips manually in the preview with native playback, volume, mute, and fullscreen controls.
- **Content** connects four matching video and thumbnail packages and links to the Aarambh and career guidance work in Design.

Public derivatives are organized under `assets/design/`, `assets/video/`, and `assets/posters/`. Images use lazy WebP previews and full-resolution WebP copies. Video uses H.264 MP4 with fast-start metadata and lightweight WebP posters. Playback is requested only on demand. Compatible tracks were copied when re-encoding produced a larger file. The largest-resolution motion clips were scaled to fit 1080p landscape or vertical bounds while retaining their aspect ratios. The originals in Downloads are intact.

The web asset set is about **754 MB**, down from **956 MB** for the corresponding source files. This is the size on disk, not a page-load transfer. Across all 26 designs, the small preview files add up to about 1.6 MB before browser caching. There are no video downloads on an initial page visit.

Layered Photoshop files that yielded distinct work were flattened for the gallery. The duplicate layered career export, the full carousel source sheet, After Effects project files and autosaves, editing sound effects, project footage, and downloaded reference material remain in the source folder. The separate `portrixe-enhanced/` project is independent of this portfolio.

## Git LFS and deployment

Portfolio MP4s are stored in Git LFS. Use `git lfs pull` after cloning if the files were not downloaded automatically. The Pages workflow fetches the videos and publishes the actual MP4s in its static artifact.
