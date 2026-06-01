const FRAME_COUNT = 130;
const FRAME_PATH = "./assets/frames/frame_";
const FRAME_EXT = ".jpg";
const CONTACT_CONFIG = {
  whatsappNumber: "919593460408"
};

const canvas = document.getElementById("sequenceCanvas");
const context = canvas.getContext("2d", { alpha: false });
const loader = document.getElementById("loader");
const loadText = document.getElementById("loadText");
const loadBar = document.getElementById("loadBar");
const form = document.getElementById("bookingForm");
const formStatus = document.getElementById("formStatus");
const modal = document.getElementById("confirmationModal");
const modalDetails = document.getElementById("modalDetails");
const closeModal = document.getElementById("closeModal");
const doneModal = document.getElementById("doneModal");
const sendWhatsapp = document.getElementById("sendWhatsapp");

const images = [];
let loadedFrames = 0;
let targetFrame = 0;
let currentFrame = 0;
let countersStarted = false;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const frameSource = (index) => `${FRAME_PATH}${String(index).padStart(3, "0")}${FRAME_EXT}`;

function setConfirmationDetails(details) {
  modalDetails.replaceChildren();

  details.forEach(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    modalDetails.append(row);
  });
}

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawFrame(Math.round(currentFrame));
}

function drawCoverImage(image) {
  if (!image || !image.complete) return;

  const canvasWidth = window.innerWidth;
  const canvasHeight = window.innerHeight;
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const canvasRatio = canvasWidth / canvasHeight;
  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;

  if (imageRatio > canvasRatio) {
    drawHeight = canvasHeight;
    drawWidth = drawHeight * imageRatio;
  } else {
    drawWidth = canvasWidth;
    drawHeight = drawWidth / imageRatio;
  }

  const x = (canvasWidth - drawWidth) / 2;
  const y = (canvasHeight - drawHeight) / 2;
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  context.drawImage(image, x, y, drawWidth, drawHeight);
}

function drawFrame(index) {
  drawCoverImage(images[clamp(index, 0, images.length - 1)]);
}

function updateScrollTarget() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll <= 0 ? 0 : window.scrollY / maxScroll;
  targetFrame = clamp(progress * (FRAME_COUNT - 1), 0, FRAME_COUNT - 1);
}

function animateSequence() {
  // Eased interpolation makes wheel, trackpad, and touch scrolling feel like smooth video scrubbing.
  currentFrame += (targetFrame - currentFrame) * 0.16;
  drawFrame(Math.round(currentFrame));
  requestAnimationFrame(animateSequence);
}

function preloadFrames() {
  return Promise.all(
    Array.from({ length: FRAME_COUNT }, (_, index) => {
      const image = new Image();
      image.decoding = "async";
      image.src = frameSource(index + 1);
      images[index] = image;

      return new Promise((resolve) => {
        image.onload = image.onerror = () => {
          loadedFrames += 1;
          const percent = Math.round((loadedFrames / FRAME_COUNT) * 100);
          loadText.textContent = `Loading frames ${percent}%`;
          loadBar.style.width = `${percent}%`;
          resolve();
        };
      });
    })
  );
}

function startCounters() {
  if (countersStarted) return;
  countersStarted = true;

  document.querySelectorAll("[data-count]").forEach((counter) => {
    const endValue = Number(counter.dataset.count);
    const startedAt = performance.now();
    const duration = 1300;

    function tick(now) {
      const progress = clamp((now - startedAt) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = Math.round(endValue * eased).toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  });
}

function wireInteractions() {
  document.getElementById("year").textContent = new Date().getFullYear();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("scroll", updateScrollTarget, { passive: true });

  const aboutObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) startCounters();
    },
    { threshold: 0.35 }
  );
  aboutObserver.observe(document.getElementById("about"));

  const closeConfirmation = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  };

  closeModal.addEventListener("click", closeConfirmation);
  doneModal.addEventListener("click", closeConfirmation);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeConfirmation();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeConfirmation();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());

    const message = [
      "New SKYARC Structures consultation request",
      "",
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Project Type: ${data.projectType}`,
      `Message: ${data.message || "No message provided"}`
    ].join("\n");

    const whatsappUrl = `https://wa.me/${CONTACT_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

    setConfirmationDetails([
      ["Name", data.name],
      ["Email", data.email],
      ["Project Type", data.projectType],
      ["Message", data.message || "No message provided"],
      ["WhatsApp", "9593460408"]
    ]);
    sendWhatsapp.href = whatsappUrl;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    formStatus.textContent = `Appointment request prepared for WhatsApp.`;
    form.reset();
  });
}

async function init() {
  resizeCanvas();
  updateScrollTarget();
  wireInteractions();
  await preloadFrames();
  drawFrame(0);
  loader.classList.add("is-hidden");
  animateSequence();
}

init();
