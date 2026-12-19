import "../css/main.css";

(function () {
  "use strict";

  // ===== Theme Toggle =====
  const themeToggle = document.getElementById("themeToggle");
  const html = document.documentElement;

  function getCurrentTheme(): string {
    return html.getAttribute("data-theme") || "light";
  }

  function setTheme(theme: string): void {
    html.setAttribute("data-theme", theme);
    html.setAttribute("data-color-scheme", theme);
    localStorage.setItem("cosolar-theme", theme);
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute("content", theme === "dark" ? "#0f172a" : "#ffffff");
    }
  }

  themeToggle?.addEventListener("click", function () {
    const current = getCurrentTheme();
    setTheme(current === "dark" ? "light" : "dark");
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
    if (!localStorage.getItem("cosolar-theme")) {
      const config = html.getAttribute("data-color-scheme");
      if (config === "auto" || (!config && !localStorage.getItem("cosolar-theme"))) {
        setTheme(e.matches ? "dark" : "light");
      }
    }
  });

  // ===== 访客端主题设置（主题色 / 网站宽度 / 正文字体，保存在浏览器本地） =====
  (function initUserSettings(): void {
    interface FontOption {
      name?: string;
      family?: string;
      css_url?: string;
      is_default?: boolean;
    }
    interface UserConf {
      defaultFont?: string;
      defaultColor?: string;
      defaultWidth?: number;
      fonts?: FontOption[] | null;
      joinDate?: string;
      cursorMove?: string;
      cursorClick?: string;
    }
    interface UserPrefs {
      color?: string;
      width?: number | "auto";
      font?: string;
      fontFamily?: string;
      fontCss?: string;
      fontSize?: string;
      cursor?: string;
      cursorMove?: string;
      cursorClick?: string;
      themeFilter?: boolean;
    }
    const FONT_SCALES: Record<string, number> = {
      xs: 0.875,
      sm: 0.9375,
      md: 1,
      lg: 1.125,
      xl: 1.25,
    };
    const CURSOR_OPTIONS: { value: string; label: string }[] = [
      { value: "", label: "跟随后台默认" },
      { value: "none", label: "关闭（系统指针）" },
      { value: "OwO", label: "OwO" },
      { value: "UwU", label: "UwU" },
      { value: "breeze", label: "清风（深色）" },
      { value: "mellow", label: "卡通圆润" },
      { value: "water_01", label: "彩虹水滴（一）" },
      { value: "water_02", label: "彩虹水滴（二）" },
      { value: "horse", label: "彩虹小马" },
      { value: "debris", label: "彩色碎片" },
      { value: "overwatch", label: "守望先锋" },
      { value: "rainbow_rain", label: "彩虹云雨" },
      { value: "marry", label: "小樱茉莉" },
      { value: "black_cat", label: "黑色小猫" },
      { value: "music_cat_01", label: "音乐小猫（一）" },
      { value: "music_cat_02", label: "音乐小猫（二）" },
    ];
    const CURSOR_MOVE_OPTIONS: { value: string; label: string }[] = [
      { value: "", label: "跟随后台默认" },
      { value: "none", label: "关闭" },
      { value: "bubble", label: "气泡跟随" },
      { value: "dot", label: "圆点跟随" },
      { value: "trail", label: "拖尾残影" },
      { value: "ghost", label: "幽灵残影" },
      { value: "snow", label: "雪花飘落" },
      { value: "fairy", label: "仙女星尘" },
      { value: "emoji", label: "表情跟随" },
      { value: "springy", label: "弹性表情" },
    ];
    const CURSOR_CLICK_OPTIONS: { value: string; label: string }[] = [
      { value: "", label: "跟随后台默认" },
      { value: "none", label: "关闭" },
      { value: "firework", label: "烟花绽放" },
      { value: "granule", label: "粒子迸发" },
      { value: "heart", label: "爱心飘散" },
    ];

    const conf = ((window as unknown as { COSOLAR_USER_CONF?: UserConf }).COSOLAR_USER_CONF ||
      {}) as UserConf;
    const STORAGE_KEY = "cosolar-prefs";
    const PRESET_COLORS = [
      "#10B981",
      "#84CC16",
      "#0EA5E9",
      "#3B82F6",
      "#6366F1",
      "#8B5CF6",
      "#EC4899",
      "#F59E0B",
      "#EF4444",
      "#14B8A6",
    ];
    /* 后台未配置可选字体源时的内置默认字体 */
    const BUILTIN_FONTS: FontOption[] = [
      {
        name: "霞鹜文楷",
        family: '"LXGW WenKai Screen", "LXGW WenKai", serif',
        css_url: "//npm.elemecdn.com/lxgw-wenkai-screen-webfont/style.css",
        is_default: true,
      },
      {
        name: "思源黑体",
        family: '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", sans-serif',
        css_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;700&display=swap",
      },
      {
        name: "系统字体",
        family:
          'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        css_url: "",
      },
      {
        name: "猫啃网糖圆体",
        family: "'MaoKenTangYuan (beta)', sans-serif",
        css_url:
          "https://cn-font.claude-code-best.win/packages/mkwtyt/dist/MaoKenTangYuan/result.css",
      },
      {
        name: "站酷小薇",
        family: "'xiaowei', sans-serif",
        css_url:
          "https://cn-font.claude-code-best.win/packages/zkxw/dist/%E7%AB%99%E9%85%B7%E5%B0%8F%E8%96%87LOGO%E4%BD%93_%E7%8C%AB%E5%95%83%E7%BD%91/result.css",
      },
      {
        name: "千图笔锋手写体",
        family: "'qiantubifengshouxieti', cursive",
        css_url:
          "https://cn-font.claude-code-best.win/packages/qtbfsxt/dist/%E5%8D%83%E5%9B%BE%E7%AC%94%E9%94%8B%E6%89%8B%E5%86%99%E4%BD%93/result.css",
      },
      {
        name: "寒蝉全圆体",
        family: "'寒蝉全圆体', sans-serif",
        css_url:
          "https://cn-font.claude-code-best.win/packages/hcqyt/dist/ChillRoundFRegular/result.css",
      },
      {
        name: "抖音美好体",
        family: "'Douyin Sans', sans-serif",
        css_url:
          "https://cn-font.claude-code-best.win/packages/dymh/dist/DouyinSansBold/result.css",
      },
      {
        name: "思源宋体",
        family: "'Source Han Serif CN VF', serif",
        css_url:
          "https://cn-font.claude-code-best.win/packages/syst/dist/SourceHanSerifCN/result.css",
      },
      {
        name: "MiSans",
        family: "'MiSans', sans-serif",
        css_url:
          "https://font.sec.miui.com/font/css?family=MiSans:400,700:Chinese_Simplify,Latin&display=swap",
      },
      {
        name: "阿里巴巴普惠体",
        family: "'Alibaba PuHuiTi 3.0 55 Regular', sans-serif",
        css_url: "https://cdn.xrbk.cn/fonts/AlibabaPuHuiTi-3-55-Regular/result.css",
      },
    ];
    /* 后台数组配置经 Thymeleaf 内联后可能带 realNode 包装，取出真实节点 */
    const rawFonts = (conf.fonts || []) as unknown as (FontOption & {
      realNode?: FontOption;
    })[];
    const configuredFonts: FontOption[] = rawFonts
      .map(function (f) {
        return f && f.realNode ? f.realNode : f;
      })
      .map(function (f) {
        const legacy = f as unknown as { chinese?: string } | null;
        return {
          name: f && f.name ? f.name : "",
          family: f ? f.family || (legacy && legacy.chinese) || "" : "",
          css_url: f && f.css_url ? f.css_url : "",
          is_default: !!(f && f.is_default),
        };
      })
      .filter(function (f) {
        return !!(f.name && f.family);
      });
    const fonts: FontOption[] = configuredFonts.length ? configuredFonts : BUILTIN_FONTS;
    const defaultFontEntry: FontOption | undefined =
      fonts.find(function (f) {
        return !!f.is_default;
      }) ||
      (conf.defaultFont
        ? fonts.find(function (f) {
            return f.name === conf.defaultFont;
          })
        : undefined) ||
      fonts.find(function (f) {
        return f.name === "霞鹜文楷";
      });

    const defaultColor = normalizeHex(conf.defaultColor || "#10B981");
    const defaultWidth = Math.min(1920, Math.max(960, Number(conf.defaultWidth) || 1200));

    function normalizeHex(color: string): string {
      const c = (color || "").trim().toLowerCase();
      return /^#[0-9a-f]{6}$/.test(c) ? c : "#10b981";
    }

    function readPrefs(): UserPrefs {
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return parsed && typeof parsed === "object" ? (parsed as UserPrefs) : {};
      } catch (_) {
        return {};
      }
    }

    function savePrefs(prefs: UserPrefs): void {
      try {
        if (Object.keys(prefs).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        else localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        /* ignore */
      }
    }

    const ILLUSTRATION_BASE_HUE = 172;

    function colorHue(color: string): number | null {
      const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((color || "").trim());
      if (!match) return null;
      let hex = match[1];
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;
      if (delta === 0) return null;
      let h: number;
      if (max === r) h = ((g - b) / delta) % 6;
      else if (max === g) h = (b - r) / delta + 2;
      else h = (r - g) / delta + 4;
      return (h * 60 + 360) % 360;
    }

    let themeFilterOn = true;

    function updateThemeTint(color: string | undefined): void {
      const customColor = color && normalizeHex(color) !== defaultColor ? normalizeHex(color) : "";
      if (!themeFilterOn || !customColor) {
        html.style.setProperty("--theme-tint-filter", "none");
        html.classList.remove("cosolar-theme-tint");
        return;
      }
      const hue = colorHue(customColor);
      if (hue === null) {
        html.style.setProperty("--theme-tint-filter", "none");
        html.classList.remove("cosolar-theme-tint");
        return;
      }
      html.style.removeProperty("--theme-tint-filter");
      html.classList.add("cosolar-theme-tint");
      const rotate = ((hue - ILLUSTRATION_BASE_HUE + 540) % 360) - 180;
      html.style.setProperty("--theme-hue-rotate", rotate.toFixed(1) + "deg");
    }

    function applyColor(color: string): void {
      if (color) html.style.setProperty("--color-primary", color, "important");
      else html.style.removeProperty("--color-primary");
      updateThemeTint(color);
    }

    function applyWidth(width: number | "auto" | undefined): void {
      if (width === "auto") html.style.setProperty("--container-max", "100%", "important");
      else if (typeof width === "number" && width > 0)
        html.style.setProperty("--container-max", width + "px", "important");
      else html.style.removeProperty("--container-max");
    }

    function applyFontCss(url: string): void {
      const links = Array.from(
        document.head.querySelectorAll<HTMLLinkElement>('link[data-cosolar-font="1"]'),
      );
      if (!url) {
        links.forEach(function (link) {
          link.remove();
        });
        return;
      }
      const existing = links.find(function (link) {
        return link.getAttribute("href") === url;
      });
      if (existing) return;
      links.forEach(function (link) {
        link.remove();
      });
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = url;
      link.setAttribute("data-cosolar-font", "1");
      document.head.appendChild(link);
    }

    function findFont(name: string | undefined): FontOption | undefined {
      if (!name) return undefined;
      return fonts.find(function (f) {
        return f.name === name;
      });
    }

    function applyFont(prefs: UserPrefs): void {
      const entry = findFont(prefs.font) || defaultFontEntry;
      const stack = entry ? entry.family || "" : '"LXGW WenKai Screen", "LXGW WenKai", serif';
      const css = entry
        ? entry.css_url || ""
        : "//npm.elemecdn.com/lxgw-wenkai-screen-webfont/style.css";
      html.style.setProperty("--font-sans", stack, "important");
      applyFontCss(css);
      prefs.fontFamily = stack;
      prefs.fontCss = css;
    }

    function applyFontSize(size: string | undefined): void {
      const scale = FONT_SCALES[size || ""] || 1;
      if (scale !== 1) html.style.setProperty("--font-scale", String(scale), "important");
      else html.style.removeProperty("--font-scale");
    }

    function applyCursor(cursor: string | undefined): void {
      CURSOR_OPTIONS.forEach(function (o) {
        if (o.value) html.classList.remove("cursor-" + o.value);
      });
      if (cursor) html.classList.add("cursor-" + cursor);
    }

    function applyThemeFilter(enabled: boolean, color: string | undefined): void {
      themeFilterOn = enabled;
      updateThemeTint(color);
    }

    let prefs = readPrefs();
    if (prefs.font && !findFont(prefs.font)) delete prefs.font;
    if (prefs.fontSize && !FONT_SCALES[prefs.fontSize]) delete prefs.fontSize;
    if (
      prefs.cursor &&
      !CURSOR_OPTIONS.some(function (o) {
        return o.value === prefs.cursor;
      })
    ) {
      delete prefs.cursor;
    }
    if (
      prefs.cursorMove &&
      !CURSOR_MOVE_OPTIONS.some(function (o) {
        return o.value === prefs.cursorMove;
      })
    ) {
      delete prefs.cursorMove;
    }
    if (
      prefs.cursorClick &&
      !CURSOR_CLICK_OPTIONS.some(function (o) {
        return o.value === prefs.cursorClick;
      })
    ) {
      delete prefs.cursorClick;
    }
    themeFilterOn = prefs.themeFilter !== false;
    applyColor(prefs.color || "");
    applyWidth(prefs.width);
    applyFont(prefs);
    applyFontSize(prefs.fontSize);
    applyCursor(prefs.cursor);
    savePrefs(prefs);

    const wrapEl = document.getElementById("siteSettings");
    const toggleEl = document.getElementById("settingsToggle");
    if (!wrapEl || !toggleEl) return;

    const colorsEl = document.getElementById("settingsColors");
    const pickerEl = document.getElementById("settingsColorPicker") as HTMLInputElement | null;
    const rangeEl = document.getElementById("settingsWidthRange") as HTMLInputElement | null;
    const autoEl = document.getElementById("settingsWidthAuto") as HTMLInputElement | null;
    const themeFilterEl = document.getElementById("settingsThemeFilter") as HTMLInputElement | null;
    if (themeFilterEl) themeFilterEl.checked = prefs.themeFilter !== false;
    const widthValueEl = document.getElementById("settingsWidthValue");
    const fontsEl = document.getElementById("settingsFonts");
    const sizeEl = document.getElementById("settingsFontSize");
    interface DropdownHandle {
      root: HTMLElement;
      close(): void;
      render(current: string): void;
    }
    const dropdowns: DropdownHandle[] = [];

    function closeDropdowns(): void {
      dropdowns.forEach(function (d) {
        d.close();
      });
    }

    function createDropdown(
      rootId: string,
      toggleId: string,
      valueId: string,
      menuId: string,
      options: { value: string; label: string }[],
      dividerAt: number,
      onSelect: (value: string) => void,
    ): DropdownHandle | null {
      const root = document.getElementById(rootId);
      const toggle = document.getElementById(toggleId) as HTMLButtonElement | null;
      const valueEl = document.getElementById(valueId);
      const menu = document.getElementById(menuId);
      if (!root || !toggle || !valueEl || !menu) return null;
      options.forEach(function (o, index) {
        const li = document.createElement("li");
        li.className = "settings-dropdown-item" + (index === dividerAt ? " has-divider" : "");
        li.setAttribute("role", "option");
        li.dataset.value = o.value;
        const text = document.createElement("span");
        text.textContent = o.label;
        const check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        check.setAttribute("viewBox", "0 0 24 24");
        check.setAttribute("fill", "none");
        check.setAttribute("stroke", "currentColor");
        check.setAttribute("stroke-width", "2.4");
        check.setAttribute("stroke-linecap", "round");
        check.setAttribute("stroke-linejoin", "round");
        check.setAttribute("aria-hidden", "true");
        check.classList.add("settings-dropdown-check");
        const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        poly.setAttribute("points", "20 6 9 17 4 12");
        check.appendChild(poly);
        li.append(text, check);
        li.addEventListener("click", function () {
          onSelect(o.value);
          handle.close();
        });
        menu.appendChild(li);
      });
      const handle: DropdownHandle = {
        root,
        close: function (): void {
          root.classList.remove("open", "open-up");
          toggle.setAttribute("aria-expanded", "false");
        },
        render: function (current: string): void {
          const active =
            options.find(function (o) {
              return o.value === current;
            }) || options[0];
          valueEl.textContent = active.label;
          menu.querySelectorAll<HTMLElement>(".settings-dropdown-item").forEach(function (li) {
            const selected = (li.dataset.value || "") === current;
            li.classList.toggle("selected", selected);
            li.setAttribute("aria-selected", selected ? "true" : "false");
          });
        },
      };
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        if (root.classList.contains("open")) {
          handle.close();
          return;
        }
        dropdowns.forEach(function (d) {
          if (d !== handle) d.close();
        });
        /* 根据面板内可用空间自动决定向下或向上展开，并限制最大高度避免被裁剪 */
        const panelEl = document.getElementById("settingsPanel");
        const rect = toggle.getBoundingClientRect();
        const panelRect = panelEl ? panelEl.getBoundingClientRect() : null;
        const spaceBelow = (panelRect ? panelRect.bottom : window.innerHeight) - rect.bottom - 10;
        const spaceAbove = rect.top - (panelRect ? panelRect.top : 0) - 10;
        const preferred = 216;
        const openUp = spaceBelow < preferred && spaceAbove > spaceBelow;
        const maxHeight = Math.max(72, Math.min(preferred, openUp ? spaceAbove : spaceBelow));
        root.classList.toggle("open-up", openUp);
        menu.style.maxHeight = Math.round(maxHeight) + "px";
        root.classList.add("open");
        toggle.setAttribute("aria-expanded", "true");
        const selected = menu.querySelector<HTMLElement>(".settings-dropdown-item.selected");
        if (selected) menu.scrollTop = Math.max(0, selected.offsetTop - 40);
      });
      dropdowns.push(handle);
      return handle;
    }

    const cursorDropdown = createDropdown(
      "settingsCursorDropdown",
      "settingsCursorToggle",
      "settingsCursorValue",
      "settingsCursorMenu",
      CURSOR_OPTIONS,
      2,
      function (value) {
        if (value) prefs.cursor = value;
        else delete prefs.cursor;
        applyCursor(prefs.cursor);
        savePrefs(prefs);
        renderCursor();
      },
    );
    const cursorMoveDropdown = createDropdown(
      "settingsCursorMoveDropdown",
      "settingsCursorMoveToggle",
      "settingsCursorMoveValue",
      "settingsCursorMoveMenu",
      CURSOR_MOVE_OPTIONS,
      2,
      function (value) {
        if (value) prefs.cursorMove = value;
        else delete prefs.cursorMove;
        savePrefs(prefs);
        renderCursorMove();
        document.dispatchEvent(
          new CustomEvent<string>("cosolar:cursormove", {
            detail: prefs.cursorMove || conf.cursorMove || "none",
          }),
        );
      },
    );
    const cursorClickDropdown = createDropdown(
      "settingsCursorClickDropdown",
      "settingsCursorClickToggle",
      "settingsCursorClickValue",
      "settingsCursorClickMenu",
      CURSOR_CLICK_OPTIONS,
      2,
      function (value) {
        if (value) prefs.cursorClick = value;
        else delete prefs.cursorClick;
        savePrefs(prefs);
        renderCursorClick();
        document.dispatchEvent(
          new CustomEvent<string>("cosolar:cursorclick", {
            detail: prefs.cursorClick || conf.cursorClick || "none",
          }),
        );
      },
    );

    function currentColor(): string {
      return normalizeHex(prefs.color || defaultColor);
    }

    function renderColors(): void {
      if (colorsEl) {
        const current = currentColor();
        const list = [defaultColor].concat(
          PRESET_COLORS.filter(function (c) {
            return c.toLowerCase() !== defaultColor;
          }),
        );
        colorsEl.innerHTML = "";
        list.forEach(function (color) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "settings-swatch" + (normalizeHex(color) === current ? " active" : "");
          btn.style.setProperty("--swatch", color);
          btn.setAttribute(
            "aria-label",
            color === defaultColor ? "后台默认主题色" : "主题色 " + color,
          );
          btn.title = color === defaultColor ? "后台默认" : color;
          btn.addEventListener("click", function () {
            if (normalizeHex(color) === defaultColor) {
              delete prefs.color;
              applyColor("");
            } else {
              prefs.color = color;
              applyColor(color);
            }
            savePrefs(prefs);
            renderColors();
          });
          colorsEl.appendChild(btn);
        });
      }
      if (pickerEl) pickerEl.value = currentColor();
    }

    function renderWidth(): void {
      const auto = prefs.width === "auto";
      const value = auto
        ? defaultWidth
        : typeof prefs.width === "number"
          ? prefs.width
          : defaultWidth;
      if (rangeEl) {
        rangeEl.value = String(Math.min(1920, Math.max(960, value)));
        rangeEl.disabled = auto;
      }
      if (autoEl) autoEl.checked = auto;
      if (widthValueEl) widthValueEl.textContent = auto ? "自适应 100%" : value + "px";
    }

    function renderFonts(): void {
      if (!fontsEl) return;
      fontsEl.innerHTML = "";
      const entries: { name: string; family: string; label: string }[] = [
        {
          name: "",
          family: "",
          label: conf.defaultFont ? "默认（" + conf.defaultFont + "）" : "默认字体",
        },
      ].concat(
        fonts.map(function (f) {
          return { name: f.name || "", family: f.family || "", label: f.name || "" };
        }),
      );
      entries.forEach(function (entry) {
        const btn = document.createElement("button");
        btn.type = "button";
        const active = entry.name ? prefs.font === entry.name : !prefs.font;
        btn.className = "settings-font-item" + (active ? " active" : "");
        const nameSpan = document.createElement("span");
        nameSpan.className = "settings-font-name";
        nameSpan.textContent = entry.label;
        btn.title = entry.label;
        btn.append(nameSpan);
        btn.addEventListener("click", function () {
          if (entry.name) prefs.font = entry.name;
          else delete prefs.font;
          applyFont(prefs);
          savePrefs(prefs);
          renderFonts();
        });
        fontsEl.appendChild(btn);
      });
    }

    function renderFontSize(): void {
      if (!sizeEl) return;
      const active = prefs.fontSize || "md";
      sizeEl.querySelectorAll<HTMLButtonElement>(".settings-size-item").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.size === active);
      });
    }

    function renderCursor(): void {
      cursorDropdown?.render(prefs.cursor || "");
    }

    function renderCursorMove(): void {
      cursorMoveDropdown?.render(prefs.cursorMove || "");
    }

    function renderCursorClick(): void {
      cursorClickDropdown?.render(prefs.cursorClick || "");
    }

    function renderProgress(): void {
      const now = new Date();
      const year = now.getFullYear();
      const yearStart = new Date(year, 0, 1).getTime();
      const yearEnd = new Date(year + 1, 0, 1).getTime();
      const total = yearEnd - yearStart;
      const elapsed = Math.min(total, Math.max(0, now.getTime() - yearStart));
      const pct = Math.min(100, Math.round((elapsed / total) * 100));
      const daysLeft = Math.max(0, Math.ceil((yearEnd - now.getTime()) / 86400000));
      const pctEl = document.getElementById("settingsYearPct");
      const yearEl = document.getElementById("settingsYearText");
      const leftEl = document.getElementById("settingsYearLeft");
      const barEl = document.getElementById("settingsRingBar");
      if (pctEl) pctEl.textContent = pct + "%";
      if (yearEl) yearEl.textContent = year + " 年 · 已过 " + pct + "%";
      if (leftEl) leftEl.textContent = "还剩 " + daysLeft + " 天";
      if (barEl) {
        const circumference = 2 * Math.PI * 18;
        barEl.style.strokeDasharray = circumference.toFixed(2);
        barEl.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(2);
      }
      const uptimeEl = document.getElementById("settingsUptime");
      if (uptimeEl) {
        const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec((conf.joinDate || "").trim());
        if (m) {
          const start = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
          const days = Math.max(1, Math.floor((now.getTime() - start) / 86400000));
          uptimeEl.textContent = "本站已运行 " + days + " 天";
        } else {
          uptimeEl.remove();
        }
      }
    }

    sizeEl?.addEventListener("click", function (e) {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".settings-size-item");
      if (!btn || !btn.dataset.size) return;
      const size = btn.dataset.size;
      if (size === "md") delete prefs.fontSize;
      else prefs.fontSize = size;
      applyFontSize(prefs.fontSize);
      savePrefs(prefs);
      renderFontSize();
    });

    toggleEl.addEventListener("click", function (e) {
      e.stopPropagation();
      const open = !wrapEl.classList.contains("open");
      wrapEl.classList.toggle("open", open);
      toggleEl.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) closeDropdowns();
    });

    const mouseTabsEl = document.getElementById("settingsMouseTabs");
    const mouseGroupEl = document.getElementById("settingsMouseGroup");
    mouseTabsEl?.querySelectorAll<HTMLButtonElement>(".settings-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        const name = tab.dataset.tab || "";
        mouseTabsEl.querySelectorAll<HTMLButtonElement>(".settings-tab").forEach(function (t) {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        mouseGroupEl?.querySelectorAll<HTMLElement>(".settings-tab-pane").forEach(function (pane) {
          pane.classList.toggle("active", pane.dataset.pane === name);
        });
        closeDropdowns();
      });
    });

    document.getElementById("settingsPanel")?.addEventListener("scroll", function () {
      closeDropdowns();
    });

    window.addEventListener("resize", function () {
      closeDropdowns();
    });

    document.addEventListener("click", function (e) {
      const target = e.target as Node;
      if (!wrapEl.contains(target)) {
        wrapEl.classList.remove("open");
        toggleEl.setAttribute("aria-expanded", "false");
        closeDropdowns();
      } else {
        dropdowns.forEach(function (d) {
          if (!d.root.contains(target)) d.close();
        });
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      closeDropdowns();
      if (wrapEl.classList.contains("open")) {
        wrapEl.classList.remove("open");
        toggleEl.setAttribute("aria-expanded", "false");
      }
    });

    pickerEl?.addEventListener("input", function () {
      const color = pickerEl.value;
      prefs.color = color;
      applyColor(color);
      savePrefs(prefs);
      renderColors();
    });

    document.getElementById("settingsColorReset")?.addEventListener("click", function () {
      delete prefs.color;
      applyColor("");
      savePrefs(prefs);
      renderColors();
    });

    /* 拖动过程中只预览数值，松手后再应用宽度，避免整页实时重排导致面板跟着移动 */
    rangeEl?.addEventListener("input", function () {
      if (widthValueEl) widthValueEl.textContent = rangeEl.value + "px";
    });

    rangeEl?.addEventListener("change", function () {
      const value = Number(rangeEl.value) || defaultWidth;
      prefs.width = value;
      applyWidth(value);
      savePrefs(prefs);
      renderWidth();
    });

    autoEl?.addEventListener("change", function () {
      prefs.width = autoEl.checked ? "auto" : defaultWidth;
      applyWidth(prefs.width);
      savePrefs(prefs);
      renderWidth();
    });

    themeFilterEl?.addEventListener("change", function () {
      if (themeFilterEl.checked) delete prefs.themeFilter;
      else prefs.themeFilter = false;
      applyThemeFilter(themeFilterEl.checked, prefs.color || "");
      savePrefs(prefs);
    });

    document.getElementById("settingsResetAll")?.addEventListener("click", function () {
      prefs = {};
      applyColor("");
      applyWidth(undefined);
      applyFont(prefs);
      applyFontSize(undefined);
      applyCursor(undefined);
      applyThemeFilter(true, "");
      if (themeFilterEl) themeFilterEl.checked = true;
      savePrefs(prefs);
      renderColors();
      renderWidth();
      renderFonts();
      renderFontSize();
      closeDropdowns();
      renderCursor();
      renderCursorMove();
      renderCursorClick();
      document.dispatchEvent(
        new CustomEvent<string>("cosolar:cursormove", { detail: conf.cursorMove || "none" }),
      );
      document.dispatchEvent(
        new CustomEvent<string>("cosolar:cursorclick", { detail: conf.cursorClick || "none" }),
      );
    });

    renderColors();
    renderWidth();
    renderFonts();
    renderFontSize();
    renderCursor();
    renderCursorMove();
    renderCursorClick();
    renderProgress();
  })();

  // ===== Mobile Menu Toggle =====
  const menuToggle = document.getElementById("menuToggle");
  const headerNav = document.getElementById("headerNav");
  const navBackdrop = document.getElementById("navBackdrop");
  const body = document.body;

  function openNav() {
    menuToggle?.classList.add("active");
    headerNav?.classList.add("open");
    navBackdrop?.classList.add("show");
    body.classList.add("nav-open");
  }

  function closeNav() {
    menuToggle?.classList.remove("active");
    headerNav?.classList.remove("open");
    navBackdrop?.classList.remove("show");
    body.classList.remove("nav-open");
  }

  menuToggle?.addEventListener("click", function () {
    if (headerNav?.classList.contains("open")) {
      closeNav();
    } else {
      openNav();
    }
  });

  // Backdrop click closes menu
  navBackdrop?.addEventListener("click", closeNav);

  // Escape key closes menu
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && headerNav?.classList.contains("open")) {
      closeNav();
    }
  });

  // Close menu when resizing to desktop
  window.addEventListener("resize", function () {
    if (window.innerWidth > 768) {
      closeNav();
      headerNav?.querySelectorAll(".nav-item.expanded").forEach(function (item) {
        item.classList.remove("expanded");
      });
    }
  });

  // Accordion: tap parent with children toggles submenu (mobile only);
  // leaf links close the menu and navigate
  headerNav?.addEventListener("click", function (e) {
    const link = (e.target as HTMLElement).closest("a");
    if (!link) return;

    const item = link.closest(".nav-item");
    const hasChildren = item?.classList.contains("has-children");

    if (window.innerWidth <= 768 && hasChildren && item) {
      e.preventDefault();
      item.classList.toggle("expanded");
      return;
    }

    closeNav();
  });

  // ===== Search Shortcut (Ctrl+K) =====
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "k") {
      e.preventDefault();
      const searchWidget = (window as any).SearchWidget;
      if (searchWidget) {
        searchWidget.open();
      } else {
        const searchBox = document.querySelector(".search-box") as HTMLElement | null;
        searchBox?.click();
      }
    }
  });

  // ===== Header Scroll Shadow =====
  const siteHeader = document.querySelector(".site-header");

  window.addEventListener("scroll", function () {
    if (window.scrollY > 10) {
      siteHeader?.classList.add("scrolled");
    } else {
      siteHeader?.classList.remove("scrolled");
    }
  });

  // ===== Back to Top =====
  const backToTop = document.getElementById("backToTop");
  const backToTopRing = backToTop?.querySelector<SVGCircleElement>(".back-to-top-ring-progress");
  if (backToTop && backToTopRing && !document.querySelector(".post-actions, .kb-app")) {
    const ringLength = 2 * Math.PI * 20;
    backToTopRing.style.strokeDasharray = String(ringLength);
    const updateBackToTop = function (): void {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      backToTop.classList.toggle("show", window.scrollY > 300);
      backToTopRing.style.strokeDashoffset = String(ringLength * (1 - progress));
    };
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    window.addEventListener("resize", updateBackToTop);
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    updateBackToTop();
  }

  // ===== Active Nav State =====
  const navLinks = headerNav?.querySelectorAll("a");
  const currentPath = window.location.pathname;

  navLinks?.forEach(function (link) {
    const href = link.getAttribute("href") || "";
    const linkPath = href.replace(/^(https?:\/\/[^/]+)?/, "");

    // 精确匹配，或当前路径以菜单路径为前缀（排除 "/" 和空串避免误匹配外部链接）
    if (linkPath === currentPath || (linkPath.length > 1 && currentPath.startsWith(linkPath))) {
      link.classList.add("active");
    } else if (linkPath === "/" && currentPath === "/") {
      link.classList.add("active");
    }
  });

  // Auto-expand parent chain for active links (mobile accordion)
  headerNav?.querySelectorAll(".nav-item > a.active").forEach(function (link) {
    let el = link.parentElement;
    while (el && el !== headerNav) {
      if (el.classList.contains("nav-item")) {
        el.classList.add("expanded");
      }
      el = el.parentElement;
    }
  });

  // ===== Smooth Scroll for Anchor Links =====
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      const targetId = (anchor as HTMLAnchorElement).getAttribute("href");
      if (targetId && targetId.length > 1) {
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  });

  // ===== 动态渲染背景 =====
  function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
      : { r: 16, g: 185, b: 129 };
  }

  function setupCanvas(
    canvasSelector: string,
    dynamicType: string,
    color1Hex: string,
    color2Hex: string,
    opacityVal: number,
  ): void {
    const canvas = document.querySelector(canvasSelector) as HTMLCanvasElement | null;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const c = canvas;
    const rgb1 = hexToRgb(color1Hex);
    const rgb2 = hexToRgb(color2Hex);

    function resize(): void {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    if (dynamicType === "particles") {
      const particleCount = Math.min(80, Math.floor((c.width * c.height) / 15000));
      const maxDist = 120;
      interface Particle {
        x: number;
        y: number;
        vx: number;
        vy: number;
      }
      const particles: Particle[] = [];

      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * c.width,
          y: Math.random() * c.height,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
        });
      }

      function draw(): void {
        if (!ctx) return;
        ctx.clearRect(0, 0, c.width, c.height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > c.width) p.vx *= -1;
          if (p.y < 0 || p.y > c.height) p.vy *= -1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${opacityVal * 2})`;
          ctx.fill();
          for (let j = i + 1; j < particles.length; j++) {
            const p2 = particles[j];
            const dx = p.x - p2.x;
            const dy = p.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < maxDist) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${opacityVal * (1 - dist / maxDist)})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
        requestAnimationFrame(draw);
      }
      draw();
    }

    if (dynamicType === "gradient") {
      let time = 0;
      function draw(): void {
        if (!ctx) return;
        time += 0.003;
        ctx.clearRect(0, 0, c.width, c.height);
        const blobs = [
          {
            x: c.width * (0.3 + 0.2 * Math.sin(time * 0.7)),
            y: c.height * (0.3 + 0.2 * Math.cos(time * 0.5)),
            r: Math.max(1, c.width * 0.25),
          },
          {
            x: c.width * (0.7 + 0.15 * Math.cos(time * 0.6)),
            y: c.height * (0.6 + 0.2 * Math.sin(time * 0.8)),
            r: Math.max(1, c.width * 0.2),
          },
          {
            x: c.width * (0.5 + 0.25 * Math.sin(time * 0.4)),
            y: c.height * (0.5 + 0.15 * Math.cos(time * 0.9)),
            r: Math.max(1, c.width * 0.22),
          },
        ];
        blobs.forEach(function (blob, i) {
          const rgb = i % 2 === 0 ? rgb1 : rgb2;
          const gradient = ctx!.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
          gradient.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacityVal})`);
          gradient.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
          ctx!.fillStyle = gradient;
          ctx!.fillRect(0, 0, c.width, c.height);
        });
        requestAnimationFrame(draw);
      }
      draw();
    }

    if (dynamicType === "bubbles") {
      const bubbleCount = Math.min(30, Math.floor((c.width * c.height) / 40000));
      interface Bubble {
        x: number;
        y: number;
        r: number;
        vy: number;
        vx: number;
        phase: number;
      }
      const bubbles: Bubble[] = [];
      for (let i = 0; i < bubbleCount; i++) {
        bubbles.push({
          x: Math.random() * c.width,
          y: Math.random() * c.height,
          r: Math.max(4, Math.random() * 30 + 8),
          vy: -(Math.random() * 0.4 + 0.15),
          vx: (Math.random() - 0.5) * 0.3,
          phase: Math.random() * Math.PI * 2,
        });
      }
      function draw(): void {
        if (!ctx) return;
        ctx.clearRect(0, 0, c.width, c.height);
        bubbles.forEach(function (b) {
          b.y += b.vy;
          b.x += b.vx + Math.sin(b.phase) * 0.2;
          b.phase += 0.01;
          if (b.y + b.r < 0) {
            b.y = c.height + b.r;
            b.x = Math.random() * c.width;
          }
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${opacityVal * 0.5})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${opacityVal})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${opacityVal * 0.6})`;
          ctx.fill();
        });
        requestAnimationFrame(draw);
      }
      draw();
    }

    if (dynamicType === "stars") {
      const starCount = Math.min(150, Math.floor((c.width * c.height) / 8000));
      interface Star {
        x: number;
        y: number;
        r: number;
        phase: number;
        speed: number;
      }
      const stars: Star[] = [];
      for (let i = 0; i < starCount; i++) {
        stars.push({
          x: Math.random() * c.width,
          y: Math.random() * c.height,
          r: Math.max(0.5, Math.random() * 2),
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.02 + 0.005,
        });
      }
      function draw(): void {
        if (!ctx) return;
        ctx.clearRect(0, 0, c.width, c.height);
        stars.forEach(function (s) {
          s.phase += s.speed;
          const alpha = opacityVal * (0.4 + 0.6 * Math.abs(Math.sin(s.phase)));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha})`;
          ctx.fill();
          if (s.r > 1.2) {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 3, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha * 0.15})`;
            ctx.fill();
          }
        });
        requestAnimationFrame(draw);
      }
      draw();
    }

    if (dynamicType === "mesh") {
      const gridSize = 40;
      let time = 0;
      function draw(): void {
        if (!ctx) return;
        time += 0.015;
        ctx.clearRect(0, 0, c.width, c.height);
        const cols = Math.ceil(c.width / gridSize) + 1;
        const rows = Math.ceil(c.height / gridSize) + 1;
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j < rows; j++) {
            const x = i * gridSize;
            const y = j * gridSize;
            const dist = Math.sqrt(Math.pow(x - c.width / 2, 2) + Math.pow(y - c.height / 2, 2));
            const wave = Math.sin(dist * 0.01 - time) * 0.5 + 0.5;
            const alpha = opacityVal * wave * 0.6;
            ctx.beginPath();
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha})`;
            ctx.fill();
            if (i < cols - 1) {
              const nx = (i + 1) * gridSize;
              const nDist = Math.sqrt(
                Math.pow(nx - c.width / 2, 2) + Math.pow(y - c.height / 2, 2),
              );
              const nWave = Math.sin(nDist * 0.01 - time) * 0.5 + 0.5;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(nx, y);
              ctx.strokeStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${opacityVal * Math.min(wave, nWave) * 0.3})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
            if (j < rows - 1) {
              const ny = (j + 1) * gridSize;
              const nDist = Math.sqrt(
                Math.pow(x - c.width / 2, 2) + Math.pow(ny - c.height / 2, 2),
              );
              const nWave = Math.sin(nDist * 0.01 - time) * 0.5 + 0.5;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x, ny);
              ctx.strokeStyle = `rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${opacityVal * Math.min(wave, nWave) * 0.3})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        }
        requestAnimationFrame(draw);
      }
      draw();
    }
  }

  function initDynamicBackground(): void {
    const body = document.body;

    const lightBgType = body.getAttribute("data-light-bg-type");
    if (lightBgType === "dynamic") {
      setupCanvas(
        ".site-bg-canvas-light",
        body.getAttribute("data-light-bg-dynamic-type") || "particles",
        body.getAttribute("data-light-bg-dynamic-color1") || "#10B981",
        body.getAttribute("data-light-bg-dynamic-color2") || "#3B82F6",
        parseFloat(body.getAttribute("data-light-bg-dynamic-opacity") || "0.15"),
      );
    }

    const darkBgType = body.getAttribute("data-dark-bg-type");
    if (darkBgType === "dynamic") {
      setupCanvas(
        ".site-bg-canvas-dark",
        body.getAttribute("data-dark-bg-dynamic-type") || "stars",
        body.getAttribute("data-dark-bg-dynamic-color1") || "#10B981",
        body.getAttribute("data-dark-bg-dynamic-color2") || "#3B82F6",
        parseFloat(body.getAttribute("data-dark-bg-dynamic-opacity") || "0.15"),
      );
    }
  }

  initDynamicBackground();

  // ===== 移动端悬浮工具栏（弹出面板 / 收起展开） =====
  function initMobileBars(): void {
    const bars = document.querySelectorAll<HTMLElement>("[data-mobile-bar]");
    if (!bars.length) return;

    bars.forEach(function (bar) {
      const panels = Array.from(bar.querySelectorAll<HTMLElement>(".mobile-bar-panel"));
      const triggers = Array.from(bar.querySelectorAll<HTMLButtonElement>("[data-mobile-panel]"));
      const reveal =
        bar.parentElement?.querySelector<HTMLButtonElement>(".mobile-bar-reveal") ?? null;

      function closePanels(except?: HTMLElement | null): void {
        triggers.forEach(function (btn) {
          if (except && btn.dataset.mobilePanel === except.id) return;
          btn.setAttribute("aria-expanded", "false");
        });
        panels.forEach(function (panel) {
          if (panel !== except) panel.classList.remove("is-open");
        });
      }

      triggers.forEach(function (btn) {
        const targetId = btn.dataset.mobilePanel || "";
        const panel = document.getElementById(targetId);
        if (!panel) return;

        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          const open = !panel.classList.contains("is-open");
          closePanels(open ? panel : null);
          panel.classList.toggle("is-open", open);
          btn.setAttribute("aria-expanded", open ? "true" : "false");
          if (open) panel.querySelector<HTMLInputElement>("input")?.focus();
        });
      });

      bar
        .querySelector<HTMLButtonElement>("[data-mobile-collapse]")
        ?.addEventListener("click", function () {
          closePanels();
          bar.classList.add("is-collapsed");
          reveal?.classList.add("show");
        });

      reveal?.addEventListener("click", function () {
        bar.classList.remove("is-collapsed");
        reveal.classList.remove("show");
      });

      document.addEventListener("click", function (e) {
        if (bar.contains(e.target as Node)) return;
        if (
          panels.some(function (panel) {
            return panel.classList.contains("is-open");
          })
        ) {
          closePanels();
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closePanels();
      });
    });
  }

  initMobileBars();

  // ===== 鼠标装饰特效（移动跟随 / 点击粒子）=====
  let cursorMoveEffect: { destroy(): void } | null = null;
  let cursorMoveToken = 0;
  function applyCursorMove(move: string): void {
    cursorMoveToken++;
    const token = cursorMoveToken;
    if (cursorMoveEffect) {
      cursorMoveEffect.destroy();
      cursorMoveEffect = null;
    }
    if (!move || move === "none") return;
    void import("cursor-effects").then(function (fx) {
      if (token !== cursorMoveToken) return;
      let effect: { destroy(): void } | null = null;
      switch (move) {
        case "bubble":
          effect = fx.bubbleCursor();
          break;
        case "dot": {
          const primary =
            getComputedStyle(html).getPropertyValue("--color-primary").trim() || "#10b981";
          effect = fx.followingDotCursor({ color: primary });
          break;
        }
        case "trail":
          effect = fx.trailingCursor({ particles: 18, rate: 0.3 });
          break;
        case "ghost":
          effect = fx.ghostCursor({ randomDelay: true, minDelay: 20, maxDelay: 140 });
          break;
        case "snow":
          effect = fx.snowflakeCursor();
          break;
        case "fairy":
          effect = fx.fairyDustCursor();
          break;
        case "emoji":
          effect = fx.emojiCursor({ emoji: ["✨", "💫", "⭐", "🌟", "💚"] });
          break;
        case "springy":
          effect = fx.springyEmojiCursor({ emoji: "🫧" });
          break;
      }
      if (token !== cursorMoveToken) {
        effect?.destroy();
        return;
      }
      cursorMoveEffect = effect;
    });
  }

  let stopCursorClick: (() => void) | null = null;
  function applyCursorClick(click: string): void {
    if (stopCursorClick) {
      stopCursorClick();
      stopCursorClick = null;
    }
    if (!click || click === "none") return;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      max: number;
      size: number;
      color: string;
      kind: "dot" | "square" | "heart";
      rot: number;
      spin: number;
    }

    let canvas: HTMLCanvasElement | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let particles: Particle[] = [];
    let raf = 0;

    function resize(): void {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensure(): void {
      if (canvas) return;
      canvas = document.createElement("canvas");
      canvas.className = "cursor-click-fx";
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
    }

    function add(x: number, y: number): void {
      if (click === "heart") {
        for (let i = 0; i < 6; i++) {
          particles.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -0.8 - Math.random() * 1.2,
            life: 0,
            max: 70 + Math.random() * 30,
            size: 12 + Math.random() * 10,
            color: ["#f43f5e", "#fb7185", "#ec4899", "#f472b6"][i % 4],
            kind: "heart",
            rot: 0,
            spin: 0,
          });
        }
      } else if (click === "granule") {
        for (let i = 0; i < 26; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.5 + Math.random() * 5;
          particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            max: 40 + Math.random() * 30,
            size: 2 + Math.random() * 3,
            color: "hsl(" + (190 + Math.random() * 80) + " 85% " + (58 + Math.random() * 14) + "%)",
            kind: "square",
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.3,
          });
        }
      } else {
        const hue = Math.random() * 360;
        for (let i = 0; i < 42; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.2 + Math.random() * 5.6;
          particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            max: 45 + Math.random() * 40,
            size: 1.6 + Math.random() * 1.8,
            color:
              "hsl(" + (hue + Math.random() * 80 - 40) + " 92% " + (60 + Math.random() * 16) + "%)",
            kind: "dot",
            rot: 0,
            spin: 0,
          });
        }
      }
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function frame(): void {
      raf = 0;
      const c = ctx;
      if (!canvas || !c) return;
      c.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter(function (p) {
        p.life++;
        if (p.kind === "heart") {
          p.x += p.vx + Math.sin(p.life / 14) * 0.35;
          p.y += p.vy;
        } else {
          p.vy += click === "granule" ? 0.16 : 0.1;
          p.vx *= 0.985;
          p.vy *= 0.99;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.spin;
        }
        const alpha = Math.max(0, 1 - p.life / p.max);
        if (alpha <= 0) return false;
        c.globalAlpha = alpha;
        c.fillStyle = p.color;
        if (p.kind === "heart") {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(Math.sin(p.life / 12) * 0.12);
          c.font = p.size + "px system-ui, sans-serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText("♥", 0, 0);
          c.restore();
        } else if (p.kind === "square") {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.rot);
          c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          c.restore();
        } else {
          c.beginPath();
          c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          c.fill();
        }
        return true;
      });
      c.globalAlpha = 1;
      if (particles.length) raf = requestAnimationFrame(frame);
      else c.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    function onPointerDown(e: PointerEvent): void {
      if (e.button !== 0) return;
      ensure();
      add(e.clientX, e.clientY);
    }
    window.addEventListener("pointerdown", onPointerDown);
    stopCursorClick = function (): void {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", resize);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      particles = [];
      if (canvas) {
        canvas.remove();
        canvas = null;
      }
      ctx = null;
    };
  }

  function cursorEffectsAllowed(): boolean {
    return (
      window.matchMedia("(pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  // 触屏与「跟随系统减少动效」时保持安静
  if (cursorEffectsAllowed()) {
    applyCursorMove(html.dataset.cursorMove || "none");
    applyCursorClick(html.dataset.cursorClick || "none");
  }
  document.addEventListener("cosolar:cursormove", function (e) {
    if (cursorEffectsAllowed()) applyCursorMove((e as CustomEvent<string>).detail || "none");
  });
  document.addEventListener("cosolar:cursorclick", function (e) {
    if (cursorEffectsAllowed()) applyCursorClick((e as CustomEvent<string>).detail || "none");
  });

  // ===== 页脚订阅：功能待开发提示气泡 =====
  (function initSubscribeTip(): void {
    const form = document.querySelector(".footer-subscribe-form") as HTMLFormElement | null;
    if (!form) return;

    // 已配置真实订阅地址时不拦截，走正常提交
    const action = form.getAttribute("action") || "";
    if (action && action !== "#") return;

    let tip: HTMLElement | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    function showTip(): void {
      if (!tip) {
        tip = document.createElement("div");
        tip.className = "footer-subscribe-tip";
        tip.textContent = "功能待开发，敬请期待～";
        form!.appendChild(tip);
      }
      // 触发过渡
      requestAnimationFrame(() => tip?.classList.add("is-visible"));
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => tip?.classList.remove("is-visible"), 2500);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      showTip();
    });
  })();

  // ===== 侧边栏标签云：3D 球体旋转 =====
  (function initTagCloud3D(): void {
    const cloudBody = document.querySelector<HTMLElement>(".widget-tag-cloud .tag-cloud-body");
    if (!cloudBody) return;
    const cloudRoot = cloudBody;

    const items = Array.from(cloudRoot.querySelectorAll<HTMLAnchorElement>(".tag-cloud-item"));
    const count = items.length;
    if (count < 6) return;

    // 数量由后台「标签云显示数量」决定；数量多时整体缩小一档，缓解重叠
    const densityScale = count > 36 ? 0.82 : count > 24 ? 0.92 : 1;

    // 斐波那契球面：让标签在球面上均匀分布
    const points = items.map(function (_, index) {
      const phi = Math.acos(-1 + (2 * index + 1) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      const sinPhi = Math.sin(phi);
      return {
        x: Math.cos(theta) * sinPhi,
        y: Math.cos(phi),
        z: Math.sin(theta) * sinPhi,
      };
    });

    cloudBody.classList.add("is-3d");

    // 按标签名散列分配 8 种色调，保证每个标签颜色固定、刷新不跳色
    items.forEach(function (el) {
      const text = (el.textContent || "").trim();
      let hash = 0;
      for (let j = 0; j < text.length; j++) {
        hash = (hash * 31 + text.charCodeAt(j)) >>> 0;
      }
      el.classList.add("tag-tone-" + ((hash % 8) + 1));
    });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tiltX = -0.3;
    let radius = 0;
    let spinY = 0;
    let paused = false;
    let visible = true;

    function measure(): void {
      radius = Math.min(cloudRoot.clientWidth * 0.48, 118);
    }

    function render(): void {
      const cosY = Math.cos(spinY);
      const sinY = Math.sin(spinY);
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);

      for (let i = 0; i < count; i++) {
        const point = points[i];
        const el = items[i];

        const x1 = point.x * cosY + point.z * sinY;
        const z1 = point.z * cosY - point.x * sinY;
        const y2 = point.y * cosX - z1 * sinX;
        const z2 = point.y * sinX + z1 * cosX;

        const depth = (z2 + 1) / 2;
        const perspective = 0.65 + depth * 0.7;
        const scale = (0.68 + depth * 0.42) * densityScale;

        el.style.transform =
          "translate(-50%, -50%) translate3d(" +
          (x1 * radius * perspective).toFixed(1) +
          "px, " +
          (y2 * radius * 0.9).toFixed(1) +
          "px, 0) scale(" +
          scale.toFixed(3) +
          ")";
        el.style.opacity = (0.38 + depth * 0.62).toFixed(2);
        el.style.zIndex = String(Math.round(depth * 100));
        el.style.pointerEvents = z2 < -0.5 ? "none" : "auto";
      }
    }

    function tick(): void {
      if (!paused && visible) {
        spinY += 0.004;
        render();
      }
      requestAnimationFrame(tick);
    }

    measure();
    render();

    cloudRoot.addEventListener("pointerenter", function () {
      paused = true;
    });
    cloudRoot.addEventListener("pointerleave", function () {
      paused = false;
    });
    document.addEventListener("visibilitychange", function () {
      visible = !document.hidden;
    });

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(function () {
        measure();
        render();
      }).observe(cloudRoot);
    } else {
      window.addEventListener("resize", function () {
        measure();
        render();
      });
    }

    if (!reduceMotion) requestAnimationFrame(tick);
  })();

  // ===== 全站通用 Tooltip（[data-tooltip]，单例浮层，避免被卡片 overflow 裁剪）=====
  (function () {
    const tip = document.createElement("div");
    tip.className = "cosolar-tip";
    tip.setAttribute("role", "tooltip");
    const tipText = document.createElement("span");
    const tipArrow = document.createElement("span");
    tipArrow.className = "cosolar-tip-arrow";
    tip.append(tipText, tipArrow);
    document.body.appendChild(tip);

    let current: HTMLElement | null = null;
    let showTimer = 0;

    function place(el: HTMLElement): void {
      tipText.textContent = el.dataset.tooltip || "";
      tip.classList.remove("is-visible", "is-bottom");
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      const rect = el.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - w / 2;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      let top = rect.top - h - 10;
      const below = top < 8;
      if (below) top = rect.bottom + 10;
      tip.style.left = left + "px";
      tip.style.top = top + "px";
      const arrowLeft = Math.max(10, Math.min(rect.left + rect.width / 2 - left - 4, w - 18));
      tipArrow.style.left = arrowLeft + "px";
      if (below) tip.classList.add("is-bottom");
      tip.classList.add("is-visible");
    }

    function show(el: HTMLElement): void {
      current = el;
      window.clearTimeout(showTimer);
      showTimer = window.setTimeout(function () {
        if (current === el && el.isConnected) place(el);
      }, 80);
    }

    function hide(): void {
      current = null;
      window.clearTimeout(showTimer);
      tip.classList.remove("is-visible");
    }

    function findTarget(e: Event): HTMLElement | null {
      const t = e.target;
      if (!(t instanceof Element)) return null;
      const el = t.closest<HTMLElement>("[data-tooltip], [title]");
      if (!el) return null;
      // 兼容全站已有的 title 提示：首次悬停时转成统一样式，避免出现浏览器原生灰框
      if (!el.dataset.tooltip) {
        const nativeTip = el.getAttribute("title");
        if (nativeTip) {
          el.dataset.tooltip = nativeTip;
          el.removeAttribute("title");
        }
      }
      return el.dataset.tooltip ? el : null;
    }

    document.addEventListener("pointerover", function (e) {
      const el = findTarget(e);
      if (el && el !== current) show(el);
    });
    document.addEventListener("pointerout", function (e) {
      const el = findTarget(e);
      const to = e.relatedTarget;
      if (el && el === current && !(to instanceof Node && el.contains(to))) hide();
    });
    document.addEventListener("focusin", function (e) {
      const el = findTarget(e);
      if (el) show(el);
    });
    document.addEventListener("focusout", hide);
    window.addEventListener("scroll", hide, true);
  })();
})();
