// Cross-document transitions require a web origin. File URLs keep normal navigation.
if (location.protocol === "http:" || location.protocol === "https:") {
  const pageTransitions = document.createElement("style");
  pageTransitions.media = "(prefers-reduced-motion: no-preference)";
  pageTransitions.textContent = "@view-transition { navigation: auto; }";
  document.head.append(pageTransitions);
  window.addEventListener("pagereveal", (event) => {
    event.viewTransition?.ready.catch(() => {});
  });
}

const mobile = matchMedia("(max-width: 900px)");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value) => Math.min(1, Math.max(0, value));
const ease = (value) => value * value * (3 - 2 * value);

function focusSection(link) {
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

function observeViewport(element, callback, options) {
  if (!element || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(([entry]) => callback(entry.isIntersecting, observer), options);
  observer.observe(element);
}

function initNavigation() {
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.querySelector(".mobile-menu");
  if (!menuToggle || !mobileMenu) return;
  const main = document.querySelector("main");
  const footer = document.querySelector("footer");
  const brand = document.querySelector(".brand");
  const skipLink = document.querySelector(".skip-link");
  const menuLinks = [...mobileMenu.querySelectorAll("a")];
  if (!menuLinks.length) return;

  function setMenu(open) {
    menuToggle.classList.toggle("is-open", open);
    mobileMenu.classList.toggle("is-open", open);
    mobileMenu.inert = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", open);
    if (main) main.inert = open;
    if (footer) footer.inert = open;
    if (brand) brand.inert = open;
    if (skipLink) skipLink.inert = open;
  }

  mobileMenu.inert = true;
  menuToggle.hidden = false;
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    setMenu(!open);
    if (!open) menuLinks[0].focus({ preventScroll: true });
  });
  mobileMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setMenu(false);
    if (link.pathname === location.pathname && link.hash) focusSection(link);
    else menuToggle.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (event) => {
    if (!mobileMenu.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      setMenu(false);
      menuToggle.focus();
    }
    if (event.key !== "Tab") return;
    const lastLink = menuLinks.at(-1);
    if (event.shiftKey && document.activeElement === menuToggle) {
      event.preventDefault();
      lastLink.focus();
    } else if (!event.shiftKey && document.activeElement === lastLink) {
      event.preventDefault();
      menuToggle.focus();
    }
  });
  mobile.addEventListener("change", () => setMenu(false));
}

function initHeroSlideshow() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const slides = [...hero.querySelectorAll(".hero-slide")];
  const dots = [...hero.querySelectorAll(".hero-dots button:not(.hero-pause)")];
  const pauseButton = hero.querySelector(".hero-pause");
  const slideControls = hero.querySelector(".hero-dots");
  if (!slides.length || dots.length !== slides.length || !pauseButton || !slideControls) return;
  slideControls.hidden = false;
  let activeSlide = 0;
  let slideshowTimer = 0;
  let slideshowPaused = false;
  let heroVisible = true;
  let controlsFocused = false;
  let requestedSlide = 0;
  const slideLoads = new Map();

  function prepareSlide(slide) {
    if (!slide.dataset.image) return Promise.resolve(true);

    if (!slideLoads.has(slide)) {
      const source = slide.dataset.image;
      const image = new Image();
      image.src = source;
      const ready = image.decode().then(() => {
        slide.style.setProperty("--image", `url("${source}")`);
        delete slide.dataset.image;
        slideLoads.delete(slide);
        return true;
      }, () => {
        slideLoads.delete(slide);
        return false;
      });
      slideLoads.set(slide, ready);
    }

    return slideLoads.get(slide);
  }

  function canRotate() {
    return !slideshowPaused && !motion.matches && !document.hidden && heroVisible && !controlsFocused;
  }

  async function showSlide(index, automatic = false) {
    const request = ++requestedSlide;
    const ready = await prepareSlide(slides[index]);
    if (!ready || request !== requestedSlide || (automatic && !canRotate())) return;
    if (index !== activeSlide) document.body.classList.remove("has-entrance");
    activeSlide = index;
    slides.forEach((slide, slideIndex) => slide.classList.toggle("is-active", slideIndex === index));
    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === index;
      dot.classList.toggle("is-active", active);
      if (active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function scheduleSlide() {
    clearTimeout(slideshowTimer);
    if (!canRotate()) return;
    slideshowTimer = setTimeout(async () => {
      await showSlide((activeSlide + 1) % slides.length, true);
      scheduleSlide();
    }, 6500);
  }

  function setCarouselPaused(paused) {
    slideshowPaused = paused;
    pauseButton.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    pauseButton.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
    scheduleSlide();
  }

  dots.forEach((dot, index) => dot.addEventListener("click", () => {
    setCarouselPaused(true);
    showSlide(index);
  }));
  pauseButton.addEventListener("click", () => setCarouselPaused(!slideshowPaused));
  pauseButton.hidden = motion.matches;
  slideControls.addEventListener("keydown", (event) => {
    const focusedIndex = dots.indexOf(event.target);
    if (focusedIndex === -1 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();

    const step = event.key === "ArrowLeft" ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End"
      ? dots.length - 1 : (focusedIndex + step + dots.length) % dots.length;
    dots[next].focus({ preventScroll: true });
    dots[next].click();
  });
  slideControls.addEventListener("focusin", () => {
    controlsFocused = true;
    scheduleSlide();
  });
  slideControls.addEventListener("focusout", (event) => {
    if (slideControls.contains(event.relatedTarget)) return;
    controlsFocused = false;
    scheduleSlide();
  });
  document.addEventListener("visibilitychange", () => {
    scheduleSlide();
  });
  scheduleSlide();

  motion.addEventListener("change", () => {
    pauseButton.hidden = motion.matches;
    scheduleSlide();
  });
  observeViewport(hero, (visible) => {
    heroVisible = visible;
    scheduleSlide();
  });

  const surface = hero.querySelector(".hero-media");
  let touchStart = null;
  surface?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.isPrimary) touchStart = [event.clientX, event.clientY];
  }, { passive: true });
  surface?.addEventListener("pointercancel", () => { touchStart = null; });
  surface?.addEventListener("pointerup", (event) => {
    if (!touchStart || event.pointerType !== "touch") return;
    const [startX, startY] = touchStart;
    touchStart = null;
    const x = event.clientX - startX;
    const y = event.clientY - startY;
    if (Math.abs(x) < 48 || Math.abs(x) < Math.abs(y) * 1.5) return;
    const step = x < 0 ? 1 : -1;
    setCarouselPaused(true);
    showSlide((activeSlide + step + slides.length) % slides.length);
  }, { passive: true });
}

function initDragGalleries() {
  const galleries = [...document.querySelectorAll("[data-drag-gallery]")];
  for (const template of document.querySelectorAll("template")) {
    galleries.push(...template.content.querySelectorAll("[data-drag-gallery]"));
  }

  for (const gallery of galleries) {
    const cards = [...gallery.children];
    if (cards.length < 2) continue;

    const links = cards.map(card => card.querySelector("a"));
    const count = cards.length;
    const wrap = value => ((value % count) + count) % count;
    const relative = value => wrap(value + count / 2) - count / 2;
    let position = 0;
    let width = 0;
    let step = 1;
    let frame = 0;
    let inView = false;
    let destination;
    let gesture;
    let suppressClick = false;
    let active = -1;

    gallery.classList.add("is-curved");

    function render() {
      const center = wrap(Math.round(position));
      // At the modular seam, the card has already cleared the viewport on either side.
      const reach = (gallery.clientWidth + width) / (2 * step);
      cards.forEach((card, index) => {
        const offset = relative(index - position);
        const distance = Math.abs(offset);
        const visible = distance < reach;
        card.style.visibility = visible ? "visible" : "hidden";
        card.style.setProperty("--card-blur", `${Math.min(distance * 2.6, 3.5)}px`);
        card.style.setProperty("--card-x", `${offset * step}px`);
        card.style.setProperty("--card-y", `${Math.min(distance ** 1.65, 3) * Math.min(width * .075, 56)}px`);
        if (visible) card.style.zIndex = String(100 - Math.round(distance * 10));
      });
      if (center !== active) {
        active = center;
        links.forEach((link, index) => { if (link) link.tabIndex = index === active ? 0 : -1; });
      }
    }

    function announceCenter() {
      gallery.dispatchEvent(new CustomEvent("gallery-settled", {
        bubbles: true, detail: cards[wrap(Math.round(position))]
      }));
    }

    function measure() {
      width = cards[0].getBoundingClientRect().width;
      if (!width) return;
      step = width + parseFloat(getComputedStyle(gallery).columnGap);
      render();
      if (!gesture && destination === undefined) announceCenter();
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      destination = undefined;
    }

    function settle(target, velocity = 0) {
      stop();
      const start = position;
      const distance = target - start;
      if (motion.matches || !inView || Math.abs(distance) < .002) {
        position = wrap(target);
        render();
        announceCenter();
        return;
      }

      destination = target;
      const duration = Math.min(850, 340 + Math.abs(distance) * 115);
      const slope = Math.min(2.8, Math.max(0, velocity * duration / distance));
      const started = performance.now();

      function advance(now) {
        if (!gallery.isConnected || !inView) {
          position = wrap(target);
          stop();
          return;
        }
        const t = motion.matches ? 1 : Math.min(1, (now - started) / duration);
        // A cubic with measured release speed and zero velocity at the final position.
        const progress = t * (slope + t * (3 - 2 * slope + t * (slope - 2)));
        position = t === 1 ? wrap(target) : start + distance * progress;
        render();
        if (t < 1) frame = requestAnimationFrame(advance);
        else {
          stop();
          announceCenter();
        }
      }

      frame = requestAnimationFrame(advance);
    }

    gallery.addEventListener("gallery-center", event => {
      const index = cards.indexOf(event.detail);
      if (index < 0) return;
      stop();
      position = index;
      measure();
    });

    gallery.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      const video = event.target.closest("video");
      if (video && (document.fullscreenElement || event.clientY >= video.getBoundingClientRect().bottom - 54)) return;
      stop();
      suppressClick = false;
      gesture = {
        id: event.pointerId, x: event.clientX, y: event.clientY, start: position,
        dragging: false, samples: [{ x: event.clientX, time: event.timeStamp }]
      };
    });

    gallery.addEventListener("pointermove", event => {
      if (gesture?.id !== event.pointerId) return;
      const dx = gesture.x - event.clientX;
      const dy = gesture.y - event.clientY;
      if (!gesture.dragging) {
        if (Math.abs(dy) >= 8 && Math.abs(dy) > Math.abs(dx)) { gesture = undefined; return; }
        if (Math.abs(dx) < 8) return;
        gesture.dragging = true;
        gallery.setPointerCapture(event.pointerId);
        gallery.classList.add("is-dragging");
        gallery.dispatchEvent(new Event("gallery-moving", { bubbles: true }));
      }
      if (event.cancelable) event.preventDefault();
      position = gesture.start + dx / step;
      gesture.samples.push({ x: event.clientX, time: event.timeStamp });
      gesture.samples = gesture.samples.filter(sample => event.timeStamp - sample.time <= 100);
      if (!frame && inView) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          render();
        });
      }
    });

    function finish(event) {
      if (gesture?.id !== event.pointerId) return;
      let velocity = 0;
      if (gesture.dragging) {
        suppressClick = true;
        gallery.classList.remove("is-dragging");
        const first = gesture.samples[0];
        const last = gesture.samples.at(-1);
        if (event.type === "pointerup" && event.timeStamp - last.time < 90) {
          velocity = (first.x - event.clientX) / (step * Math.max(16, event.timeStamp - first.time));
        }
      }
      gesture = undefined;
      const projected = motion.matches ? 0 : Math.max(-2.5, Math.min(2.5, velocity * 220));
      settle(Math.round(position + projected), velocity);
    }

    gallery.addEventListener("pointerup", finish);
    gallery.addEventListener("pointercancel", finish);
    gallery.addEventListener("lostpointercapture", event => {
      if (event.target === gallery) finish(event);
    });
    gallery.addEventListener("pointerleave", event => {
      if (gesture && !gesture.dragging) finish(event);
    });
    gallery.addEventListener("dragstart", event => event.preventDefault());
    gallery.addEventListener("click", event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true });

    gallery.addEventListener("keydown", event => {
      if (event.target.closest("video") || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      gallery.dispatchEvent(new Event("gallery-moving", { bubbles: true }));
      event.preventDefault();
      if (event.target !== gallery) gallery.focus({ preventScroll: true });
      settle(Math.round(position) + (event.key === "ArrowRight" ? 1 : -1));
    });

    gallery.addEventListener("gallery-layout", measure);
    new ResizeObserver(measure).observe(gallery);
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        measure();
      } else {
        if (destination !== undefined) position = wrap(destination);
        stop();
      }
    });
    visibility.observe(gallery);
    measure();
  }
}

function initFormatGallery() {
  const gallery = document.querySelector("[data-format-gallery]");
  if (!gallery) return;

  const nav = gallery.querySelector(".format-nav");
  const outlet = gallery.querySelector("[data-format-outlet]");
  const links = [...nav.querySelectorAll("a")];
  const panels = new Map();
  const projects = new Map();
  const sources = [outlet, ...[...gallery.querySelectorAll("template")].map(template => template.content)];

  for (const source of sources) {
    const panel = source.querySelector(".format-panel");
    panels.set(panel.dataset.format, panel);
    for (const project of panel.querySelectorAll("figure[id]")) {
      projects.set(project.id, panel.dataset.format);
    }
  }

  const aliases = new Map((gallery.dataset.formatAliases || "").split(" ").filter(Boolean).map(pair => pair.split(":")));
  const defaultFormat = outlet.firstElementChild.dataset.format;

  function showFormat() {
    const hash = location.hash.slice(1);
    const format = panels.has(hash) ? hash : projects.get(hash) || aliases.get(hash) || defaultFormat;
    const panel = panels.get(format);
    if (outlet.firstElementChild !== panel) {
      outlet.dispatchEvent(new Event("gallery-moving", { bubbles: true }));
      outlet.replaceChildren(panel);
      panel.querySelector("[data-drag-gallery]")?.dispatchEvent(new Event("gallery-layout"));
    }

    for (const link of links) {
      if (link.hash === "#" + format) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }

    if (projects.has(hash) || aliases.has(hash)) {
      const destination = document.getElementById(hash) || nav;
      destination.closest("[data-drag-gallery]")?.dispatchEvent(new CustomEvent("gallery-center", { detail: destination }));
      requestAnimationFrame(() => destination.scrollIntoView({ behavior: "instant", block: "start" }));
    }
  }

  showFormat();
  nav.hidden = false;
  window.addEventListener("hashchange", showFormat);
}

function initInlineVideo() {
  if (!document.querySelector(".video-frame")) return;
  const player = document.createElement("video");
  player.className = "inline-player";
  player.controls = true;
  player.playsInline = true;
  player.preload = "none";
  let playingFrame;
  let trigger;
  let autoFrame;
  let autoVisible = false;

  function stop() {
    if (!playingFrame) return;
    if (playingFrame !== autoFrame) visibility.unobserve(playingFrame);
    player.pause();
    player.removeAttribute("src");
    player.removeAttribute("poster");
    player.load();
    player.remove();
    playingFrame.classList.remove("is-playing");
    trigger.removeAttribute("aria-hidden");
    playingFrame = trigger = undefined;
  }

  function start(link, autoplay) {
    const frame = link.parentElement;
    if (frame === playingFrame) return;
    stop();
    trigger = link;
    playingFrame = frame;
    player.muted = autoplay;
    player.setAttribute("aria-label", link.getAttribute("aria-label").replace("Play video: ", ""));
    player.poster = link.dataset.poster || link.querySelector("img").src;
    player.src = link.href;
    frame.append(player);
    frame.classList.add("is-playing");
    link.setAttribute("aria-hidden", "true");
    visibility.observe(frame);
    player.play().catch(() => {});
  }

  function autoplayCentered() {
    if (autoVisible && autoFrame?.isConnected && !document.hidden && !playingFrame) {
      start(autoFrame.querySelector("a"), true);
    }
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === autoFrame) autoVisible = entry.intersectionRatio >= .4;
      if (entry.target === playingFrame && !entry.isIntersecting) stop();
    }
    autoplayCentered();
  }, { threshold: [0, .4] });

  document.addEventListener("gallery-settled", event => {
    const next = event.detail.querySelector(".video-frame");
    if (!next || next === autoFrame) return;
    if (autoFrame) visibility.unobserve(autoFrame);
    autoFrame = next;
    autoVisible = false;
    visibility.observe(next);
  });

  document.addEventListener("click", event => {
    const link = event.target.closest(".video-frame > a[data-preview='video']");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = link.closest("figure");
    card.closest("[data-drag-gallery]")?.dispatchEvent(new CustomEvent("gallery-center", { detail: card }));
    start(link, false);
    if (event.detail === 0) player.focus({ preventScroll: true });
  });

  document.addEventListener("gallery-moving", event => {
    if (autoFrame && event.target.contains(autoFrame)) {
      visibility.unobserve(autoFrame);
      autoFrame = undefined;
      autoVisible = false;
    }
    if (playingFrame && event.target.contains(playingFrame)) stop();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else autoplayCentered();
  });
  window.addEventListener("pagehide", stop);
}

function initPageEntrance() {
  if (motion.matches || scrollY > 40 || document.hidden) return;
  const heading = document.querySelector(".hero h1, .page-heading");
  heading?.classList.add("heading-arrives");
  const slide = document.querySelector(".hero-slide.is-active");
  if (!slide) return;

  document.body.classList.add("has-entrance");
  slide.addEventListener("animationend", () => {
    document.body.classList.remove("has-entrance");
  }, { once: true });
}

function initEditorialReveals() {
  if (!("IntersectionObserver" in window)) return;
  const effects = [
    [".about-heading", "detail", 0],
    [".portfolio-entry", "detail", 55],
    [".media-card:not(.is-curved > .media-card)", "detail", 35],
    [".award-row", "detail", 48],
    [".footer-logo", "detail", 0],
    [".footer-row", "detail", 0],
    [".copyright", "detail", 0]
  ];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add("is-revealed");
      observer.unobserve(target);
    });
  }, { threshold: 0.12 });

  for (const [selector, effect, stagger] of effects) {
    document.querySelectorAll(selector).forEach((element, index) => {
      if (element.getBoundingClientRect().bottom <= 0) return;
      element.dataset.reveal = effect;
      if (stagger) element.style.setProperty("--reveal-delay", `${(index % 4) * stagger}ms`);
      observer.observe(element);
    });
  }
}

function initCounters() {
  const group = document.querySelector(".stats");
  if (!group) return;
  const counters = [...group.querySelectorAll("[data-count]")].map((element) => ({
    element,
    target: Number(element.dataset.count),
    precision: element.dataset.count.split(".")[1]?.length ?? 0,
    previous: ""
  }));

  observeViewport(group, (visible, observer) => {
    if (!visible) return;
    observer.disconnect();
    if (motion.matches) return;
    const start = performance.now();

    function tick(now) {
      const progress = motion.matches ? 1 : clamp((now - start) / 925);
      const eased = 1 - (1 - progress) ** 3;
      for (const counter of counters) {
        const value = (counter.target * eased).toFixed(counter.precision);
        if (value === counter.previous) continue;
        counter.element.textContent = value;
        counter.previous = value;
      }
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
}

function initExpertiseStack() {
  const section = document.querySelector(".expertise");
  const stack = section?.querySelector(".expertise-stack");
  const label = section?.querySelector(".section-label");
  const cards = [...(stack?.querySelectorAll(".expertise-card") ?? [])];
  if (!label || !cards.length) return;

  const desktop = matchMedia("(min-width: 901px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)");
  const rotations = [-2, 2, -1.5, 2];
  let visible = !("IntersectionObserver" in window);
  let scrollFrame = 0;
  let measureFrame = 0;
  let stackStart = 0;
  let stackDistance = 0;
  let previousPosition = -1;

  function measure() {
    measureFrame = 0;
    document.body.classList.toggle("has-card-stack", desktop.matches);
    if (!desktop.matches) return;
    const lead = parseFloat(getComputedStyle(section).paddingTop) + label.offsetHeight;
    const step = Math.max(innerHeight * .55, cards[0].offsetHeight * 1.3);
    stackDistance = step * Math.max(1, cards.length - 1);
    stackStart = section.getBoundingClientRect().top + scrollY + lead;
    section.style.setProperty("--stack-distance", `${stackDistance}px`);
    section.style.setProperty("--stack-lead", `${lead}px`);
    previousPosition = -1;
    queueUpdate();
  }

  function update() {
    scrollFrame = 0;
    if (!desktop.matches || !visible || document.hidden || !stackDistance) return;
    const position = clamp((scrollY - stackStart) / stackDistance) * (cards.length - 1);
    if (position === previousPosition) return;
    previousPosition = position;

    cards.forEach((card, index) => {
      const offset = index - position;
      const departing = ease(clamp((-offset - .12) / .7));
      const upcoming = clamp(offset / 2);
      const scale = 1 - Math.max(upcoming, departing) * .06;
      const shift = upcoming * 45 - departing * 125;
      card.style.transform = `translate3d(0, ${shift}px, 0) rotate(${rotations[index] ?? 0}deg) scale(${scale})`;
      card.style.opacity = String((1 - departing) * (1 - upcoming * .35));
    });
  }

  function queueUpdate() {
    if (!scrollFrame && desktop.matches && visible && !document.hidden) {
      scrollFrame = requestAnimationFrame(update);
    }
  }

  function queueMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(measure);
  }

  cards.forEach((card, index) => { card.style.zIndex = String(cards.length - index); });
  observeViewport(section, (inView) => {
    visible = inView;
    queueUpdate();
  }, { rootMargin: "100px 0px" });
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(queueMeasure);
    observer.observe(document.querySelector("main"));
  }
  window.addEventListener("resize", queueMeasure);
  window.addEventListener("scroll", queueUpdate, { passive: true });
  document.addEventListener("visibilitychange", queueUpdate);
  desktop.addEventListener("change", queueMeasure);
  measure();
}

function updateMotionPreference() {
  document.body.classList.toggle("has-motion", !motion.matches);
  if (motion.matches) document.body.classList.remove("has-entrance");
}

updateMotionPreference();
motion.addEventListener("change", updateMotionPreference);
initNavigation();
initHeroSlideshow();
initInlineVideo();
initDragGalleries();
initFormatGallery();
initPageEntrance();
initEditorialReveals();
initCounters();
initExpertiseStack();

function initCinematicHero() {
  const hero = document.querySelector(".cinematic-hero");
  if (!hero) return;

  const stage = hero.querySelector(".cinematic-stage");
  const canvas = hero.querySelector(".cinematic-particles");
  const heading = hero.querySelector("h1");
  const words = [...heading.querySelectorAll("span")];
  const context = canvas.getContext("2d");
  const sample = document.createElement("canvas");
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  if (!context || !sampler) return;

  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const config = {
    desktop: 26000, tablet: 12000, mobile: 5200,
    duration: 1600, stagger: 420, scatter: 180, radius: 225, displacement: 165,
    burstStrength: 2.4, burstSpring: 18, burstDamping: 7.5,
    spring: 28, damping: 8, depth: 6, pixelRatio: 1.5
  };
  const stride = 14;
  const tones = Array.from({ length: 12 }, (_, index) => {
    const heat = index / 11;
    return `rgb(255, ${Math.round(255 - 165 * heat)}, ${Math.round(255 - 201 * heat)})`;
  });
  const paths = new Array(tones.length);
  const pointer = { x: 0, y: 0, active: false };
  let particles = new Float32Array(0);
  let width = 0;
  let height = 0;
  let mobile = false;
  let quality = 1;
  let slowFrames = 0;
  let visible = true;
  let suspended = false;
  let ready = false;
  let frame = 0;
  let resizeTimer = 0;
  let previous = 0;
  let elapsed = config.duration + config.stagger;
  let entrancePending = scrollY < 40;
  let tiltX = 0;
  let tiltY = 0;

  try {
    entrancePending &&= !sessionStorage.getItem("portfolio-cinematic-entrance");
  } catch {
    // Storage may be unavailable for local files or restricted browsing.
  }

  function rebuild() {
    if (!ready || suspended) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    const text = heading.textContent.trim();
    const font = getComputedStyle(heading);
    sampler.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    sampler.letterSpacing = font.letterSpacing;
    const inkBounds = sampler.measureText(text);
    const inkWidth = inkBounds.actualBoundingBoxLeft + inkBounds.actualBoundingBoxRight;
    if (inkWidth > 0) {
      const scale = width / inkWidth;
      if (Math.abs(width - inkWidth) > 1) {
        heading.style.fontSize = `${parseFloat(font.fontSize) * scale}px`;
      }
      heading.style.left = `${(inkBounds.width / 2 + inkBounds.actualBoundingBoxLeft - inkWidth / 2) * scale}px`;
    }
    if (motion.matches) return;

    mobile = width <= 660;
    const limit = (mobile ? config.mobile : width < 1100 ? config.tablet : config.desktop) * quality;
    const ratio = Math.min(devicePixelRatio || 1, mobile || quality < 1 ? 1 : config.pixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Allow glyphs such as j to extend below the tight heading line box.
    const box = heading.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const style = getComputedStyle(heading);
    const padding = Math.ceil(parseFloat(style.fontSize) * .3);
    sample.width = Math.ceil(box.width) + padding * 2;
    sample.height = Math.ceil(box.height) + padding * 2;
    sampler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    sampler.letterSpacing = style.letterSpacing;
    const metrics = sampler.measureText(heading.textContent.trim());
    for (const word of words) {
      const bounds = word.getBoundingClientRect();
      const baseline = (bounds.height - metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
        + metrics.fontBoundingBoxAscent;
      sampler.fillText(word.textContent, bounds.left - box.left + padding, bounds.top - box.top + baseline + padding);
    }

    const { data } = sampler.getImageData(0, 0, sample.width, sample.height);
    let ink = 0;
    for (let i = 3; i < data.length; i += 4) ink += Number(data[i] > 140);
    const spacing = Math.max(1.15, Math.sqrt(ink / limit));
    const points = [];
    for (let y = 0; y < sample.height; y += spacing) {
      for (let x = 0; x < sample.width; x += spacing) {
        if (data[(Math.floor(y) * sample.width + Math.floor(x)) * 4 + 3] < 140) continue;
        const tx = x + box.left - stageBox.left - padding + Math.random() * .8;
        const ty = y + box.top - stageBox.top - padding + Math.random() * .8;
        const depth = Math.random() * 2 - 1;
        const seed = Math.random();
        const angle = seed * Math.PI * 2;
        const distance = config.scatter * (.35 + (depth + 1) * .375);
        const fromX = tx + Math.cos(angle) * distance;
        const fromY = ty + Math.sin(angle) * distance;
        points.push(tx, ty, tx, ty, 0, 0, depth, fromX, fromY, seed * config.stagger, 0, 0, 0, 0);
      }
    }
    particles = new Float32Array(points);
    if (!particles.length) {
      hero.classList.remove("is-rendering");
      return;
    }
    if (entrancePending) {
      elapsed = 0;
      entrancePending = false;
      try {
        sessionStorage.setItem("portfolio-cinematic-entrance", "1");
      } catch {
        // The entrance still works without session storage.
      }
    }
    hero.classList.add("is-rendering");
    schedule();
  }

  function render(now) {
    frame = 0;
    if (!canRender()) return;

    const interval = mobile || quality < 1 ? 30 : 14;
    const frameTime = previous ? now - previous : 16;
    if (previous && frameTime < interval) {
      schedule();
      return;
    }
    previous = now;
    const dt = Math.min(frameTime / 1000, .035);
    elapsed += frameTime;
    const assembly = Math.min(1, elapsed / (config.duration + config.stagger));

    const active = finePointer.matches && pointer.active && assembly > .72;
    const follow = 1 - Math.exp(-dt * 4);
    tiltX += ((active ? pointer.x / width * 2 - 1 : 0) - tiltX) * follow;
    tiltY += ((active ? pointer.y / height * 2 - 1 : 0) - tiltY) * follow;
    const drag = Math.exp(-config.damping * dt);
    const burstDecay = Math.exp(-config.burstDamping * dt);
    const size = (mobile ? 1.6 : 2) / Math.sqrt(quality);
    const tick = now / 1000;
    const radiusSquared = config.radius ** 2;
    context.clearRect(0, 0, width, height);
    context.globalAlpha = Math.min(.98, .35 + assembly * .63);
    for (let index = 0; index < paths.length; index++) paths[index] = new Path2D();
    const idle = Math.sin(tick * 1.35) * .38;
    for (let i = 0; i < particles.length; i += stride) {
      const tx = particles[i];
      const ty = particles[i + 1];
      const depth = particles[i + 6];
      let targetX = tx;
      let targetY = ty;
      if (active) {
        const dx = tx - pointer.x;
        const dy = ty - pointer.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < radiusSquared && distanceSquared > 0) {
          const distance = Math.sqrt(distanceSquared);
          const force = config.displacement * (1 - distance / config.radius) ** 2 / distance;
          targetX += dx * force;
          targetY += dy * force;
        }
      }
      const vx = (particles[i + 4] + (targetX - particles[i + 2]) * config.spring * dt) * drag;
      const vy = (particles[i + 5] + (targetY - particles[i + 3]) * config.spring * dt) * drag;
      const x = particles[i + 2] += vx * dt;
      const y = particles[i + 3] += vy * dt;
      particles[i + 4] = vx;
      particles[i + 5] = vy;
      const progress = Math.max(0, Math.min(1, (elapsed - particles[i + 9]) / config.duration));
      if (!progress) continue;
      const spread = (1 - progress) ** 3;
      const perspective = tiltX * (tx / width - .5) + tiltY * (ty / height - .5);
      const burstVx = (particles[i + 12] - particles[i + 10] * config.burstSpring * dt) * burstDecay;
      const burstVy = (particles[i + 13] - particles[i + 11] * config.burstSpring * dt) * burstDecay;
      particles[i + 12] = burstVx;
      particles[i + 13] = burstVy;
      const burstX = particles[i + 10] += burstVx * dt;
      const burstY = particles[i + 11] += burstVy * dt;
      const drawX = x + burstX + (particles[i + 7] - tx) * spread + depth * (tiltX * config.depth + idle)
        + perspective * (tx / width - .5) * 10;
      const drawY = y + burstY + (particles[i + 8] - ty) * spread + depth * (tiltY * config.depth - idle)
        + perspective * (ty / height - .5) * 10;
      const displacement = Math.hypot(drawX - tx, drawY - ty);
      const heat = Math.max(0, Math.min(1, (displacement - 3) / 36));
      const radius = (size * (1 + heat * .85) + depth * .36) / 2;
      const path = paths[Math.round(heat * (tones.length - 1))];
      path.moveTo(drawX + radius, drawY);
      path.arc(drawX, drawY, radius, 0, Math.PI * 2);
    }
    for (let index = 0; index < paths.length; index++) {
      context.fillStyle = tones[index];
      context.fill(paths[index]);
    }
    if (quality === 1) {
      slowFrames = frameTime > (mobile ? 51 : 25) ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 24 && assembly === 1) {
        quality = .65;
        rebuild();
      }
    }
    schedule();
  }

  function canRender() {
    return visible && !document.hidden && !motion.matches && !suspended && particles.length > 0;
  }

  function schedule() {
    if (!frame && canRender()) frame = requestAnimationFrame(render);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
    pointer.active = false;
  }

  function updateScroll() {
    if (motion.matches) return;
    const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));
    hero.style.setProperty("--hero-progress", progress.toFixed(3));
  }

  observeViewport(hero, (inView) => {
    visible = inView;
    if (visible) schedule();
    else pause();
  });
  heading.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || event.pointerType !== "mouse" || motion.matches) return;
    const box = stage.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.active = true;
  }, { passive: true });
  heading.addEventListener("pointerleave", () => { pointer.active = false; });
  stage.addEventListener("click", (event) => {
    if (motion.matches) return;
    const box = stage.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const strength = config.burstStrength;
    const radius = Math.min(90 + 70 * Math.sqrt(strength) + config.radius * .25, width * .65);
    for (let i = 0; i < particles.length; i += stride) {
      const dx = particles[i + 2] + particles[i + 10] - x;
      const dy = particles[i + 3] + particles[i + 11] - y;
      const distance = Math.hypot(dx, dy);
      if (distance >= radius) continue;
      const depth = particles[i + 6];
      const seed = particles[i + 9] / config.stagger;
      const angle = Math.atan2(dy, dx) + (seed - .5) * .55;
      const falloff = 1 - distance / radius;
      const impulse = 950 * strength * (.2 + .8 * falloff ** 2) * (.85 + depth * .25);
      particles[i + 12] += Math.cos(angle) * impulse;
      particles[i + 13] += Math.sin(angle) * impulse;
    }
    schedule();
  });
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 130);
  });
  observer.observe(stage);
  observer.observe(heading);
  window.addEventListener("scroll", updateScroll, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else schedule();
  });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      pause();
      hero.classList.remove("is-rendering");
    } else {
      entrancePending = false;
      updateScroll();
      rebuild();
    }
  });
  canvas.addEventListener("contextlost", () => {
    pause();
    particles = new Float32Array(0);
    hero.classList.remove("is-rendering");
  });
  canvas.addEventListener("contextrestored", rebuild);
  window.addEventListener("pagehide", () => {
    suspended = true;
    observer.disconnect();
    clearTimeout(resizeTimer);
    pause();
  });
  window.addEventListener("pageshow", ({ persisted }) => {
    if (!persisted) return;
    suspended = false;
    observer.observe(stage);
    observer.observe(heading);
    updateScroll();
    rebuild();
  });

  document.fonts.ready.then(() => {
    ready = true;
    updateScroll();
    rebuild();
  });
}

initCinematicHero();

function initFilmSharing() {
  const button = document.querySelector("[data-share-film]");
  if (!button) return;
  const film = button.closest("section");
  const dialog = film.querySelector("dialog");
  const input = dialog.querySelector("input");
  const status = film.querySelector("[data-film-status]");
  const canonical = document.querySelector('link[rel="canonical"]');
  const url = new URL(canonical?.href || location.href);
  url.hash = film.id;
  input.value = url.href;
  button.hidden = false;
  let resetTimer;

  button.addEventListener("click", async () => {
    const share = { title: "ICE — Alternate Scents | Sachin", url: url.href };
    if (navigator.share && (!navigator.canShare || navigator.canShare(share))) {
      try {
        await navigator.share(share);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      clearTimeout(resetTimer);
      button.firstChild.textContent = "Link copied ";
      status.textContent = "Film link copied.";
      resetTimer = setTimeout(() => {
        button.firstChild.textContent = "Share film ";
        status.textContent = "";
      }, 2200);
    } catch {
      dialog.showModal();
      input.focus();
      input.select();
    }
  });
}

initFilmSharing();
