const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 760px)");
const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector("#navigation");

function closeMenu(returnFocus = false) {
  menu.setAttribute("aria-expanded", "false");
  if (returnFocus) menu.focus();
}

menu.hidden = false;
menu.addEventListener("click", () => {
  const isOpen = menu.getAttribute("aria-expanded") === "true";
  menu.setAttribute("aria-expanded", String(!isOpen));
});
nav.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || !mobile.matches) return;
  closeMenu();
  const section = document.querySelector(link.hash);
  section.setAttribute("tabindex", "-1");
  section.focus({ preventScroll: true });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") closeMenu(true);
});
mobile.addEventListener("change", () => closeMenu());

const dialog = document.querySelector(".project-dialog");
const dialogImage = dialog.querySelector("img");
const dialogTitle = dialog.querySelector("h2");
const dialogCategory = dialog.querySelector(".eyebrow");
const dialogDescription = dialog.querySelector(".dialog-description");
const closeDialog = dialog.querySelector(".dialog-close");

if (typeof dialog.showModal === "function") {
  document.querySelectorAll(".project-link").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const thumbnail = link.querySelector("img");
      dialogImage.src = link.href;
      dialogImage.alt = thumbnail.alt;
      dialogTitle.textContent = link.querySelector("h3").textContent;
      dialogCategory.textContent = link.querySelector(".project-caption p").textContent;
      dialogDescription.textContent = link.dataset.description;
      dialog.showModal();
      closeDialog.focus();
    });
  });
  closeDialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right) dialog.close();
  });
}

if (!motion.matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });

  document.querySelectorAll("[data-reveal]").forEach((element) => {
    if (element.getBoundingClientRect().top < innerHeight) return;
    element.classList.add("will-reveal");
    reveal.observe(element);
  });
}

const progress = document.querySelector(".progress");
let progressFrame = 0;

function updateProgress() {
  progressFrame = 0;
  const distance = document.documentElement.scrollHeight - innerHeight;
  const fraction = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
}

function requestProgressUpdate() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}

window.addEventListener("scroll", requestProgressUpdate, { passive: true });
window.addEventListener("resize", requestProgressUpdate);
document.addEventListener("toggle", requestProgressUpdate, true);
updateProgress();

const stage = document.querySelector(".hero-stage");
const finePointer = matchMedia("(pointer: fine)");

stage.addEventListener("pointermove", (event) => {
  if (motion.matches || !finePointer.matches || event.pointerType === "touch") return;
  const bounds = stage.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  stage.style.setProperty("--hero-x", `${x * 26}px`);
  stage.style.setProperty("--hero-y", `${y * 16}px`);
});
stage.addEventListener("pointerleave", () => {
  stage.style.removeProperty("--hero-x");
  stage.style.removeProperty("--hero-y");
});
