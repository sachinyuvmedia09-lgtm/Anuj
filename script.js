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

function initMarquee() {
  const contact = document.querySelector(".contact");
  const marqueeToggle = contact?.querySelector(".marquee-toggle");
  if (!marqueeToggle) return;
  marqueeToggle.hidden = motion.matches;
  marqueeToggle.addEventListener("click", () => {
    const paused = contact.classList.toggle("marquee-paused");
    marqueeToggle.setAttribute("aria-label", paused ? "Play scrolling text" : "Pause scrolling text");
    marqueeToggle.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
  });

  observeViewport(contact, (visible) => contact.classList.toggle("marquee-offscreen", !visible));
  document.addEventListener("visibilitychange", () => contact.classList.toggle("marquee-inactive", document.hidden));
  motion.addEventListener("change", () => { marqueeToggle.hidden = motion.matches; });
}

function initProjectPreview() {
  const preview = document.querySelector(".project-preview");
  if (typeof preview?.showModal !== "function") return;
  const image = preview.querySelector("img");
  const video = preview.querySelector("video");
  const loading = preview.querySelector(".preview-status");
  const failure = preview.querySelector("[data-preview-error]");
  const close = preview.querySelector(".preview-close");
  let closing = false;
  let opener;
  let artworkRequest = 0;

  async function revealArtwork(link) {
    const request = ++artworkRequest;
    const thumbnail = link.querySelector("img");
    const width = thumbnail.naturalWidth || thumbnail.width;
    const height = thumbnail.naturalHeight || thumbnail.height;
    preview.style.setProperty("--preview-ratio", width / height);
    preview.classList.add("is-awaiting-artwork");
    loading.hidden = false;
    image.alt = thumbnail.alt;
    image.src = link.href;
    try {
      await image.decode();
    } catch {
      if (request !== artworkRequest || !preview.open || closing) return;
      loading.hidden = true;
      failure.hidden = false;
      return;
    }

    if (request !== artworkRequest || !preview.open || closing) return;
    preview.style.setProperty("--preview-ratio", image.naturalWidth / image.naturalHeight);
    preview.classList.remove("is-awaiting-artwork");
    loading.hidden = true;
    image.hidden = false;
  }

  async function closePreview() {
    if (closing || !preview.open) return;
    closing = true;
    video.pause();
    preview.classList.add("is-closing");
    if (!motion.matches) {
      const animations = preview.getAnimations().filter(animation => animation.playState === "running");
      await Promise.allSettled(animations.map(animation => animation.finished));
    }
    preview.close();
    preview.classList.remove("is-closing");
  }

  document.querySelectorAll("a[data-preview]").forEach(link => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (preview.open || closing) return;
      event.preventDefault();
      opener = link;
      const caption = link.nextElementSibling;
      preview.setAttribute("aria-label", [...caption.children].map(part => part.textContent.trim()).join(" \u2014 "));
      const playingVideo = link.dataset.preview === "video";
      preview.classList.toggle("is-image-preview", !playingVideo);
      video.hidden = !playingVideo;
      if (playingVideo) {
        video.poster = link.dataset.poster || link.querySelector("img").src;
        video.src = link.href;
      } else {
        revealArtwork(link);
      }
      preview.showModal();
      close.focus();
    });
  });

  close.addEventListener("click", closePreview);
  preview.addEventListener("cancel", event => {
    event.preventDefault();
    closePreview();
  });
  preview.addEventListener("click", event => {
    if (event.target !== preview) return;
    const bounds = preview.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) closePreview();
  });
  preview.addEventListener("close", () => {
    artworkRequest++;
    image.hidden = true;
    image.removeAttribute("src");
    preview.classList.remove("is-awaiting-artwork");
    loading.hidden = true;
    failure.hidden = true;
    video.pause();
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.removeAttribute("poster");
      video.load();
    }
    closing = false;
    opener?.focus({ preventScroll: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  window.addEventListener("pagehide", () => video.pause());
}

/* Measure the original glyphs and line breaks. Every animated slice reuses the same typeset text. */
function revealText(element, mode) {
  const original = element.firstChild;
  if (motion.matches || original?.nodeType !== Node.TEXT_NODE || !original.length) return;
  const text = original.data;
  const bounds = element.getBoundingClientRect();
  const range = document.createRange();
  const slices = [];
  const segments = mode === "character" ? text.matchAll(/\S/gu) : text.matchAll(/\S+/gu);

  for (const segment of segments) {
    range.setStart(original, segment.index);
    range.setEnd(original, segment.index + segment[0].length);
    const box = range.getBoundingClientRect();
    const last = slices.at(-1);
    if (mode === "line" && last && Math.abs(last.top - box.top) < 1) {
      last.right = box.right;
    } else {
      slices.push({ left: box.left, right: box.right, top: box.top, height: box.height });
    }
  }
  if (!slices.length) return;

  const overlay = document.createElement("span");
  overlay.className = "type-overlay";
  overlay.setAttribute("aria-hidden", "true");
  const ink = getComputedStyle(element).color;
  element.style.setProperty("--type-ink", ink);

  for (const [index, box] of slices.entries()) {
    const mask = document.createElement("span");
    const face = document.createElement("span");
    mask.className = "type-mask";
    face.className = "type-face";
    const x = box.left - bounds.left;
    const y = box.top - bounds.top;
    Object.assign(mask.style, {
      left: `${x}px`, top: `${y}px`, width: `${box.right - box.left}px`, height: `${box.height}px`
    });
    Object.assign(face.style, {
      left: `${-x}px`, top: `${-y}px`, width: `${bounds.width}px`,
      animationDelay: `${Math.min(index, 14) * (mode === "line" ? 75 : 44)}ms`
    });
    face.textContent = text;
    mask.append(face);
    overlay.append(mask);
  }
  element.append(overlay);
  element.classList.add("type-revealing");

  function finish() {
    overlay.remove();
    element.classList.remove("type-revealing");
    element.style.removeProperty("--type-ink");
    window.removeEventListener("resize", finish);
    motion.removeEventListener("change", finish);
  }

  window.addEventListener("resize", finish, { once: true });
  motion.addEventListener("change", finish, { once: true });
  Promise.allSettled(overlay.getAnimations({ subtree: true }).map((animation) => animation.finished)).then(finish);
}

function initPageEntrance() {
  const heroHeading = document.querySelector(".hero h1");
  if (motion.matches || scrollY > 40) return;
  if (!heroHeading) {
    const pageHeading = document.querySelector(".page-heading");
    if (pageHeading) {
      document.fonts.ready.then(() => {
        if (performance.now() < 1250 && scrollY < 40 && !document.hidden) revealText(pageHeading, "character");
      });
    }
    return;
  }
  document.body.classList.add("has-entrance");
  document.querySelector(".hero-slide.is-active")?.addEventListener("animationend", () => {
    document.body.classList.remove("has-entrance");
  }, { once: true });
  document.fonts.ready.then(() => {
    if (performance.now() < 1250 && scrollY < 40 && !document.hidden) revealText(heroHeading, "character");
  });
}

function initEditorialReveals() {
  const groups = [
    [".about-heading", "word"],
    [".testimonial blockquote", "line"]
  ];
  for (const [selector, mode] of groups) {
    const element = document.querySelector(selector);
    observeViewport(element, (visible, observer) => {
      if (!visible) return;
      observer.disconnect();
      revealText(element, mode);
    }, { threshold: 0.22 });
  }

  if (!("IntersectionObserver" in window)) return;
  const effects = [
    [".about-image", "vertical", 65],
    [".testimonial-image-wrap", "horizontal", 0],
    [".testimonial-person", "detail", 0],
    [".project-image", "vertical", 0],
    [".project-meta", "detail", 0],
    [".portfolio-entry", "detail", 55],
    [".media-card", "detail", 35],
    [".award-row", "detail", 48],
    [".insight-card", "insight", 52],
    [".contact-marquee", "vertical", 0],
    [".contact-portrait", "vertical", 0],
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

function initScrollEffects() {
  const expertise = document.querySelector(".expertise");
  const stack = expertise?.querySelector(".expertise-stack");
  const label = expertise?.querySelector(".section-label");
  const cards = [...(stack?.querySelectorAll(".expertise-card") ?? [])];
  const about = document.querySelector(".about");
  const aboutImages = [...(about?.querySelectorAll(".about-image") ?? [])];
  const contact = document.querySelector(".contact");
  const portrait = contact?.querySelector(".contact-portrait");
  const movements = [-44, -20, -35];
  const rotations = [-2, 2, -1.5, 2];
  const measurements = new Map();
  const visible = new Set();
  const sections = [about, expertise, contact].filter(Boolean);
  const canObserve = "IntersectionObserver" in window;
  let scrollFrame = 0;
  let measureFrame = 0;
  let stackStart = 0;
  let stackDistance = 0;
  let previousPosition = -1;

  function measure() {
    measureFrame = 0;
    const y = scrollY;
    const viewport = innerHeight;
    if (stack && label && cards.length && !motion.matches) {
      const cardHeight = cards[0].offsetHeight;
      const lead = parseFloat(getComputedStyle(expertise).paddingTop) + label.offsetHeight;
      const step = Math.max(viewport * 0.55, cardHeight * (mobile.matches ? 1.1 : 1.3));
      stackDistance = Math.round(step * Math.max(1, cards.length - 1));
      expertise.style.setProperty("--stack-distance", `${stackDistance}px`);
      expertise.style.setProperty("--stack-lead", `${lead}px`);
      stackStart = expertise.getBoundingClientRect().top + y + lead;
    }
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      measurements.set(section, { top: rect.top + y, height: rect.height });
    }
    previousPosition = -1;
    queueScrollUpdate();
  }

  function queueMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(measure);
  }

  function updateExpertise(y) {
    if (!stackDistance) return;
    const position = clamp((y - stackStart) / stackDistance) * (cards.length - 1);
    if (position === previousPosition) return;
    previousPosition = position;

    // Earlier cards always sit in front. The departing card clears before the next one takes over.
    cards.forEach((card, index) => {
      const offset = index - position;
      const departing = ease(clamp((-offset - 0.12) / 0.7));
      const upcoming = clamp(offset / 2);
      const scale = 1 - Math.max(upcoming, departing) * 0.06;
      const translate = upcoming * (mobile.matches ? 22 : 45) - departing * (mobile.matches ? 65 : 125);
      const rotation = (rotations[index] ?? 0) * (mobile.matches ? 0.45 : 1);
      card.style.transform = `translate3d(0, ${translate}px, 0) rotate(${rotation}deg) scale(${scale})`;
      card.style.opacity = String((1 - departing) * (1 - upcoming * 0.35));
    });
  }

  function updateScroll() {
    scrollFrame = 0;
    if (motion.matches || document.hidden) return;
    const y = scrollY;
    const viewport = innerHeight;
    if (expertise && (!canObserve || visible.has(expertise))) updateExpertise(y);
    for (const section of [about, contact]) {
      if (!section || (canObserve && !visible.has(section))) continue;
      const geometry = measurements.get(section);
      if (!geometry) continue;
      const progress = ease(clamp((viewport + y - geometry.top) / (viewport + geometry.height)));
      const amplitude = mobile.matches ? 0.66 : 1;
      if (section === about) {
        aboutImages.forEach((image, index) => {
          image.style.setProperty("--image-travel", `${progress * (movements[index] ?? -20) * amplitude}px`);
        });
      } else {
        portrait?.style.setProperty("--portrait-travel", `${(progress - 0.5) * 46 * amplitude}px`);
        portrait?.style.setProperty("--portrait-angle", `${-2 + progress * 4}deg`);
      }
    }
  }

  function queueScrollUpdate() {
    if (scrollFrame || motion.matches || document.hidden || (canObserve && !visible.size)) return;
    scrollFrame = requestAnimationFrame(updateScroll);
  }

  cards.forEach((card, index) => { card.style.zIndex = String(cards.length - index); });
  for (const section of sections) {
    observeViewport(section, (inView) => {
      if (inView) {
        visible.add(section);
        queueScrollUpdate();
      } else {
        visible.delete(section);
      }
    }, { rootMargin: "100px 0px" });
  }
  if ("ResizeObserver" in window && document.querySelector("main")) {
    const observer = new ResizeObserver(queueMeasure);
    observer.observe(document.querySelector("main"));
    if (cards[0]) observer.observe(cards[0]);
  }
  window.addEventListener("resize", queueMeasure);
  window.addEventListener("scroll", queueScrollUpdate, { passive: true });
  document.addEventListener("visibilitychange", queueScrollUpdate);
  document.fonts.ready.then(queueMeasure);
  motion.addEventListener("change", queueMeasure);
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
initMarquee();
initProjectPreview();
initPageEntrance();
initEditorialReveals();
initCounters();
initScrollEffects();
