"use strict";

const stages = [
  {
    min: 0,
    max: 4,
    range: "0 to 4 hours",
    title: "Digesting and storing",
    description: "Food is being absorbed. Insulin rises and incoming glucose and fat provide most of your energy.",
    fuel: "Incoming meal energy",
    autophagy: "Baseline; generally suppressed",
    confidence: "Well established",
    tone: "solid"
  },
  {
    min: 4,
    max: 12,
    range: "4 to 12 hours",
    title: "Using stored energy",
    description: "Insulin falls. Liver glycogen helps hold blood glucose steady while fat begins supplying more energy.",
    fuel: "Glycogen plus more fat",
    autophagy: "No useful clock estimate",
    confidence: "Well established",
    tone: "solid"
  },
  {
    min: 12,
    max: 18,
    range: "12 to 18 hours",
    title: "The metabolic switch begins",
    description: "Liver glycogen is lower, fat use rises, and the liver starts making more ketones. The exact timing varies widely.",
    fuel: "Glucose toward fat",
    autophagy: "Cannot be timed",
    confidence: "Approximate timing",
    tone: "emerging"
  },
  {
    min: 18,
    max: 24,
    range: "18 to 24 hours",
    title: "Ketone production rises",
    description: "Fat supplies more energy. Fasting-related cell signals may change, but they do not reveal a whole-body autophagy level.",
    fuel: "More fat and ketones",
    autophagy: "Possible marker changes",
    confidence: "Mixed evidence",
    tone: "emerging"
  },
  {
    min: 24,
    max: 48,
    range: "24 to 48 hours",
    title: "Ketosis deepens",
    description: "Liver glycogen is greatly reduced. Ketones rise and the body makes glucose from glycerol, lactate, and some amino acids.",
    fuel: "Fat, ketones, new glucose",
    autophagy: "Likely tissue-specific",
    confidence: "Use caution",
    tone: "caution"
  },
  {
    min: 48,
    max: 72,
    range: "48 to 72 hours",
    title: "Adaptation and risk",
    description: "Ketones can fuel more of the brain, while dehydration, low blood pressure, electrolyte problems, and muscle loss become more concerning.",
    fuel: "Fat and ketones",
    autophagy: "No proven milestone",
    confidence: "Medical guidance",
    tone: "caution"
  },
  {
    min: 72,
    max: 120,
    range: "72 to 120 hours",
    title: "No secret finish line",
    description: "Potential harm continues to grow. Extra health benefit, including any added benefit from autophagy, has not been established.",
    fuel: "Fat, ketones, some protein",
    autophagy: "Benefit unproven",
    confidence: "Supervision advised",
    tone: "caution"
  },
  {
    min: 120,
    max: Infinity,
    range: "120 hours and beyond",
    title: "High-risk territory",
    description: "Dangerous nutrient, electrolyte, heart-rhythm, and refeeding problems are serious concerns. This is not a do-it-yourself practice.",
    fuel: "Ongoing tissue reserves",
    autophagy: "Not a safety justification",
    confidence: "Medical setting only",
    tone: "caution"
  }
];

const root = document.documentElement;
const slider = document.querySelector("#hour-slider");
const hourOutput = document.querySelector("#hour-output");
const stagePanel = document.querySelector("#stage-panel");
const stageIndex = document.querySelector("#stage-index");
const stageRange = document.querySelector("#stage-range");
const stageTitle = document.querySelector("#stage-title");
const stageDescription = document.querySelector("#stage-description");
const stageFuel = document.querySelector("#stage-fuel");
const stageAutophagy = document.querySelector("#stage-autophagy");
const stageConfidence = document.querySelector("#stage-confidence");
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const toast = document.querySelector("#toast");

function stageForHour(hour) {
  return stages.find((stage) => hour >= stage.min && hour < stage.max) || stages.at(-1);
}

function formatHour(hour) {
  if (hour === 120) return "120+ hours";
  if (hour === 1) return "1 hour";
  return `${hour} hours`;
}

function updateExplorer(value) {
  const hour = Number(value);
  const stage = stageForHour(hour);
  const index = stages.indexOf(stage);

  hourOutput.textContent = formatHour(hour);
  stageIndex.textContent = `Stage ${index + 1} of ${stages.length}`;
  stageRange.textContent = stage.range;
  stageTitle.textContent = stage.title;
  stageDescription.textContent = stage.description;
  stageFuel.textContent = stage.fuel;
  stageAutophagy.textContent = stage.autophagy;
  stageConfidence.textContent = stage.confidence;
  stageConfidence.className = `confidence confidence-${stage.tone}`;
  stagePanel.dataset.tone = stage.tone;
  slider.style.setProperty("--slider-progress", `${(hour / 120) * 100}%`);
}

if (slider) {
  slider.addEventListener("input", (event) => updateExplorer(event.target.value));
  updateExplorer(slider.value);

  document.querySelectorAll(".timeline-jump").forEach((button) => {
    button.addEventListener("click", () => {
      slider.value = button.dataset.hour;
      updateExplorer(button.dataset.hour);
      document.querySelector(".timeline-explorer").scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => slider.focus({ preventScroll: true }), 450);
    });
  });
}

function preferredTheme() {
  if (root.dataset.theme === "light" || root.dataset.theme === "dark") {
    return root.dataset.theme;
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme, persist = false) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const dark = theme === "dark";
  themeToggle?.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  if (themeColor) themeColor.content = dark ? "#111916" : "#f3f1e8";

  if (persist) {
    try {
      localStorage.setItem("fasting-theme", theme);
    } catch (error) {}
  }
}

applyTheme(preferredTheme());

themeToggle?.addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

async function sharePage() {
  const shareData = {
    title: document.title,
    text: "A clear, evidence-aware guide to fasting, autophagy, tumor claims, insulin, and safety.",
    url: window.location.href
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast("Link copied");
  } catch (error) {
    showToast("Copy the link from your address bar");
  }
}

document.querySelectorAll(".share-button").forEach((button) => {
  button.addEventListener("click", sharePage);
});

document.querySelector(".print-button")?.addEventListener("click", () => window.print());

const revealItems = document.querySelectorAll(".reveal");
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion && "IntersectionObserver" in window) {
  revealItems.forEach((item) => {
    if (item.getBoundingClientRect().top < window.innerHeight * 0.95) {
      item.classList.add("is-visible");
    }
  });
  root.classList.add("reveal-enabled");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });

  revealItems.forEach((item) => {
    if (!item.classList.contains("is-visible")) revealObserver.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const navLinks = [...document.querySelectorAll(".main-nav a")];
const observedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && observedSections.length) {
  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visible) return;
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${visible.target.id}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-25% 0px -65% 0px", threshold: [0, 0.2, 0.5] });

  observedSections.forEach((section) => navObserver.observe(section));
}

const faqItems = [...document.querySelectorAll(".faq-list details")];

let printing = false;

faqItems.forEach((detail) => {
  detail.addEventListener("toggle", () => {
    if (printing || !detail.open) return;
    faqItems.forEach((other) => {
      if (other !== detail) other.open = false;
    });
  });
});

// Printing must not lose collapsed answers, so open every entry and restore it afterwards.
let printState = null;

window.addEventListener("beforeprint", () => {
  if (printState) return;
  printing = true;
  printState = faqItems.map((detail) => detail.open);
  faqItems.forEach((detail) => {
    detail.open = true;
  });
});

window.addEventListener("afterprint", () => {
  if (!printState) return;
  faqItems.forEach((detail, index) => {
    detail.open = printState[index];
  });
  printState = null;
  printing = false;
});
