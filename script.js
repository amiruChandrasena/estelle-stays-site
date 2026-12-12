const ENQUIRY_EMAIL = "hello@estellestays.au";

// Analytics (GA4-ready). Paste your Google Analytics 4 Measurement ID in GA4_ID
// and the events below flow automatically into your property.
const GA4_ID = "G-44KZPHKJWJ";
window.dataLayer = window.dataLayer || [];
function track(event, params) {
  window.dataLayer.push(Object.assign({ event: event }, params || {}));
  if (window.gtag) window.gtag("event", event, params || {});
}
if (GA4_ID) {
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
  document.head.appendChild(s);
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID);
}

// Track clicks: phone calls, call-to-action buttons and content links.
document.addEventListener("click", (event) => {
  const a = event.target.closest("a");
  if (!a) return;
  const label = (a.textContent || "").trim().slice(0, 60);
  const href = a.getAttribute("href");
  if (href && href.startsWith("tel:")) {
    track("call_click", { number: href.replace("tel:", "") });
  } else if (a.classList.contains("btn")) {
    track("cta_click", { label: label, url: href });
  } else if (a.classList.contains("more")) {
    track("link_click", { label: label, url: href });
  }
});

// Scroll depth (25/50/75/100%) to see how far down each page people read.
const depthSeen = {};
window.addEventListener("scroll", () => {
  const doc = document.documentElement;
  const pct = Math.round(((doc.scrollTop + doc.clientHeight) / doc.scrollHeight) * 100);
  [25, 50, 75, 100].forEach((m) => {
    if (pct >= m && !depthSeen[m]) {
      depthSeen[m] = true;
      track("scroll_depth", { depth: m, page: location.pathname });
    }
  });
}, { passive: true });

// Form engagement: first time someone starts typing in an enquiry form.
document.querySelectorAll("form.enquiry input, form.enquiry select, form.enquiry textarea").forEach((el) => {
  el.addEventListener("focus", () => {
    const form = el.closest("form");
    track("form_engagement", { form: (form && form.dataset.subject) || "enquiry" });
  }, { once: true });
});

document.documentElement.classList.add("js");

const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

document.querySelectorAll("form.enquiry").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = form.querySelector(".status");
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const lines = [];
    for (const [key, value] of new FormData(form).entries()) {
      if (value) lines.push(key + ": " + value);
    }
    const subject = encodeURIComponent((form.dataset.subject || "Website enquiry"));
    const body = encodeURIComponent(lines.join("\n"));
    track("form_submit", { form: form.dataset.subject || "Website enquiry" });
    window.location.href = "mailto:" + ENQUIRY_EMAIL + "?subject=" + subject + "&body=" + body;
    if (status) {
      status.textContent = "Your email app should open with your message. If it does not, write to " + ENQUIRY_EMAIL + " directly.";
    }
  });
});

// Home page: slowly rotating photo backdrop (static when reduced motion is on).
const slides = document.querySelectorAll(".slides img");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (slides.length > 1 && !reduceMotion) {
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove("on");
    current = (current + 1) % slides.length;
    slides[current].classList.add("on");
  }, 6000);
}

// Apartments page: filter cards by bedroom count.
const filterBar = document.querySelector("[data-beds][role='group'], .filters");
if (filterBar) {
  const buttons = filterBar.querySelectorAll("button[data-beds]");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const wanted = button.dataset.beds;
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      document.querySelectorAll(".unit-card").forEach((card) => {
        card.hidden = !(wanted === "all" || card.dataset.beds === wanted);
      });
    });
  });
}

// Apartment pages: full-screen photo viewer with keyboard and swipe-free navigation.
const shots = Array.from(document.querySelectorAll("a.shot"));
if (shots.length && typeof HTMLDialogElement === "function") {
  const dialog = document.createElement("dialog");
  dialog.className = "lightbox";
  dialog.setAttribute("aria-label", "Photo viewer");
  dialog.innerHTML =
    '<img alt="">' +
    '<button type="button" class="lb-prev" aria-label="Previous photo">&#8249;</button>' +
    '<button type="button" class="lb-next" aria-label="Next photo">&#8250;</button>' +
    '<button type="button" class="lb-close" aria-label="Close photo viewer">&times;</button>';
  document.body.appendChild(dialog);
  const image = dialog.querySelector("img");
  let index = 0;

  const show = (i) => {
    index = (i + shots.length) % shots.length;
    const link = shots[index];
    image.src = link.getAttribute("href");
    image.alt = link.querySelector("img").alt;
  };

  shots.forEach((link, i) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      show(i);
      dialog.showModal();
    });
  });
  dialog.querySelector(".lb-prev").addEventListener("click", () => show(index - 1));
  dialog.querySelector(".lb-next").addEventListener("click", () => show(index + 1));
  dialog.querySelector(".lb-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener("keydown", (event) => {
    if (!dialog.open) return;
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
}

// Scroll reveal: tag common content so it fades in as you scroll.
const revealSel = ".block .kicker, .block h2, .block .intro, .steps > li, .checklist > li, .facts, .cta-band .wrap, .grid.three > div";
document.querySelectorAll(revealSel).forEach((el) => el.classList.add("reveal"));

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("in"));
}

// Animated number counters (count up when they scroll into view).
const counters = document.querySelectorAll(".stat[data-count]");
if ("IntersectionObserver" in window && !reduceMotion) {
  counters.forEach((el) => {
    el.textContent = (el.dataset.prefix || "") + "0" + (el.dataset.suffix || "");
  });
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      counterObserver.unobserve(el);
      const target = parseFloat(el.dataset.count);
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const duration = 1400;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(target * eased).toLocaleString("en-AU") + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  counters.forEach((el) => counterObserver.observe(el));
}
