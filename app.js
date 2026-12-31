/**
 * Application controller for ustayemre.com
 * Coordinates localization, live Istanbul HUD clock, frosted glass modals,
 * clipboard feedback, ambient cursor glow, and TR/EN reboot choreography.
 */
(function () {
  const LANG_STORAGE_KEY = "ustayemre_lang";

  const SOCIAL_ICON_PATHS = {
    github:
      '<path d="M12 2C6.475 2 2 6.475 2 12a9.994 9.994 0 0 0 6.838 9.488c.5.087.687-.213.687-.476 0-.237-.013-1.024-.013-1.862-2.512.463-3.162-.612-3.362-1.175-.113-.288-.6-1.175-1.025-1.413-.35-.187-.85-.65-.013-.662.788-.013 1.35.725 1.538 1.025.9 1.512 2.338 1.087 2.912.825.088-.65.35-1.087.638-1.337-2.225-.25-4.55-1.113-4.55-4.938 0-1.088.387-1.987 1.025-2.688-.1-.25-.45-1.275.1-2.65 0 0 .837-.262 2.75 1.026a9.28 9.28 0 0 1 2.5-.338c.85 0 1.7.112 2.5.337 1.912-1.3 2.75-1.024 2.75-1.024.55 1.375.2 2.4.1 2.65.637.7 1.025 1.587 1.025 2.687 0 3.838-2.337 4.688-4.562 4.938.362.312.675.912.675 1.85 0 1.337-.013 2.412-.013 2.75 0 .262.188.574.688.474A10.016 10.016 0 0 0 22 12c0-5.525-4.475-10-10-10Z" />',
    x:
      '<path d="M17.53 3H20.6l-6.7 7.66L21.78 21h-6.17l-4.83-6.32L5.25 21H2.18l7.17-8.19L1.78 3h6.32l4.37 5.77L17.53 3Zm-1.08 16.17h1.7L7.18 4.74H5.36l11.09 14.43Z" />',
    linkedin:
      '<path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />'
  };

  function getNestedValue(obj, path) {
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderIconStack(id) {
    const pathMarkup = SOCIAL_ICON_PATHS[id] || "";
    return `
      <span class="icon-stack" aria-hidden="true">
        <svg class="icon-base" viewBox="0 0 24 24" fill="currentColor">${pathMarkup}</svg>
        <svg class="icon-prism" viewBox="0 0 24 24" fill="url(#prismaticGradient)">${pathMarkup}</svg>
      </span>
    `;
  }

  function detectInitialLanguage() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "tr" || saved === "en") return saved;
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    const navLang = (navigator.language || "en").toLowerCase();
    return navLang.startsWith("tr") ? "tr" : "en";
  }

  function init() {
    const config = window.SITE_CONFIG;
    if (!config) return;

    const stage = document.getElementById("stage");
    const canvas = document.getElementById("particle-canvas");
    const clockEl = document.getElementById("hud-clock");
    const langToggleBtn = document.getElementById("lang-toggle");
    const dockEl = document.getElementById("glass-dock");
    const dockSocialsEl = document.getElementById("dock-socials");
    const modalBackdrop = document.getElementById("modal-backdrop");
    const modalPanel = document.getElementById("modal-panel");
    const modalEyebrow = document.getElementById("modal-eyebrow");
    const modalBody = document.getElementById("modal-body");
    const modalCloseBtn = document.getElementById("modal-close");
    const toastEl = document.getElementById("toast");
    const taglineEl = document.querySelector(".hero-tagline");

    let currentLang = detectInitialLanguage();
    let activePanel = null;
    let lastFocusedBeforeModal = null;
    let isRebooting = false;
    let modalCloseTimer = 0;
    let toastTimer = 0;

    function getDict() {
      return config.i18n[currentLang] || config.i18n.en;
    }

    function setUiState(state) {
      stage.dataset.uiState = state;
    }

    function showToast(message) {
      clearTimeout(toastTimer);
      toastEl.innerHTML = `
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="url(#prismaticGradient)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
        <span>${escapeHtml(message)}</span>
      `;
      toastEl.setAttribute("aria-hidden", "false");
      toastEl.classList.add("is-visible");

      toastTimer = setTimeout(() => {
        toastEl.classList.remove("is-visible");
        toastEl.setAttribute("aria-hidden", "true");
      }, 2200);
    }

    function applyLanguage(lang) {
      currentLang = lang === "tr" ? "tr" : "en";
      const dict = getDict();

      document.documentElement.lang = currentLang;
      document.title = dict.pageTitle;

      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && dict.metaDescription) {
        metaDesc.setAttribute("content", dict.metaDescription);
      }

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        const val = getNestedValue(dict, key);
        if (typeof val === "string") {
          el.textContent = val;
        }
      });

      langToggleBtn.querySelectorAll("[data-lang-option]").forEach((opt) => {
        const isCurrent = opt.getAttribute("data-lang-option") === currentLang;
        opt.classList.toggle("is-active", isCurrent);
      });

      langToggleBtn.setAttribute("aria-label", dict.a11y.switchLang);
      modalCloseBtn.setAttribute("aria-label", dict.a11y.closeModal);
      canvas.setAttribute("aria-label", dict.a11y.canvasLabel);
      dockEl.setAttribute("aria-label", dict.a11y.dockLabel);

      if (activePanel) {
        renderModalContent(activePanel);
      }
    }

    function renderDockSocials() {
      dockSocialsEl.innerHTML = config.socials
        .map(
          (item) => `
            <a
              class="social-icon-link"
              href="${escapeHtml(item.url)}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="${escapeHtml(item.label)}"
              title="${escapeHtml(item.label)}"
            >
              ${renderIconStack(item.id)}
            </a>
          `
        )
        .join("");
    }

    function updateClock() {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: config.timezone,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        }).format(new Date());
        clockEl.textContent = `${config.cityCode} · ${formatted}`;
      } catch (_) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        const ss = String(now.getSeconds()).padStart(2, "0");
        clockEl.textContent = `${config.cityCode} · ${hh}:${mm}:${ss}`;
      }
    }

    function renderAboutModal(dict) {
      const a = dict.about;
      modalEyebrow.textContent = a.eyebrow;
      modalBody.innerHTML = `
        <h2 id="modal-title" class="modal-title">${escapeHtml(a.title)}</h2>
        <div class="modal-prose">
          ${a.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        </div>
        <p class="modal-section-label">${escapeHtml(a.focusLabel)}</p>
        <div class="tag-row">
          ${a.focusTags.map((tag) => `<span class="glass-tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
      `;
    }

    function renderProjectsModal(dict) {
      const p = dict.projects;
      modalEyebrow.textContent = p.eyebrow;

      if (Array.isArray(config.projects) && config.projects.length > 0) {
        const cards = config.projects
          .map((proj) => {
            const title = typeof proj.title === "object" ? proj.title[currentLang] || proj.title.en : proj.title;
            const summary = typeof proj.summary === "object" ? proj.summary[currentLang] || proj.summary.en : proj.summary;
            const badge = proj.badge
              ? typeof proj.badge === "object"
                ? proj.badge[currentLang] || proj.badge.en
                : proj.badge
              : "";
            const cta = proj.cta
              ? typeof proj.cta === "object"
                ? proj.cta[currentLang] || proj.cta.en
                : proj.cta
              : "";
            const tags = (proj.tags || []).map((t) => `<span class="glass-tag">${escapeHtml(t)}</span>`).join("");
            const tagName = proj.url ? "a" : "article";
            const linkAttrs = proj.url
              ? ` href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer"`
              : "";
            const badgeHtml = badge
              ? `<div class="project-badge"><span class="badge-prism-dot" aria-hidden="true"></span><span>${escapeHtml(badge)}</span></div>`
              : "";
            const arrowHtml = proj.url
              ? `<svg class="project-card-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>`
              : "";
            const ctaHtml = proj.url && cta ? `<span class="project-card-cta">${escapeHtml(cta)}</span>` : "";

            return `
              <${tagName} class="project-card"${linkAttrs}>
                <div class="project-card-top">
                  ${badgeHtml}
                  <div class="project-card-meta">
                    <span class="project-card-year">${escapeHtml(proj.year || "")}</span>
                    ${arrowHtml}
                  </div>
                </div>
                <h3 class="project-card-title">${escapeHtml(title)}</h3>
                <p class="project-card-summary">${escapeHtml(summary)}</p>
                <div class="project-card-foot">
                  <div class="tag-row">${tags}</div>
                  ${ctaHtml}
                </div>
              </${tagName}>
            `;
          })
          .join("");

        modalBody.innerHTML = `
          <h2 id="modal-title" class="modal-title">${escapeHtml(p.title)}</h2>
          <div class="project-list">${cards}</div>
        `;
        return;
      }

      modalBody.innerHTML = `
        <h2 id="modal-title" class="modal-title">${escapeHtml(p.title)}</h2>
        <div class="coming-soon-card">
          <div class="coming-soon-badge">
            <span class="badge-prism-dot" aria-hidden="true"></span>
            <span>${escapeHtml(p.badge)}</span>
          </div>
          <h3 class="coming-soon-heading">${escapeHtml(p.comingSoonTitle)}</h3>
          <p class="coming-soon-body">${escapeHtml(p.comingSoonBody)}</p>
          <p class="coming-soon-footnote">${escapeHtml(p.comingSoonFootnote)}</p>
        </div>
      `;
    }

    async function copyEmailToClipboard(copyBtn) {
      const dict = getDict();
      const email = config.email;
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch (_) {
          copied = false;
        }
      }

      if (!copied) {
        const temp = document.createElement("textarea");
        temp.value = email;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        try {
          copied = document.execCommand("copy");
        } catch (_) {
          copied = false;
        }
        document.body.removeChild(temp);
      }

      if (!copied) return;

      const labelEl = copyBtn.querySelector(".email-copy-label");
      const iconEl = copyBtn.querySelector(".email-copy-icon");
      copyBtn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = dict.contact.copied;
      if (iconEl) {
        iconEl.innerHTML =
          '<path d="M20 6 9 17l-5-5" stroke="url(#prismaticGradient)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />';
      }

      showToast(dict.contact.toastCopied);

      setTimeout(() => {
        if (!document.body.contains(copyBtn)) return;
        const freshDict = getDict();
        copyBtn.classList.remove("is-copied");
        if (labelEl) labelEl.textContent = freshDict.contact.copy;
        if (iconEl) {
          iconEl.innerHTML =
            '<rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />';
        }
      }, 2000);
    }

    function renderContactModal(dict) {
      const c = dict.contact;
      modalEyebrow.textContent = c.eyebrow;

      const socialCards = config.socials
        .map(
          (item) => `
            <a
              class="contact-social-card"
              href="${escapeHtml(item.url)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <div class="contact-social-top">
                ${renderIconStack(item.id)}
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </div>
              <div>
                <div class="contact-social-label">${escapeHtml(item.label)}</div>
                <div class="contact-social-handle">${escapeHtml(item.handle)}</div>
              </div>
            </a>
          `
        )
        .join("");

      modalBody.innerHTML = `
        <h2 id="modal-title" class="modal-title">${escapeHtml(c.title)}</h2>
        <p class="modal-subtitle">${escapeHtml(c.subtitle)}</p>

        <p class="modal-section-label">${escapeHtml(c.emailLabel)}</p>
        <button type="button" id="email-copy-btn" class="email-copy-row">
          <span class="email-address">${escapeHtml(config.email)}</span>
          <span class="email-copy-pill">
            <svg class="email-copy-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span class="email-copy-label">${escapeHtml(c.copy)}</span>
          </span>
        </button>

        <p class="modal-section-label">${escapeHtml(c.socialsLabel)}</p>
        <div class="contact-socials-grid">${socialCards}</div>
      `;

      const copyBtn = document.getElementById("email-copy-btn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => copyEmailToClipboard(copyBtn));
      }
    }

    function renderModalContent(panelName) {
      const dict = getDict();
      if (panelName === "about") renderAboutModal(dict);
      else if (panelName === "projects") renderProjectsModal(dict);
      else if (panelName === "contact") renderContactModal(dict);
    }

    function syncDockActiveButton(panelName) {
      dockEl.querySelectorAll(".dock-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.panel === panelName);
      });
    }

    function openModal(panelName) {
      if (isRebooting) return;

      if (activePanel === panelName) {
        closeModal();
        return;
      }

      clearTimeout(modalCloseTimer);
      lastFocusedBeforeModal = activePanel ? lastFocusedBeforeModal : document.activeElement;
      activePanel = panelName;
      renderModalContent(panelName);
      syncDockActiveButton(panelName);

      modalBackdrop.hidden = false;
      modalBackdrop.setAttribute("aria-hidden", "false");
      void modalBackdrop.offsetWidth; // Flush layout before transitioning opacity & scale
      modalBackdrop.classList.add("is-open");
      stage.classList.add("is-modal-open");

      if (particles) particles.setCalm(true);
      revealTarget.strength = 0;
      nudgeGlowLoop();
      modalPanel.focus({ preventScroll: true });
    }

    function closeModal(immediate = false) {
      if (!activePanel) return;

      activePanel = null;
      syncDockActiveButton(null);
      stage.classList.remove("is-modal-open");
      modalBackdrop.classList.remove("is-open");
      modalBackdrop.setAttribute("aria-hidden", "true");

      if (particles) particles.setCalm(false);

      const finishHide = () => {
        if (!activePanel) {
          modalBackdrop.hidden = true;
        }
      };

      clearTimeout(modalCloseTimer);
      if (immediate) {
        finishHide();
      } else {
        modalCloseTimer = setTimeout(finishHide, 340);
      }

      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
        lastFocusedBeforeModal.focus({ preventScroll: true });
      }
      lastFocusedBeforeModal = null;
    }

    // Bind dock panel triggers
    dockEl.querySelectorAll(".dock-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openModal(btn.dataset.panel);
      });
    });

    modalCloseBtn.addEventListener("click", () => closeModal());
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activePanel) {
        e.preventDefault();
        closeModal();
      }
    });

    // Position the embedded quote cleanly in the lower dark band between wordmark and dock
    function updateCaptionPlacement(metrics) {
      const dockReserve = metrics.viewportHeight < 640 ? 96 : 128;
      const maxSafeTop = Math.max(metrics.wordmarkBottom + 28, metrics.viewportHeight - dockReserve - 44);
      const idealTop = metrics.wordmarkBottom + (metrics.viewportHeight < 640 ? 48 : 82);
      stage.style.setProperty("--caption-top", `${Math.round(Math.min(idealTop, maxSafeTop))}px`);
    }

    // Initialize particle engine
    let particles = null;

    function bootParticles() {
      particles = new window.ParticleWordmark(canvas, {
        wordmark: config.wordmark,
        onMetrics: updateCaptionPlacement
      });
      particles.bootScatterIn();

      setTimeout(() => {
        setUiState("ready");
      }, 360);
    }

    // Smooth lerped atmospheric cursor glow & proximity quote spotlight
    const glowTarget = { x: 50, y: 45, opacity: 0.48 };
    const glowCurrent = { x: 50, y: 45, opacity: 0.48 };
    const revealTarget = { x: -999, y: -999, strength: 0 };
    const revealCurrent = { x: -999, y: -999, strength: 0 };
    let hasRevealPointer = false;
    let glowRaf = 0;

    function updateRevealTarget(clientX, clientY) {
      if (!taglineEl || activePanel || isRebooting || stage.dataset.uiState !== "ready") {
        revealTarget.strength = 0;
        return;
      }

      const rect = taglineEl.getBoundingClientRect();
      const rx = clientX - rect.left;
      const ry = clientY - rect.top;

      // Shortest Euclidean distance from pointer to the quote bounding box
      const dx = Math.max(rect.left - clientX, 0, clientX - rect.right);
      const dy = Math.max(rect.top - clientY, 0, clientY - rect.bottom);
      const dist = Math.hypot(dx, dy);

      const maxRange = window.innerWidth < 640 ? 180 : 225;
      const raw = Math.max(0, Math.min(1, 1 - dist / maxRange));
      const strength = raw * raw * (3 - 2 * raw);

      if (!hasRevealPointer) {
        revealCurrent.x = rx;
        revealCurrent.y = ry;
        hasRevealPointer = true;
      }

      revealTarget.x = rx;
      revealTarget.y = ry;
      revealTarget.strength = strength;
    }

    function updateGlowLoop() {
      glowCurrent.x += (glowTarget.x - glowCurrent.x) * 0.08;
      glowCurrent.y += (glowTarget.y - glowCurrent.y) * 0.08;
      glowCurrent.opacity += (glowTarget.opacity - glowCurrent.opacity) * 0.06;

      revealCurrent.x += (revealTarget.x - revealCurrent.x) * 0.14;
      revealCurrent.y += (revealTarget.y - revealCurrent.y) * 0.14;
      revealCurrent.strength += (revealTarget.strength - revealCurrent.strength) * 0.1;

      if (revealTarget.strength === 0 && revealCurrent.strength < 0.003) {
        revealCurrent.strength = 0;
      }

      stage.style.setProperty("--glow-x", `${glowCurrent.x.toFixed(2)}%`);
      stage.style.setProperty("--glow-y", `${glowCurrent.y.toFixed(2)}%`);
      stage.style.setProperty("--glow-opacity", glowCurrent.opacity.toFixed(3));

      if (taglineEl) {
        taglineEl.style.setProperty("--reveal-x", `${revealCurrent.x.toFixed(1)}px`);
        taglineEl.style.setProperty("--reveal-y", `${revealCurrent.y.toFixed(1)}px`);
        taglineEl.style.setProperty("--reveal-strength", revealCurrent.strength.toFixed(3));
      }

      const settled =
        Math.abs(glowTarget.x - glowCurrent.x) < 0.04 &&
        Math.abs(glowTarget.y - glowCurrent.y) < 0.04 &&
        Math.abs(glowTarget.opacity - glowCurrent.opacity) < 0.005 &&
        Math.abs(revealTarget.x - revealCurrent.x) < 0.2 &&
        Math.abs(revealTarget.y - revealCurrent.y) < 0.2 &&
        Math.abs(revealTarget.strength - revealCurrent.strength) < 0.003;

      if (!settled) {
        glowRaf = requestAnimationFrame(updateGlowLoop);
      } else {
        glowRaf = 0;
      }
    }

    function nudgeGlowLoop() {
      if (!glowRaf) {
        glowRaf = requestAnimationFrame(updateGlowLoop);
      }
    }

    window.addEventListener(
      "mousemove",
      (e) => {
        glowTarget.x = (e.clientX / Math.max(1, window.innerWidth)) * 100;
        glowTarget.y = (e.clientY / Math.max(1, window.innerHeight)) * 100;
        glowTarget.opacity = 0.78;
        updateRevealTarget(e.clientX, e.clientY);
        nudgeGlowLoop();
      },
      { passive: true }
    );

    const fadeOutAmbient = () => {
      glowTarget.x = 50;
      glowTarget.y = 45;
      glowTarget.opacity = 0.46;
      revealTarget.strength = 0;
      nudgeGlowLoop();
    };

    window.addEventListener("mouseleave", fadeOutAmbient);
    window.addEventListener("blur", fadeOutAmbient);

    stage.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length > 0) {
          updateRevealTarget(e.touches[0].clientX, e.touches[0].clientY);
          nudgeGlowLoop();
        }
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length > 0) {
          updateRevealTarget(e.touches[0].clientX, e.touches[0].clientY);
          nudgeGlowLoop();
        }
      },
      { passive: true }
    );

    stage.addEventListener("touchend", fadeOutAmbient);
    stage.addEventListener("touchcancel", fadeOutAmbient);

    // Click shockwave on empty stage / wordmark
    stage.addEventListener("click", (e) => {
      if (isRebooting || activePanel) return;
      if (e.target.closest(".hud-top, .glass-dock, .glass-modal")) return;
      if (particles) {
        particles.triggerShockwave(e.clientX, e.clientY);
      }
    });

    // Full-reboot TR/EN language switch choreography
    langToggleBtn.addEventListener("click", () => {
      if (isRebooting) return;

      const nextLang = currentLang === "en" ? "tr" : "en";
      isRebooting = true;

      if (activePanel) {
        closeModal(true);
      }

      revealTarget.strength = 0;
      nudgeGlowLoop();
      setUiState("rebooting");

      try {
        localStorage.setItem(LANG_STORAGE_KEY, nextLang);
      } catch (_) {
        // Ignore storage errors
      }

      if (particles) {
        particles.rebootSequence(
          () => {
            applyLanguage(nextLang);
          },
          () => {
            setUiState("ready");
          },
          () => {
            isRebooting = false;
          }
        );
      } else {
        applyLanguage(nextLang);
        setUiState("ready");
        isRebooting = false;
      }
    });

    // Initial UI hydration
    renderDockSocials();
    applyLanguage(currentLang);
    updateClock();
    setInterval(updateClock, 1000);

    // Wait briefly for web fonts so the canvas glyph mask uses Inter 900 cleanly
    let booted = false;
    const triggerBootOnce = () => {
      if (booted) return;
      booted = true;
      bootParticles();
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 700))
      ]).then(triggerBootOnce);
    } else {
      triggerBootOnce();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
