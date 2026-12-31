/**
 * Central configuration for ustayemre.com.
 * Edit copy, links, contact email, or add projects here without touching app code.
 */
window.SITE_CONFIG = {
  wordmark: "ustayemre",
  timezone: "Europe/Istanbul",
  cityCode: "IST",

  // Replace with your preferred contact address
  email: "ustayemre@proton.me",

  // Quick links displayed in the bottom glass dock and Contact modal
  socials: [
    {
      id: "github",
      label: "GitHub",
      handle: "@YunusOyunda-48",
      url: "https://github.com/YunusOyunda-48"
    },
    {
      id: "x",
      label: "X",
      handle: "@ustayemre",
      url: "https://x.com/ustayemre"
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      handle: "in/ustayemre",
      url: "https://linkedin.com/in/ustayemre"
    }
  ],

  /**
   * Leave empty to display the curated "Selected Works Coming Soon" card.
   * Add project objects below whenever you are ready to publish them:
   *
   * {
   *   title: { en: "Project Name", tr: "Proje Adı" },
   *   year: "2026",
   *   summary: {
   *     en: "Short single-sentence description of what it does.",
   *     tr: "Ne yaptığını anlatan kısa tek cümlelik özet."
   *   },
   *   tags: ["TypeScript", "WebGL", "Design Systems"],
   *   url: "https://example.com"
   * }
   */
  projects: [
    {
      badge: {
        en: "Open Source Contributor",
        tr: "Açık Kaynak Katkıcısı"
      },
      title: {
        en: "LarpCity — GTA VI on PC",
        tr: "LarpCity — GTA VI PC Projesi"
      },
      year: "2026",
      summary: {
        en: "Contributed to the open-source compatibility project that runs Grand Theft Auto VI on PC, updating and polishing the Turkish in-game menu and settings experience.",
        tr: "Grand Theft Auto VI'nın PC'de çalışmasını sağlayan açık kaynak projeye katkıda bulundum; oyun içi Türkçe menü ve ayar açıklamalarını güncelledim."
      },
      tags: ["Open Source", "Grand Theft Auto VI"],
      cta: {
        en: "View Repository",
        tr: "Repoyu İncele"
      },
      url: "https://git.larpcity.xyz/larpcity/larp"
    }
  ],

  i18n: {
    en: {
      pageTitle: "ustayemre",
      metaDescription: "Personal space of Yunus Emre — AI, software & automation, games, cybersecurity, and embedded hardware.",
      tagline: "“The best way to predict the future is to invent it.” — Alan Kay",
      status: "Available",
      nav: {
        about: "About",
        projects: "Projects",
        contact: "Contact"
      },
      about: {
        eyebrow: "01 / Profile",
        title: "Yunus Emre",
        paragraphs: [
          "Deeply into AI and engineering-driven builds — crafting web platforms, desktop apps, automation tools, and games while writing code every day to turn ideas into shipped projects.",
          "Never limited to the screen: I explore cybersecurity and pentesting while writing hands-on physical code on hardware development boards."
        ],
        focusLabel: "Core Focus",
        focusTags: ["AI Engineering", "Software & Automation", "Game Dev", "Cybersecurity & Pentest", "Embedded Hardware"]
      },
      projects: {
        eyebrow: "02 / Archive",
        title: "Selected Works",
        badge: "In Progress",
        comingSoonTitle: "Selected Works Coming Soon",
        comingSoonBody: "A small collection of experiments, tools, and production builds is currently being curated and prepared for release.",
        comingSoonFootnote: "Meanwhile, source repositories and live prototypes live on GitHub."
      },
      contact: {
        eyebrow: "03 / Reach Out",
        title: "Start a Conversation",
        subtitle: "Open to select collaborations, technical consulting, and interesting product builds.",
        emailLabel: "Direct Email",
        copy: "Copy",
        copied: "Copied",
        socialsLabel: "Elsewhere",
        toastCopied: "Email copied to clipboard"
      },
      a11y: {
        closeModal: "Close panel",
        switchLang: "Switch language between Turkish and English",
        canvasLabel: "Interactive particle wordmark reading ustayemre",
        dockLabel: "Primary navigation"
      }
    },
    tr: {
      pageTitle: "ustayemre",
      metaDescription: "Yunus Emre kişisel alanı — yapay zeka, yazılım, otomasyon, oyun, siber güvenlik ve gömülü donanım.",
      tagline: "“Geleceği tahmin etmenin en iyi yolu onu icat etmektir.” — Alan Kay",
      status: "Müsait",
      nav: {
        about: "Hakkımda",
        projects: "Projeler",
        contact: "İletişim"
      },
      about: {
        eyebrow: "01 / Profil",
        title: "Yunus Emre",
        paragraphs: [
          "Yapay zeka teknolojilerine tutkuyla bağlı, mühendislik bakışıyla web'den masaüstü uygulamalara, otomasyonlardan oyunlara kadar geniş bir yelpazede üretim yapan bir geliştiriciyim. Her gün kod yazıp somut projeler ortaya çıkarmaya çalışıyorum.",
          "Sadece ekranla sınırlı kalmadan; siber güvenlik ve pentest dünyasını kurcalıyor, geliştirme kartları üzerinde fiziksel dünyaya dokunan gömülü kodlar geliştiriyorum."
        ],
        focusLabel: "Odak Alanları",
        focusTags: ["Yapay Zeka", "Yazılım & Otomasyon", "Oyun Geliştirme", "Siber Güvenlik & Pentest", "Gömülü Donanım"]
      },
      projects: {
        eyebrow: "02 / Arşiv",
        title: "Seçilmiş İşler",
        badge: "Hazırlanıyor",
        comingSoonTitle: "Seçilmiş İşler Yakında",
        comingSoonBody: "Üzerinde çalıştığım deneysel arayüzler, geliştirici araçları ve ürün çalışmaları şu an derleniyor.",
        comingSoonFootnote: "Bu süreçte açık kaynak denemeleri ve kodları GitHub üzerinden inceleyebilirsiniz."
      },
      contact: {
        eyebrow: "03 / Bağlantı",
        title: "İletişime Geç",
        subtitle: "Seçkin iş birlikleri, teknik danışmanlık ve özenli ürün fikirleri için ulaşabilirsiniz.",
        emailLabel: "Doğrudan E-posta",
        copy: "Kopyala",
        copied: "Kopyalandı",
        socialsLabel: "Diğer Bağlantılar",
        toastCopied: "E-posta panoya kopyalandı"
      },
      a11y: {
        closeModal: "Paneli kapat",
        switchLang: "Dili Türkçe ve İngilizce arasında değiştir",
        canvasLabel: "ustayemre yazılı etkileşimli partikül alanı",
        dockLabel: "Ana gezinme"
      }
    }
  }
};
