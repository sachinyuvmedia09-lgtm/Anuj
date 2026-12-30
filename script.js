const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");

menuToggle.addEventListener("click", () => {
  const open = menuToggle.classList.toggle("is-open");
  mobileMenu.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
});

mobileMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.classList.remove("is-open");
    mobileMenu.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const slides = Array.from(document.querySelectorAll(".hero-slide"));
const dots = Array.from(document.querySelectorAll(".hero-dots button"));
let activeSlide = 0;

const showSlide = (index) => {
  activeSlide = index;
  slides.forEach((slide, slideIndex) => slide.classList.toggle("is-active", slideIndex === index));
  dots.forEach((dot, dotIndex) => dot.classList.toggle("is-active", dotIndex === index));
};

dots.forEach((dot, index) => dot.addEventListener("click", () => showSlide(index)));
setInterval(() => showSlide((activeSlide + 1) % slides.length), 6500);

const expertise = document.querySelector(".expertise");
const expertiseCards = Array.from(document.querySelectorAll(".expertise-card"));

const updateExpertise = () => {
  const rect = expertise.getBoundingClientRect();
  const distance = expertise.offsetHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
  const position = progress * (expertiseCards.length - 1);

  expertiseCards.forEach((card, index) => {
    const offset = index - position;
    const baseRotations = [-4, 3, -2, 4];
    const y = Math.min(offset, 3) * 28 - Math.max(0, -offset) * 90;
    const scale = 1 - Math.max(0, -offset) * 0.055;
    const rotation = baseRotations[index] + offset * -1.5;
    card.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotation}deg) scale(${scale})`;
    card.style.opacity = String(Math.max(0.35, 1 - Math.max(0, offset - 1.25) * 0.22));
    card.style.zIndex = String(10 + index);
  });
};

const aboutHeading = document.querySelector(".about-heading");
const words = aboutHeading.textContent.trim().split(/\s+/);
aboutHeading.textContent = "";
words.forEach((word) => {
  const span = document.createElement("span");
  span.className = "word";
  span.textContent = `${word} `;
  aboutHeading.appendChild(span);
});

const aboutSection = document.querySelector(".about");
const aboutImages = Array.from(document.querySelectorAll(".about-image"));
const stats = document.querySelectorAll("[data-count]");
let statsAnimated = false;

const animateCount = (element) => {
  const target = Number(element.dataset.count);
  const duration = 900;
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    element.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const updateScrollEffects = () => {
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
  words.forEach((word, index) => {
    word.style.opacity = index < revealCount ? "1" : ".12";
    word.style.transform = index < revealCount ? "translateY(0)" : "translateY(12px)";
  });

  if (!statsAnimated && aboutRect.top < window.innerHeight * 0.7) {
    statsAnimated = true;
    stats.forEach(animateCount);
  }

  const portrait = document.querySelector(".contact-portrait");
  const contactRect = portrait.parentElement.getBoundingClientRect();
  const contactProgress = Math.min(1, Math.max(0, (window.innerHeight - contactRect.top) / (window.innerHeight + contactRect.height)));
  portrait.style.transform = `translateX(-50%) translateY(${(contactProgress - 0.5) * 70}px) rotate(${-2 + contactProgress * 4}deg)`;
};

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll(".testimonial-image-wrap, .project-image, .insight-card").forEach((element) => revealObserver.observe(element));

window.addEventListener("scroll", updateScrollEffects, { passive: true });
window.addEventListener("resize", updateScrollEffects);
updateScrollEffects();
