// UX quality check measurement helpers.
//
// Paste this whole file into the page with the browser tool's JavaScript action, or load it with
// Playwright's page.addScriptTag({ path }). Each helper returns plain data to put in a finding's
// evidence. The file defines the helpers on `window`, so they stay callable across separate
// JavaScript calls. A second paste replaces the helpers and keeps the saved snapshots and the
// layout-shift total.
(() => {
  const state = (window.__uxq = window.__uxq || { snaps: {}, shifts: [], observing: false });

  // A short name for an element in evidence: tag, id and classes. Works for SVG elements, whose
  // className is an object.
  const label = (el) => {
    if (!el || !el.tagName) return String(el);
    const cls = (el.getAttribute("class") || "").trim().split(/\s+/).filter(Boolean).slice(0, 3);
    const text = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30);
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls.map((c) => `.${c}`).join("")}${text ? ` "${text}"` : ""}`;
  };

  // All elements that match, or an error that names the selector. An empty match is a wrong
  // selector far more often than a pass, so it fails loudly.
  const all = (sel) => {
    const els = [...document.querySelectorAll(sel)];
    if (!els.length) throw new Error(`no element matches ${sel}`);
    return els;
  };
  const half = (n) => Math.round(n * 2) / 2;

  // Selectors with class-word parts. A part such as [class*=tag] matches an element with a class
  // whose words (split on - and _) include "tag" or "tags", so "stage" or "tagline-wrap" do not
  // match. Other parts are plain CSS.
  const splitSel = (sel) => {
    const words = [];
    const rest = [];
    for (const part of sel.split(",").map((x) => x.trim()).filter(Boolean)) {
      const m = /^\[class\*=["']?([\w-]+)["']?(\s+i)?\]$/.exec(part);
      if (m) words.push(m[1].toLowerCase());
      else rest.push(part);
    }
    return { words, rest: rest.join(", ") };
  };
  const classWord = (el, words) =>
    words.length > 0 && [...(el.classList || [])].some((c) =>
      c.toLowerCase().split(/[-_]+/).some((w) => words.includes(w) || words.includes(w.replace(/s$/, ""))));
  const matchesW = (el, sel) => {
    const { words, rest } = splitSel(sel);
    return (!!rest && el.matches(rest)) || classWord(el, words);
  };
  const closestW = (el, sel) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (matchesW(n, sel)) return n;
    return null;
  };
  const allW = (sel, root = document) => {
    const { words, rest } = splitSel(sel);
    const set = new Set(rest ? root.querySelectorAll(rest) : []);
    if (words.length) root.querySelectorAll("[class]").forEach((el) => classWord(el, words) && set.add(el));
    const els = [...set].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    if (!els.length && root === document) throw new Error(`no element matches ${sel}`);
    return els;
  };

  // Right edges of the matched elements. Sibling counts in one column return one value.
  const rightEdges = (sel) => all(sel).map((el) => half(el.getBoundingClientRect().right));

  // Left and right inset of each direct child of a container, in px.
  const insets = (sel) => {
    const box = all(sel)[0];
    const b = box.getBoundingClientRect();
    return [...box.children].map((el) => {
      const r = el.getBoundingClientRect();
      return { el: label(el), left: half(r.left - b.left), right: half(b.right - r.right) };
    });
  };

  // Vertical and horizontal gap from each matched element to the next one, in document order.
  const gaps = (sel) => {
    const els = all(sel);
    const rs = els.map((el) => el.getBoundingClientRect());
    return rs.slice(1).map((r, i) => ({
      from: label(els[i]),
      to: label(els[i + 1]),
      y: half(r.top - rs[i].bottom),
      x: half(r.left - rs[i].right),
    }));
  };

  // Elements whose content is wider than their box, so they scroll or clip sideways.
  const overflowing = () =>
    [document.documentElement, ...document.querySelectorAll("body *")]
      .filter((el) => el.scrollWidth > el.clientWidth + 1 && (el === document.documentElement || getComputedStyle(el).overflowX !== "visible"))
      .map((el) => ({ el: label(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));

  // Elements a user can click that are smaller than 24x24 CSS px.
  const smallTargets = () =>
    [...document.querySelectorAll('a[href], button, [role="button"], [role="tab"], input, select, [tabindex]:not([tabindex="-1"])')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
      .map(({ el, r }) => ({ el: label(el), w: half(r.width), h: half(r.height) }));

  // For each match, the drawn box (the element, or the largest element inside it, with a fill
  // that differs from the background behind it, a border on all four sides, or a shadow), the
  // height its content needs (its text lines, or its tallest child), and its hit area: its own
  // box plus an absolutely positioned `::before` or `::after` on a positioned element, which is
  // how an invisible hit area is usually drawn. A match inside another match counts on its own
  // when it is interactive; a non-interactive match inside another match, and an interactive
  // container of other interactive matches (a listbox of options), are left out. `need` is null
  // for an input, select or textarea, whose content height a script cannot read. `interactive` is false for a match that is not
  // a button, link, input, select, an element with a control role, or a focusable element.
  // `main` is true for an interactive match that also matches `main`: the main touch controls
  // (buttons, menu items, nav rows, tabs, pickers, segment options). `under24` is true when the
  // hit area is under 24px on either axis and a 24px circle on its center reaches another
  // interactive hit area, or the 24px circle of another undersized target (the WCAG 2.5.8 floor
  // and its spacing exception). `under44main` is true
  // for a main control whose hit area is under 44px on either axis. The lists `under24` and
  // `under44main` name the matches with each flag. In `overlaps`, pairs of interactive matches
  // whose hit areas intersect.
  const touchTargets = (
    sel = "button, a[href], input, select, textarea, [role=button], [role=tab], [role=combobox], [role=switch], [role=checkbox], [role=radio], [tabindex]:not([tabindex='-1']), [class*=badge], [class*=pill], [class*=tag], [class*=chip]",
    main = "button, [role=button], select, [role=combobox], [aria-haspopup], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=tab], [role=radio], nav a[href]",
  ) => {
    const px = (v) => parseFloat(v) || 0;
    const ctlSel = "button, a[href], input, select, textarea, [role=button], [role=tab], [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=menuitem], [role=option], [tabindex]:not([tabindex='-1'])";
    const draws = (el) => {
      const s = getComputedStyle(el);
      const full = ["Top", "Right", "Bottom", "Left"].every((k) => px(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none");
      const fill = rgba(s.backgroundColor)[3] > 0 && s.backgroundColor !== backgroundOf(el.parentElement || el);
      return full || fill || s.boxShadow !== "none";
    };
    const found = allW(sel).filter(shown);
    const isCtl = (el) => el.matches(ctlSel);
    const els = found.filter((el) =>
      isCtl(el)
        ? !found.some((o) => o !== el && el.contains(o) && isCtl(o))
        : !found.some((o) => o !== el && (o.contains(el) || (el.contains(o) && isCtl(o)))));
    const rows = els.map((el) => {
      const r = el.getBoundingClientRect();
      let drawn = draws(el) ? el : null;
      if (!drawn) {
        const inner = [...el.querySelectorAll("*")].filter((c) => shown(c) && draws(c));
        drawn = inner.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0] || null;
      }
      const dr = drawn && drawn.getBoundingClientRect();
      const rects = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || !shown(n.parentElement)) continue;
        const q = document.createRange();
        q.selectNodeContents(n);
        rects.push(...[...q.getClientRects()].filter((x) => x.width > 0 && x.height > 0));
      }
      const kids = [...(drawn || el).children].filter(shown).map((c) => c.getBoundingClientRect().height);
      const textH = rects.length ? Math.max(...rects.map((x) => x.bottom)) - Math.min(...rects.map((x) => x.top)) : 0;
      const need = el.matches("input, select, textarea") ? null : Math.max(textH, ...kids, 0);
      const s = getComputedStyle(el);
      const hit = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (s.position !== "static")
        ["::before", "::after"].forEach((w) => {
          const p = getComputedStyle(el, w);
          if (p.content === "none" || p.display === "none" || !["absolute", "fixed"].includes(p.position)) return;
          const bl = px(s.borderLeftWidth), br = px(s.borderRightWidth), bt = px(s.borderTopWidth), bb = px(s.borderBottomWidth);
          const W = px(p.width), H = px(p.height);
          const x1 = p.left !== "auto" ? r.left + bl + px(p.left) : p.right !== "auto" ? r.right - br - px(p.right) - W : r.left;
          const x2 = p.right !== "auto" ? r.right - br - px(p.right) : x1 + W;
          const y1 = p.top !== "auto" ? r.top + bt + px(p.top) : p.bottom !== "auto" ? r.bottom - bb - px(p.bottom) - H : r.top;
          const y2 = p.bottom !== "auto" ? r.bottom - bb - px(p.bottom) : y1 + H;
          hit.left = Math.min(hit.left, x1);
          hit.right = Math.max(hit.right, x2);
          hit.top = Math.min(hit.top, y1);
          hit.bottom = Math.max(hit.bottom, y2);
        });
      return {
        el,
        hit,
        out: {
          el: label(el),
          interactive: el.matches(ctlSel),
          main: el.matches(ctlSel) && el.matches(main),
          drawn: dr ? { width: half(dr.width), height: half(dr.height) } : null,
          need: need === null ? null : half(need),
          hit: { width: half(hit.right - hit.left), height: half(hit.bottom - hit.top) },
        },
      };
    });
    const ctls = rows.filter((x) => x.out.interactive);
    const overlaps = [];
    for (let i = 0; i < ctls.length; i++)
      for (let j = i + 1; j < ctls.length; j++) {
        const [a, b] = [ctls[i].hit, ctls[j].hit];
        if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)
          overlaps.push([ctls[i].out.el, ctls[j].out.el]);
      }
    const dist = (cx, cy, h) => Math.hypot(Math.max(h.left - cx, 0, cx - h.right), Math.max(h.top - cy, 0, cy - h.bottom));
    rows.forEach((x) => {
      const w = x.hit.right - x.hit.left;
      const h = x.hit.bottom - x.hit.top;
      const small = x.out.interactive && (w < 24 || h < 24);
      const cx = (x.hit.left + x.hit.right) / 2;
      const cy = (x.hit.top + x.hit.bottom) / 2;
      const centerOf = (o) => [(o.hit.left + o.hit.right) / 2, (o.hit.top + o.hit.bottom) / 2];
      const smallOther = (o) => o.hit.right - o.hit.left < 24 || o.hit.bottom - o.hit.top < 24;
      x.out.under24 = small && ctls.some((o) => o !== x &&
        (dist(cx, cy, o.hit) < 12 || (smallOther(o) && Math.hypot(cx - centerOf(o)[0], cy - centerOf(o)[1]) < 24)));
      x.out.under44main = x.out.main && (w < 44 || h < 44);
    });
    return {
      targets: rows.map((x) => x.out),
      under24: rows.filter((x) => x.out.under24).map((x) => x.out.el),
      under44main: rows.filter((x) => x.out.under44main).map((x) => x.out.el),
      overlaps,
    };
  };

  // Height of each matched element. Siblings of one kind in one row return one value.
  const heights = (sel) => all(sel).map((el) => half(el.getBoundingClientRect().height));

  // Pairs of matched elements whose boxes intersect.
  const overlaps = (sel) => {
    const els = all(sel).map((el) => ({ el, r: el.getBoundingClientRect() }));
    const hits = [];
    for (let i = 0; i < els.length; i++)
      for (let j = i + 1; j < els.length; j++) {
        const [a, b] = [els[i].r, els[j].r];
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
          hits.push([label(els[i].el), label(els[j].el)]);
      }
    return hits;
  };

  // Save the boxes of the matched elements under a name. Take one snapshot, act (open, hover,
  // toggle) with the browser tool, take a second one, then compare the two names with moved().
  const snapshot = (sel, name = "last") => {
    state.snaps[name] = all(sel).map((el) => ({ el, r: el.getBoundingClientRect().toJSON() }));
    return `${state.snaps[name].length} elements saved as "${name}"`;
  };

  // Elements in both snapshots whose position or size changed by more than 0.5px. It matches
  // elements by node, so an element added or removed between the two is skipped.
  const moved = (before, after) => {
    const [a, b] = [state.snaps[before], state.snaps[after]];
    if (!a || !b) throw new Error(`take snapshot(sel, "${before}") and snapshot(sel, "${after}") first`);
    const byNode = new Map(b.map((s) => [s.el, s.r]));
    return a
      .filter((s) => byNode.has(s.el))
      .map((s) => {
        const r = byNode.get(s.el);
        return { el: label(s.el), dx: half(r.left - s.r.left), dy: half(r.top - s.r.top), dw: half(r.width - s.r.width), dh: half(r.height - s.r.height) };
      })
      .filter((d) => Math.abs(d.dx) + Math.abs(d.dy) + Math.abs(d.dw) + Math.abs(d.dh) > 0.5);
  };

  // Block containers with a full border or a shadow inside another such container, at least half
  // its width. Controls, code blocks and media are skipped. Pass the content area's selector.
  const nestedBoxes = (sel) => {
    const root = all(sel)[0];
    const boxed = (el) => {
      const s = getComputedStyle(el);
      const border = ["Top", "Right", "Bottom", "Left"].every((k) => parseFloat(s[`border${k}Width`]) > 0);
      return !s.display.startsWith("inline") && (border || s.boxShadow !== "none");
    };
    const skip = "input, textarea, select, button, [role=button], pre, code, img, video, svg, svg *";
    return [...root.querySelectorAll("*")]
      .filter((el) => !el.matches(skip) && boxed(el))
      .map((el) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement)
          if (boxed(p) && el.getBoundingClientRect().width >= p.getBoundingClientRect().width / 2)
            return { inner: label(el), outer: label(p) };
        return null;
      })
      .filter(Boolean);
  };

  // Row dividers (a top or bottom border alone) that run along the same side of the nearest box
  // with a full border or a shadow, max px or less inside it: a doubled edge.
  const edgeDividers = (sel = "body", max = 16) => {
    const drawn = (s, k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none";
    const boxed = (el) => {
      const s = getComputedStyle(el);
      return ["Top", "Right", "Bottom", "Left"].every((k) => drawn(s, k)) || s.boxShadow !== "none";
    };
    const out = [];
    all(sel).forEach((root) =>
      root.querySelectorAll("*").forEach((el) => {
        if (!shown(el) || boxed(el)) return;
        const s = getComputedStyle(el);
        const sides = ["Top", "Bottom"].filter((k) => drawn(s, k));
        if (!sides.length) return;
        let box = el.parentElement;
        while (box && box !== document.body && !boxed(box)) box = box.parentElement;
        if (!box || box === document.body) return;
        const r = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        if (r.width < b.width * 0.6) return;
        sides.forEach((k) => {
          const gap = k === "Top" ? r.top - b.top : b.bottom - r.bottom;
          if (gap >= 0 && gap <= max) out.push({ box: label(box), row: label(el), side: k.toLowerCase(), gap: half(gap) });
        });
      }),
    );
    return out;
  };

  // Matched elements that round their corners but draw no whole box: a border on one to three
  // sides, no fill and no shadow. A row divider with a radius curls at both ends. Run it at rest
  // and again with each row hovered.
  const strayCorners = (sel) =>
    all(sel)
      .map((el) => {
        const s = getComputedStyle(el);
        const radius = Math.max(...["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((k) => parseFloat(s[`border${k}Radius`]) || 0));
        const sides = ["Top", "Right", "Bottom", "Left"].filter((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none");
        // A fill counts only when it differs from the background behind the element.
        const bg = s.backgroundColor.match(/[\d.]+/g) || [];
        const opaque = bg.length === 3 || (bg.length === 4 && Number(bg[3]) > 0);
        const filled = (opaque && s.backgroundColor !== backgroundOf(el.parentElement)) || s.backgroundImage !== "none" || s.boxShadow !== "none";
        return { el: label(el), radius, sides: sides.map((k) => k.toLowerCase()), filled };
      })
      .filter((d) => d.radius > 0 && d.sides.length > 0 && d.sides.length < 4 && !d.filled);

  // [r, g, b, a] of any CSS color, with r, g and b in 0-255 and a in 0-1. A canvas converts
  // color(srgb …), oklch() and the other modern forms that getComputedStyle can return.
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => {
    const m = /^rgba?\(([^)]*)\)$/.exec(c);
    if (m) {
      const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [r, g, b, a];
    }
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = "#000";
    paint.fillStyle = c;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
    return [r, g, b, Math.round((a / 255) * 1000) / 1000];
  };

  // WCAG contrast ratio between two CSS colors.
  const contrast = (fg, bg) => {
    const lum = (c) => {
      const [r, g, b] = rgba(c).slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
  };

  // The first background color with any opacity behind an element. It ignores images and
  // gradients, and returns a semi-transparent layer's own color without blending it over the
  // layers below; for text on one of those, sample the pixels from a screenshot.
  const backgroundOf = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const bg = getComputedStyle(n).backgroundColor;
      if (bg && bg !== "transparent" && rgba(bg)[3] > 0) return bg;
    }
    return getComputedStyle(document.body).backgroundColor;
  };

  // Text contrast of each matched element against the background behind it.
  const textContrast = (sel) =>
    all(sel).map((el) => {
      const fg = getComputedStyle(el).color;
      const bg = backgroundOf(el);
      return { el: label(el), fg, bg, ratio: contrast(fg, bg) };
    });

  // Layout shift since load. The observer reads buffered entries, so a late paste still counts
  // the shifts that happened before it.
  if (!state.observing && "PerformanceObserver" in window) {
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput)
            state.shifts.push({ value: e.value, sources: (e.sources || []).map((x) => label(x.node)).filter((x) => x !== "null") });
      }).observe({ type: "layout-shift", buffered: true });
      state.observing = true;
    } catch {
      // This browser does not report layout-shift entries, so layoutShift() returns null.
    }
  }
  // The layout shift total since load, and the elements each shift moved.
  const layoutShift = () =>
    state.observing
      ? { total: Math.round(state.shifts.reduce((a, e) => a + e.value, 0) * 1000) / 1000, sources: [...new Set(state.shifts.flatMap((e) => e.sources))] }
      : null;

  // Text that does not fit its own control or box. A native <select> or <input> clips its value
  // inside the control, so scrollWidth stays equal to clientWidth and overflowing() misses it.
  // This measures the shown text with the control's font against the width inside its padding.
  // Other matched elements count when they clip text: scrollWidth larger than clientWidth with
  // overflow other than visible (an ellipsis, or a hidden overflow).
  const clippedText = (sel = "select, input, textarea, button, a, [role=button], [role=tab], td, th, li, span") => {
    const ctx = document.createElement("canvas").getContext("2d");
    // Inputs that draw their own value (a date picker, a file name, a swatch) are skipped.
    const ownValue = "input[type=checkbox], input[type=radio], input[type=range], input[type=color], input[type=hidden], " +
      "input[type=file], input[type=date], input[type=time], input[type=datetime-local], input[type=month], input[type=week]";
    return all(sel)
      .map((el) => {
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden") return null;
        const inner = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        if (el.matches("select, input")) {
          if (el.matches(ownValue)) return null;
          const text = el.matches("select") ? el.selectedOptions[0]?.text || "" : el.value || el.placeholder || "";
          ctx.font = s.font || `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
          const need = half(ctx.measureText(text).width);
          return need > inner + 1 ? { el: label(el), text: text.slice(0, 40), need, have: half(inner) } : null;
        }
        const clips = s.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1 && (el.textContent || "").trim();
        return clips ? { el: label(el), text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 40), need: el.scrollWidth, have: el.clientWidth } : null;
      })
      .filter(Boolean);
  };

  // The feedback surfaces a user can see now: status, alert and live regions and toast-like
  // elements that hold text, plus each control whose text starts with "Undo". Run it before and
  // after an action and compare the two lists. A live region that sits empty on the page is not
  // a surface until it holds text. Nested matches report the outermost one only.
  const feedback = () => {
    const visible = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
    };
    const text = (el) => (el.textContent || "").trim().replace(/\s+/g, " ");
    const region = "[role=status], [role=alert], [aria-live]:not([aria-live=off]), [class*=toast], [class*=snackbar], [class*=notice], [class*=banner]";
    const regions = [...document.querySelectorAll(region)].filter((el) => visible(el) && text(el));
    const outer = regions.filter((el) => !regions.some((o) => o !== el && o.contains(el)));
    const undos = [...document.querySelectorAll("button, a, [role=button]")].filter((el) => visible(el) && /^undo\b/i.test(text(el)));
    // One entry per surface: a region reports the Undo inside it, and only an Undo outside
    // every region gets an entry of its own.
    return [
      ...outer.map((el) => ({ kind: "region", el: label(el), text: text(el).slice(0, 80), undo: undos.some((u) => el.contains(u)) })),
      ...undos.filter((u) => !outer.some((o) => o.contains(u))).map((el) => ({ kind: "undo", el: label(el) })),
    ];
  };

  const shown = (el) => {
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length > 0;
  };

  // Blocks wider than max px. The default selector names forms, cards, sections and text
  // columns; pass the repo's own class names when it has them.
  const wideBlocks = (sel = "form, fieldset, section, article, [class*=card], [class*=panel], [class*=settings], p", max = 1040) =>
    all(sel)
      .filter(shown)
      .map((el) => ({ el: label(el), width: half(el.getBoundingClientRect().width) }))
      .filter((r) => r.width > max);

  // For each row, the space between its first child and its last child: on a settings row,
  // the distance from the label to the control.
  const rowSpread = (sel) =>
    all(sel).map((row) => {
      const kids = [...row.children].filter(shown);
      if (kids.length < 2) return { el: label(row), spread: 0 };
      return { el: label(row), spread: half(kids[kids.length - 1].getBoundingClientRect().left - kids[0].getBoundingClientRect().right) };
    });

  // Average characters per line of each text block: its text length over its line count.
  const lineChars = (sel = "p, li") =>
    all(sel)
      .filter(shown)
      .map((el) => {
        const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
        const lines = Math.max(1, Math.round(el.getBoundingClientRect().height / lh));
        const chars = (el.textContent || "").trim().replace(/\s+/g, " ").length;
        return { el: label(el), lines, perLine: Math.round(chars / lines) };
      })
      .filter((r) => r.lines > 1);

  // Text that starts or ends with a separator, or is only one: " · Ana" or "PT-1057 - ".
  const orphanSeparators = (sel = "body") => {
    const sep = /^\s*[·•|/–—-]\s|\s[·•|/–—-]\s*$|^\s*[·•|/–—-]\s*$/;
    const out = [];
    for (const root of all(sel)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
      for (let el = walk.currentNode; el; el = walk.nextNode()) {
        if (!shown(el) || el.closest("script, style, code, pre")) continue;
        const text = (el.innerText || "").replace(/\s+/g, " ");
        if (text.trim() && sep.test(text) && ![...el.children].some((c) => sep.test((c.innerText || "").replace(/\s+/g, " ")))) {
          out.push({ el: label(el), text: text.trim().slice(0, 60) });
        }
      }
    }
    return out;
  };

  // For each row, the right edge of its last shown control that matches `ctl`. Pass the selector
  // of the control every row has (the role select), so a Remove button that only some rows have
  // does not hide the shift. Rows whose edge differs from the most common one are listed in `off`.
  const endEdges = (sel, ctl = "button, select, input, [role=button], [role=combobox], [aria-haspopup]") => {
    const rows = all(sel).filter(shown).map((row) => {
      const c = [...row.querySelectorAll(ctl)].filter(shown).pop();
      return { el: label(row), control: c ? label(c) : null, right: c ? half(c.getBoundingClientRect().right) : null };
    });
    const counts = {};
    rows.forEach((r) => r.right !== null && (counts[r.right] = (counts[r.right] || 0) + 1));
    const common = Number(Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]);
    return { edge: common, off: rows.filter((r) => r.right !== null && r.right !== common) };
  };

  // For each control, the width inside its padding, the width of its content (child boxes and
  // text, plus flex gaps) and the blank space left over. A native <select> draws its chevron
  // inside the content box, so its content counts the value text plus 20px.
  const contentSlack = (sel) => {
    const ctx = document.createElement("canvas").getContext("2d");
    return all(sel)
      .filter(shown)
      .map((el) => {
        const s = getComputedStyle(el);
        const inner = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        let content = 0;
        if (el.matches("select")) {
          ctx.font = s.font || `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
          content = ctx.measureText(el.selectedOptions[0]?.text || "").width + 20;
        } else {
          const parts = [...el.childNodes].map((n) => {
            if (n.nodeType === 1) {
              if (!shown(n)) return 0;
              const cs = getComputedStyle(n);
              return n.getBoundingClientRect().width + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
            }
            if (n.nodeType === 3 && n.textContent.trim()) {
              const r = document.createRange();
              r.selectNodeContents(n);
              return r.getBoundingClientRect().width;
            }
            return 0;
          }).filter((w) => w > 0);
          const gap = s.display.includes("flex") || s.display.includes("grid") ? parseFloat(s.columnGap) || 0 : 0;
          content = parts.reduce((a, w) => a + w, 0) + gap * Math.max(0, parts.length - 1);
        }
        return { el: label(el), width: half(inner), content: half(content), slack: half(inner - content) };
      });
  };

  // Each select or combobox whose closed value, or whose options, join a name and more text with
  // a separator: "Approver · also reviews and decides".
  const describedOptions = (sel = "select, [role=combobox], [aria-haspopup=listbox]") => {
    const sep = /\S\s+[·•|–—-]\s+\S|\S:\s+\S/;
    return all(sel)
      .filter(shown)
      .map((el) => {
        const closed = (el.matches("select") ? el.selectedOptions[0]?.text : el.value || el.textContent || "").trim().replace(/\s+/g, " ");
        const list = el.matches("select") ? [...el.options] : [...(document.getElementById(el.getAttribute("aria-controls")) || { querySelectorAll: () => [] }).querySelectorAll("[role=option]")];
        const described = list.filter((o) => sep.test((o.textContent || "").trim())).length;
        return { el: label(el), closed: closed.slice(0, 60), closedHasSeparator: sep.test(closed), described, options: list.length };
      })
      .filter((r) => r.closedHasSeparator || r.described);
  };

  // Buttons and triggers whose text ends with an ellipsis although it fits its box, so the
  // ellipsis is typed text and not truncation. Menu items are skipped.
  const ellipsisTriggers = (sel = "button, a, [role=button], [role=combobox], [aria-haspopup]") =>
    all(sel)
      .filter((el) => shown(el) && !el.matches("[role^=menuitem]"))
      .map((el) => ({ el, text: (el.textContent || "").trim().replace(/\s+/g, " ") }))
      .filter(({ el, text }) => /(…|\.\.\.)$/.test(text) && el.scrollWidth <= el.clientWidth + 1)
      .map(({ el, text }) => ({ el: label(el), text: text.slice(0, 60) }));

  // How far a popup reaches past each side of a container (positive is past the edge), and the
  // offset of its start and end edges from its trigger's.
  const overhang = (popup, trigger, box = "html") => {
    const [p, t, b] = [popup, trigger, box].map((q) => all(q).filter(shown)[0].getBoundingClientRect());
    return {
      width: half(p.width),
      pastLeft: half(b.left - p.left),
      pastRight: half(p.right - b.right),
      startOffset: half(p.left - t.left),
      endOffset: half(p.right - t.right),
    };
  };

  // Text that names another tool or place outside any link: "Reply below or in Slack." Pass the
  // repo's own tool names in `words`. Each match reports the word and the sentence around it.
  const unlinkedMentions = (sel = "body", words = ["Slack", "Jira", "GitHub", "Confluence", "Google Doc", "Google Drive", "Figma"]) => {
    const names = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const re = new RegExp(`\\b(${names})\\b|(^|\\s)(#[a-z0-9][\\w-]+)`, "gi");
    const out = [];
    for (const root of all(sel)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        if (!el || !shown(el) || el.closest("a, button, script, style, code, pre, h1, h2, h3, h4, label")) continue;
        for (const m of n.textContent.matchAll(re))
          out.push({ el: label(el), word: (m[1] || m[3]).trim(), text: n.textContent.trim().replace(/\s+/g, " ").slice(0, 80) });
      }
    }
    return out;
  };

  // Elements inside `scope` that share the current item's background and shadow, so they read as
  // a second selection. `touches` is true for a match within 4px of the current item.
  const lookalikes = (current = "[aria-current]", scope = "nav") => {
    const cur = all(current).filter(shown)[0];
    const cs = getComputedStyle(cur);
    const cr = cur.getBoundingClientRect();
    const root = cur.closest(scope) || all(scope)[0];
    if (cs.backgroundColor === backgroundOf(root) && cs.boxShadow === "none") return [];
    return [...root.querySelectorAll("*")]
      .filter((el) => el !== cur && !cur.contains(el) && !el.contains(cur) && shown(el))
      .filter((el) => {
        const s = getComputedStyle(el);
        return s.backgroundColor === cs.backgroundColor && s.boxShadow === cs.boxShadow;
      })
      .filter((el) => !el.parentElement || getComputedStyle(el.parentElement).backgroundColor !== cs.backgroundColor)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const touches = r.left < cr.right + 4 && cr.left < r.right + 4 && r.top < cr.bottom + 4 && cr.top < r.bottom + 4;
        return { el: label(el), bg: cs.backgroundColor, shadow: cs.boxShadow !== "none", touches };
      });
  };

  // For each row, the smallest edge-to-edge gap between the controls that match ctl, and the gap
  // from the end of the text before the first control to that control. The text is measured by
  // its own extent with a Range, so a wide label cell with short text counts where the text ends.
  const groupGaps = (rowSel, ctl = "button, input, [role=switch], [role=checkbox]") =>
    all(rowSel).filter(shown).map((row) => {
      const ctls = [...row.querySelectorAll(ctl)].filter(shown).map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      if (!ctls.length) return { el: label(row), inside: null, before: null };
      let end = null;
      const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || (n.parentElement && n.parentElement.closest(ctl))) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const box of r.getClientRects()) if (box.right <= ctls[0].left + 1) end = Math.max(end ?? -Infinity, box.right);
      }
      const inside = ctls.slice(1).map((r, i) => r.left - ctls[i].right);
      return {
        el: label(row),
        inside: inside.length ? half(Math.min(...inside)) : null,
        before: end === null ? null : half(ctls[0].left - end),
      };
    });

  // For each row, the offset of each control's center from the center of the header cell at the
  // same position. A row with fewer controls than headers shows where each control landed.
  const underHeaders = (headSel, rowSel, ctl = "button, input, [role=switch], [role=checkbox]") => {
    const heads = all(headSel).filter(shown).map((el) => { const r = el.getBoundingClientRect(); return { el: label(el), x: r.left + r.width / 2 }; });
    return all(rowSel).filter(shown).map((row) => ({
      el: label(row),
      offsets: [...row.querySelectorAll(ctl)].filter(shown).map((c, i) => {
        const r = c.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const nearest = heads.reduce((a, h) => (Math.abs(h.x - x) < Math.abs(a.x - x) ? h : a));
        return { header: heads[i] ? heads[i].el : null, dx: heads[i] ? half(x - heads[i].x) : null, nearest: nearest.el };
      }),
    }));
  };

  // Short labels that wrap to more than one line although they would fit on one line in their
  // row's width minus the width of the row's controls (plus 8px per control). A label with
  // sentence punctuation is prose and is skipped.
  const avoidableWraps = (rowSel, labelSel, ctl = "button, input, select, [role=switch], [role=checkbox], [role=combobox]") => {
    const ctx = document.createElement("canvas").getContext("2d");
    return all(rowSel).filter(shown).flatMap((row) => {
      const lab = row.querySelector(labelSel);
      if (!lab || !shown(lab)) return [];
      const text = (lab.textContent || "").trim().replace(/\s+/g, " ");
      if (!text || /[.!?;]\s|[.!?]$/.test(text)) return [];
      const r = document.createRange();
      r.selectNodeContents(lab);
      const lines = new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size;
      if (lines < 2) return [];
      const ls = getComputedStyle(lab);
      ctx.font = ls.font || `${ls.fontWeight} ${ls.fontSize} ${ls.fontFamily}`;
      const need = ctx.measureText(text).width;
      const rs = getComputedStyle(row);
      const ctls = [...row.querySelectorAll(ctl)].filter(shown);
      const room = row.clientWidth - parseFloat(rs.paddingLeft) - parseFloat(rs.paddingRight) -
        ctls.reduce((a, c) => a + c.getBoundingClientRect().width + 8, 0);
      return need <= room ? [{ el: label(lab), text: text.slice(0, 60), lines, need: half(need), room: half(room), has: half(lab.getBoundingClientRect().width) }] : [];
    });
  };

  // For each left-aligned child of a match that holds text: its left offset from a wider sibling
  // just above it (the box it sits under), and whether equal nonzero side margins center it while
  // another sibling starts at the parent's content edge.
  const startEdges = (sel) =>
    all(sel).flatMap((parent) => {
      const ps = getComputedStyle(parent);
      const pr = parent.getBoundingClientRect();
      const start = pr.left + parseFloat(ps.borderLeftWidth) + parseFloat(ps.paddingLeft);
      const kids = [...parent.children].filter(shown);
      return kids.flatMap((el, i) => {
        const s = getComputedStyle(el);
        if (!/^(start|left|-webkit-left)$/.test(s.textAlign) || !(el.textContent || "").trim()) return [];
        const r = el.getBoundingClientRect();
        const prev = kids[i - 1] && kids[i - 1].getBoundingClientRect();
        const under = prev && prev.width > r.width + 2 ? kids[i - 1] : null;
        const dx = under ? half(r.left - prev.left) : null;
        const ml = parseFloat(s.marginLeft);
        const centered = ml > 1 && Math.abs(ml - parseFloat(s.marginRight)) <= 1 &&
          kids.some((k) => k !== el && Math.abs(k.getBoundingClientRect().left - start) <= 2);
        if ((dx === null || Math.abs(dx) <= 2) && !centered) return [];
        return [{ el: label(el), under: under ? label(under) : null, dx, centered, margin: half(ml) }];
      });
    });

  // Text that names a resource outside the app with no link around it: ticket keys, PR
  // references, file names and "Read from …". Standard names such as UTF-8 are skipped.
  const unlinkedResources = (sel = "body") => {
    const re = /\b([A-Z][A-Z0-9]{1,9}-\d+)\b|\b([\w.-]+#\d+)\b|\b([\w-]+\.(?:md|mdx|txt|pdf|docx?|xlsx?|csv|ya?ml|json|py|ts|tsx|js|go))\b/g;
    const from = /\bRead from\s+[^.;\n]{1,60}/g;
    const standard = /^(UTF|ISO|SHA|AES|RFC|TLS|HTTP|MD|CVE-\d)/;
    const out = [];
    for (const root of all(sel)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        if (!el || !shown(el) || el.closest("a[href], script, style, pre, textarea")) continue;
        const text = n.textContent.trim().replace(/\s+/g, " ").slice(0, 80);
        for (const m of n.textContent.matchAll(re)) {
          if (m[1] && standard.test(m[1])) continue;
          out.push({ el: label(el), word: m[1] || m[2] || m[3], text });
        }
        for (const m of n.textContent.matchAll(from)) out.push({ el: label(el), word: m[0].trim(), text });
      }
    }
    return out;
  };

  // Each link to another origin: whether it opens a new tab with rel=noopener, shows a mark (an
  // icon inside it or ::after content) and says "new tab" in its accessible name.
  const externalLinks = (sel = "body") =>
    all(sel).flatMap((root) =>
      [...root.querySelectorAll("a[href]")].filter(shown).flatMap((a) => {
        let url;
        try { url = new URL(a.href, location.href); } catch { return []; }
        if (!/^https?:$/.test(url.protocol) || url.origin === location.origin) return [];
        const after = getComputedStyle(a, "::after").content;
        const mark = !!a.querySelector("svg, img, [class*=icon]") || (after && after !== "none" && after !== "normal") || /[↗⧉]/.test(a.textContent);
        const name = `${a.getAttribute("aria-label") || ""} ${a.textContent} ${a.getAttribute("title") || ""}`;
        return [{
          el: label(a), host: url.host, newTab: a.target === "_blank",
          noopener: /noopener|noreferrer/.test(a.rel) || a.target !== "_blank", mark, named: /new tab|new window/i.test(name),
        }];
      }));

  // Each link that shows an external-link mark: an icon inside it (svg, img, i, <use>, <title>,
  // or an element with an icon class or data-icon) whose class, data attributes other than test
  // ids, aria-label, alt, <use href> or <title> names "external", "open in new", "launch", "pop
  // out" or an arrow up and to the right; a ↗ or ⧉ in its text or its ::before or ::after; or text
  // such as "(opens in a new tab)". Words in the link's own text, such as "Launch checklist", do
  // not count. For each: whether it opens a new tab, whether it points to the page's own origin,
  // and the name that matched. An icon set that inlines unnamed paths gives no name to match, so
  // the check in code is the primary one.
  const OUT_MARK = /external|open[-_ ]?in[-_ ]?new|new[-_ ]?(tab|window)|launch|pop[-_ ]?out|arrow[-_ ]?up[-_ ]?right|box[-_ ]?arrow|arrow[-_ ]?out|[↗⧉]/i;
  const linkMarks = (sel = "body") =>
    all(sel).flatMap((root) =>
      [...root.querySelectorAll("a[href]")].filter(shown).flatMap((a) => {
        const names = [];
        for (const el of a.querySelectorAll("svg, svg *, img, i, [data-icon], [class*=icon i]")) {
          for (const n of el.getAttributeNames())
            if (n === "class" || n === "aria-label" || n === "alt" || n === "href" || n === "xlink:href" || (n.startsWith("data-") && !/^data-(test|qa|cy)/.test(n))) names.push(el.getAttribute(n));
          if (el.tagName.toLowerCase() === "title") names.push(el.textContent);
        }
        for (const pseudo of ["::before", "::after"]) {
          const c = getComputedStyle(a, pseudo).content;
          if (c && c !== "none" && c !== "normal") names.push(c, a.getAttribute("class") || "");
        }
        const textMark = /[↗⧉]|new (tab|window)/i.exec(a.textContent || "");
        const hit = names.map((s) => String(s || "")).find((s) => OUT_MARK.test(s)) || (textMark && textMark[0]);
        if (!hit) return [];
        let url;
        try { url = new URL(a.href, location.href); } catch { return []; }
        const newTab = a.target === "_blank";
        return [{ el: label(a), sameOrigin: url.origin === location.origin, newTab, matched: hit.trim().slice(0, 40), finding: !newTab }];
      }));

  // Visible text that still shows Markdown syntax after rendering: **bold**, __bold__, `code`,
  // [text](url), a heading line ("# Title"), a task box ("- [ ] item") or a list of two or more
  // "- ", "* " or "1. " lines. Bold needs a space or punctuation inside, so `__init__` and
  // `2**10` do not count, and a "#" line inside a table cell, label, option or button is not a
  // heading. Text inside pre, code,
  // kbd, samp, textarea, input and contenteditable is left out, because there the syntax is
  // the content.
  const MD_SYNTAX = [
    ["bold", /(^|[^\w*])\*\*[^*\s](?:[^*\n]*[^*\s])?\*\*(?![\w*])|(^|[^\w_])__[^_\s][^_\n]*[\s\W][^_\n]*[^_\s]__(?![\w_])/],
    ["code", /`[^`\n]+`/],
    ["link", /\[[^\]\n]+\]\((https?:|\/|#|mailto:)[^)\s]*\)/],
    ["heading", /(^|\n)[ \t]{0,3}#{1,6}[ \t]+\S[^\n]*/],
    ["task", /(^|\n)[ \t]*[-*+][ \t]+\[[ xX]\][ \t]/],
    ["list", /(^|\n)[ \t]*([-*+]|\d+\.)[ \t]+\S[^\n]*\n[ \t]*([-*+]|\d+\.)[ \t]+\S/],
  ];
  const rawMarkdown = (sel = "body") =>
    all(sel).flatMap((root) => {
      const out = [];
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const p = n.parentElement;
        if (!p || !shown(p) || p.closest("pre, code, kbd, samp, textarea, input, script, style, [contenteditable]:not([contenteditable=false])")) continue;
        for (const [kind, re] of MD_SYNTAX) {
          if (kind === "heading" && p.closest("th, td, label, option, button")) continue;
          const m = n.textContent.match(re);
          if (m) out.push({ el: label(p), kind, text: m[0].trim().slice(0, 40) });
        }
      }
      return out;
    });

  // For each control or form opened in place under an item (a reply box, an inline editor), its
  // gap from that item. The item is the nearest ancestor that matches `item`, or else the last
  // match that ends above the opened element. `textGap`: px from the bottom of the item's last
  // text line above the opened element (text inside it left out) to the opened element's top.
  // `boxGap`: px from the item's box bottom to the opened element's top, when the item does not
  // contain it. `listGap`: the most common vertical gap between consecutive items, which is the
  // group's gap to compare with.
  const openedGap = (opened, item) => {
    const items = all(item).filter(shown);
    const outer = items.filter((el) => !items.some((o) => o !== el && o.contains(el)));
    const ys = outer.map((el) => el.getBoundingClientRect()).sort((a, b) => a.top - b.top);
    const count = {};
    for (let i = 1; i < ys.length; i++) {
      const g = half(ys[i].top - ys[i - 1].bottom);
      if (g >= 0) count[g] = (count[g] || 0) + 1;
    }
    const listGap = Object.keys(count).length ? Number(Object.keys(count).sort((a, b) => count[b] - count[a])[0]) : null;
    return all(opened).filter(shown).map((el) => {
      const top = el.getBoundingClientRect().top;
      const host = items.filter((i) => i !== el && i.contains(el)).pop() ||
        items.filter((i) => !i.contains(el) && !el.contains(i) && i.getBoundingClientRect().bottom <= top + 1).pop();
      if (!host) return { el: label(el), item: null };
      let textBottom = null;
      const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || el.contains(n) || !n.parentElement || !shown(n.parentElement)) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const q of r.getClientRects()) if (q.height > 0 && q.top < top) textBottom = Math.max(textBottom ?? -Infinity, q.bottom);
      }
      return {
        el: label(el),
        item: label(host),
        textGap: textBottom === null ? null : half(top - textBottom),
        boxGap: host.contains(el) ? null : half(top - host.getBoundingClientRect().bottom),
        listGap,
      };
    });
  };

  // For opened inline content: the ancestors whose box ends above the content's bottom and that do
  // not scroll, or that clip it (scrollHeight past clientHeight with overflow hidden or clip).
  // Content on its own layer (absolute or fixed) is an overlay, and returns a note instead.
  const overflowOnOpen = (sel) =>
    all(sel).filter(shown).map((el) => {
      const pos = getComputedStyle(el).position;
      if (pos === "absolute" || pos === "fixed") return { el: label(el), note: "own layer: check overlay-sizing" };
      const bottom = el.getBoundingClientRect().bottom;
      const past = [];
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        const r = a.getBoundingClientRect();
        const scrolls = /auto|scroll/.test(s.overflowY);
        if (scrolls) break;
        const clipped = /hidden|clip/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 1;
        if (r.bottom < bottom - 1 || clipped)
          past.push({ el: label(a), overflowY: s.overflowY, past: half(bottom - r.bottom), scrollHeight: a.scrollHeight, clientHeight: a.clientHeight });
        if (/absolute|fixed/.test(s.position)) break;
      }
      return { el: label(el), bottom: half(bottom), viewport: innerHeight, past };
    });

  // The progress indicators inside each match: role=progressbar, <progress>, aria-valuenow, and
  // rows of 3 or more children of equal width and height (a segmented tracker or a step list drawn
  // as a bar). For each next pair: the vertical gap, and whether another visible block with text
  // sits between them. Also the "n of m" counters in each match.
  const progressStack = (sel) =>
    all(sel).filter(shown).map((root) => {
      const found = new Set(root.querySelectorAll("[role=progressbar], progress, [aria-valuenow]"));
      for (const el of root.querySelectorAll("*")) {
        if ([...found].some((f) => f.contains(el) || el.contains(f)) || !shown(el)) continue;
        const kids = [...el.children].filter(shown).map((k) => k.getBoundingClientRect());
        if (kids.length < 3 || kids.some((r) => r.height > 40 || r.height < 2)) continue;
        const sameRow = kids.every((r) => Math.abs(r.top - kids[0].top) <= 1);
        const sameW = kids.every((r) => Math.abs(r.width - kids[0].width) <= 2);
        if (sameRow && sameW) found.add(el);
      }
      const bars = [...found].filter((el) => ![...found].some((o) => o !== el && o.contains(el)))
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const pairs = bars.slice(1).map((el, i) => {
        const a = bars[i].getBoundingClientRect(), b = el.getBoundingClientRect();
        const between = [...root.querySelectorAll("p, h1, h2, h3, h4, ul, ol, table, [class*=summary]")].some((x) => {
          if (!shown(x) || bars.some((p) => p.contains(x) || x.contains(p)) || !(x.textContent || "").trim()) return false;
          const r = x.getBoundingClientRect();
          return r.top >= a.bottom - 1 && r.bottom <= b.top + 1 && r.height > 0;
        });
        return { from: label(bars[i]), to: label(el), gap: half(b.top - a.bottom), between };
      });
      const counters = (root.innerText || "").match(/\b\d+ of \d+\b/g) || [];
      return { el: label(root), bars: bars.map(label), pairs, counters };
    });

  // For each list of a run's steps, whether one rail joins the steps. A rail part is a line 4px
  // wide or less (an element or an absolutely placed ::before or ::after), or a border on one
  // side only of the list or of a step. Only parts within 4px of the rail's x (the x where the
  // most part height sits) count, and step markers (a drawn element 24px or less on that x)
  // join the parts. `rail` is true when the joined parts cross every boundary between two steps
  // (the middle of the gap from one step's bottom to the next step's top), so a connector that
  // runs from one step into the next counts, and a stripe on each separate card does not.
  // `maxGap` is the largest break between joined parts inside that span. A rail drawn as a
  // background gradient is not read; check it on a screenshot. `boxed` lists the steps that draw their own box:
  // a full border, a shadow, or a fill other than the list's. `gaps` holds the vertical gap from
  // each step to the next.
  const stepRail = (sel, item = ":scope > *") =>
    all(sel).filter(shown).map((list) => {
      const steps = [...list.querySelectorAll(item)].filter(shown);
      if (!steps.length) throw new Error(`no element matches ${item} inside ${label(list)}`);
      const rs = steps.map((s) => s.getBoundingClientRect());
      const span = rs.length ? rs[rs.length - 1].bottom - rs[0].top : 0;
      const listBg = rgba(backgroundOf(list)).join();
      const px = (v) => parseFloat(v) || 0;
      const sides = (s) => ["Top", "Right", "Bottom", "Left"].map((k) => px(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none");
      const oneSide = (s) => {
        const [t, r, b, l] = sides(s);
        return !t && !b && r !== l;
      };
      const paints = (s) => rgba(s.backgroundColor)[3] > 0 || sides(s).some(Boolean);
      const parts = [];
      const markers = [];
      for (const el of [list, ...list.querySelectorAll("*")].filter(shown)) {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (oneSide(s)) {
          const [, rt, , lt] = sides(s);
          const x = lt ? r.left + px(s.borderLeftWidth) / 2 : r.right - px(s.borderRightWidth) / 2;
          if (lt || rt) parts.push({ el: label(el), x, top: r.top, bottom: r.bottom });
        } else if (r.width > 0 && r.width <= 4 && r.height >= 8 && paints(s)) {
          parts.push({ el: label(el), x: r.left + r.width / 2, top: r.top, bottom: r.bottom });
        } else if (r.width > 4 && r.width <= 24 && r.height <= 24 && (paints(s) || el.matches("svg, img"))) {
          markers.push({ x: r.left + r.width / 2, top: r.top, bottom: r.bottom });
        }
        if (s.position === "static") continue;
        for (const pseudo of ["::before", "::after"]) {
          const p = getComputedStyle(el, pseudo);
          if (p.content === "none" || p.content === "normal" || !["absolute", "fixed"].includes(p.position)) continue;
          const w = px(p.width), h = px(p.height);
          const left = p.left !== "auto" ? r.left + px(s.borderLeftWidth) + px(p.left) : r.right - px(s.borderRightWidth) - px(p.right) - w;
          const top = p.top !== "auto" ? r.top + px(s.borderTopWidth) + px(p.top) : r.bottom - px(s.borderBottomWidth) - px(p.bottom) - h;
          const lines = (w > 0 && w <= 4 && h >= 8 && paints(p)) || (h >= 8 && oneSide(p));
          if (lines) parts.push({ el: `${label(el)}${pseudo}`, x: left + w / 2, top, bottom: top + h });
          else if (w > 4 && w <= 24 && h <= 24 && paints(p)) markers.push({ x: left + w / 2, top, bottom: top + h });
        }
      }
      // The rail's x is where the most part height sits; parts and markers off it do not count.
      const weight = {};
      for (const q of parts) weight[Math.round(q.x)] = (weight[Math.round(q.x)] || 0) + (q.bottom - q.top);
      const railX = parts.length ? Number(Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0]) : null;
      const near = (q) => railX !== null && Math.abs(q.x - railX) <= 4;
      const onRail = parts.filter(near);
      const segs = [...onRail, ...markers.filter(near)].map((q) => [Math.max(q.top, rs[0]?.top ?? q.top), Math.min(q.bottom, span ? rs[0].top + span : q.bottom)])
        .filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const [a, b] of segs) {
        const last = merged[merged.length - 1];
        if (last && a <= last[1]) last[1] = Math.max(last[1], b);
        else merged.push([a, b]);
      }
      const covered = merged.reduce((n, [a, b]) => n + (b - a), 0);
      const maxGap = merged.length ? Math.max(0, ...merged.slice(1).map((m, i) => m[0] - merged[i][1])) : span;
      const mids = rs.slice(1).map((r, i) => (rs[i].bottom + r.top) / 2);
      const crossed = mids.filter((m) => merged.some(([a, b]) => a <= m + 0.5 && b >= m - 0.5)).length;
      const boxed = steps.filter((st) => {
        const s = getComputedStyle(st);
        const fill = rgba(s.backgroundColor);
        return sides(s).every(Boolean) || s.boxShadow !== "none" || (fill[3] > 0 && fill.join() !== listBg);
      });
      return {
        list: label(list),
        steps: steps.length,
        rail: span > 0 && onRail.length > 0 && crossed === mids.length,
        railParts: onRail.slice(0, 5).map((p) => p.el),
        covered: half(covered),
        maxGap: half(maxGap),
        span: half(span),
        boxed: boxed.map(label),
        gaps: rs.slice(1).map((r, i) => half(r.top - rs[i].bottom)),
      };
    });

  // Rows wider than minRow px whose only visible content is one icon-only control narrower than
  // maxIcon px: no other visible child and no text of the row's own.
  const loneIconRows = (sel = "body", minRow = 120, maxIcon = 40) => {
    // Letters or digits a sighted user can read. Visually hidden text (a 1px clip) and icon
    // glyphs do not count.
    const readable = (el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const r = n.parentElement.getBoundingClientRect();
        if (r.width > 2 && r.height > 2 && shown(n.parentElement) && /[\p{L}\p{N}]/u.test(n.textContent)) return true;
      }
      return false;
    };
    return all(sel).flatMap((root) =>
      [...root.querySelectorAll("button, a[href], [role=button]")].filter(shown).flatMap((ctl) => {
        if (readable(ctl)) return [];
        const c = ctl.getBoundingClientRect();
        if (c.width >= maxIcon) return [];
        let row = ctl;
        while (row.parentElement && row.parentElement !== root.parentElement &&
          [...row.parentElement.children].filter(shown).length === 1) row = row.parentElement;
        const box = row.getBoundingClientRect();
        if (box.width <= minRow || row === ctl) return [];
        const others = [...row.querySelectorAll("*")].some((el) => el !== ctl && !ctl.contains(el) && !el.contains(ctl) && shown(el));
        if (others) return [];
        return [{ el: label(ctl), row: label(row), rowWidth: half(box.width), iconWidth: half(c.width) }];
      }));
  };

  // Rows wider than minRow px whose shown children are all marks (badges, pills, status chips,
  // tags, icons) and whose marks fill under `maxFill` of the row's width (default 0.5). `mark`
  // selects the marks. For each row, its marks, its width, the share of the width the marks fill,
  // its height, and `next`: the gap from the row's bottom to the top of the next shown sibling.
  const markOnlyRows = (
    sel = "body",
    mark = "[class*=badge], [class*=pill], [class*=status], [class*=tag], [class*=chip], [role=status], svg, img",
    minRow = 120,
    maxFill = 0.5,
  ) =>
    all(sel).flatMap((root) =>
      [root, ...root.querySelectorAll("*")].filter((el) => shown(el) && !(el.parentElement && closestW(el.parentElement, mark))).flatMap((row) => {
        const kids = [...row.children].filter(shown);
        if (!kids.length || !kids.every((k) => matchesW(k, mark))) return [];
        const own = [...row.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
        if (own) return [];
        const b = row.getBoundingClientRect();
        if (b.width <= minRow) return [];
        const used = kids.reduce((a, k) => a + k.getBoundingClientRect().width, 0);
        const fill = Math.round((used / b.width) * 100) / 100;
        if (fill >= maxFill) return [];
        let sib = row.nextElementSibling;
        while (sib && !shown(sib)) sib = sib.nextElementSibling;
        return [{
          row: label(row),
          marks: kids.map(label),
          rowWidth: half(b.width),
          fill,
          height: half(b.height),
          next: sib ? half(sib.getBoundingClientRect().top - b.bottom) : null,
        }];
      }));

  // For each line of running text: its box, the inline children hidden with visibility or opacity
  // that still take space, and the blank gaps between neighboring words on one line.
  const inlineGaps = (sel, min = 12) =>
    all(sel).map((root) => {
      const hidden = [...root.querySelectorAll("*")].flatMap((el) => {
        const s = getComputedStyle(el);
        const w = el.getBoundingClientRect().width;
        const how = s.visibility === "hidden" ? "visibility" : Number(s.opacity) === 0 ? "opacity" : "";
        return how && w > 0 ? [{ el: label(el), width: half(w), how }] : [];
      });
      // One rect per word on each line, from text a user can see.
      const rects = [];
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const p = n.parentElement;
        const s = getComputedStyle(p);
        if (s.visibility === "hidden" || Number(s.opacity) === 0 || !shown(p)) continue;
        const re = /\S+/g;
        for (let m = re.exec(n.textContent); m; m = re.exec(n.textContent)) {
          const range = document.createRange();
          range.setStart(n, m.index);
          range.setEnd(n, m.index + m[0].length);
          for (const r of range.getClientRects()) if (r.width) rects.push({ word: m[0], r });
        }
      }
      rects.sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
      const gaps = [];
      for (let i = 1; i < rects.length; i++) {
        const a = rects[i - 1], b = rects[i];
        if (Math.abs(a.r.top - b.r.top) > 2) continue;
        const gap = b.r.left - a.r.right;
        if (gap > min) gaps.push({ after: a.word, before: b.word, gap: half(gap) });
      }
      const box = root.getBoundingClientRect();
      return { el: label(root), width: half(box.width), height: half(box.height), hidden, gaps };
    });

  // The overlays on screen (dialogs, popovers, drawers, sheets, side panels), with the URL and
  // the focused element. Run it before and after a navigation.
  const openOverlays = (sel = "dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true], [popover], [class*=drawer], [class*=popover], [class*=sheet], [class*=panel][aria-label]") => {
    const els = [...document.querySelectorAll(sel)].filter((el) => {
      if (!shown(el)) return false;
      if (el.matches("[popover]") && !el.matches(":popover-open")) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    // Keep the outermost match, so a dialog inside a drawer counts once.
    const overlays = els.filter((el) => !els.some((o) => o !== el && o.contains(el)));
    const f = document.activeElement;
    return {
      url: location.pathname + location.search + location.hash,
      overlays: overlays.map((el) => label(el)),
      focus: label(f),
      focusOnBody: !f || f === document.body || f === document.documentElement,
    };
  };

  // Dispatches each combination as a cancelable keydown on `target` and reports the ones a page
  // handler cancels with preventDefault. A handler that runs also does its action, so reload the
  // page after this check. Each combo is "mod+shift+b": mod is ⌘ on a Mac and Ctrl elsewhere.
  const reservedCombos = [
    ..."bdfghlnoprstwq0=-".split("").map((k) => `mod+${k}`),
    ..."bdijnptwc".split("").map((k) => `mod+shift+${k}`),
    "alt+arrowleft", "alt+arrowright", "f5", "f11", "f12",
  ];
  const shortcutTakeovers = (combos = reservedCombos, target = document.activeElement || document.body) => {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    return combos.flatMap((combo) => {
      const parts = combo.toLowerCase().split("+");
      const key = parts.pop();
      const has = (m) => parts.includes(m);
      const named = { arrowleft: "ArrowLeft", arrowright: "ArrowRight", f5: "F5", f11: "F11", f12: "F12" };
      const ev = new KeyboardEvent("keydown", {
        key: named[key] || (has("shift") && key.length === 1 ? key.toUpperCase() : key),
        code: key.length === 1 && /[a-z]/.test(key) ? `Key${key.toUpperCase()}` : named[key] || "",
        metaKey: has("meta") || (has("mod") && mac),
        ctrlKey: has("ctrl") || (has("mod") && !mac),
        shiftKey: has("shift"), altKey: has("alt"),
        bubbles: true, cancelable: true, composed: true,
      });
      target.dispatchEvent(ev);
      return ev.defaultPrevented ? [{ combo, target: label(target) }] : [];
    });
  };

  // How a popup fits the viewport: how far it runs past each edge (inside an 8px margin), the room
  // above and below its trigger, the side it opened on, and its scroll area, if it has one.
  const popupFit = (popup, trigger, margin = 8) => {
    const el = all(popup).filter(shown)[0];
    const p = el.getBoundingClientRect();
    const t = all(trigger).filter(shown)[0].getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const scrolls = [el, ...el.querySelectorAll("*")].find((n) => {
      const o = getComputedStyle(n).overflowY;
      return (o === "auto" || o === "scroll") && n.clientHeight > 0;
    });
    return {
      past: {
        top: half(Math.max(0, margin - p.top)), bottom: half(Math.max(0, p.bottom - (vh - margin))),
        left: half(Math.max(0, margin - p.left)), right: half(Math.max(0, p.right - (vw - margin))),
      },
      roomAbove: half(t.top), roomBelow: half(vh - t.bottom),
      opened: p.top >= t.bottom - 1 ? "below" : p.bottom <= t.top + 1 ? "above" : "over",
      scrollArea: scrolls ? { el: label(scrolls), scrollHeight: scrolls.scrollHeight, clientHeight: scrolls.clientHeight } : null,
    };
  };

  // For each row, the height and vertical center of each control on it, the spread of the
  // heights, and how far each center sits from the row's center line.
  const rowControls = (sel, ctl = "input, select, textarea, button, [role=combobox], [role=button], [aria-haspopup]") =>
    all(sel).flatMap((row) => {
      // A control inside another matched control, such as the input of a combobox, counts once.
      const found = [...row.querySelectorAll(ctl)].filter(shown);
      const ctls = found.filter((el) => !found.some((o) => o !== el && o.contains(el)));
      if (ctls.length < 2) return [];
      const boxes = ctls.map((el) => ({ el, r: el.getBoundingClientRect() }));
      const hs = boxes.map((b) => b.r.height);
      const tall = boxes.reduce((a, b) => (b.r.height > a.r.height ? b : a));
      const mid = tall.r.top + tall.r.height / 2;
      return [{
        row: label(row),
        heightSpread: half(Math.max(...hs) - Math.min(...hs)),
        controls: boxes.map((b) => ({ el: label(b.el), height: half(b.r.height), offCenter: half(b.r.top + b.r.height / 2 - mid) })),
      }];
    });

  // The look of each visible floating surface (a menu, popover or dropdown panel), as plain
  // strings to compare between two surfaces: border, radius, shadow, background, padding, and
  // each `::before` and `::after` that draws something (its content, background, border, size,
  // top and left). Open one surface, run it, open the next, and compare the two entries. A
  // pseudo-element with `content: none` or `display: none` is left out. Buttons, menu items,
  // elements with an item, toggle, trigger or bar class word, and matches inside another match
  // are left out, so the result holds the surfaces alone.
  const surfaceLook = (sel = "[role=menu], [role=listbox], [role=dialog]:not([aria-modal=true]), [popover], [class*=popover], [class*=dropdown], [class*=menu]") => {
    const found = allW(sel).filter((el) => shown(el) &&
      !el.matches("button, a[href], [role=button], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=menubar]") &&
      !classWord(el, ["item", "toggle", "trigger", "bar", "button", "btn"]));
    const surfaces = found.filter((el) => !found.some((o) => o !== el && o.contains(el)));
    if (!surfaces.length) throw new Error(`no open surface matches ${sel}`);
    return surfaces.map((el) => {
      const s = getComputedStyle(el);
      const deco = {};
      ["::before", "::after"].forEach((w) => {
        const p = getComputedStyle(el, w);
        if (p.content === "none" || p.display === "none") return;
        deco[w] = [p.content, p.backgroundColor, p.backgroundImage, p.borderTop, p.borderLeft, p.width, p.height, p.top, p.left].join(" | ");
      });
      return {
        el: label(el),
        border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
        radius: s.borderRadius,
        shadow: s.boxShadow,
        background: s.backgroundColor,
        padding: s.padding,
        deco,
      };
    });
  };

  // For each banner, notice, toast or inline alert, where its message ends, where its action
  // starts and where its dismiss control sits. `action` selects the action the message offers
  // and `dismiss` the close control. By default the dismiss control is a control whose
  // accessible label says close or dismiss, or the last button whose only text is ×, ✕ or x; the
  // action is the first button outside it, or a link when the banner has no other button. The message is every text node outside those
  // controls. `textToAction` is the px from the end of the message's line that the action sits
  // on (or of its last line) to the action's start. `actionToDismiss` is the px from the action's
  // end to the dismiss control's start. `dismissEnd` is the px from the dismiss control's end to
  // the inside of the banner's end padding. `dismissTop` is the px from the dismiss control's top
  // to the top of the message's first line. `wrapped` is true when the message takes more than
  // one line.
  const bannerRow = (
    sel,
    action = "button, a[href], [role=button]",
    dismiss = "[aria-label*=close i], [aria-label*=dismiss i], [title*=close i], [title*=dismiss i]",
  ) =>
    all(sel).filter(shown).map((box) => {
      const closeGlyph = (el) => /^[×✕✖x]$/i.test((el.textContent || "").trim());
      const d = [...box.querySelectorAll(dismiss)].filter(shown).pop() ||
        [...box.querySelectorAll("button, [role=button]")].filter((el) => shown(el) && closeGlyph(el)).pop() || null;
      const cands = [...box.querySelectorAll(action)].filter((el) => shown(el) && el !== d && !(d && d.contains(el)) && !el.matches(dismiss));
      const a = cands.find((el) => el.matches("button, [role=button]")) || cands[0] || null;
      const rects = [];
      const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || !shown(n.parentElement) || (a && a.contains(n)) || (d && d.contains(n))) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        rects.push(...[...r.getClientRects()].filter((q) => q.width > 0 && q.height > 0));
      }
      if (!rects.length) throw new Error(`no message text inside ${label(box)}`);
      const tops = [...new Set(rects.map((q) => Math.round(q.top)))].sort((x, y) => x - y);
      const firstTop = Math.min(...rects.map((q) => q.top));
      const ar = a && a.getBoundingClientRect();
      const dr = d && d.getBoundingClientRect();
      const onLine = ar ? rects.filter((q) => q.top < ar.bottom && q.bottom > ar.top) : [];
      const lastTop = Math.max(...rects.map((q) => q.top));
      const line = onLine.length ? onLine : rects.filter((q) => q.top >= lastTop - 1);
      const textEnd = Math.max(...line.map((q) => q.right));
      const s = getComputedStyle(box);
      const b = box.getBoundingClientRect();
      const innerRight = b.right - (parseFloat(s.borderRightWidth) || 0) - (parseFloat(s.paddingRight) || 0);
      return {
        banner: label(box),
        action: a ? label(a) : null,
        dismiss: d ? label(d) : null,
        textToAction: ar ? half(ar.left - textEnd) : null,
        actionToDismiss: ar && dr ? half(dr.left - ar.right) : null,
        dismissEnd: dr ? half(innerRight - dr.right) : null,
        dismissTop: dr ? half(dr.top - firstTop) : null,
        wrapped: tops.length > 1 && tops[tops.length - 1] - tops[0] > 4,
      };
    });

  // For each match that draws a box (a fill that differs from the background behind it, a
  // border on all four sides, or a shadow), the gap from its text to the inside of its border on
  // each side. The text box is the union of the inline boxes of its text nodes; for an input or
  // select, whose text a script cannot measure, each gap is its padding. `min` is the smallest
  // side gap the rule allows: a third of the font size, and never under 4px. `tight` is true
  // when the left or right gap is under `min`. `narrow` is true when the text is one character
  // and the box is narrower than it is tall. `clipped` is true when the text runs past the box
  // (a negative gap), which is a `text-fits` problem, so `tight` is false then. Matches that draw
  // no box are left out, and so is an input or select with the browser's native look
  // (`appearance` other than none), which insets its own text.
  const textInsets = (sel = "button, input, select, td, th, [class*=badge], [class*=chip], [class*=tag], [class*=pill], [class*=count]") =>
    allW(sel).filter(shown).flatMap((el) => {
      const s = getComputedStyle(el);
      if (el.matches("input, select") && (s.appearance || s.webkitAppearance) !== "none") return [];
      const px = (v) => parseFloat(v) || 0;
      const sides = ["Top", "Right", "Bottom", "Left"];
      const full = sides.every((k) => px(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none");
      const fill = rgba(s.backgroundColor)[3] > 0 && s.backgroundColor !== backgroundOf(el.parentElement || el);
      if (!full && !fill && s.boxShadow === "none") return [];
      const b = el.getBoundingClientRect();
      const inner = {
        top: b.top + px(s.borderTopWidth),
        right: b.right - px(s.borderRightWidth),
        bottom: b.bottom - px(s.borderBottomWidth),
        left: b.left + px(s.borderLeftWidth),
      };
      const font = px(s.fontSize);
      const min = Math.max(4, Math.round((font / 3) * 2) / 2);
      let gap;
      let text;
      if (el.matches("input, select, textarea")) {
        text = (el.matches("select") ? el.selectedOptions[0]?.text : el.value || el.placeholder || "").trim();
        gap = { top: half(px(s.paddingTop)), right: half(px(s.paddingRight)), bottom: half(px(s.paddingBottom)), left: half(px(s.paddingLeft) + px(s.textIndent)) };
      } else {
        const rects = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim() || !shown(n.parentElement)) continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          rects.push(...[...r.getClientRects()].filter((q) => q.width > 0 && q.height > 0));
        }
        if (!rects.length) return [];
        text = (el.textContent || "").trim().replace(/\s+/g, " ");
        const t = {
          top: Math.min(...rects.map((q) => q.top)),
          right: Math.max(...rects.map((q) => q.right)),
          bottom: Math.max(...rects.map((q) => q.bottom)),
          left: Math.min(...rects.map((q) => q.left)),
        };
        gap = { top: half(t.top - inner.top), right: half(inner.right - t.right), bottom: half(inner.bottom - t.bottom), left: half(t.left - inner.left) };
      }
      return [{
        el: label(el),
        font: half(font),
        min,
        gap,
        clipped: gap.left < 0 || gap.right < 0,
        tight: gap.left >= 0 && gap.right >= 0 && (gap.left < min || gap.right < min),
        narrow: [...text].length === 1 && b.width < b.height - 0.5,
        size: { width: half(b.width), height: half(b.height) },
      }];
    });

  // For each row (an option, or a list row whose main text can wrap), the vertical center of
  // each leading mark and trailing control against the center of the first line of the main
  // text, and against the center of the whole text block. `ctl` selects the marks and controls:
  // checkboxes, radios, switches, avatars, images, buttons and menu triggers by default. Pass the
  // element that draws the box when a native input is hidden, and add `a[href]` for a trailing
  // link (the default leaves links out, so a link inside the text stays text). A matched element
  // inside another matched element counts once, and one under 4px is skipped. The main text is
  // every text node in the row outside the matched elements, or inside `text` when it is given.
  // A line is a group of text boxes that overlap on the vertical axis; `lines` counts them. For
  // each element, `off` is its center minus the first line's center, and `offBlock` its center
  // minus the text block's center. The row's `off` is the largest `off` of its elements by size.
  const firstLine = (
    sel,
    ctl = "input[type=checkbox], input[type=radio], [role=checkbox], [role=radio], [role=switch], [class*=avatar], img, button, [role=button], [aria-haspopup]",
    text = null,
  ) =>
    all(sel).filter(shown).map((row) => {
      const found = [...row.querySelectorAll(ctl)].filter((el) => {
        const r = el.getBoundingClientRect();
        return shown(el) && r.width >= 4 && r.height >= 4;
      });
      const ctls = found.filter((el) => !found.some((o) => o !== el && o.contains(el)));
      if (!ctls.length) throw new Error(`no visible ${ctl} of 4px or more inside ${label(row)}; pass the element that draws it`);
      const roots = text ? [...row.querySelectorAll(text)].filter(shown) : [row];
      if (!roots.length) throw new Error(`no element matches ${text} inside ${label(row)}`);
      const rects = [];
      roots.forEach((root) => {
        const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim() || ctls.some((c) => c.contains(n)) || !shown(n.parentElement)) continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          rects.push(...[...r.getClientRects()].filter((q) => q.width > 0 && q.height > 0));
        }
      });
      if (!rects.length) throw new Error(`no main text beside the controls inside ${label(row)}`);
      rects.sort((a, b) => a.top - b.top);
      const lines = [];
      for (const q of rects) {
        const line = lines.find((l) => q.top < l.bottom && q.bottom > l.top);
        if (line) {
          line.top = Math.min(line.top, q.top);
          line.bottom = Math.max(line.bottom, q.bottom);
        } else lines.push({ top: q.top, bottom: q.bottom });
      }
      lines.sort((a, b) => a.top - b.top);
      const first = lines[0];
      const lineMid = (first.top + first.bottom) / 2;
      const blockMid = (first.top + lines[lines.length - 1].bottom) / 2;
      const controls = ctls.map((c) => {
        const cr = c.getBoundingClientRect();
        const mid = cr.top + cr.height / 2;
        return { control: label(c), off: half(mid - lineMid), offBlock: half(mid - blockMid) };
      });
      return {
        row: label(row),
        lines: lines.length,
        off: controls.reduce((a, c) => (Math.abs(c.off) > Math.abs(a) ? c.off : a), 0),
        controls,
      };
    });

  // For each row, its text elements grouped by font size, leaving out the row's title, and the
  // spread between the largest and smallest size. For each inline icon (svg, img or an icon
  // class) with text next to it, its size, its label's font size and `over`: how many px the
  // icon is larger than that font size.
  const rowTypeSteps = (sel, title = "h1, h2, h3, h4, h5, h6, [role=heading]") =>
    all(sel).filter(shown).map((row) => {
      const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const texts = [...row.querySelectorAll("*")].filter((el) => shown(el) && !el.closest(title) && ownText(el));
      if (ownText(row) && !row.matches(title)) texts.unshift(row);
      const sizes = {};
      for (const el of texts) {
        const fs = half(parseFloat(getComputedStyle(el).fontSize));
        (sizes[fs] = sizes[fs] || []).push(label(el));
      }
      const keys = Object.keys(sizes).map(Number);
      // An icon-only control or a lone image (an avatar) has no label to compare with, so
      // only icons inside a control or chip with text, or next to text, count.
      const ctlSel = "button, a, [role=button], label, [class*=chip i], [class*=badge i], [class*=pill i], [class*=tag i]";
      const found = [...row.querySelectorAll("svg, img, [class*=icon i]")]
        .filter((el) => shown(el) && !el.closest(title) && !(el.textContent || "").trim())
        .filter((el) => !el.matches("button, a, [role=button]"))
        .filter((el) => el.tagName !== "IMG" || (el.parentElement.closest(ctlSel) && row.contains(el.parentElement.closest(ctlSel))));
      const icons = found
        .filter((el) => !found.some((o) => o !== el && o.contains(el)))
        .flatMap((icon) => {
          // The label is the text of the icon's nearest control or chip. With none, it is the
          // nearest text within two levels up, short of the row itself unless the row is the
          // icon's own parent.
          const owner = icon.parentElement.closest(ctlSel);
          let host = owner && row.contains(owner) ? owner : icon.parentElement;
          if (host !== owner) {
            for (let i = 0; i < 2 && host !== row && !(host.textContent || "").trim(); i++) host = host.parentElement;
            if (host === row && icon.parentElement !== row) return [];
          }
          if (!(host.textContent || "").trim()) return [];
          const textEl = texts.find((t) => host.contains(t) && !t.contains(icon)) || host;
          const r = icon.getBoundingClientRect();
          const size = half(Math.max(r.width, r.height));
          const font = half(parseFloat(getComputedStyle(textEl).fontSize));
          return [{ el: label(icon), label: label(textEl), size, font, over: half(size - font) }];
        });
      return {
        row: label(row),
        sizes: keys.sort((a, b) => a - b).map((k) => ({ size: k, els: sizes[k] })),
        spread: keys.length ? half(Math.max(...keys) - Math.min(...keys)) : 0,
        icons,
      };
    });

  // For a menu or listbox, the surface color behind it, and for each item its fill (a
  // semi-transparent fill is blended over the surface), the contrast of that fill against the
  // surface, its focus ring, and whether it has focus or the pointer. `lit` lists the items that
  // show a fill with a contrast ratio above 1.02 against the surface, or a ring.
  const menuHighlight = (menu, item = "[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], li") => {
    const m = all(menu).filter(shown)[0];
    if (!m) throw new Error(`${menu} matches no visible element`);
    const surface = backgroundOf(m);
    const items = [...m.querySelectorAll(item)].filter(shown);
    if (!items.length) throw new Error(`no element matches ${item} inside ${menu}`);
    const blend = (fill) => {
      const [r, g, b, a] = rgba(fill);
      if (a >= 1) return `rgb(${r}, ${g}, ${b})`;
      const [sr, sg, sb] = rgba(surface);
      const mix = (f, s) => Math.round(f * a + s * (1 - a));
      return `rgb(${mix(r, sr)}, ${mix(g, sg)}, ${mix(b, sb)})`;
    };
    const active = m.getAttribute("aria-activedescendant") || document.activeElement?.getAttribute("aria-activedescendant");
    const rows = items.map((el) => {
      const s = getComputedStyle(el);
      const raw = s.backgroundColor;
      const filled = raw && raw !== "transparent" && rgba(raw)[3] > 0;
      const fill = filled ? blend(raw) : null;
      const ring = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0
        ? `outline ${s.outlineWidth}`
        : s.boxShadow !== "none" ? "box-shadow" : null;
      return {
        el: label(el),
        fill,
        ratio: fill ? contrast(fill, surface) : null,
        ring,
        focused: el.contains(document.activeElement) || (!!active && el.id === active),
        hovered: el.matches(":hover"),
      };
    });
    return {
      surface,
      lit: rows.filter((r) => (r.fill && r.ratio > 1.02) || r.ring).map((r) => r.el),
      items: rows,
    };
  };

  // For each track (a switch, a slider), the box of its moving part and how far that part sits
  // from the track's center on the cross axis. `part` is a selector inside the track, or
  // "::after" or "::before" for a knob drawn as a pseudo-element (default "::after"). A
  // pseudo-element has no box of its own. For an absolutely positioned one on a positioned
  // track, its box is the track's box plus clientLeft and clientTop, plus the pseudo-element's
  // left, top, margins, the translate of its transform and its `translate` property. A static
  // pseudo-element (a flex child) has no left or top to read, so it throws; measure a child
  // element, or a screenshot. Transitions and animations are off while it measures, so a knob
  // in motion reads at its end position. `offCenter` is the cross-axis offset of the part's
  // center. `insets` are the gaps from the part to each side of the track. `spread` is the
  // largest difference between the two cross-axis insets and, when the part sits inside the
  // track on the cross axis (a switch), the inset at the nearer end. A part that overhangs
  // the track (a slider thumb) leaves the end inset out. `state` reads the track, an input
  // inside it, the input just before it, or the input of its label.
  const centered = (sel, part = "::after") => {
    const off = document.createElement("style");
    off.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; }";
    document.head.appendChild(off);
    try {
      return all(sel).filter(shown).map((track) => {
        const t = track.getBoundingClientRect();
        let p;
        if (part.startsWith("::")) {
          const s = getComputedStyle(track, part);
          if (s.content === "none" || s.display === "none") throw new Error(`${sel} has no ${part} box`);
          if (s.position === "static" || s.position === "relative") {
            throw new Error(`${sel} ${part} is not absolutely positioned; measure a child element, or a screenshot`);
          }
          const px = (v) => parseFloat(v) || 0;
          const w = px(s.width) + px(s.paddingLeft) + px(s.paddingRight) + px(s.borderLeftWidth) + px(s.borderRightWidth);
          const h = px(s.height) + px(s.paddingTop) + px(s.paddingBottom) + px(s.borderTopWidth) + px(s.borderBottomWidth);
          const m = s.transform && s.transform !== "none" ? new DOMMatrix(s.transform) : new DOMMatrix();
          // The `translate` property applies on top of `transform`; a percentage is of the
          // part's own size.
          const [tx = "0", ty = "0"] = s.translate && s.translate !== "none" ? s.translate.split(/\s+/) : [];
          const len = (v, size) => (v.endsWith("%") ? (parseFloat(v) / 100) * size : px(v));
          const left = t.left + track.clientLeft + px(s.left) + px(s.marginLeft) + m.e + len(tx, w);
          const top = t.top + track.clientTop + px(s.top) + px(s.marginTop) + m.f + len(ty, h);
          p = { left, top, right: left + w * m.a, bottom: top + h * m.d, width: w * m.a, height: h * m.d };
        } else {
          const el = track.querySelector(part);
          if (!el) throw new Error(`no element matches ${part} inside ${sel}`);
          p = el.getBoundingClientRect();
        }
        const horizontal = t.width >= t.height;
        const insets = { top: half(p.top - t.top), bottom: half(t.bottom - p.bottom), left: half(p.left - t.left), right: half(t.right - p.right) };
        const cross = horizontal ? [insets.top, insets.bottom] : [insets.left, insets.right];
        const end = horizontal ? Math.min(insets.left, insets.right) : Math.min(insets.top, insets.bottom);
        const inside = Math.min(...cross) >= 0;
        const input = track.matches("input")
          ? track
          : track.querySelector("input") ||
            (track.previousElementSibling?.matches("input") && track.previousElementSibling) ||
            track.closest("label")?.querySelector("input") ||
            null;
        const on = track.matches(":checked, [aria-checked=true], [aria-pressed=true]") || !!input?.checked;
        const offCenter = horizontal
          ? half(p.top + p.height / 2 - (t.top + t.height / 2))
          : half(p.left + p.width / 2 - (t.left + t.width / 2));
        return {
          el: label(track),
          state: on ? "on" : "off",
          track: { width: half(t.width), height: half(t.height) },
          part: { width: half(p.width), height: half(p.height) },
          offCenter,
          insets,
          spread: inside ? half(Math.max(...cross, end) - Math.min(...cross, end)) : half(Math.abs(cross[0] - cross[1])),
        };
      });
    } finally {
      off.remove();
    }
  };

  // For each segmented control in a horizontal row, what draws each segment's own edge and each
  // boundary between two neighbors. `seg` selects the segments (default: the control's
  // children); pass the element that paints, such as the span inside a label. A child with no
  // text and no icon that is 4px wide or less counts as a separator, not a segment. Colors are
  // compared with the control's own background: a fill counts at a contrast ratio of 1.08 or
  // more, and a border, a pseudo-element divider or a separator at 1.25 or more. The control's
  // background is first blended over the layers behind it until it is opaque, and a
  // semi-transparent color is blended over that. A child with no text and no icon that is wider
  // than 4px is an indicator (a sliding thumb): it is not a segment, and it gives the segment it
  // covers an own edge. A segment is `own` when its
  // fill, its border on all four sides or its shadow counts. A boundary is `drawn` when a border
  // on the side the two segments share, a `::before` or `::after` of either segment, a separator
  // between them, or the `own` edge of either segment counts. `countable` is true when every
  // boundary is drawn. `labelGap` is the px between the two labels' text. `sizing` is "equal"
  // when the widths differ by 1px or less, "label" when the space around each label differs by
  // 2px or less, and "mixed" otherwise.
  const segments = (sel, seg = ":scope > *") => {
    const FILL = 1.08;
    const LINE = 1.25;
    const px = (v) => parseFloat(v) || 0;
    const over = (c, bg) => {
      const [r, g, b, a] = rgba(c);
      if (a >= 1) return `rgb(${r}, ${g}, ${b})`;
      const [br, bgr, bb] = rgba(bg);
      const mix = (f, s) => Math.round(f * a + s * (1 - a));
      return `rgb(${mix(r, br)}, ${mix(g, bgr)}, ${mix(b, bb)})`;
    };
    const ratio = (c, bg) => (c && rgba(c)[3] > 0 ? contrast(over(c, bg), bg) : null);
    const side = (s, k, bg) =>
      px(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none" ? ratio(s[`border${k}Color`], bg) : null;
    const pseudo = (el, which, bg) => {
      const s = getComputedStyle(el, which);
      if (s.content === "none" || s.display === "none" || s.visibility === "hidden" || px(s.opacity) === 0) return null;
      const found = [ratio(s.backgroundColor, bg), side(s, "Left", bg), side(s, "Right", bg)].filter((v) => v !== null);
      return found.length ? Math.max(...found) : null;
    };
    const textBox = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const rects = [...r.getClientRects()].filter((q) => q.width > 0);
      if (!rects.length) return null;
      return { left: Math.min(...rects.map((q) => q.left)), right: Math.max(...rects.map((q) => q.right)) };
    };
    const on = "[aria-checked=true], [aria-selected=true], [aria-pressed=true], [aria-current]:not([aria-current=false]), :checked";
    const picked = (el) => el.matches(on) || !!el.querySelector(on);
    return all(sel).filter(shown).map((box) => {
      const opaque = (el) => {
        const layers = [];
        for (let n = el; n; n = n.parentElement) {
          const v = rgba(getComputedStyle(n).backgroundColor);
          if (v[3] > 0) layers.push(v);
          if (v[3] >= 1) break;
        }
        let base = layers.length && layers[layers.length - 1][3] >= 1 ? layers.pop() : [255, 255, 255, 1];
        for (const [r, g, b, a] of layers.reverse()) base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a), 1];
        return `rgb(${Math.round(base[0])}, ${Math.round(base[1])}, ${Math.round(base[2])})`;
      };
      const surface = opaque(box);
      const outside = opaque(box.parentElement || box);
      const bs = getComputedStyle(box);
      const kids = [...box.querySelectorAll(seg)].filter(shown);
      const blank = (el) => !(el.textContent || "").trim() && !el.matches("svg, img") && !el.querySelector("svg, img, input");
      const isSep = (el) => blank(el) && el.getBoundingClientRect().width <= 4;
      const isInd = (el) => blank(el) && el.getBoundingClientRect().width > 4;
      const seps = kids.filter(isSep);
      const inds = kids.filter(isInd);
      const segs = kids.filter((el) => !isSep(el) && !isInd(el) && !inds.some((i) => i.contains(el)));
      if (segs.length < 2) throw new Error(`${seg} matches fewer than 2 segments inside ${label(box)}`);
      const rows = segs.map((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const t = textBox(el);
        const fill = ratio(s.backgroundColor, surface);
        const sides = ["Top", "Right", "Bottom", "Left"].map((k) => side(s, k, surface));
        const border = sides.every((v) => v !== null) ? Math.min(...sides) : null;
        const shadow = s.boxShadow !== "none";
        // A sliding indicator that covers most of this segment draws its edge.
        const covered = inds.some((ind) => {
          const q = ind.getBoundingClientRect();
          const w = Math.min(q.right, r.right) - Math.max(q.left, r.left);
          if (w < r.width * 0.6) return false;
          const is = getComputedStyle(ind);
          const f = ratio(is.backgroundColor, surface);
          return (f !== null && f >= FILL) || is.boxShadow !== "none";
        });
        return {
          el,
          r,
          t,
          s,
          out: {
            el: label(el),
            selected: picked(el),
            fill,
            border,
            shadow,
            own: (fill !== null && fill >= FILL) || (border !== null && border >= LINE) || shadow || covered,
            width: half(r.width),
            pad: t ? half(r.width - (t.right - t.left)) : null,
          },
        };
      });
      const boundaries = rows.slice(1).map((b, i) => {
        const a = rows[i];
        const by = [];
        const add = (what, v) => {
          if (v !== null && v >= LINE) by.push(`${what} ${v}`);
        };
        add("right border of first", side(a.s, "Right", surface));
        add("left border of second", side(b.s, "Left", surface));
        ["::before", "::after"].forEach((w) => {
          add(`${w} of first`, pseudo(a.el, w, surface));
          add(`${w} of second`, pseudo(b.el, w, surface));
        });
        seps.forEach((el) => {
          const r = el.getBoundingClientRect();
          const mid = r.left + r.width / 2;
          if (mid >= a.r.right - 2 && mid <= b.r.left + 2) add("separator", ratio(getComputedStyle(el).backgroundColor, surface));
        });
        if (a.out.own) by.push("own edge of first");
        if (b.out.own) by.push("own edge of second");
        return {
          between: [a.out.el, b.out.el],
          by,
          drawn: by.length > 0,
          labelGap: a.t && b.t ? half(b.t.left - a.t.right) : null,
        };
      });
      const widths = rows.map((r) => r.out.width);
      const pads = rows.map((r) => r.out.pad).filter((v) => v !== null);
      const spread = (xs) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0);
      const boxSides = ["Top", "Right", "Bottom", "Left"].map((k) => side(bs, k, outside));
      const boxFill = ratio(bs.backgroundColor, outside);
      return {
        control: label(box),
        surface,
        edge: (boxSides.every((v) => v !== null) && Math.min(...boxSides) >= LINE) || (boxFill !== null && boxFill >= FILL) || bs.boxShadow !== "none",
        countable: boundaries.every((b) => b.drawn),
        sizing: spread(widths) <= 1 ? "equal" : pads.length === rows.length && spread(pads) <= 2 ? "label" : "mixed",
        segments: rows.map((r) => r.out),
        boundaries,
      };
    });
  };

  // For each container (a menu, popover or panel), the left x where each section's heading text
  // starts, the left and right x of its first control, and whether that control sits on the
  // heading's row. `x` holds the most common heading start (`head`), the most common left x of
  // the controls stacked under their heading (`stacked`), and the most common right x of the
  // controls on their heading's row (`inline`). `off` lists the sections whose heading or
  // control is more than 1px from the common value of its own kind, or whose control sits on
  // the heading's row while most sections stack it below, or the reverse.
  const sectionStarts = (
    sel,
    section = ":scope > *",
    head = "h1, h2, h3, h4, h5, h6, [role=heading], legend",
    ctl = "input, select, textarea, button, a[href], [role=button], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=menuitemradio], [role=option], [role=combobox]",
  ) =>
    all(sel).filter(shown).map((box) => {
      const textLeft = (el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        const rects = [...r.getClientRects()].filter((q) => q.width > 0);
        return rects.length ? Math.min(...rects.map((q) => q.left)) : el.getBoundingClientRect().left;
      };
      const rows = [...box.querySelectorAll(section)].filter(shown).flatMap((sec) => {
        const h = [...sec.querySelectorAll(head)].find(shown) || (sec.matches(head) ? sec : null);
        if (!h) return [];
        const found = [...sec.querySelectorAll(ctl)].filter((el) => shown(el) && !h.contains(el));
        const c = found.find((el) => !found.some((o) => o !== el && o.contains(el)));
        const hr = h.getBoundingClientRect();
        const cr = c && c.getBoundingClientRect();
        return [{
          section: label(sec),
          head: label(h),
          headX: half(textLeft(h)),
          ctl: c ? label(c) : null,
          ctlX: cr ? half(cr.left) : null,
          ctlRight: cr ? half(cr.right) : null,
          inline: cr ? cr.top < hr.bottom - 1 : null,
        }];
      });
      const mode = (xs) => {
        const count = {};
        for (const v of xs) count[v] = (count[v] || 0) + 1;
        return xs.length ? Number(Object.keys(count).sort((a, b) => count[b] - count[a])[0]) : null;
      };
      const x = {
        head: mode(rows.map((r) => r.headX)),
        stacked: mode(rows.filter((r) => r.inline === false).map((r) => r.ctlX)),
        inline: mode(rows.filter((r) => r.inline === true).map((r) => r.ctlRight)),
      };
      const withCtl = rows.filter((r) => r.inline !== null);
      const inlineMost = withCtl.filter((r) => r.inline).length * 2 > withCtl.length;
      const far = (v, m) => v !== null && m !== null && Math.abs(v - m) > 1;
      const off = rows.filter((r) =>
        far(r.headX, x.head) ||
        (r.inline === false && far(r.ctlX, x.stacked)) ||
        (r.inline === true && far(r.ctlRight, x.inline)) ||
        (r.inline !== null && r.inline !== inlineMost));
      return { container: label(box), x, sections: rows, off: off.map((r) => r.section) };
    });

  // For each notification row, digest line or message (`sel`), its text and the link it opens:
  // the row itself when it is a link, or the first link inside it. `target` is "none" (no
  // link, an empty href or "#"), "root" (the app's home path "/"), "self" (the page the list is
  // on) or "page". `path` is the link's path, query and hash, or its full URL on another origin.
  // `named` says whether the row's text holds an id from the path (PC-1074 for
  // /requests/PC-1074) or a word of one of its other segments, with a plural "s" dropped
  // ("health" for /health, "notification" for /settings/notifications).
  const notificationTargets = (sel) =>
    all(sel).filter(shown).map((row) => {
      const a = row.matches("a[href]") ? row : row.querySelector("a[href]");
      const text = (row.innerText || row.textContent || "").trim().replace(/\s+/g, " ");
      const raw = a ? a.getAttribute("href").trim() : "";
      if (!a || raw === "" || raw === "#") return { el: label(row), text: text.slice(0, 100), target: "none", path: raw || null, named: false };
      const url = new URL(a.href, location.href);
      const path = url.origin === location.origin ? url.pathname + url.search + url.hash : url.href;
      const target = url.origin !== location.origin ? "page"
        : url.pathname.replace(/\/+$/, "") === "" && !url.search && !url.hash ? "root"
        : url.pathname === location.pathname && url.search === location.search && !url.hash ? "self"
        : "page";
      const isId = (seg) => /\d/.test(seg) && !/^[a-z]+$/i.test(seg) || /^[0-9a-f-]{16,}$/i.test(seg);
      const segs = url.pathname.split("/").filter(Boolean).map((seg) => decodeURIComponent(seg).toLowerCase());
      const ids = segs.filter(isId);
      const words = segs.filter((seg) => !isId(seg)).flatMap((seg) => seg.split(/[-_.]+/))
        .filter((w) => w.length > 2).map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
      const lower = text.toLowerCase();
      const named = ids.some((id) => lower.includes(id)) || words.some((w) => lower.includes(w));
      return { el: label(row), text: text.slice(0, 100), target, path, named };
    });

  // For each sticky or fixed bar (`sel`), measured in its current state: scroll until it sticks,
  // then run it. `stuck` is true when the bar sits at its sticky offset in a scrolled container.
  // `fill` is its background color; `opaque` says it has no transparency; `matchesBackground`
  // says it equals the opaque background of the scroll container behind it. `sideGaps` are the
  // px from the bar's left and right edges to the inside of the scroll container's border (its
  // padding box), which the side gutter fills. `showsThrough` lists the elements other than the
  // bar and the container that the pointer hits in those gaps, at the bar's vertical middle: the
  // content that shows beside the bar. `textInset` is the px from the bar's left edge to its
  // first text, and `contentInset` the same for the content below (`content`, by default the
  // bar's next shown sibling), measured from the bar's left edge too, so the two compare
  // directly. `padding` holds the px from the bar's text to its top and bottom edges. `edge`
  // names the bottom border or shadow it draws now, or null; run it at rest and stuck and compare.
  const stuckBars = (sel, content) =>
    all(sel).filter(shown).map((bar) => {
      const s = getComputedStyle(bar);
      const px = (v) => parseFloat(v) || 0;
      let sc = bar.parentElement;
      while (sc && sc !== document.documentElement && !/(auto|scroll|overlay)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
      if (!sc || sc === document.body) sc = document.documentElement;
      const page = sc === document.documentElement;
      const cs = getComputedStyle(sc);
      const cr = page ? { left: 0, right: document.documentElement.clientWidth, top: 0 } : sc.getBoundingClientRect();
      const inner = {
        left: cr.left + (page ? 0 : px(cs.borderLeftWidth)),
        right: page ? cr.right : cr.left + px(cs.borderLeftWidth) + sc.clientWidth,
        top: cr.top + (page ? 0 : px(cs.borderTopWidth)),
      };
      const b = bar.getBoundingClientRect();
      const scrolled = (page ? window.scrollY : sc.scrollTop) > 0;
      const offset = s.position === "fixed" ? null : px(s.top);
      const stuck = s.position === "fixed" || (["sticky", "-webkit-sticky"].includes(s.position) && scrolled && Math.abs(b.top - (inner.top + offset)) <= 1);
      const composite = (el) => {
        const layers = [];
        for (let n = el; n; n = n.parentElement) {
          const v = rgba(getComputedStyle(n).backgroundColor);
          if (v[3] > 0) layers.push(v);
          if (v[3] >= 1) break;
        }
        let base = layers.length && layers[layers.length - 1][3] >= 1 ? layers.pop() : [255, 255, 255, 1];
        for (const [r, g, bl, a] of layers.reverse()) base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), bl * a + base[2] * (1 - a), 1];
        return base.slice(0, 3).map(Math.round).join(",");
      };
      const fillV = rgba(s.backgroundColor);
      const behind = composite(sc === document.documentElement ? document.body : sc);
      const textRects = (el) => {
        const rects = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim() || !shown(n.parentElement)) continue;
          const q = document.createRange();
          q.selectNodeContents(n);
          rects.push(...[...q.getClientRects()].filter((x) => x.width > 0 && x.height > 0));
        }
        return rects;
      };
      const tr = textRects(bar);
      let next = content ? document.querySelector(content) : bar.nextElementSibling;
      while (!content && next && !shown(next)) next = next.nextElementSibling;
      const nr = next ? textRects(next) : [];
      const probe = [];
      const y = b.top + b.height / 2;
      for (const [x1, x2] of [[inner.left, b.left], [b.right, inner.right]]) {
        if (x2 - x1 < 1) continue;
        for (const x of [x1 + 0.5, (x1 + x2) / 2, x2 - 0.5]) {
          const hit = document.elementFromPoint(x, y);
          if (hit && hit !== sc && !bar.contains(hit) && hit !== document.body && hit !== document.documentElement && !hit.contains(bar)) probe.push(label(hit));
        }
      }
      const edge = px(s.borderBottomWidth) > 0 && s.borderBottomStyle !== "none" ? `border ${s.borderBottomWidth} ${s.borderBottomColor}`
        : s.boxShadow !== "none" ? `shadow ${s.boxShadow}` : null;
      return {
        el: label(bar),
        position: s.position,
        stuck,
        fill: s.backgroundColor,
        opaque: fillV[3] >= 1,
        matchesBackground: fillV[3] >= 1 && fillV.slice(0, 3).join(",") === behind,
        sideGaps: { left: half(b.left - inner.left), right: half(inner.right - b.right) },
        showsThrough: [...new Set(probe)],
        textInset: tr.length ? half(Math.min(...tr.map((q) => q.left)) - b.left) : null,
        contentInset: nr.length ? half(Math.min(...nr.map((q) => q.left)) - b.left) : null,
        content: next ? label(next) : null,
        padding: tr.length ? { top: half(Math.min(...tr.map((q) => q.top)) - b.top), bottom: half(b.bottom - Math.max(...tr.map((q) => q.bottom))) } : null,
        edge,
      };
    });

  // For each open menu, popover list or listbox (`sel`), how much wider it is than its widest
  // item needs. An item's need is the width of its content (its text and its icons, kbd hints and
  // badges, measured from their boxes, not from the item's own width) plus its horizontal padding
  // and border. `need` is the widest item's need plus the menu's horizontal padding and border.
  // `floor` is the larger of the trigger's width (when `trigger` is given) and an 8rem (128px)
  // content box plus the menu's padding and border. `slack` is the
  // menu's width minus the larger of `need` and `floor`. `minWidth` and `width` are the computed
  // CSS values, so a slack can be traced to a `min-width`.
  const menuFit = (sel, item = "[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], li, a[href], button", trigger) =>
    all(sel).filter(shown).map((menu) => {
      const px = (v) => parseFloat(v) || 0;
      const ms = getComputedStyle(menu);
      const found = [...menu.querySelectorAll(item)].filter(shown);
      const items = found.filter((el) => !found.some((o) => o !== el && o.contains(el)));
      if (!items.length) throw new Error(`no element matches ${item} inside ${label(menu)}`);
      const needOf = (el) => {
        const s = getComputedStyle(el);
        const boxes = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim() || !shown(n.parentElement)) continue;
          const q = document.createRange();
          q.selectNodeContents(n);
          boxes.push(...[...q.getClientRects()].filter((x) => x.width > 0));
        }
        for (const c of el.querySelectorAll("svg, img, kbd, [class*=badge], [class*=icon]")) if (shown(c)) boxes.push(c.getBoundingClientRect());
        if (!boxes.length) return 0;
        // Flex gaps and margins between the pieces count as content, so measure the span.
        const span = Math.max(...boxes.map((x) => x.right)) - Math.min(...boxes.map((x) => x.left));
        // A flex row with space-between spreads its pieces to the item's width, so read the
        // pieces' own widths plus the row gap instead.
        const spread = s.display.includes("flex") && /space-between|space-around|space-evenly/.test(s.justifyContent);
        const pieces = spread ? [...el.children].filter(shown).reduce((n, c) => n + c.getBoundingClientRect().width, 0) + px(s.columnGap) * Math.max(0, [...el.children].filter(shown).length - 1) : span;
        return Math.min(span, pieces) + px(s.paddingLeft) + px(s.paddingRight) + px(s.borderLeftWidth) + px(s.borderRightWidth);
      };
      const widest = items.map((el) => ({ el, need: needOf(el) })).sort((a, b) => b.need - a.need)[0];
      const need = widest.need + px(ms.paddingLeft) + px(ms.paddingRight) + px(ms.borderLeftWidth) + px(ms.borderRightWidth);

      const t = trigger ? document.querySelector(trigger) : null;
      const frame = px(ms.paddingLeft) + px(ms.paddingRight) + px(ms.borderLeftWidth) + px(ms.borderRightWidth);
      const floor = Math.max(t ? t.getBoundingClientRect().width : 0, 128 + frame);
      const w = menu.getBoundingClientRect().width;
      return {
        menu: label(menu),
        width: half(w),
        need: half(need),
        widest: label(widest.el),
        floor: half(floor),
        slack: half(w - Math.max(need, floor)),
        minWidth: ms.minWidth,
        cssWidth: ms.width,
      };
    });

  // Scroll containers: elements with overflow-y auto or scroll whose content is taller than the
  // box, plus the page's own scroller. A redraw replaces nodes, so each one is keyed by a path of
  // ids and child positions from the body, and scrollKept() finds it again by that key.
  const scrollKey = (el) => {
    if (el === document.scrollingElement) return "(page)";
    const parts = [];
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (n.id) { parts.unshift(`#${n.id}`); break; }
      parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${[...n.parentElement.children].indexOf(n) + 1})`);
    }
    return parts.join(" > ");
  };
  const scrollerOf = (el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      if (n === document.body || n === document.documentElement) break;
      const oy = getComputedStyle(n).overflowY;
      if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 1) return n;
    }
    return document.scrollingElement;
  };

  // Save the scroll position of `sel` and each scroll container inside it (default: the whole page)
  // under `name`. `set` scrolls each one first: a number of pixels, or "middle" for half of its
  // scroll range. Save, click a row or change a field with the browser tool, save again under a
  // second name, then compare the two with scrollKept().
  const scrollPlaces = (name = "last", sel = "body", set) => {
    const root = all(sel)[0];
    const els = [root, ...root.querySelectorAll("*")].filter((el) => {
      const oy = getComputedStyle(el).overflowY;
      return (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1 && shown(el);
    });
    const page = document.scrollingElement;
    if (page.scrollHeight > page.clientHeight + 1 && (root === document.body || root === document.documentElement)) els.push(page);
    if (!els.length) throw new Error(`no scroll container inside ${sel}: nothing has overflow-y auto or scroll with content taller than its box`);
    for (const el of els) {
      if (set === undefined) continue;
      el.scrollTop = set === "middle" ? (el.scrollHeight - el.clientHeight) / 2 : set;
    }
    state.snaps[`scroll:${name}`] = els.map((el) => ({ el, key: scrollKey(el), top: el.scrollTop, range: el.scrollHeight - el.clientHeight }));
    return state.snaps[`scroll:${name}`].map((x) => ({ el: label(x.el), key: x.key, scrollTop: half(x.top), range: half(x.range) }));
  };

  // The scroll containers whose position changed between two scrollPlaces() calls. It finds a
  // container by node, or by its key when a redraw replaced it (`replaced` is then true).
  // `reset` is true when a container that was scrolled is back at 0. `target` is a selector for
  // the row or field the user acted on; `targetInView` says whether it shows inside its scroll
  // container after the action.
  const scrollKept = (before, after, target) => {
    const [a, b] = [state.snaps[`scroll:${before}`], state.snaps[`scroll:${after}`]];
    if (!a || !b) throw new Error(`take scrollPlaces("${before}") and scrollPlaces("${after}") first`);
    const rows = a.map((x) => {
      const y = b.find((o) => o.el === x.el) || b.find((o) => o.key === x.key);
      if (!y) return { el: label(x.el), key: x.key, before: half(x.top), after: null, gone: true };
      return { el: label(y.el), key: x.key, before: half(x.top), after: half(y.top), delta: half(y.top - x.top), reset: x.top > 0 && y.top === 0, replaced: y.el !== x.el };
    }).filter((r) => r.gone || Math.abs(r.delta) > 0.5);
    if (target === undefined) return { changed: rows };
    const t = document.querySelector(target);
    if (!t) return { changed: rows, target, targetInView: false, targetFound: false };
    const sc = scrollerOf(t);
    const r = t.getBoundingClientRect();
    const v = sc === document.scrollingElement ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect();
    return { changed: rows, target: label(t), scroller: label(sc), targetInView: r.bottom > v.top && r.top < v.bottom };
  };

  // For each side pane (`sel`, a detail or side column beside the main content): whether its
  // header stays flush with the pane's top and whether the pane fits the viewport. The header is
  // the pane's first shown child. `headerGap` is the px from the pane's top border to the header,
  // at rest and after the helper scrolls the pane's body to half its range (it restores the
  // scroll after). `scrollers` lists the pane and its descendants that scroll; a body that is the
  // only scroller gives one entry. `height` and `room` are the pane's height and the viewport
  // height below the pane's top at page scroll 0. Then the helper scrolls the page to its end
  // and reads `headerInViewAtEnd`. With `main`, `pageExtra` is the page height past the larger of
  // the viewport and the bottom of the main content. It restores the page scroll after.
  const sidePane = (sel, main) =>
    all(sel).filter(shown).map((pane) => {
      const px = (v) => parseFloat(v) || 0;
      const head = [...pane.children].find(shown);
      if (!head) throw new Error(`${label(pane)} has no shown child to read as its header`);
      const scrolls = (el) => {
        const oy = getComputedStyle(el).overflowY;
        return (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1;
      };
      const scrollers = [pane, ...pane.querySelectorAll("*")].filter((el) => shown(el) && scrolls(el));
      const gap = () => half(head.getBoundingClientRect().top - pane.getBoundingClientRect().top - px(getComputedStyle(pane).borderTopWidth));
      const rest = gap();
      let scrolled = null;
      const body = scrollers[0];
      if (body) {
        const was = body.scrollTop;
        body.scrollTop = (body.scrollHeight - body.clientHeight) / 2;
        scrolled = gap();
        body.scrollTop = was;
      }
      const page = document.scrollingElement;
      const y = page.scrollTop;
      page.scrollTop = 0;
      const top0 = pane.getBoundingClientRect().top;
      page.scrollTop = page.scrollHeight;
      const h = head.getBoundingClientRect();
      const headerInViewAtEnd = h.top >= 0 && h.bottom <= innerHeight;
      let pageExtra = null;
      if (main) {
        const m = all(main)[0].getBoundingClientRect();
        pageExtra = half(page.scrollHeight - Math.max(innerHeight, m.bottom + page.scrollTop));
      }
      page.scrollTop = y;
      return {
        pane: label(pane),
        header: label(head),
        headerPosition: getComputedStyle(head).position,
        headerGap: { rest, scrolled },
        scrollers: scrollers.map(label),
        height: half(pane.getBoundingClientRect().height),
        room: half(innerHeight - Math.max(0, top0)),
        headerInViewAtEnd,
        pageExtra,
      };
    });

  // For each container (`sel`, such as a folded side strip, a rail or a narrow card), the items
  // inside it that crowd each other or its edges. An item is a shown descendant that matches
  // `item` (by default chips, badges, tags, pills, buttons and headings, by class word), or one
  // that holds its own text. `overlaps` lists pairs of items whose drawn extents intersect, with
  // the px of overlap on each axis; an item's extent is its box when it draws one (a fill, a full
  // border or a shadow), else the box around its text. `edges` lists items that draw a box less
  // than `min` px (default 4) from the container's inner edges, with the inset on each side.
  const crowding = (sel, item = "button, h1, h2, h3, h4, h5, h6, [class*=title], [class*=badge], [class*=chip], [class*=tag], [class*=pill], [class*=count], [class*=label]", min = 4) =>
    all(sel).filter(shown).map((box) => {
      const px = (v) => parseFloat(v) || 0;
      const bs = getComputedStyle(box);
      const br = box.getBoundingClientRect();
      const inner = {
        top: br.top + px(bs.borderTopWidth),
        right: br.right - px(bs.borderRightWidth),
        bottom: br.bottom - px(bs.borderBottomWidth),
        left: br.left + px(bs.borderLeftWidth),
      };
      const draws = (el) => {
        const s = getComputedStyle(el);
        const full = ["Top", "Right", "Bottom", "Left"].every((k) => px(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== "none");
        const fill = rgba(s.backgroundColor)[3] > 0 && s.backgroundColor !== backgroundOf(el.parentElement || el);
        return full || fill || s.boxShadow !== "none";
      };
      const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const textBox = (el) => {
        const rs = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim() || !shown(n.parentElement)) continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          rs.push(...[...r.getClientRects()].filter((q) => q.width > 0 && q.height > 0));
        }
        if (!rs.length) return null;
        return { top: Math.min(...rs.map((q) => q.top)), bottom: Math.max(...rs.map((q) => q.bottom)), left: Math.min(...rs.map((q) => q.left)), right: Math.max(...rs.map((q) => q.right)) };
      };
      const found = [...box.querySelectorAll("*")].filter((el) => shown(el) && (matchesW(el, item) || ownText(el)));
      // Keep the outermost match of a nested pair, so a chip and the span inside it count once.
      const items = found.filter((el) => !found.some((o) => o !== el && o.contains(el)))
        .map((el) => ({ el, box: draws(el), r: draws(el) ? el.getBoundingClientRect() : textBox(el) }))
        .filter((x) => x.r);
      const overlaps = [];
      for (let i = 0; i < items.length; i++)
        for (let j = i + 1; j < items.length; j++) {
          const [a, b] = [items[i].r, items[j].r];
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 0.5 && oy > 0.5) overlaps.push({ a: label(items[i].el), b: label(items[j].el), x: half(ox), y: half(oy) });
        }
      const edges = items.filter((x) => x.box).map((x) => ({
        el: label(x.el),
        inset: { top: half(x.r.top - inner.top), right: half(inner.right - x.r.right), bottom: half(inner.bottom - x.r.bottom), left: half(x.r.left - inner.left) },
      })).filter((x) => Object.values(x.inset).some((v) => v < min));
      return { container: label(box), width: half(br.width), height: half(br.height), items: items.length, overlaps, edges };
    });

  Object.assign(window, {
    label, rightEdges, insets, gaps, overflowing, smallTargets, heights, overlaps,
    snapshot, moved, nestedBoxes, edgeDividers, strayCorners, contrast, backgroundOf, textContrast, layoutShift, clippedText, feedback,
    wideBlocks, rowSpread, lineChars, orphanSeparators, endEdges, contentSlack, describedOptions, ellipsisTriggers, overhang, unlinkedMentions, lookalikes, groupGaps, underHeaders, avoidableWraps,
    startEdges, unlinkedResources, externalLinks, overflowOnOpen, progressStack, loneIconRows, inlineGaps, openOverlays, shortcutTakeovers, popupFit, rowControls,
    rowTypeSteps, menuHighlight, centered, sectionStarts, stepRail, segments, firstLine, textInsets, bannerRow, surfaceLook, markOnlyRows, touchTargets,
    linkMarks, rawMarkdown, openedGap, notificationTargets, stuckBars, menuFit, scrollPlaces, scrollKept, sidePane, crowding,
  });
  return "ux helpers ready: rightEdges insets gaps overflowing smallTargets heights overlaps snapshot moved nestedBoxes edgeDividers strayCorners contrast backgroundOf textContrast layoutShift clippedText feedback wideBlocks rowSpread lineChars orphanSeparators endEdges contentSlack describedOptions ellipsisTriggers overhang unlinkedMentions lookalikes groupGaps underHeaders avoidableWraps startEdges unlinkedResources externalLinks overflowOnOpen progressStack loneIconRows inlineGaps openOverlays shortcutTakeovers popupFit rowControls rowTypeSteps menuHighlight centered sectionStarts stepRail segments firstLine textInsets bannerRow surfaceLook markOnlyRows touchTargets linkMarks rawMarkdown openedGap notificationTargets stuckBars menuFit scrollPlaces scrollKept sidePane crowding";
})();
