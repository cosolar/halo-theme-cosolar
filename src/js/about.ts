(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 卡片滚动入场
  function initReveal(): void {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".about-reveal"));
    if (items.length === 0) return;

    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      items.forEach(function (el) {
        el.classList.add("is-in");
      });
      return;
    }

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    items.forEach(function (el) {
      io.observe(el);
    });
  }

  // 顶部数字滚动
  function initCounters(): void {
    const nums = Array.from(document.querySelectorAll<HTMLElement>(".about-stat-num[data-count]"));
    if (nums.length === 0) return;

    function run(el: HTMLElement): void {
      const target = Number(el.getAttribute("data-count") || "0");
      if (!Number.isFinite(target) || target <= 0) return;
      if (reduceMotion) {
        el.textContent = String(target);
        return;
      }

      const duration = 1100;
      const start = performance.now();

      function step(now: number): void {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    }

    if (typeof IntersectionObserver === "undefined") {
      nums.forEach(run);
      return;
    }

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            run(entry.target as HTMLElement);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 },
    );

    nums.forEach(function (el) {
      io.observe(el);
    });
  }

  // 卡片 3D 倾斜 + Hero 光斑视差
  function initPointerFx(): void {
    const page = document.querySelector<HTMLElement>(".about-page");
    const tiltEnabled = page?.dataset.card3d === "true" && page?.dataset.cardTilt === "true";

    if (reduceMotion || window.matchMedia("(hover: none)").matches) return;

    if (tiltEnabled) {
      document.querySelectorAll<HTMLElement>(".about-card").forEach(function (card) {
        let frame = 0;

        card.addEventListener("pointermove", function (event) {
          if (card.classList.contains("is-floating")) return;

          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;

          if (frame) cancelAnimationFrame(frame);
          frame = requestAnimationFrame(function () {
            card.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
            card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
            card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
          });
        });

        card.addEventListener("pointerleave", function () {
          if (frame) cancelAnimationFrame(frame);
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      });
    }

    const hero = document.querySelector<HTMLElement>(".about-hero");
    if (hero) {
      hero.addEventListener("pointermove", function (event) {
        const rect = hero.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        hero.style.setProperty("--px", (px * 22).toFixed(1) + "px");
        hero.style.setProperty("--py", (py * 18).toFixed(1) + "px");
      });

      hero.addEventListener("pointerleave", function () {
        hero.style.setProperty("--px", "0px");
        hero.style.setProperty("--py", "0px");
      });
    }
  }

  // 点击卡片原位浮起，聚焦展示该卡片信息
  function initCardExpand(): void {
    const page = document.querySelector<HTMLElement>(".about-page");
    if (!page || page.dataset.card3d !== "true" || page.dataset.cardExpand !== "true") return;

    // 闭包内 TS 不保留收窄结果，使用非空引用
    const root: HTMLElement = page;

    const cards = Array.from(root.querySelectorAll<HTMLElement>(".about-card")).filter(
      function (card) {
        return !card.classList.contains("about-card--projects");
      },
    );
    if (cards.length === 0) return;

    const backdrop = document.createElement("div");
    backdrop.className = "about-card-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    root.appendChild(backdrop);

    let current: HTMLElement | null = null;

    function close(): void {
      if (!current) return;
      current.classList.remove("is-floating");
      current.style.removeProperty("--rx");
      current.style.removeProperty("--ry");
      current.setAttribute("aria-expanded", "false");
      current.querySelector<HTMLElement>(".about-card-close")?.remove();
      current = null;
      root.classList.remove("has-floating-card");
    }

    function open(card: HTMLElement): void {
      if (current === card) {
        close();
        return;
      }
      close();

      current = card;
      card.classList.add("is-floating");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.setAttribute("aria-expanded", "true");

      const button = document.createElement("button");
      button.type = "button";
      button.className = "about-card-close";
      button.setAttribute("aria-label", "关闭");
      button.innerHTML = "&times;";
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        close();
      });
      card.appendChild(button);

      root.classList.add("has-floating-card");
    }

    cards.forEach(function (card) {
      card.classList.add("is-interactive");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-expanded", "false");

      card.addEventListener("click", function (event) {
        const target = event.target as HTMLElement;
        if (target.closest("a, button")) return;
        open(card);
      });

      card.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        if ((event.target as HTMLElement).closest("a, button")) return;
        event.preventDefault();
        open(card);
      });
    });

    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
  }

  // 首屏 Hero 背景轮播
  function initHeroSlider(): void {
    const hero = document.querySelector<HTMLElement>(".about-hero--slides");
    if (!hero) return;

    const slides = Array.from(hero.querySelectorAll<HTMLElement>(".about-hero-slide"));
    if (slides.length <= 1) return;

    const slider = hero.querySelector<HTMLElement>(".about-hero-slides");
    const dots = Array.from(hero.querySelectorAll<HTMLButtonElement>(".about-hero-dot"));
    const prev = hero.querySelector<HTMLButtonElement>(".about-hero-nav--prev");
    const next = hero.querySelector<HTMLButtonElement>(".about-hero-nav--next");
    const seconds = Number(slider?.dataset.interval || "5");
    const delay = Math.max(2000, (Number.isFinite(seconds) ? seconds : 5) * 1000);

    let index = 0;
    let timer = 0;
    let paused = false;

    function show(target: number): void {
      index = (target + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === index);
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === index);
      });
    }

    function restart(): void {
      if (timer) window.clearInterval(timer);
      timer = window.setInterval(function () {
        if (paused) return;
        show(index + 1);
      }, delay);
    }

    prev?.addEventListener("click", function () {
      show(index - 1);
      restart();
    });

    next?.addEventListener("click", function () {
      show(index + 1);
      restart();
    });

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        show(Number(dot.dataset.index || "0"));
        restart();
      });
    });

    hero.addEventListener("pointerenter", function () {
      paused = true;
    });
    hero.addEventListener("pointerleave", function () {
      paused = false;
    });
    hero.addEventListener("focusin", function () {
      paused = true;
    });
    hero.addEventListener("focusout", function () {
      paused = false;
    });
    document.addEventListener("visibilitychange", function () {
      paused = document.hidden;
    });

    restart();
  }

  // 我的作品：点击卡片弹窗展示全部详情
  function initWorks(): void {
    const card = document.querySelector<HTMLElement>(".about-card--projects");
    if (!card) return;

    const items = Array.from(card.querySelectorAll<HTMLButtonElement>(".about-project"));
    if (items.length === 0) return;

    let modal: HTMLElement | null = null;
    let previousFocus: HTMLElement | null = null;

    function closeModal(): void {
      if (!modal) return;
      modal.classList.remove("is-open");
      document.body.style.removeProperty("overflow");
      if (previousFocus) previousFocus.focus();
      previousFocus = null;
    }

    function buildModal(): HTMLElement {
      const wrap = document.createElement("div");
      wrap.className = "about-works-modal";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.setAttribute("aria-label", "我的作品详情");
      wrap.innerHTML =
        '<div class="about-works-modal-panel">' +
        '<div class="about-works-modal-head">' +
        "<div><h2>我的作品</h2><p>全部作品与详细信息</p></div>" +
        '<button type="button" class="about-works-modal-close" aria-label="关闭">×</button>' +
        "</div>" +
        '<div class="about-works-modal-list"></div>' +
        "</div>";

      const list = wrap.querySelector<HTMLElement>(".about-works-modal-list");
      if (!list) return wrap;

      items.forEach(function (item) {
        const cover = item.dataset.cover || "";
        const initial = item.dataset.initial || "P";
        const name = item.dataset.name || "未命名作品";
        const desc = item.dataset.desc || "";
        const url = item.dataset.url || "";
        const status = item.dataset.status || "";
        const tags = item.dataset.tags || "";
        const stars = item.dataset.stars || "";

        const row = document.createElement("div");
        row.className = "about-works-modal-item";

        const coverEl = document.createElement("div");
        coverEl.className = "about-works-modal-cover";
        if (cover) {
          coverEl.style.backgroundImage = "url(" + JSON.stringify(cover) + ")";
        } else {
          coverEl.classList.add("about-works-modal-cover--empty");
          coverEl.textContent = initial;
        }

        const body = document.createElement("div");
        body.className = "about-works-modal-body";

        const title = document.createElement("div");
        title.className = "about-works-modal-title";
        const heading = document.createElement("h3");
        heading.textContent = name;
        title.appendChild(heading);
        if (status) {
          const badge = document.createElement("span");
          badge.className = "about-works-modal-status";
          badge.textContent = status;
          title.appendChild(badge);
        }
        body.appendChild(title);

        if (desc) {
          const descEl = document.createElement("p");
          descEl.className = "about-works-modal-desc";
          descEl.textContent = desc;
          body.appendChild(descEl);
        }

        const foot = document.createElement("div");
        foot.className = "about-works-modal-foot";

        if (tags) {
          const tagWrap = document.createElement("div");
          tagWrap.className = "about-project-tags";
          tags.split(",").forEach(function (tag) {
            const text = tag.trim();
            if (!text) return;
            const span = document.createElement("span");
            span.textContent = text;
            tagWrap.appendChild(span);
          });
          foot.appendChild(tagWrap);
        }

        if (url) {
          const link = document.createElement("a");
          link.className = "about-works-modal-link";
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "访问项目 →";
          foot.appendChild(link);
        }

        if (stars) {
          const star = document.createElement("span");
          star.className = "about-works-modal-stars";
          star.textContent = "★ " + stars;
          foot.appendChild(star);
        }

        if (foot.childElementCount > 0) body.appendChild(foot);

        row.appendChild(coverEl);
        row.appendChild(body);
        list.appendChild(row);
      });

      document.body.appendChild(wrap);
      wrap
        .querySelector<HTMLButtonElement>(".about-works-modal-close")
        ?.addEventListener("click", closeModal);
      wrap.addEventListener("click", function (event) {
        if (event.target === wrap) closeModal();
      });

      return wrap;
    }

    function openModal(): void {
      if (!modal) modal = buildModal();
      previousFocus = document.activeElement as HTMLElement | null;
      modal.classList.add("is-open");
      document.body.style.overflow = "hidden";
      modal.querySelector<HTMLButtonElement>(".about-works-modal-close")?.focus();
    }

    card.addEventListener("click", openModal);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && modal?.classList.contains("is-open")) closeModal();
    });
  }

  // 应用后台卡片条目配置：条目顺序即卡片顺序
  function applyCardConfig(): void {
    const grid = document.querySelector<HTMLElement>(".about-grid");
    if (!grid) return;

    const items = Array.from(
      document.querySelectorAll<HTMLElement>("#about-card-config [data-card]"),
    );
    items.forEach(function (item, index) {
      const key = item.dataset.card || "";
      if (!key) return;
      const card = grid.querySelector<HTMLElement>('.about-card[data-card-key="' + key + '"]');
      if (!card) return;

      card.style.order = String(index + 1);

      const height = Number(item.dataset.height);
      const fixed = Number.isFinite(height) && height > 0;
      card.style.height = fixed ? height + "px" : "auto";
      card.classList.toggle("about-card--fixed", fixed);

      const span = Number(item.dataset.span);
      card.dataset.span = String(Number.isFinite(span) ? Math.max(1, Math.min(3, span)) : 1);
    });
  }

  // 瀑布流：按后台跨列设置与卡片高度自动排版
  function initMasonry(): void {
    const grid = document.querySelector<HTMLElement>(".about-grid");
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>(":scope > .about-card"));
    if (cards.length === 0) return;

    const root: HTMLElement = grid;
    const rowUnit = 2;
    const gap = 14;

    function logicalColumns(): number {
      const width = root.clientWidth;
      if (width >= 1100) return 3;
      if (width >= 700) return 2;
      return 1;
    }

    function apply(): void {
      const cols = logicalColumns();
      const linesPerCol = 12 / cols;

      cards.forEach(function (card) {
        const raw = Number(card.dataset.span || "1");
        const span = Math.max(1, Math.min(cols, Number.isFinite(raw) ? raw : 1));
        const lines = Math.round(linesPerCol * span);
        card.style.gridColumn = "span " + lines;

        const height = card.offsetHeight;
        const rows = Math.max(1, Math.ceil((height + gap) / (rowUnit + gap)));
        card.style.gridRowEnd = "span " + rows;
      });
    }

    root.classList.add("is-masonry");
    apply();

    let timer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(apply, 180);
    });
  }

  applyCardConfig();
  initMasonry();
  initReveal();
  initCounters();
  initPointerFx();
  initCardExpand();
  initHeroSlider();
  initWorks();
})();
