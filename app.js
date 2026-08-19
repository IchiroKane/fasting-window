"use strict";

const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const toast = document.querySelector("#toast");

const storageKeys = {
  theme: "health-standard-theme",
  habits: "health-standard-habits-v1"
};

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The guide still works when storage is blocked.
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // The guide still works when storage is blocked.
  }
}

function showToast(message) {
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2400);
}

function preferredTheme() {
  if (root.dataset.theme === "light" || root.dataset.theme === "dark") {
    return root.dataset.theme;
  }

  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme, persist = false) {
  const nextTheme = theme === "dark" ? "dark" : "light";
  const isDark = nextTheme === "dark";

  root.dataset.theme = nextTheme;
  root.style.colorScheme = nextTheme;
  themeToggle?.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  if (themeColor) {
    themeColor.content = isDark ? "#101814" : "#f2efe5";
  }

  if (persist) {
    writeStorage(storageKeys.theme, nextTheme);
  }
}

applyTheme(preferredTheme());

themeToggle?.addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});

const habitInputs = [...document.querySelectorAll("[data-habit]")];
const habitCount = document.querySelector("#habit-count");
const habitProgress = document.querySelector("#habit-progress");
const resetHabits = document.querySelector("#reset-habits");

function savedHabits() {
  const rawValue = readStorage(storageKeys.habits);
  if (!rawValue) return {};

  try {
    const value = JSON.parse(rawValue);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function currentHabits() {
  return Object.fromEntries(
    habitInputs.map((input) => [input.dataset.habit, input.checked])
  );
}

function updateHabitProgress(persist = true) {
  const completed = habitInputs.filter((input) => input.checked).length;
  const total = habitInputs.length;
  const progress = total ? (completed / total) * 360 : 0;
  const label = `${completed} of ${total} habits checked`;

  if (habitCount) habitCount.textContent = String(completed);
  if (habitProgress) {
    habitProgress.style.setProperty("--progress", `${progress}deg`);
    habitProgress.setAttribute("aria-label", label);
    habitProgress.setAttribute("aria-valuenow", String(completed));
    habitProgress.setAttribute("aria-valuemax", String(total));
  }

  if (persist) {
    writeStorage(storageKeys.habits, JSON.stringify(currentHabits()));
  }
}

if (habitInputs.length) {
  const restoredHabits = savedHabits();
  habitInputs.forEach((input) => {
    input.checked = restoredHabits[input.dataset.habit] === true;
    input.addEventListener("change", () => updateHabitProgress());
  });
  updateHabitProgress(false);
}

resetHabits?.addEventListener("click", () => {
  habitInputs.forEach((input) => {
    input.checked = false;
  });
  removeStorage(storageKeys.habits);
  updateHabitProgress(false);
  showToast("Checklist reset");
});

const filterButtons = [...document.querySelectorAll(".filter-button")];
const decisionCards = [...document.querySelectorAll(".decision-card")];
const filterStatus = document.querySelector("#filter-status");

function applyFilter(filter) {
  let visibleCount = 0;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  decisionCards.forEach((card) => {
    const isVisible = filter === "all" || card.dataset.topic === filter;
    card.classList.toggle("is-filtered-out", !isVisible);
    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  const decisionGrid = document.querySelector("#decision-grid");
  decisionGrid?.setAttribute(
    "aria-label",
    `Showing ${visibleCount} of ${decisionCards.length} grocery decisions`
  );
  if (filterStatus) {
    filterStatus.textContent = `Showing ${visibleCount} of ${decisionCards.length} grocery decisions.`;
  }
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => applyFilter(button.dataset.filter || "all"));
});

async function copyPageLink() {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(window.location.href);
      return true;
    } catch {
      // Fall through to the legacy copy path.
    }
  }

  const copyTarget = document.createElement("textarea");
  copyTarget.value = window.location.href;
  copyTarget.setAttribute("readonly", "");
  copyTarget.style.position = "fixed";
  copyTarget.style.opacity = "0";
  document.body.append(copyTarget);
  copyTarget.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  copyTarget.remove();
  return copied;
}

async function sharePage() {
  const shareData = {
    title: document.title,
    text: "A practical, evidence-based field guide to everyday health and prevention.",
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

  showToast(await copyPageLink() ? "Link copied" : "Copy the link from your address bar");
}

document.querySelectorAll(".share-button").forEach((button) => {
  button.addEventListener("click", sharePage);
});

document.querySelector(".print-button")?.addEventListener("click", () => window.print());

let printState = null;
let preparingPrint = false;

window.addEventListener("beforeprint", () => {
  if (printState) return;

  preparingPrint = true;
  const details = [...document.querySelectorAll("details")];
  printState = {
    cards: decisionCards.map((card) => card.hidden),
    details: details.map((detail) => detail.open)
  };

  decisionCards.forEach((card) => {
    card.hidden = false;
  });
  details.forEach((detail) => {
    detail.open = true;
  });
});

window.addEventListener("afterprint", () => {
  if (!printState) return;

  decisionCards.forEach((card, index) => {
    card.hidden = printState.cards[index];
  });
  document.querySelectorAll("details").forEach((detail, index) => {
    detail.open = printState.details[index];
  });

  printState = null;
  preparingPrint = false;
});

const revealItems = [...document.querySelectorAll(".reveal")];
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion && "IntersectionObserver" in window) {
  revealItems.forEach((item) => {
    if (item.getBoundingClientRect().top < window.innerHeight * 0.96) {
      item.classList.add("is-visible");
    }
  });
  root.classList.add("reveal-enabled");

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
  );

  revealItems.forEach((item) => {
    if (!item.classList.contains("is-visible")) revealObserver.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const navLinks = [...document.querySelectorAll(".main-nav a")];
const navSections = navLinks
  .map((link) => document.getElementById(link.hash.slice(1)))
  .filter(Boolean);

function setActiveNav(sectionId) {
  navLinks.forEach((link) => {
    const isActive = link.hash === `#${sectionId}`;
    link.classList.toggle("is-active", isActive);
    if (isActive) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

if ("IntersectionObserver" in window && navSections.length) {
  const visibleSections = new Set();
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSections.add(entry.target);
        else visibleSections.delete(entry.target);
      });

      const activeSection = [...visibleSections].sort(
        (a, b) =>
          Math.abs(a.getBoundingClientRect().top - window.innerHeight * 0.28) -
          Math.abs(b.getBoundingClientRect().top - window.innerHeight * 0.28)
      )[0];

      if (activeSection) setActiveNav(activeSection.id);
    },
    { rootMargin: "-20% 0px -68% 0px", threshold: 0 }
  );

  navSections.forEach((section) => navObserver.observe(section));
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => setActiveNav(link.hash.slice(1)));
});

document.querySelectorAll(".faq-list details").forEach((detail) => {
  detail.addEventListener("toggle", () => {
    if (preparingPrint || !detail.open) return;

    document.querySelectorAll(".faq-list details[open]").forEach((other) => {
      if (other !== detail) other.open = false;
    });
  });
});
