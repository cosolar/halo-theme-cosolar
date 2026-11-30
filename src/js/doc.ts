// Doc page — knowledge base reader (official MiniDocs template adapted)
// Renders server-rendered HTML, enhances code blocks + mermaid tabs, builds a
// nested accordion TOC with scroll-spy, wires the doc-tree collapse/search,
// resizable columns, like (REST) + view count, share/bookmark, bottom meta.
(function () {
  "use strict";

  const readEl = document.querySelector<HTMLElement>(".md-read");
  const kbSlug: string = (readEl && readEl.getAttribute("data-kb-slug")) || "";
  /* 从当前 URL 实时解析所属知识库 slug：阅读页路由为 /docs/view/{kbSlug}，
     pathname 永远反映「当前正在阅读的库」，避免软切换知识库后仍读旧常量 */
  const kbSlugFromUrl = (): string => {
    const m = location.pathname.match(/\/docs\/view\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : kbSlug;
  };

  /* ===== Toast ===== */
  const toastFn = document.getElementById("md-toast");
  let toastTimer = 0;
  function toast(msg: string): void {
    if (!toastFn) return;
    toastFn.textContent = msg;
    toastFn.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastFn.classList.remove("show"), 1600);
  }

  /* ===== Clipboard ===== */
  function fallbackCopy(text: string): void {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {
      /* ignore */
    }
    document.body.removeChild(ta);
  }
  function copyText(text: string): void {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
      return;
    }
    fallbackCopy(text);
  }

  /* ===== 知识库访问量 / 点赞（匿名可赞，localStorage 去重，一次性） ===== */
  const likeBtn = document.getElementById("md-like");
  const likeCountEl = document.getElementById("md-like-count");
  const viewCountEl = document.getElementById("md-view-count");
  const likeApi = (path: string): string =>
    "/apis/api.minidocs.halo.run/v1alpha1/knowledgebases/" + encodeURIComponent(kbSlug) + path;
  const likeKey = (): string => "minidocs:like:" + kbSlug;
  const locallyLiked = (): boolean => {
    try {
      return localStorage.getItem(likeKey()) === "1";
    } catch (_) {
      return false;
    }
  };
  const setLocallyLiked = (): void => {
    try {
      localStorage.setItem(likeKey(), "1");
    } catch (_) {
      /* ignore */
    }
  };

  const updateLikeUi = (count: number, liked: boolean): void => {
    if (likeCountEl && typeof count === "number") likeCountEl.textContent = String(count);
    if (liked && likeBtn) {
      likeBtn.classList.add("is-liked");
      likeBtn.classList.remove("popping");
      void likeBtn.offsetWidth; // force reflow to restart heartbeat
      likeBtn.classList.add("popping");
    }
  };
  const refreshLikeUi = (data: { likeCount?: number; liked?: boolean } | null): void => {
    if (data && typeof data.likeCount === "number" && likeCountEl) {
      likeCountEl.textContent = String(data.likeCount);
    }
    if (likeBtn) likeBtn.classList.toggle("is-liked", !!data?.liked || locallyLiked());
  };

  if (kbSlug) {
    fetch(likeApi("/stats"), { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { accessCount?: number; likeCount?: number; liked?: boolean } | null) => {
        if (!data) return;
        refreshLikeUi(data);
        if (viewCountEl && typeof data.accessCount === "number") {
          viewCountEl.textContent = String(data.accessCount);
        }
      })
      .catch(() => {
        /* ignore */
      });
  }
  if (likeBtn && kbSlug) {
    likeBtn.addEventListener("click", () => {
      if (locallyLiked()) {
        toast("该知识库已点赞过了");
        return;
      }
      fetch(likeApi("/like"), { method: "POST", credentials: "include" })
        .then((r) => {
          if (!r.ok) throw new Error("like failed");
          return r.json();
        })
        .then((data: { likeCount?: number }) => {
          setLocallyLiked();
          updateLikeUi(typeof data.likeCount === "number" ? data.likeCount : 0, true);
          toast("点赞成功");
        })
        .catch(() => toast("点赞失败，请稍后重试"));
    });
  }

  const mainEl = document.getElementById("md-main");

  /* ===== 阅读位置记忆（按知识库 + 文档分别保存，刷新后还原） ===== */
  const scrollKey = (slug: string): string => "minims:doc-scroll:" + kbSlugFromUrl() + "/" + slug;
  let scrollSaveTimer = 0;
  /* 阅读位置还原的会话令牌：切换文档时作废上一轮仍在进行的还原循环 */
  let restoreToken = 0;
  /* 切换文档期间暂停自动保存，避免程序化滚动把 0 写进上一篇文档 */
  let suppressScrollSave = false;
  const saveScrollPos = (): void => {
    if (!mainEl || suppressScrollSave) return;
    const slug =
      mainEl.getAttribute("data-doc-slug") || new URL(location.href).searchParams.get("ds") || "";
    if (!slug) return;
    try {
      localStorage.setItem(scrollKey(slug), String(mainEl.scrollTop));
    } catch {
      /* 隐私模式等场景写入失败时忽略 */
    }
  };
  mainEl?.addEventListener(
    "scroll",
    () => {
      window.clearTimeout(scrollSaveTimer);
      scrollSaveTimer = window.setTimeout(saveScrollPos, 150);
    },
    { passive: true },
  );
  window.addEventListener("pagehide", saveScrollPos);

  function restoreScrollPos(slug: string): void {
    if (!mainEl) return;
    const token = ++restoreToken;
    let saved = 0;
    try {
      saved = Number(localStorage.getItem(scrollKey(slug))) || 0;
    } catch {
      saved = 0;
    }
    if (saved <= 0) {
      mainEl.scrollTop = 0;
      return;
    }
    /* 图片 / mermaid 异步渲染会推迟最终高度，这里持续校正 2s；
       期间用户主动滚动则立即让出控制权 */
    const el = mainEl;
    const deadline = performance.now() + 2000;
    let aborted = false;
    const abort = (): void => {
      aborted = true;
    };
    const events: Array<keyof WindowEventMap> = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach((name) => window.addEventListener(name, abort, { passive: true }));
    const cleanup = (): void => events.forEach((name) => window.removeEventListener(name, abort));
    const apply = (): void => {
      if (aborted || token !== restoreToken) {
        cleanup();
        return;
      }
      if (Math.abs(el.scrollTop - saved) > 4) el.scrollTop = saved;
      if (performance.now() < deadline) {
        window.setTimeout(apply, 150);
      } else {
        cleanup();
      }
    };
    apply();
  }

  /* 回到顶部（滚动中间正文容器） */
  const backTop = document.getElementById("md-back-top");
  backTop?.addEventListener("click", () => mainEl?.scrollTo({ top: 0, behavior: "smooth" }));

  /* 搜索文档（按标题过滤树节点） */
  const search = document.getElementById("md-doc-search") as HTMLInputElement | null;
  if (search) {
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      const links = document.querySelectorAll<HTMLElement>(".md-tree-link");
      let visible = 0;
      links.forEach((a) => {
        const hay = (a.dataset.title || "").toLowerCase();
        const show = hay.indexOf(q) !== -1;
        a.parentElement!.style.display = show ? "" : "none";
        if (show) visible += 1;
      });
      const empty = document.querySelector<HTMLElement>(".md-tree-empty");
      if (empty) empty.style.display = q && !visible ? "" : "none";
    });
  }

  /* 左侧文档树：点击折叠箭头展开/收起（捕获阶段拦截，避免触发链接） */
  const treeRoot = document.querySelector<HTMLElement>(".md-tree");
  treeRoot?.addEventListener(
    "click",
    (e) => {
      const target = e.target as HTMLElement | null;
      const caret = target && target.closest ? target.closest(".md-tree-caret") : null;
      if (!caret) return;
      e.preventDefault();
      e.stopPropagation();
      const li = caret.closest("li.md-has-child");
      if (li) li.classList.toggle("md-fold");
    },
    true,
  );

  /* 文档组织模式：catalog=目录模式（父文档仅作目录，点击打开其下第一个文档）；hierarchy=父子文档模式 */
  const docMode =
    document.querySelector<HTMLElement>(".kb-app")?.getAttribute("data-doc-mode") === "catalog"
      ? "catalog"
      : "hierarchy";

  /* 取某目录下第一篇可阅读文档：沿第一个子节点递归下钻到叶子 */
  function firstLeafLink(li: HTMLElement): HTMLElement | null {
    const childUl = li.querySelector<HTMLElement>(":scope > ul");
    if (!childUl) return null;
    const first = childUl.querySelector<HTMLElement>(":scope > li > a.md-tree-link");
    if (!first) return null;
    /* 只看 first 自己所属的 li（closest 会越级匹配到外层目录导致无限递归） */
    const ownLi = first.closest("li");
    if (!ownLi) return first;
    return ownLi.classList.contains("md-has-child") ? firstLeafLink(ownLi) : first;
  }

  /* 文档树：默认全部折叠，仅展开当前文档所在路径。
     正文改由前端渲染，首屏确定目标文档后统一交由 switchDoc 拉取并渲染。 */
  (() => {
    document
      .querySelectorAll<HTMLElement>(".md-tree li.md-has-child")
      .forEach((li) => li.classList.add("md-fold"));

    /* 展开节点自身（若为目录）及所有祖先目录，保证选中项可见 */
    const expandPath = (link: HTMLElement): void => {
      let p = link.closest<HTMLElement>("li.md-has-child");
      while (p) {
        p.classList.remove("md-fold");
        p = p.parentElement ? p.parentElement.closest<HTMLElement>("li.md-has-child") : null;
      }
    };

    const active = document.querySelector<HTMLElement>(".md-tree a.active");
    if (active) expandPath(active);

    /* 目录模式：当前选中的是目录父文档时（含无参首次进入默认选中的第一篇），
       改为打开其下第一篇文档。仅看 active 自己直属的 li：
       closest 会越级匹配祖先目录，把叶子文档误判成目录 */
    if (docMode === "catalog" && active) {
      const activeLi = active.closest<HTMLElement>("li");
      if (activeLi && activeLi.classList.contains("md-has-child")) {
        const leaf = firstLeafLink(activeLi);
        const slug = leaf?.getAttribute("data-slug") || leaf?.getAttribute("data-name") || "";
        if (leaf && slug) {
          expandPath(leaf);
          void switchDoc(slug, leaf);
          return;
        }
      }
    }

    /* 目标文档：URL 指定（服务端已标记 active）优先，否则取树中第一篇叶子 */
    let target = active;
    if (!target) {
      const firstRoot = document.querySelector<HTMLElement>(".md-tree > li");
      const firstLink = firstRoot?.querySelector<HTMLElement>(":scope > a.md-tree-link") || null;
      target =
        firstRoot && firstRoot.classList.contains("md-has-child")
          ? firstLeafLink(firstRoot) || firstLink
          : firstLink;
    }
    if (!target) return;
    expandPath(target);
    const targetSlug = target.getAttribute("data-slug") || target.getAttribute("data-name") || "";
    if (!targetSlug) return;
    void switchDoc(targetSlug, target);
  })();

  const prose = document.getElementById("md-prose");

  /* ===== 正文渲染：插件 1.0.5 起文档只存 Markdown 源码，交前端渲染器输出 ===== */
  const READER_URL = "/plugins/halo-plugin-minidocs/assets/static/reader/reader.js?v=2";
  type Reader = { mount: (el: HTMLElement, raw: string) => Promise<void> };
  let readerPromise: Promise<Reader | null> | null = null;
  function loadReader(): Promise<Reader | null> {
    if (!readerPromise) {
      readerPromise = import(/* @vite-ignore */ READER_URL)
        .then(() => (window as unknown as { MDReader?: Reader }).MDReader || null)
        .catch((e: unknown) => {
          console.error("[doc] 阅读页渲染器加载失败，降级显示源码", e);
          return null;
        });
    }
    return readerPromise;
  }
  /* 渲染正文：优先 Markdown 源码；旧版插件回退已渲染 HTML；都不存在则清空 */
  async function renderDocContent(
    el: HTMLElement,
    data: { raw?: unknown; spec?: Record<string, unknown> | null } | null,
  ): Promise<void> {
    const raw = data?.raw != null ? data.raw : data?.spec?.raw;
    if (raw != null) {
      const reader = await loadReader();
      if (reader) {
        await reader.mount(el, String(raw));
      } else {
        el.textContent = String(raw);
      }
      return;
    }
    const html = data?.spec?.content;
    el.innerHTML = typeof html === "string" ? html : "";
  }

  /* ===== 无刷新切文章（SPA 局部加载）状态 ===== */
  let currentHeads: HTMLHeadingElement[] = [];
  let currentTocItems: Element[] = [];
  /* 点击大纲后锁定 scroll-spy，直到用户主动滚动：
     多个标题同屏 / 页面已到底时，程序性滚动无法把目标标题送到判定线，
     不能让 scroll-spy 把点击选中的高亮覆盖掉 */
  let spyLocked = false;
  const unlockSpy = (e?: Event): void => {
    if (e && e.type === "pointerdown") {
      const el = e.target as HTMLElement | null;
      if (el && el.closest("#md-toc")) return; // 点击大纲本身不算主动滚动
    }
    spyLocked = false;
  };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((evt) =>
    window.addEventListener(evt, unlockSpy, { passive: true }),
  );

  /* 正文滚动：自定义短时平滑（200ms），避免长文档下浏览器默认 smooth 过慢 */
  let scrollAnim = 0;
  function scrollMainTo(top: number): void {
    if (!mainEl) return;
    cancelAnimationFrame(scrollAnim);
    const start = mainEl.scrollTop;
    const dist = top - start;
    if (Math.abs(dist) < 4) {
      mainEl.scrollTop = top;
      return;
    }
    const dur = 200;
    const t0 = performance.now();
    const ease = (p: number): number => 1 - Math.pow(1 - p, 3);
    const step = (now: number): void => {
      const p = Math.min(1, (now - t0) / dur);
      mainEl.scrollTop = start + dist * ease(p);
      if (p < 1) scrollAnim = requestAnimationFrame(step);
    };
    scrollAnim = requestAnimationFrame(step);
  }

  /* scroll-spy 委托：一次性绑定，读取 currentHeads/currentTocItems（每次渲染刷新） */
  const onScrollSpy = (): void => {
    const tocList = document.getElementById("md-toc-list");
    if (!tocList || !currentHeads.length) return;
    if (spyLocked) return;
    let cur: HTMLHeadingElement | null = null;
    /* 判定线与大纲点击滚动偏移(-16)统一并留容差，避免标题滚到顶部下方时高亮停在上一标题 */
    const topBias = mainEl ? mainEl.getBoundingClientRect().top + 20 : 88;
    for (let i = 0; i < currentHeads.length; i++) {
      if (currentHeads[i].getBoundingClientRect().top <= topBias) cur = currentHeads[i];
    }
    const activeId = "#" + (cur ? cur.id : "");
    currentTocItems.forEach((item) => {
      const a = item.querySelector("a");
      item.classList.toggle("active", !!a && a.getAttribute("href") === activeId);
    });
    const activeItem = tocList.querySelector(".md-toc-item.active");
    if (activeItem) {
      let liEl = activeItem.parentElement;
      while (liEl) {
        const pLi = liEl.parentElement ? liEl.parentElement.closest("li") : null;
        if (!pLi) break;
        pLi.classList.remove("toc-fold");
        liEl = pLi;
      }
    }
  };
  mainEl?.addEventListener("scroll", onScrollSpy, { passive: true });
  window.addEventListener("scroll", onScrollSpy, { passive: true });

  /* 文档树：点击「文档链接」整体区域 → 无刷新切换正文（折叠箭头在捕获阶段已被拦截） */
  treeRoot?.addEventListener("click", (e) => {
    const target = e.target as HTMLElement | null;
    const link =
      target && target.closest
        ? (target.closest<HTMLElement>(".md-tree-link") as HTMLElement | null)
        : null;
    if (!link) return;
    e.preventDefault();
    /* 目录模式约定：点击目录（父文档）仅展开 / 折叠当前目录，不打开文档。
       注意只看链接自己直属的 li，closest 越级匹配会把叶子文档误判为目录 */
    if (docMode === "catalog") {
      const ownLi = link.closest("li");
      if (ownLi && ownLi.classList.contains("md-has-child")) {
        e.preventDefault();
        ownLi.classList.toggle("md-fold");
        return;
      }
    }
    /* 父子文档模式：点击有子文章的父目录且处于折叠态时，同时展开该父目录 */
    const linkLi = link.closest<HTMLElement>("li.md-has-child");
    if (linkLi) linkLi.classList.remove("md-fold");
    const slug = link.getAttribute("data-slug") || link.getAttribute("data-name") || "";
    if (!slug) return;
    void switchDoc(slug, link);
  });

  if (prose) {
    try {
      enableCherryMermaidTabs();
    } catch (e) {
      console.error("[doc] mermaid tabs failed", e);
    }
    try {
      buildPostRender();
    } catch (e) {
      console.error("[doc] render enhance failed", e);
    }
  }
  formatTimes();

  /* 将 ISO 时间格式化为 yyyy-MM-dd HH:mm:ss（本地时区） */
  function formatDateTime(iso: string): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const p = (n: number): string => (n < 10 ? "0" : "") + n;
    return (
      d.getFullYear() +
      "-" +
      p(d.getMonth() + 1) +
      "-" +
      p(d.getDate()) +
      " " +
      p(d.getHours()) +
      ":" +
      p(d.getMinutes()) +
      ":" +
      p(d.getSeconds())
    );
  }
  function formatTimes(): void {
    document.querySelectorAll<HTMLElement>(".md-ts[data-ts]").forEach((el) => {
      el.textContent = formatDateTime(el.getAttribute("data-ts") || "");
    });
  }

  function fillBottomMeta(): void {
    const wEl = document.getElementById("md-words");
    const lEl = document.getElementById("md-lines");
    if (!wEl && !lEl) return;
    const text = prose ? prose.innerText || "" : "";
    const words = text.replace(/\s+/g, "").length;
    const lines = text ? text.split(/\n/).length : 0;
    if (wEl) wEl.textContent = String(words);
    if (lEl) lEl.textContent = String(lines);
  }

  /* ===== 分享 / 书签 ===== */
  const shareBtn = document.getElementById("md-share");
  let shareSheetEl: HTMLElement | null = null;
  let shareTargetUrl = "";

  function closeShareSheet(): void {
    shareSheetEl?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function openShareSheet(url: string): void {
    shareTargetUrl = url;
    if (!shareSheetEl) {
      const el = document.createElement("div");
      el.className = "md-share-sheet";
      el.innerHTML =
        '<div class="md-share-sheet-backdrop" data-share-close></div>' +
        '<div class="md-share-panel" role="dialog" aria-modal="true" aria-label="分享到">' +
        '<div class="md-share-title">分享到</div>' +
        '<div class="md-share-grid">' +
        '<button type="button" class="md-share-item" data-share="wechat"><span class="md-share-ic md-share-ic--wechat"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.4 4C5.8 4 3 6.3 3 9.2c0 1.6.9 3.1 2.3 4.1l-.6 1.9 2.2-1.1c.5.1 1 .2 1.5.2h.4c-.1-.4-.2-.8-.2-1.2 0-2.5 2.4-4.6 5.4-4.6h.4C14 6 12 4 9.4 4Zm-2 2.2a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z"/><path d="M21 13.4c0-2.2-2.2-4-5-4s-5 1.8-5 4 2.2 4 5 4c.5 0 1-.1 1.5-.2l1.8.9-.5-1.6c1.3-.7 2.2-1.9 2.2-3.1Zm-6.6-1.1a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Zm3.2 0a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Z"/></svg></span><span class="md-share-label">微信</span></button>' +
        '<button type="button" class="md-share-item" data-share="weibo"><span class="md-share-ic md-share-ic--weibo"><span class="md-share-glyph">微</span></span><span class="md-share-label">微博</span></button>' +
        '<button type="button" class="md-share-item" data-share="qq"><span class="md-share-ic md-share-ic--qq"><span class="md-share-glyph">QQ</span></span><span class="md-share-label">QQ</span></button>' +
        '<button type="button" class="md-share-item" data-share="copy"><span class="md-share-ic md-share-ic--copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/></svg></span><span class="md-share-label">复制链接</span></button>' +
        "</div>" +
        '<button type="button" class="md-share-cancel" data-share-close>取消</button>' +
        "</div>";
      document.body.appendChild(el);
      shareSheetEl = el;
      el.addEventListener("click", (e) => {
        const target = e.target as HTMLElement;
        if (target.closest("[data-share-close]")) {
          closeShareSheet();
          return;
        }
        const item = target.closest<HTMLElement>("[data-share]");
        if (!item) return;
        const kind = item.dataset.share;
        const url = shareTargetUrl;
        const title = document.title || "知识库";
        closeShareSheet();
        if (kind === "wechat") {
          copyText(url);
          toast("链接已复制，打开微信粘贴即可分享");
        } else if (kind === "weibo") {
          window.open(
            "https://service.weibo.com/share/share.php?url=" +
              encodeURIComponent(url) +
              "&title=" +
              encodeURIComponent(title),
            "_blank",
            "noopener",
          );
        } else if (kind === "qq") {
          window.open(
            "https://connect.qq.com/widget/shareqq/index.html?url=" +
              encodeURIComponent(url) +
              "&title=" +
              encodeURIComponent(title),
            "_blank",
            "noopener",
          );
        } else if (kind === "copy") {
          copyText(url);
          toast("链接已复制");
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && shareSheetEl?.classList.contains("is-open")) closeShareSheet();
      });
    }
    shareSheetEl.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  shareBtn?.addEventListener("click", () => {
    /* 移动端浏览器普遍没有系统分享能力，直接复制链接；桌面端弹出分享面板 */
    const rawShareUrl = shareBtn.getAttribute("data-share-url") || "";
    /* 后端返回的是站内相对路径，复制/分享前补全为绝对地址 */
    const targetUrl = rawShareUrl ? new URL(rawShareUrl, location.href).href : location.href;
    if (window.matchMedia("(max-width: 860px)").matches) {
      copyText(targetUrl);
      toast("链接已复制");
      return;
    }
    openShareSheet(targetUrl);
  });
  const bookmarkBtn = document.getElementById("md-bookmark");
  bookmarkBtn?.addEventListener("click", () => {
    const url = location.href;
    const title = window.document.title || "知识库";
    if (
      window.external &&
      typeof (window.external as unknown as { AddFavorite?: never }).AddFavorite === "function"
    ) {
      try {
        (window.external as unknown as { AddFavorite: (u: string, t: string) => void }).AddFavorite(
          url,
          title,
        );
        toast("已添加到浏览器书签");
        return;
      } catch (_) {
        /* ignore */
      }
    }
    const legacyWin = window as unknown as {
      sidebar?: { addPanel: (title: string, url: string, where: string) => void };
    };
    if (legacyWin.sidebar && legacyWin.sidebar.addPanel) {
      legacyWin.sidebar.addPanel(title, url, "");
      return;
    }
    const mac = navigator.platform && navigator.platform.toUpperCase().indexOf("MAC") >= 0;
    toast("当前浏览器不支持自动添加，请按 " + (mac ? "⌘D" : "Ctrl+D") + " 将本页加入浏览器书签");
  });

  /* ============================ 正文渲染（SPA 局部切换） ============================ */

  /* 底部文档路由路径：知识库名 / 树中祖先链 / 文档名 */
  function renderRoute(): void {
    const el = document.getElementById("md-route");
    if (!el) return;
    const activeA = document.querySelector<HTMLElement>(".md-tree-link.active");
    const parts: string[] = [];
    if (activeA) {
      const walk = (a: HTMLElement): void => {
        parts.unshift(a.getAttribute("data-title") || "");
        const li = a.closest("li");
        const pLi = li && li.parentElement ? li.parentElement.closest("li") : null;
        if (pLi) {
          const pa = pLi.querySelector<HTMLElement>(":scope > a");
          if (pa) walk(pa);
        }
      };
      walk(activeA);
    }
    const root = el.getAttribute("data-root") || "";
    const chain = [root].concat(parts).filter((s) => s);
    el.textContent = "";
    chain.forEach((s, i) => {
      if (i > 0) {
        const sep = document.createElement("span");
        sep.className = "sep";
        sep.textContent = "/";
        el.appendChild(sep);
      }
      const span = document.createElement("span");
      span.textContent = s;
      el.appendChild(span);
    });
    el.setAttribute("title", chain.join(" / "));
  }

  /* 表格：包裹为横向滚动容器，避免正文溢出造成页面横向滚动 */
  function wrapDocTables(): void {
    if (!prose) return;
    prose.querySelectorAll<HTMLTableElement>("table").forEach((table) => {
      if (table.closest(".md-table-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "md-table-wrap";
      table.parentNode?.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  }

  /* mermaid 图「图片 / 代码」切换：在 .md-mermaid 外层补一组切换控件，
     图片面板为渲染后的 svg，代码面板展示 data-mermaid 里的源码 */
  function wrapMermaid(): void {
    if (!prose) return;
    prose.querySelectorAll<HTMLElement>(".md-mermaid").forEach((fig) => {
      if (fig.parentElement?.classList.contains("md-mermaid-wrap")) return;
      const encoded = fig.getAttribute("data-mermaid") || "";
      if (!encoded) return;
      let raw = encoded;
      try {
        raw = decodeURIComponent(encoded);
      } catch {
        /* 非 URI 编码时保留原值 */
      }
      const wrap = document.createElement("div");
      wrap.className = "md-mermaid-wrap";
      const tabs = document.createElement("div");
      tabs.className = "md-mermaid-tabs";
      tabs.innerHTML =
        '<button type="button" data-mode="preview" class="active">图片</button>' +
        '<button type="button" data-mode="source">代码</button>';
      const source = document.createElement("pre");
      source.className = "md-mermaid-source";
      source.textContent = raw;
      source.hidden = true;
      fig.parentNode?.insertBefore(wrap, fig);
      wrap.appendChild(tabs);
      wrap.appendChild(fig);
      wrap.appendChild(source);
      tabs.addEventListener("click", (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>("button[data-mode]");
        if (!btn) return;
        const mode = btn.getAttribute("data-mode");
        tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
        fig.hidden = mode !== "preview";
        source.hidden = mode !== "source";
      });
    });
  }

  /* 重建正文相关的所有增强（代码块 + 目录 + 底部统计 + 时间 + 路由） */
  function buildPostRender(): void {
    if (!prose) return;

    /* 表格：包裹为横向滚动容器 */
    wrapDocTables();
    /* mermaid：补回「图片 / 代码」切换 */
    wrapMermaid();

    /* 代码块：语言标签 + 复制按钮。
       站点启用 shiki 时由 shiki-code 组件接管高亮与复制，主题跳过，避免按钮重复 */
    if (!prose.classList.contains("md-shiki-enabled")) {
      prose.querySelectorAll<HTMLElement>("pre").forEach((pre) => {
        if (pre.closest(".cherry-mermaid-source-toolbar-panel")) return; // mermaid 源码由 tab 显示
        pre.style.position = "relative";
        const code = pre.querySelector("code");
        if (code) {
          const langMatch = code.className.match(/language-([\w-]+)/);
          if (langMatch) {
            const s = document.createElement("span");
            s.className = "md-lang";
            s.textContent = langMatch[1];
            pre.appendChild(s);
          }
        }
        const btn = document.createElement("button");
        btn.className = "md-copy";
        btn.type = "button";
        btn.textContent = "复制";
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          copyText(pre.innerText.replace(/\n{3,}/g, "\n\n"));
          toast("已复制");
        });
        pre.appendChild(btn);
      });
    }

    /* 大纲：为标题生成锚点 + 目录（可反复重建） */
    const cache: Record<string, number> = {};
    const slideId = (text: string): string => {
      const s = String(text || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\w\u4e00-\u9fa5-]/g, "");
      if (cache[s] != null) {
        cache[s] += 1;
        return s + "-" + cache[s];
      }
      cache[s] = 0;
      return s;
    };

    interface TocItem {
      lvl: number;
      id: string;
      text: string;
      children?: TocItem[];
    }
    const tocList = document.getElementById("md-toc-list");
    const tocRoot = document.getElementById("md-toc");
    const tocHandle = document.querySelector<HTMLElement>(".resize-handle.toc-resize");
    if (tocList) tocList.innerHTML = "";
    if (tocRoot) tocRoot.style.display = "";
    if (tocHandle) tocHandle.style.display = "";

    if (tocList) {
      const heads = Array.from(prose.querySelectorAll<HTMLHeadingElement>("h1,h2,h3,h4,h5,h6"));
      currentHeads = heads;
      const tree: TocItem[] = [];
      const stack: TocItem[] = [];
      heads.forEach((h) => {
        h.id = h.id || slideId(h.textContent || "");
        const lvl = parseInt(h.tagName.charAt(1), 10);
        const item: TocItem = { lvl: lvl, id: h.id, text: h.textContent || "" };
        while (stack.length && stack[stack.length - 1].lvl >= lvl) stack.pop();
        if (stack.length) {
          const parent = stack[stack.length - 1];
          (parent.children = parent.children || []).push(item);
        } else {
          tree.push(item);
        }
        stack.push(item);
      });

      /* 手风琴：嵌套生成目录，点击分组切换展开/收起 */
      const build = (items: TocItem[], parentList: HTMLElement): void => {
        items.forEach((it) => {
          const li = document.createElement("li");
          const hasKids = !!(it.children && it.children.length);
          const item = document.createElement("div");
          item.className = "md-toc-item";

          if (hasKids) {
            const caret = document.createElement("span");
            caret.className = "md-toc-caret";
            caret.innerHTML =
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
            item.appendChild(caret);
          } else {
            const spacer = document.createElement("span");
            spacer.className = "md-toc-spacer";
            item.appendChild(spacer);
          }

          const link = document.createElement("a");
          link.href = "#" + it.id;
          link.textContent = it.text;
          link.addEventListener("click", (e) => {
            e.preventDefault();
            const t = document.getElementById(it.id);
            /* 只滚动中间正文容器，不让页面跟着滚（scrollIntoView 会联动滚动 window） */
            if (t && mainEl) {
              const mainRect = mainEl.getBoundingClientRect();
              const tRect = t.getBoundingClientRect();
              const targetTop = mainEl.scrollTop + (tRect.top - mainRect.top) - 16;
              scrollMainTo(Math.max(0, targetTop));
            }
            history.replaceState(null, "", location.pathname + location.search + "#" + it.id);
            /* 立即高亮当前项并锁定 scroll-spy，直到用户主动滚动 */
            spyLocked = true;
            currentTocItems.forEach((x) => x.classList.toggle("active", x === item));
          });
          item.appendChild(link);

          // 手风琴：点击分组非链接区域 → 切换子项展开/收起
          item.addEventListener("click", (e) => {
            const target = e.target as HTMLElement | null;
            if (target && target.closest && target.closest("a")) return;
            const sub = li.querySelector(":scope > ul");
            if (sub) li.classList.toggle("toc-fold");
          });

          li.appendChild(item);
          parentList.appendChild(li);
          if (hasKids) {
            /* 默认折叠分组；仅 1 级标题默认展开其子级 */
            if (it.lvl !== 1) li.classList.add("toc-fold");
            const childUl = document.createElement("ul");
            li.appendChild(childUl);
            build(it.children!, childUl);
          }
        });
      };
      build(tree, tocList);
      currentTocItems = Array.from(tocList.querySelectorAll(".md-toc-item"));
      if (tocList.children.length === 0) {
        if (tocRoot) tocRoot.style.display = "none";
        if (tocHandle) tocHandle.style.display = "none";
        /* 无标题时隐藏移动端大纲抽屉按钮，避免打开空抽屉 */
        const tocToggle = document.getElementById("md-toggle-toc");
        if (tocToggle) tocToggle.style.display = "none";
      } else {
        const tocToggle = document.getElementById("md-toggle-toc");
        if (tocToggle) tocToggle.style.display = "";
      }
    } else {
      currentHeads = [];
      currentTocItems = [];
    }

    fillBottomMeta();
    formatTimes();
    renderRoute();
  }

  /* 切换文档时刷新底部信息栏（作者/创建/更新时间） */
  function updateDocFooter(
    spec: { author?: unknown; updateTime?: unknown },
    createdTs: string,
  ): void {
    const authorEl = document.querySelector<HTMLElement>("#md-bottom .md-author-text");
    const authorMi = authorEl ? authorEl.closest<HTMLElement>(".md-mi") : null;
    const author = typeof spec.author === "string" ? spec.author : "";
    if (authorEl) authorEl.textContent = author;
    if (authorMi) authorMi.style.display = author ? "" : "none";

    const createdEl = document.getElementById("md-created");
    const createdMi = createdEl ? createdEl.closest<HTMLElement>(".md-mi") : null;
    if (createdEl) {
      createdEl.setAttribute("data-ts", createdTs);
      createdEl.textContent = formatDateTime(createdTs);
    }
    if (createdMi) createdMi.style.display = createdTs ? "" : "none";

    const updatedEl = document.getElementById("md-updated");
    const updatedMi = updatedEl ? updatedEl.closest<HTMLElement>(".md-mi") : null;
    const updatedTs = typeof spec.updateTime === "string" ? spec.updateTime : "";
    if (updatedEl) {
      updatedEl.setAttribute("data-ts", updatedTs);
      updatedEl.textContent = formatDateTime(updatedTs);
    }
    if (updatedMi) updatedMi.style.display = updatedTs ? "" : "none";
  }

  /* 无刷新切换文章：拉取文档 API → 局部更新正文 / 目录 / 底部 / 树高亮 / 地址栏 */
  async function switchDoc(slug: string, link: HTMLElement): Promise<void> {
    const curKb = kbSlugFromUrl();
    if (!curKb || !slug) return;
    /* 先把上一篇的阅读位置落盘：避免滚动防抖定时器在切换后把旧位置记到新文档上 */
    window.clearTimeout(scrollSaveTimer);
    saveScrollPos();
    suppressScrollSave = true;
    restoreToken += 1;
    if (mainEl) mainEl.scrollTop = 0;
    const docName = link.getAttribute("data-name") || ""; // metadata.name(UUID)，Console API 定位文档用
    type DocMeta = {
      raw?: unknown;
      spec?: Record<string, unknown>;
      metadata?: { creationTimestamp?: string };
    } | null;
    let meta: DocMeta = null;
    try {
      /* 优先公共 API（无需登录）；公共 API 仅服务公开库，私有库返回 404 时改走 Console API（需登录/成员/管理） */
      const r = await fetch(
        "/apis/api.minidocs.halo.run/v1alpha1/knowledgebases/" +
          encodeURIComponent(curKb) +
          "/docs/" +
          encodeURIComponent(slug),
        { credentials: "include" },
      );
      if (r.ok) {
        meta = (await r.json()) as DocMeta;
      } else if (r.status === 404 && docName) {
        const c = await fetch(
          "/apis/console.api.minidocs.halo.run/v1alpha1/knowledgebases/" +
            encodeURIComponent(curKb) +
            "/docs/" +
            encodeURIComponent(docName),
          { credentials: "include" },
        );
        if (c.ok) {
          meta = (await c.json()) as DocMeta;
        } else if (c.status === 401 || c.status === 403) {
          toast("无权限查看该文档，请先登录或确认账号可访问此知识库");
          return;
        }
      }
      const spec = (meta && meta.spec) || null;
      if (!spec) {
        toast("未能获取该文档内容，请稍后重试");
        return;
      }

      /* 正文：新版插件只存 Markdown 源码，交前端渲染器渲染；旧版回退已渲染 HTML */
      if (prose) await renderDocContent(prose, meta);
      /* 隐藏「正在打开文档」提示 */
      const loadingEl = document.querySelector<HTMLElement>(".md-doc-loading");
      if (loadingEl) loadingEl.classList.add("is-hidden");

      /* 树高亮 + 展开祖先链，确保新文档可见 */
      document
        .querySelectorAll<HTMLElement>(".md-tree-link.active")
        .forEach((a) => a.classList.remove("active"));
      link.classList.add("active");
      let li = link.closest("li");
      while (li) {
        const p = li.parentElement ? li.parentElement.closest("li") : null;
        if (!p) break;
        p.classList.remove("md-fold");
        li = p;
      }

      /* 重建目录 / 代码块 / 底部统计 / 路由 */
      try {
        buildPostRender();
      } catch (err) {
        console.error("[doc] render enhance failed", err);
      }

      /* 底部作者与时间 */
      updateDocFooter(spec, (meta && meta.metadata && meta.metadata.creationTimestamp) || "");

      /* 页面标题：文档名 - 知识库名 */
      const root = document.getElementById("md-route")?.getAttribute("data-root") || "";
      const title = typeof spec.title === "string" ? spec.title : "";
      document.title = title ? title + " - " + root : "知识库阅读";
      /* 同步顶栏文档标题（移动端）与底部路由标题 */
      const crumbEl = document.querySelector<HTMLElement>(".md-doc-crumb");
      if (crumbEl) crumbEl.textContent = title;
      const routeEl = document.getElementById("md-route");
      const routeLast = routeEl?.lastElementChild;
      if (routeLast instanceof HTMLElement) routeLast.textContent = title;

      /* 地址栏更新：统一使用 ?ds=，并清理历史 ?docSlug= */
      const u = new URL(location.href);
      u.searchParams.set("ds", slug);
      u.searchParams.delete("docSlug");
      u.hash = "";
      history.pushState(null, "", u.pathname + u.search);
      document.getElementById("md-main")?.setAttribute("data-doc-slug", slug);

      /* 通知 plugin-shiki 重新扫描并高亮新插入的代码块（SPA 官方钩子） */
      window.dispatchEvent(new Event("pjax:complete"));

      /* 还原该文档上次的阅读位置（新文档则回到顶部） */
      window.clearTimeout(scrollSaveTimer);
      restoreScrollPos(slug);
      suppressScrollSave = false;

      /* 移动端切文后自动收起目录抽屉 */
      if (window.matchMedia("(max-width: 860px)").matches) setDrawer(null);
    } catch (err) {
      console.error("[doc] switch doc failed", err);
      toast("切换失败，请重试");
    } finally {
      /* 任何分支结束后都恢复自动保存 */
      suppressScrollSave = false;
    }
  }

  /* mermaid 预览/源码 tab（drives cherry-markdown 结构） */
  function enableCherryMermaidTabs(): void {
    if (!prose) return;
    prose.addEventListener("click", (e) => {
      const target = e.target as HTMLElement | null;
      const tab =
        target && target.closest
          ? target.closest(".cherry-mermaid-source-toolbar-tab[data-mode]")
          : null;
      if (!tab) return;
      const fig = tab.closest("figure");
      if (!fig) return;
      const mode = tab.getAttribute("data-mode");
      fig.querySelectorAll(".cherry-mermaid-source-toolbar-tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
      });
      fig.querySelectorAll<HTMLElement>(".cherry-mermaid-source-toolbar-panel").forEach((p) => {
        const on = p.getAttribute("data-mode") === mode;
        p.classList.toggle("active", on);
        p.style.display = on ? "block" : "none";
      });
    });
  }

  /* ================= 左右侧边栏拖拽拉宽 ================= */
  type ResizeDir = "left" | "right";
  function initResizer(
    handle: HTMLElement,
    target: HTMLElement,
    dir: ResizeDir,
    min: number,
    max: number,
  ): void {
    handle.addEventListener("mousedown", (e) => {
      e.preventDefault();
      handle.classList.add("dragging");
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      const startX = e.clientX;
      const startW = target.offsetWidth;
      const move = (ev: MouseEvent): void => {
        const delta = dir === "left" ? ev.clientX - startX : startX - ev.clientX;
        let w = startW + delta;
        if (w < min) w = min;
        if (w > max) w = max;
        target.style.width = w + "px";
      };
      const up = (): void => {
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
        handle.classList.remove("dragging");
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      };
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    });
  }

  const sbHandle = document.querySelector<HTMLElement>(".resize-handle.sb-resize");
  const sbEl = document.getElementById("md-sb");
  if (sbHandle && sbEl) initResizer(sbHandle, sbEl, "left", 200, 520);
  const tocHandle = document.querySelector<HTMLElement>(".resize-handle.toc-resize");
  const tocEl = document.getElementById("md-toc");
  if (tocHandle && tocEl) initResizer(tocHandle, tocEl, "right", 170, 480);

  /* ===== 移动端：文档树 / 大纲抽屉 ===== */
  const drawerSb = document.getElementById("md-sb");
  const drawerToc = document.getElementById("md-toc");
  const drawerBackdrop = document.getElementById("md-drawer-backdrop");
  const toggleSb = document.getElementById("md-toggle-sb");
  const toggleToc = document.getElementById("md-toggle-toc");

  function setDrawer(kind: "sb" | "toc" | null): void {
    drawerSb?.classList.toggle("open", kind === "sb");
    drawerToc?.classList.toggle("open", kind === "toc");
    drawerBackdrop?.classList.toggle("show", kind !== null);
    const isMobile = window.matchMedia("(max-width: 860px)").matches;
    if (isMobile) document.body.style.overflow = kind ? "hidden" : "";
    if (toggleSb)
      toggleSb.setAttribute("aria-label", kind === "sb" ? "关闭文档目录" : "打开文档目录");
    if (toggleToc)
      toggleToc.setAttribute("aria-label", kind === "toc" ? "关闭文章大纲" : "打开文章大纲");
  }

  // 记录当前打开的抽屉（供切文/大纲点击后自动收起）
  const drawerKind = (): "sb" | "toc" | null => {
    if (drawerSb?.classList.contains("open")) return "sb";
    if (drawerToc?.classList.contains("open")) return "toc";
    return null;
  };

  toggleSb?.addEventListener("click", () => {
    setDrawer(drawerKind() === "sb" ? null : "sb");
  });
  toggleToc?.addEventListener("click", () => {
    setDrawer(drawerKind() === "toc" ? null : "toc");
  });
  drawerBackdrop?.addEventListener("click", () => setDrawer(null));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawerKind()) setDrawer(null);
  });

  /* ===== 移动端：把顶栏操作收进底部悬浮栏（桌面端保持原样） ===== */
  const kbAppEl = document.querySelector<HTMLElement>(".kb-app");
  const topbarTrails = document.querySelector<HTMLElement>(".md-topbar .nav-trails");
  const topbarStats = document.querySelector<HTMLElement>(".md-topbar .nav-stats");
  const backLink = topbarStats?.querySelector<HTMLElement>(".nav-btn--kb") ?? null;
  const backTopBtn = document.getElementById("md-back-top");
  const backTopHome = backTopBtn?.parentElement ?? null;
  const trailsOrder = topbarTrails ? Array.from(topbarTrails.children) : [];
  const statsOrder = topbarStats ? Array.from(topbarStats.children) : [];
  const mdMq = window.matchMedia("(max-width: 860px)");
  let mdBar: HTMLElement | null = null;

  function buildMdBar(): HTMLElement | null {
    if (!kbAppEl) return null;
    if (mdBar) return mdBar;
    mdBar = document.createElement("div");
    mdBar.className = "md-mobile-bar";
    mdBar.innerHTML =
      '<div class="md-mobile-bar-inner">' +
      '<div class="md-mobile-bar-actions"></div>' +
      '<button type="button" class="md-mobile-bar-collapse" title="收起工具栏" aria-label="收起工具栏"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9.5 12 15.5 18 9.5"></polyline></svg></button>' +
      "</div>" +
      '<button type="button" class="md-mobile-bar-reveal" title="显示工具栏" aria-label="显示工具栏"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 15 12 9 18 15"></polyline></svg></button>';
    kbAppEl.appendChild(mdBar);
    mdBar
      .querySelector(".md-mobile-bar-collapse")
      ?.addEventListener("click", () => mdBar?.classList.add("is-collapsed"));
    mdBar
      .querySelector(".md-mobile-bar-reveal")
      ?.addEventListener("click", () => mdBar?.classList.remove("is-collapsed"));
    return mdBar;
  }

  function applyMdBar(): void {
    if (!mdMq.matches) {
      document.body.classList.remove("md-mobile-bar-ready");
      if (topbarTrails) trailsOrder.forEach((el) => topbarTrails.appendChild(el));
      if (topbarStats) statsOrder.forEach((el) => topbarStats.appendChild(el));
      if (backTopHome && backTopBtn) backTopHome.appendChild(backTopBtn);
      return;
    }
    const bar = buildMdBar();
    const actions = bar?.querySelector<HTMLElement>(".md-mobile-bar-actions");
    if (!bar || !actions) return;
    [toggleSb, backLink, shareBtn, likeBtn, toggleToc, backTopBtn].forEach((el) => {
      if (el) actions.appendChild(el);
    });
    document.body.classList.add("md-mobile-bar-ready");
  }

  applyMdBar();
  mdMq.addEventListener("change", applyMdBar);

  /* 大纲抽屉里点击条目跳转后自动收起 */
  const tocListEl = document.getElementById("md-toc-list");
  tocListEl?.addEventListener("click", (e) => {
    if (window.matchMedia("(max-width: 860px)").matches) {
      const a = (e.target as HTMLElement).closest("a");
      if (a && drawerKind() === "toc") setDrawer(null);
    }
  });

  /* ===== 文档图片灯箱（放大缩小 / 拖动平移 / 双击复位 / 触摸缩放） ===== */
  function initImageLightbox(): void {
    const content = document.getElementById("md-prose");
    if (!content) return;

    const viewer = document.createElement("div");
    viewer.className = "image-viewer md-image-viewer";
    viewer.innerHTML =
      '<div class="md-iv-toolbar" role="toolbar" aria-label="图片查看工具">' +
      '<button type="button" data-act="out" title="缩小" aria-label="缩小"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg></button>' +
      '<button type="button" data-act="in" title="放大" aria-label="放大"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg></button>' +
      '<button type="button" data-act="reset" title="复位" aria-label="复位缩放"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg></button>' +
      '<span class="iv-sep"></span>' +
      '<button type="button" class="iv-close" data-act="close" title="关闭" aria-label="关闭图片查看"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>' +
      "</div>" +
      '<div class="image-viewer-tip">滚轮 / 双指缩放 · 拖动平移 · 双击复位 · 点击关闭</div>';
    const img = document.createElement("img");
    img.alt = "";
    viewer.appendChild(img);
    /* mermaid 等内联 SVG 的承载容器（与 img 共用缩放 / 拖动逻辑） */
    const svgHost = document.createElement("div");
    svgHost.className = "md-iv-svg";
    svgHost.hidden = true;
    viewer.appendChild(svgHost);
    document.body.appendChild(viewer);

    const MIN = 0.5;
    const MAX = 6;
    let scale = 1;
    let x = 0;
    let y = 0;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startTX = 0;
    let startTY = 0;
    /* 触摸缩放：记录活动指针与起始距离 */
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;
    let pinchScale = 1;
    /* 移动端：下滑关闭与双击放大 */
    let swipeDy = 0;
    let lastTap = 0;
    let pinched = false;

    /* 当前灯箱中的 SVG：按目标像素尺寸矢量重绘。
       若只对容器做 scale 变换，浏览器会把矢量内容按初始分辨率栅格化后拉伸，放大会糊 */
    let svgEl: SVGSVGElement | null = null;
    let svgBaseW = 0;
    let svgBaseH = 0;

    function applyTransform(): void {
      if (!svgHost.hidden && svgEl) {
        svgEl.style.width = Math.round(svgBaseW * scale) + "px";
        svgEl.style.height = Math.round(svgBaseH * scale) + "px";
        svgHost.style.transform = "translate(" + x + "px, " + y + "px)";
        return;
      }
      img.style.transform = "translate(" + x + "px, " + y + "px) scale(" + scale + ")";
    }
    function resetView(): void {
      scale = 1;
      x = 0;
      y = 0;
      applyTransform();
    }
    function zoomBy(factor: number, cx?: number, cy?: number): void {
      const prev = scale;
      scale = Math.min(MAX, Math.max(MIN, scale * factor));
      const k = scale / prev;
      if (cx != null && cy != null) {
        // 以指针/光标为缩放中心，避免焦点漂移
        x = cx - (cx - x) * k;
        y = cy - (cy - y) * k;
      }
      applyTransform();
    }

    function show(): void {
      resetView();
      swipeDy = 0;
      lastTap = 0;
      viewer.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function openImage(src: string): void {
      svgEl = null;
      svgHost.hidden = true;
      svgHost.innerHTML = "";
      img.hidden = false;
      img.style.transform = "";
      img.src = src;
      show();
    }
    /* mermaid 等内联 SVG：克隆后放入灯箱，保留原始图形与配色。
       克隆体移除宽高后若只靠 CSS width:auto，在 flex 容器中会塌陷成 0 尺寸，
       这里按 viewBox 比例算出明确像素尺寸，保证图形完整可见 */
    function openSvg(source: SVGSVGElement): void {
      const clone = source.cloneNode(true) as SVGSVGElement;
      clone.removeAttribute("width");
      clone.removeAttribute("height");
      clone.removeAttribute("style");
      clone.setAttribute("preserveAspectRatio", "xMidYMid meet");
      const vb = (clone.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
      const vw = vb.length === 4 && vb[2] > 0 ? vb[2] : 1600;
      const vh = vb.length === 4 && vb[3] > 0 ? vb[3] : 900;
      const ratio = vw / vh;
      let w = Math.min(window.innerWidth * 0.9, 1800);
      let h = w / ratio;
      const maxH = window.innerHeight * 0.86;
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      clone.style.width = Math.round(w) + "px";
      clone.style.height = Math.round(h) + "px";
      svgEl = clone;
      svgBaseW = w;
      svgBaseH = h;
      img.hidden = true;
      img.removeAttribute("src");
      img.style.transform = "";
      svgHost.innerHTML = "";
      svgHost.appendChild(clone);
      svgHost.hidden = false;
      show();
    }
    function close(): void {
      viewer.classList.remove("open");
      document.body.style.overflow = "";
      pointers.clear();
    }

    /* 点击正文图片 / mermaid 图打开主题灯箱（委托 + 捕获阶段：
       先于插件渲染器自己的灯箱拦截，避免两套灯箱/滚动锁定叠加） */
    content.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        /* mermaid 渲染结果：新版为 .md-mermaid，旧版为 figure[data-type="mermaid"] */
        const mermaidHost = target.closest(
          'figure[data-type="mermaid"], .cherry-mermaid, .md-mermaid, .mermaid',
        );
        if (mermaidHost) {
          /* 渲染器自带的「图片 / 代码」切换栏与源码面板点击不打开灯箱 */
          if (
            target.closest(
              '.cherry-mermaid-source-toolbar-panel[data-mode="source"], .md-mermaid-bar, .md-mermaid-src',
            )
          )
            return;
          const svg =
            (target.closest("svg") as SVGSVGElement | null) ||
            (mermaidHost.querySelector("svg") as SVGSVGElement | null);
          if (svg) {
            e.preventDefault();
            e.stopPropagation();
            openSvg(svg);
            return;
          }
        }
        if (target.tagName !== "IMG") return;
        if (target.closest(".cherry-mermaid-source-toolbar-panel")) return;
        const src = (target as HTMLImageElement).currentSrc || (target as HTMLImageElement).src;
        e.preventDefault();
        e.stopPropagation();
        openImage(src);
      },
      true,
    );

    /* 点击背景/空白关闭；只有点中图片或 SVG 图形本身才不关闭（拖动过也不关闭） */
    viewer.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      if (t.closest(".md-iv-toolbar button")) return;
      /* .md-iv-svg 是接近满屏的居中容器，其空白区域也应视为背景 */
      if (t === img || t.closest(".md-iv-svg svg")) return;
      if (moved) {
        moved = false;
        return;
      }
      close();
    });

    /* 滚轮缩放：始终以视口居中为基准（transform-origin:center），不随光标偏移 */
    viewer.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
      },
      { passive: false },
    );

    viewer.addEventListener("dblclick", (e) => {
      /* 移动端改用自定义双击放大（原生 dblclick 有 300ms 延迟且常被触摸抑制） */
      if (window.matchMedia("(max-width: 860px)").matches) return;
      e.preventDefault();
      resetView();
    });

    /* 工具栏按钮 */
    viewer.querySelectorAll<HTMLElement>(".md-iv-toolbar button[data-act]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = btn.getAttribute("data-act");
        if (act === "in") zoomBy(1.3);
        else if (act === "out") zoomBy(1 / 1.3);
        else if (act === "reset") resetView();
        else if (act === "close") close();
      });
    });

    /* 指针事件：统一鼠标 / 触控（单手拖动、双指缩放） */
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
      Math.hypot(a.x - b.x, a.y - b.y);

    viewer.addEventListener("pointerdown", (e) => {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragging = true;
        moved = false;
        pinched = false;
        swipeDy = 0;
        startX = e.clientX;
        startY = e.clientY;
        startTX = x;
        startTY = y;
      } else if (pointers.size === 2) {
        pinched = true;
        dragging = false;
        const [a, b] = Array.from(pointers.values());
        pinchDist = dist(a, b);
        pinchScale = scale;
      }
    });
    viewer.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const [a, b] = pts;
        const d = dist(a, b);
        if (pinchDist) {
          const next = Math.min(MAX, Math.max(MIN, pinchScale * (d / pinchDist)));
          const k = next / scale;
          scale = next;
          // 两指中点缩放
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2;
          const rect = viewer.getBoundingClientRect();
          x = cx - rect.left - (cx - rect.left - x) * k;
          y = cy - rect.top - (cy - rect.top - y) * k;
          applyTransform();
        }
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      swipeDy = dy;
      x = startTX + dx;
      y = startTY + dy;
      applyTransform();
    });
    const releasePointer = (e: PointerEvent): void => {
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size > 0 || !wasSingle) return;
      dragging = false;
      /* 双指缩放收尾不再触发下滑关闭 / 双击逻辑 */
      if (pinched) {
        pinched = false;
        return;
      }
      const isMobile = window.matchMedia("(max-width: 860px)").matches;
      /* 移动端：未放大时向下拖动超过 90px 直接关闭 */
      if (isMobile && scale <= 1.02 && swipeDy > 90 && Math.abs(x) < 60) {
        close();
        return;
      }
      /* 原始比例下拖动后归位，避免图片停在偏移位置 */
      if (scale <= 1.02 && (x !== 0 || y !== 0)) {
        x = 0;
        y = 0;
        applyTransform();
      }
      /* 移动端双击放大 / 复位 */
      if (isMobile && !moved) {
        const now = Date.now();
        if (now - lastTap < 300) {
          lastTap = 0;
          if (scale > 1.05) {
            resetView();
          } else {
            const rect = viewer.getBoundingClientRect();
            zoomBy(2, e.clientX - rect.left, e.clientY - rect.top);
          }
        } else {
          lastTap = now;
        }
      }
    };
    viewer.addEventListener("pointerup", releasePointer);
    viewer.addEventListener("pointercancel", releasePointer);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && viewer.classList.contains("open")) close();
    });
  }
  initImageLightbox();

  /* 右侧大纲收起 / 展开（桌面端）：收起后贴边显示「大纲」胶囊，点击再展开 */
  document
    .getElementById("md-toc-collapse")
    ?.addEventListener("click", () => readEl?.classList.add("toc-collapsed"));
  document
    .getElementById("md-toc-expand")
    ?.addEventListener("click", () => readEl?.classList.remove("toc-collapsed"));

  /* 知识库名称截断时，悬停用气泡显示完整内容 */
  function initKbNameTips(): void {
    const anchors = Array.from(document.querySelectorAll<HTMLElement>(".md-kb-name h2"));
    if (!anchors.length) return;

    const tip = document.createElement("div");
    tip.className = "md-tip";
    document.body.appendChild(tip);

    const close = (): void => tip.classList.remove("is-open");
    const place = (): void => {
      if (!tip.classList.contains("is-open")) return;
      const el = anchors.find((a) => a.matches(":hover"));
      if (!el) return;
      const r = el.getBoundingClientRect();
      tip.style.left =
        Math.min(Math.max(8, r.left), window.innerWidth - tip.offsetWidth - 8) + "px";
      tip.style.top = r.bottom + 6 + "px";
    };
    const open = (el: HTMLElement): void => {
      if (el.scrollWidth <= el.clientWidth) return;
      tip.textContent = el.textContent || "";
      tip.classList.add("is-open");
      requestAnimationFrame(place);
    };

    anchors.forEach((el) => {
      el.addEventListener("mouseenter", () => open(el));
      el.addEventListener("mousemove", place);
      el.addEventListener("mouseleave", close);
    });
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
  }
  initKbNameTips();
})();
