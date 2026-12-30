const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const mobile = matchMedia("(max-width: 900px)");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const main = document.querySelector("main");
const footer = document.querySelector("footer");

function setMenu(open) {
  menuToggle.classList.toggle("is-open", open);
  mobileMenu.classList.toggle("is-open", open);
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

menuToggle.hidden = false;
menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  setMenu(!open);
  if (!open) mobileMenu.querySelector("a").focus();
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
  const lastLink = mobileMenu.querySelector("a:last-child");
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

function showSlide(index) {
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
  if (slideshowPaused || motion.matches || document.hidden || !heroVisible || controlsFocused) return;
  slideshowTimer = setTimeout(() => {
    showSlide((activeSlide + 1) % slides.length);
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
  showSlide(index);
  setCarouselPaused(true);
}));
pauseButton.addEventListener("click", () => setCarouselPaused(!slideshowPaused));
pauseButton.hidden = motion.matches;
const slideControls = hero.querySelector(".hero-dots");
slideControls.addEventListener("focusin", () => {
  controlsFocused = true;
  scheduleSlide();
});
slideControls.addEventListener("focusout", (event) => {
  if (slideControls.contains(event.relatedTarget)) return;
  controlsFocused = false;
  scheduleSlide();
});
document.addEventListener("visibilitychange", scheduleSlide);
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
  preview.querySelector("a").addEventListener("click", (event) => {
    preview.close();
    focusSection(event.currentTarget);
  });
}

const expertise = document.querySelector(".expertise");
const expertiseCards = Array.from(document.querySelectorAll(".expertise-card"));

const updateExpertise = () => {
  const rect = expertise.getBoundingClientRect();
  const distance = expertise.offsetHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
  const position = progress * (expertiseCards.length - 1);
  const activeCard = Math.round(position);

  expertiseCards.forEach((card, index) => {
    const offset = index - position;
    const baseRotations = [-4, 3, -2, 4];
    const y = Math.min(offset, 3) * 28 - Math.max(0, -offset) * 90;
    const scale = 1 - Math.max(0, -offset) * 0.055;
    const rotation = baseRotations[index] + offset * -1.5;
    card.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotation}deg) scale(${scale})`;
    const distanceFromActive = Math.abs(index - activeCard);
    card.style.opacity = String(Math.max(0.35, 1 - distanceFromActive * 0.19));
    card.style.zIndex = String(10 - distanceFromActive);
  });
};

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

const animateCount = (element) => {
  const target = Number(element.dataset.count);
  const duration = 900;
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    if (motion.matches) {
      element.textContent = String(target);
      return;
    }
    element.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const portrait = document.querySelector(".contact-portrait");

const updateScrollEffects = () => {
  if (motion.matches) return;
  updateExpertise();

  const aboutRect = aboutSection.getBoundingClientRect();
  const aboutProgress = Math.min(1, Math.max(0, (window.innerHeight - aboutRect.top) / (window.innerHeight + aboutRect.height)));
  aboutImages.forEach((image, index) => {
    const speed = [-90, -35, -70][index];
    image.style.transform = index === 1
      ? `translate(-50%, ${aboutProgress * speed}px)`
      : `translateY(${aboutProgress * speed}px)`;
  });

  const wordProgress = Math.min(1, Math.max(0, (window.innerHeight * 0.88 - aboutRect.top) / (window.innerHeight * 0.55)));
  const revealCount = Math.ceil(wordProgress * words.length);
  if (revealCount !== lastRevealCount) {
    words.forEach((word, index) => {
      word.classList.toggle("word-pending", index >= revealCount);
    });
    lastRevealCount = revealCount;
  }

  if (!statsAnimated && aboutRect.top < window.innerHeight * 0.7) {
    statsAnimated = true;
    stats.forEach(animateCount);
  }

  const contactRect = portrait.parentElement.getBoundingClientRect();
  const contactProgress = Math.min(1, Math.max(0, (window.innerHeight - contactRect.top) / (window.innerHeight + contactRect.height)));
  portrait.style.transform = `translateX(-50%) translateY(${(contactProgress - 0.5) * 70}px) rotate(${-2 + contactProgress * 4}deg)`;
};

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
window.addEventListener("resize", queueScrollUpdate);
updateMotionPreference();
