const navToggle = document.getElementById("nav-toggle");
const siteNav = document.getElementById("site-nav");
const copyDiscordButton = document.getElementById("copy-discord");
const copyFeedback = document.getElementById("copy-feedback");
const yearNode = document.getElementById("year");
const revealItems = document.querySelectorAll(".reveal");
const contactChatForm = document.getElementById("contact-chat-form");
const contactChatStatus = document.getElementById("contact-chat-status");
const contactChatThread = document.getElementById("contact-chat-thread");
const contactChatMessages = document.getElementById("contact-chat-messages");
const contactChatThreadStatus = document.getElementById("contact-chat-thread-status");
const contactChatSend = document.getElementById("contact-chat-send");
const contactChatReply = document.getElementById("contact-chat-reply");
const supportBubble = document.getElementById("support-bubble");
const supportPanel = document.getElementById("support-panel");
const supportClose = document.getElementById("support-close");
const supportWidgetStatus = document.getElementById("support-widget-status");
const supportForm = document.getElementById("support-form");
const supportChat = document.getElementById("support-chat");
const supportMessages = document.getElementById("support-messages");
const supportSend = document.getElementById("support-send");
const supportReply = document.getElementById("support-reply");
const glowCards = document.querySelectorAll(
  ".stats-strip article, .service-card, .showcase-card, .benefit-card, .terminal-card, .terminal-stats article, .live-contact-panel, .contact-card, .contact-item"
);

const CHAT_STORAGE_KEY = "zemora-live-chat-id";
const CHAT_TOKEN_STORAGE_KEY = "zemora-live-chat-token";
const CONTACT_EMAIL = "contact@zemora.fr";
let activeChatId = Number(window.localStorage.getItem(CHAT_STORAGE_KEY) || 0);
let activeChatToken = String(window.localStorage.getItem(CHAT_TOKEN_STORAGE_KEY) || "");
let chatPollTimer = null;

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

if (copyDiscordButton && copyFeedback) {
  copyDiscordButton.addEventListener("click", async () => {
    const link = copyDiscordButton.dataset.copy || "";

    try {
      await navigator.clipboard.writeText(link);
      copyFeedback.textContent = "Lien Discord copie.";
    } catch {
      copyFeedback.textContent = "Copie impossible ici, utilise le bouton Discord juste au-dessus.";
    }
  });
}

function renderChatMessages(messages) {
  if (contactChatMessages) {
    contactChatMessages.innerHTML = messages.map((message) => `
      <div class="chat-bubble ${escapeHtml(message.sender)}">
        ${escapeHtml(message.message)}
      </div>
    `).join("");
    contactChatMessages.scrollTop = contactChatMessages.scrollHeight;
  }

  if (supportMessages) {
    supportMessages.innerHTML = messages.map((message) => `
      <div class="support-message ${escapeHtml(message.sender)}">
        ${escapeHtml(message.message)}
      </div>
    `).join("");
    supportMessages.scrollTop = supportMessages.scrollHeight;
  }
}

function syncChatUI(chat = {}, messages = []) {
  if (activeChatId) {
    contactChatThread?.classList.remove("hidden");
    supportChat?.classList.remove("hidden");
    supportForm?.classList.add("hidden");
  }

  renderChatMessages(messages);

  const parts = [];
  if (chat.projectType) parts.push(chat.projectType);
  if (chat.status) parts.push(`Statut: ${chat.status}`);
  const statusText = parts.join(" • ") || "Conversation ouverte";

  if (contactChatThreadStatus) {
    contactChatThreadStatus.textContent = statusText;
  }

  if (supportWidgetStatus) {
    supportWidgetStatus.textContent = statusText;
  }
}

async function refreshChatThread() {
  if (!activeChatId || !activeChatToken) return;

  const query = new URLSearchParams({
    chatId: String(activeChatId),
    chatToken: activeChatToken
  });
  const response = await fetch(`/api/chat/messages?${query.toString()}`);
  const data = await response.json();
  if (!response.ok) {
    return;
  }

  syncChatUI(data.chat || {}, data.messages || []);
}

function startChatPolling() {
  if (chatPollTimer) {
    clearInterval(chatPollTimer);
  }

  if (!activeChatId) {
    return;
  }

  refreshChatThread().catch(() => {});
  chatPollTimer = setInterval(() => {
    refreshChatThread().catch(() => {});
  }, 4000);
}

async function startChatFromForm(form) {
  const formData = new FormData(form);
  const payload = {
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    discordHandle: String(formData.get("discordHandle") || "").trim(),
    projectType: String(formData.get("projectType") || "").trim(),
    message: String(formData.get("message") || "").trim()
  };

  if (contactChatStatus) {
    contactChatStatus.textContent = "Ouverture du chat...";
  }
  if (supportWidgetStatus) {
    supportWidgetStatus.textContent = "Ouverture du chat...";
  }

  try {
    const response = await fetch("/api/chat/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok || !data.chatId) {
      throw new Error(data.error || "Impossible d'ouvrir le chat.");
    }

    activeChatId = Number(data.chatId);
    activeChatToken = String(data.chatToken || "");
    window.localStorage.setItem(CHAT_STORAGE_KEY, String(activeChatId));
    window.localStorage.setItem(CHAT_TOKEN_STORAGE_KEY, activeChatToken);

    contactChatForm?.reset();
    supportForm?.reset();

    if (contactChatStatus) {
      contactChatStatus.textContent = "Conversation ouverte. Tu peux continuer ici.";
    }

    supportPanel?.classList.add("active");
    supportBubble?.setAttribute("aria-expanded", "true");
    startChatPolling();
  } catch (error) {
    const message = "Le chat direct sera connecté sur la version serveur. Pour cette version publique, contacte-moi sur Discord ou par email.";
    if (contactChatStatus) {
      contactChatStatus.textContent = message;
    }
    if (supportWidgetStatus) {
      supportWidgetStatus.textContent = message;
    }

    const subject = encodeURIComponent(`Demande Zemora - ${payload.projectType || "Projet"}`);
    const body = encodeURIComponent(`Nom: ${payload.name}\nEmail: ${payload.email}\nDiscord: ${payload.discordHandle}\nProjet: ${payload.projectType}\n\nMessage:\n${payload.message}`);
    window.open(`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`, "_self");
  }
}

async function sendChatMessage(message) {
  if (!activeChatId || !message) {
    return;
  }

  await fetch("/api/chat/message", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      chatId: activeChatId,
      chatToken: activeChatToken,
      message
    })
  });

  refreshChatThread().catch(() => {});
}

contactChatForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  await startChatFromForm(contactChatForm);
});

supportForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  await startChatFromForm(supportForm);
});

contactChatSend?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = String(contactChatReply?.value || "").trim();
  if (contactChatReply) {
    contactChatReply.value = "";
  }

  await sendChatMessage(message);
});

supportSend?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = String(supportReply?.value || "").trim();
  if (supportReply) {
    supportReply.value = "";
  }

  await sendChatMessage(message);
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.16
  });

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

if (glowCards.length && window.matchMedia("(hover: hover)").matches) {
  glowCards.forEach((card) => {
    card.classList.add("glow-card");

    card.addEventListener("pointerenter", () => {
      card.classList.add("is-hovered");
    });

    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-hovered");
      card.style.removeProperty("--glow-x");
      card.style.removeProperty("--glow-y");
    });

    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width) * 100;
      const y = ((event.clientY - bounds.top) / bounds.height) * 100;
      card.style.setProperty("--glow-x", `${x}%`);
      card.style.setProperty("--glow-y", `${y}%`);
    });
  });
}

if (supportBubble && supportPanel) {
  supportBubble.addEventListener("click", () => {
    const isOpen = supportPanel.classList.toggle("active");
    supportBubble.setAttribute("aria-expanded", String(isOpen));
  });
}

supportClose?.addEventListener("click", () => {
  supportPanel?.classList.remove("active");
  supportBubble?.setAttribute("aria-expanded", "false");
});

if (activeChatId) {
  startChatPolling();
}

// ZEMORA PREMIUM TERMINAL
const terminalLiveText = document.getElementById("terminal-live-text");
const terminalStream = document.getElementById("terminal-stream");
const terminalQualityValue = document.getElementById("terminal-quality-value");
const terminalProgressFill = document.getElementById("terminal-progress-fill");
const terminalStatusLabel = document.getElementById("terminal-status-label");
const metricUi = document.getElementById("metric-ui");
const metricMobile = document.getElementById("metric-mobile");
const metricSpeed = document.getElementById("metric-speed");
const terminalPhrases = [
  "optimisation du rendu premium",
  "scan mobile: boutons tactiles OK",
  "animation console: latence 0 ms",
  "déploiement: assets compressés",
  "audit visuel: hero calibré"
];
const terminalStatuses = ["Live build", "Polishing", "Deploying", "Optimized"];
const terminalScript = [
  { type: "command", prompt: "user@zemora:~$", text: "zemora create premium-site", wait: 420 },
  { type: "response", text: "Structure créée • Hero calibré • UI prête ✓", wait: 520 },
  { type: "command", prompt: "user@zemora:~$", text: "zemora animate console --alive", wait: 420 },
  { type: "response", text: "Points live • Curseur actif • Scan lumineux ✓", wait: 520 },
  { type: "command", prompt: "user@zemora:~$", text: "zemora polish responsive", wait: 420 },
  { type: "response", text: "Mobile fluide • Desktop net • SEO propre ✓", wait: 520 },
  { type: "command", prompt: "user@zemora:~$", text: "zemora deploy github-pages", wait: 420 },
  { type: "response", text: "Lien public prêt • Cache rafraîchi • Rendu premium ✓", wait: 900 }
];
let terminalPhraseIndex = 0;
let terminalStatusIndex = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createDots() {
  const dots = document.createElement("span");
  dots.className = "terminal-typing-dots";
  dots.setAttribute("aria-hidden", "true");
  dots.innerHTML = "<i></i><i></i><i></i>";
  return dots;
}

async function typeTerminalLine(entry) {
  if (!terminalStream) return;

  const line = document.createElement("p");
  line.className = "terminal-line is-new " + (entry.type === "response" ? "terminal-response" : "terminal-line-command");

  if (entry.prompt) {
    const prompt = document.createElement("span");
    prompt.className = "prompt";
    prompt.textContent = entry.prompt + " ";
    line.appendChild(prompt);
  }

  const text = document.createElement("span");
  text.className = entry.type === "command" ? "terminal-command" : "terminal-output";
  line.appendChild(text);
  line.appendChild(createDots());
  terminalStream.appendChild(line);
  terminalStream.scrollTop = terminalStream.scrollHeight;

  for (const char of entry.text) {
    text.textContent += char;
    await sleep(entry.type === "command" ? 22 : 10);
  }

  line.querySelector(".terminal-typing-dots")?.remove();
  if (entry.type === "response" && line.textContent.includes("✓")) {
    line.innerHTML = line.innerHTML.replace("✓", '<span class="terminal-check">✓</span>');
  }
  await sleep(entry.wait || 350);
}

async function runTerminalLoop() {
  if (!terminalStream || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  while (true) {
    terminalStream.innerHTML = "";
    for (const entry of terminalScript) {
      await typeTerminalLine(entry);
    }
    await sleep(900);
  }
}

function animateMetric(node, min, max, suffix = "") {
  if (!node) return;
  const next = Math.floor(min + Math.random() * (max - min + 1));
  node.textContent = String(next) + suffix;
}

if (terminalLiveText) {
  setInterval(() => {
    terminalPhraseIndex = (terminalPhraseIndex + 1) % terminalPhrases.length;
    terminalLiveText.animate(
      [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-7px)" }],
      { duration: 170, easing: "ease-out" }
    ).onfinish = () => {
      terminalLiveText.textContent = terminalPhrases[terminalPhraseIndex];
      terminalLiveText.animate(
        [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 240, easing: "ease-out" }
      );
    };
  }, 1800);
}

setInterval(() => {
  const quality = 92 + Math.floor(Math.random() * 8);
  if (terminalQualityValue) terminalQualityValue.textContent = String(quality) + "%";
  if (terminalProgressFill) terminalProgressFill.style.setProperty("--quality", String(quality) + "%");
  terminalStatusIndex = (terminalStatusIndex + 1) % terminalStatuses.length;
  if (terminalStatusLabel) terminalStatusLabel.textContent = terminalStatuses[terminalStatusIndex];
  animateMetric(metricUi, 94, 100, "%");
  animateMetric(metricMobile, 18, 32);
  animateMetric(metricSpeed, 24, 64);
}, 1100);

animateMetric(metricUi, 94, 100, "%");
animateMetric(metricMobile, 18, 32);
animateMetric(metricSpeed, 24, 64);
runTerminalLoop().catch(() => {});
// END ZEMORA PREMIUM TERMINAL
