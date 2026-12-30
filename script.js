const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const mobile = matchMedia("(max-width: 900px)");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const main = document.querySelector("main");
const footer = document.querySelector("footer");
const menuLinks = [...mobileMenu.querySelectorAll("a")];

function setMenu(open) {
  menuToggle.classList.toggle("is-open", open);
  mobileMenu.classList.toggle("is-open", open);
  mobileMenu.inert = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
  main.inert = open;
  footer.inert = open;
}

function focusSection(link) {
  const target = document.querySelector(link.hash);
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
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
  if (!link) return;
  setMenu(false);
  focusSection(link);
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

const hero = document.querySelector(".hero");
const slides = [...hero.querySelectorAll(".hero-slide")];
const dots = [...hero.querySelectorAll(".hero-dots button:not(.hero-pause)")];
const pauseButton = hero.querySelector(".hero-pause");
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
const slideControls = hero.querySelector(".hero-dots");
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
  contact.classList.toggle("marquee-inactive", document.hidden);
  queueScrollUpdate();
});
scheduleSlide();

const contact = document.querySelector(".contact");
const marqueeToggle = contact.querySelector(".marquee-toggle");
marqueeToggle.hidden = motion.matches;
marqueeToggle.addEventListener("click", () => {
  const paused = contact.classList.toggle("marquee-paused");
  marqueeToggle.setAttribute("aria-label", paused ? "Play scrolling text" : "Pause scrolling text");
  marqueeToggle.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
});

if ("IntersectionObserver" in window) {
  const motionObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (target === hero) {
        heroVisible = isIntersecting;
        scheduleSlide();
      } else {
        contact.classList.toggle("marquee-offscreen", !isIntersecting);
      }
    });
  });
  motionObserver.observe(hero);
  motionObserver.observe(contact);
}

const preview = document.querySelector(".project-preview");
if (typeof preview.showModal === "function") {
  const previewImage = preview.querySelector("img");
  const previewTitle = preview.querySelector("h2");
  const previewCategory = preview.querySelector("p");
  const previewClose = preview.querySelector(".preview-close");
  document.querySelectorAll(".project-image").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const project = link.closest(".project");
      previewTitle.textContent = project.querySelector("h3").textContent;
      previewCategory.textContent = project.querySelector(".project-meta p").textContent;
      previewImage.src = link.href;
      previewImage.alt = link.querySelector("img").alt;
      preview.showModal();
      previewClose.focus();
    });
  });
  previewClose.addEventListener("click", () => preview.close());
  preview.addEventListener("click", (event) => {
    if (event.target !== preview) return;
    const bounds = preview.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) preview.close();
  });
  preview.querySelector("a").addEventListener("click", (event) => {
    preview.close();
    focusSection(event.currentTarget);
  });
}

const expertise = document.querySelector(".expertise");
const expertiseCards = Array.from(document.querySelectorAll(".expertise-card"));

const cardRotations = [-4, 3, -2, 4];
let lastStackProgress = -1;
let lastActiveCard = -1;

const clamp = (value) => Math.min(1, Math.max(0, value));
const ease = (progress) => progress * progress * (3 - 2 * progress);

function updateExpertise(rect, viewport) {
  const distance = rect.height - viewport;
  const progress = distance > 0 ? clamp(-rect.top / distance) : 0;
  if (progress === lastStackProgress) return;
  lastStackProgress = progress;

  const rawPosition = progress * (expertiseCards.length - 1);
  const base = Math.floor(rawPosition);
  const position = base + ease(rawPosition - base);
  const active = Math.round(position);

  expertiseCards.forEach((card, index) => {
    const offset = index - position;
    const departed = Math.max(0, -offset);
    const y = offset * 28 - departed * 90;
    const scale = 1 - departed * 0.055;
    const rotation = cardRotations[index] - offset * 1.5;
    const dim = ease(clamp((Math.abs(offset) - 0.16) / 2.5));

    card.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotation}deg) scale(${scale})`;
    card.style.opacity = String(1 - dim * 0.5);
    if (active !== lastActiveCard) {
      card.style.zIndex = String(10 - Math.abs(index - active));
    }
  });

  lastActiveCard = active;
}

const aboutHeading = document.querySelector(".about-heading");
const headingText = aboutHeading.textContent.trim();
aboutHeading.textContent = "";
aboutHeading.setAttribute("aria-label", headingText);
const words = headingText.split(/\s+/).map((word) => {
  const span = document.createElement("span");
  span.className = "word";
  span.textContent = word;
  span.setAttribute("aria-hidden", "true");
  aboutHeading.append(span, " ");
  return span;
});

const aboutSection = document.querySelector(".about");
const aboutImages = Array.from(document.querySelectorAll(".about-image"));
const stats = document.querySelectorAll("[data-count]");
let statsAnimated = false;
let lastRevealCount = -1;

function animateStats() {
  const counters = [...stats].map((element) => ({
    element,
    target: Number(element.dataset.count),
    previous: -1
  }));
  const start = performance.now();

  function tick(now) {
    const progress = motion.matches ? 1 : clamp((now - start) / 900);
    const eased = 1 - (1 - progress) ** 3;
    for (const counter of counters) {
      const value = Math.round(counter.target * eased);
      if (value === counter.previous) continue;
      counter.element.textContent = String(value);
      counter.previous = value;
    }
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

const portrait = document.querySelector(".contact-portrait");
const imageTravel = [-66, -26, -50];
let lastAboutProgress = -1;
let lastContactProgress = -1;

function updateScrollEffects() {
  if (motion.matches || document.hidden) return;

  const viewport = window.innerHeight;
  const expertiseRect = expertise.getBoundingClientRect();
  const aboutRect = aboutSection.getBoundingClientRect();
  const contactRect = contact.getBoundingClientRect();

  updateExpertise(expertiseRect, viewport);

  const aboutProgress = clamp((viewport - aboutRect.top) / (viewport + aboutRect.height));
  if (aboutProgress !== lastAboutProgress) {
    const scale = mobile.matches ? 0.65 : 1;
    aboutImages.forEach((image, index) => {
      image.style.setProperty("--image-travel", `${ease(aboutProgress) * imageTravel[index] * scale}px`);
    });
    lastAboutProgress = aboutProgress;
  }

  const wordProgress = clamp((viewport * 0.88 - aboutRect.top) / (viewport * 0.55));
  const revealCount = Math.max(lastRevealCount, Math.ceil(wordProgress * words.length));
  if (revealCount !== lastRevealCount) {
    words.forEach((word, index) => {
      word.classList.toggle("word-pending", index >= revealCount);
    });
    lastRevealCount = revealCount;
  }

  if (!statsAnimated && aboutRect.top < viewport * 0.7) {
    statsAnimated = true;
    if (aboutRect.bottom > 0) animateStats();
  }

  const contactProgress = clamp((viewport - contactRect.top) / (viewport + contactRect.height));
  if (contactProgress !== lastContactProgress) {
    const eased = ease(contactProgress);
    const range = mobile.matches ? 28 : 48;
    portrait.style.setProperty("--portrait-travel", `${(eased - 0.5) * range}px`);
    portrait.style.setProperty("--portrait-angle", `${-2 + eased * 4}deg`);
    lastContactProgress = contactProgress;
  }
}

if ("IntersectionObserver" in window) {
  document.body.classList.add("has-reveal");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".testimonial-image-wrap, .project-image, .insight-card")
    .forEach((element) => revealObserver.observe(element));
}

let scrollFrame = 0;
function queueScrollUpdate() {
  if (scrollFrame || motion.matches) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateScrollEffects();
  });
}

function updateMotionPreference() {
  document.body.classList.toggle("has-motion", !motion.matches);
  pauseButton.hidden = motion.matches;
  marqueeToggle.hidden = motion.matches;
  scheduleSlide();
  queueScrollUpdate();
}

motion.addEventListener("change", updateMotionPreference);
window.addEventListener("scroll", queueScrollUpdate, { passive: true });
window.addEventListener("resize", () => {
  lastAboutProgress = -1;
  lastContactProgress = -1;
  queueScrollUpdate();
});
updateMotionPreference();
