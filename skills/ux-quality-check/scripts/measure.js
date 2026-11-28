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

  Object.assign(window, {
    label, rightEdges, insets, gaps, overflowing, smallTargets, heights, overlaps,
    snapshot, moved, nestedBoxes, edgeDividers, strayCorners, contrast, backgroundOf, textContrast, layoutShift, clippedText, feedback,
    wideBlocks, rowSpread, lineChars, orphanSeparators, endEdges, contentSlack, describedOptions, ellipsisTriggers, overhang, unlinkedMentions, lookalikes, groupGaps, underHeaders, avoidableWraps,
    startEdges, unlinkedResources, externalLinks, overflowOnOpen, progressStack, loneIconRows, inlineGaps, openOverlays, shortcutTakeovers, popupFit, rowControls,
    rowTypeSteps, menuHighlight, centered, sectionStarts,
  });
  return "ux helpers ready: rightEdges insets gaps overflowing smallTargets heights overlaps snapshot moved nestedBoxes edgeDividers strayCorners contrast backgroundOf textContrast layoutShift clippedText feedback wideBlocks rowSpread lineChars orphanSeparators endEdges contentSlack describedOptions ellipsisTriggers overhang unlinkedMentions lookalikes groupGaps underHeaders avoidableWraps startEdges unlinkedResources externalLinks overflowOnOpen progressStack loneIconRows inlineGaps openOverlays shortcutTakeovers popupFit rowControls rowTypeSteps menuHighlight centered sectionStarts";
})();
