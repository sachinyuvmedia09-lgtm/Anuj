# Portrixe cinematic motion update

Open `index.html` directly, or run `python -m http.server 8000 --directory portrixe-enhanced` from the workspace root and open http://localhost:8000. The site uses static HTML, CSS, and JavaScript with relative local paths, so the folder can serve as a GitHub Pages publishing root. Its fonts and original imagery still load from their existing external hosts.

## Changes by file

- `index.html` retains the Portrixe content and original asset URLs. It adds an inline SVG filter, marquee heading semantics, and mobile navigation styles for browsers with JavaScript disabled.
- `styles.css` defines the timing and easing, masked reveals, mobile menu transitions, dialog transitions, and reduced-motion and narrow-screen fallbacks.
- `script.js` implements the effects using browser APIs. It adds no runtime dependencies.
- `screenshots/` contains matched before and after captures from the repository's original Portrixe revision and the enhanced version. The hero captures use reduced motion to hold the first slide at both viewport sizes.

## React Bits references and adaptations

| Area | Adaptation |
| --- | --- |
| Hero slideshow | Morph Slider inspired the crossfade with restrained displacement. An inline SVG filter adds a brief ripple on eligible desktop devices. The existing CSS crossfade handles mobile and unsupported environments. Manual dots, keyboard controls, touch swipes, and autoplay pause are available. |
| Hero and footer type | Split Text inspired masked character reveals. Clipped overlays use measured text ranges so the underlying type keeps its original kerning and trademark. |
| About and testimonial | Scroll Reveal inspired interpolated word opacity and lift in the About heading, plus a masked reveal for the quotation. Animated Content inspired the portrait and supporting content transitions. |
| Statistics | Counter inspired independent vertical digit tapes. The original values and suffixes remain in place. |
| Expertise | Scroll Stack inspired the sticky deck. Its scroll distance follows the viewport, card height, and card count. Narrow screens and reduced-motion users get cards in normal document flow. |
| Projects, awards, and insights | Animated Content inspired masks, staggered details, and restrained hover. The project dialog uses native focus management and animated entry and exit. Image Trail was reviewed and omitted to keep the gallery heading clear. |
| Primary links | Magnet inspired movement of the visual label within a stationary link target. |
| Mobile navigation | Staggered Menu inspired the sequential link transitions. The menu locks body scrolling, traps focus, and supports Escape and focus restoration. |
| Contact | Scroll Velocity inspired playback-rate changes on a seamless, same-direction loop with a manual pause control. |

The effects were implemented with browser APIs using the upstream implementations as motion references. No React Bits source, React, GSAP, or WebGL runtime was added. [React Bits source](https://github.com/DavidHDev/react-bits) · [License](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)

## Validation

Edge passed checks at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, and 2560 px for page overflow, hero heading fit, and uncaught JavaScript errors. Interaction checks covered mobile navigation and focus return, manual hero navigation, project dialog and Escape focus return, rolling counter markup, and reduced-motion and JavaScript-disabled content fallbacks. All content images checked at 1440 px decoded successfully.

During a 120-frame scripted Expertise scroll in headless Edge at 1440 px, the median animation-frame interval was 16.7 ms and the 95th percentile was 16.9 ms. This measures one desktop run. It does not establish a frame-rate target on physical mobile devices or in other browsers.

## Content to verify

The original award and Insights cards point to the contact section. Their awards and article claims, the testimonial attribution, and the business statistics were retained as supplied and have not been independently verified.
