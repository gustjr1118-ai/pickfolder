/* 픽폴더 ♥ — 정적 링크 허브
   data/site.json (브랜드·안내문·필터) 과 data/wallpapers.json (카드 목록) 만으로 화면이 만들어집니다. */
(function () {
  "use strict";

  var state = { q: "", filter: "all", sort: "new" };
  var SITE = null;
  var CARDS = [];
  var currentCard = null;
  var toastTimer = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-show"); }, 2400);
  }

  /* ── site.json 을 문서에 반영 ─────────────────────────── */
  function applySite(site) {
    SITE = site;
    var brand = site.brand || {};
    document.title = (site.page && site.page.title) || (brand.name + " · " + brand.handle);

    function meta(sel, attr, val) {
      if (!val) return;
      var el = $(sel);
      if (el) el.setAttribute(attr, val);
    }
    if (site.page) {
      meta('meta[name="description"]', "content", site.page.description);
      meta('meta[property="og:title"]', "content", site.page.title);
      meta('meta[property="og:description"]', "content", site.page.description);
      meta('meta[property="og:image"]', "content", site.page.ogImage ? new URL(site.page.ogImage, location.href).href : "");
      meta('meta[name="twitter:image"]', "content", site.page.ogImage ? new URL(site.page.ogImage, location.href).href : "");
    }
    var sn = $("#siteName"), sh = $("#siteHandle");
    if (sn && brand.name) {
      // 이름 끝의 하트(♥)는 핑크 포인트로
      sn.innerHTML = esc(brand.name).replace(/♥/g, '<span class="heart">♥</span>');
    }
    if (sh && brand.handle) sh.textContent = brand.handle;

    var si = $("#searchInput");
    if (si && site.search) {
      si.placeholder = site.search.placeholder || si.placeholder;
      si.setAttribute("aria-label", site.search.placeholder || "검색");
    }

    var nt = $("#noticeTitle"), nl = $("#noticeLines");
    if (nt && site.notice && site.notice.title) nt.textContent = site.notice.title;
    if (nl && site.notice && site.notice.lines) {
      nl.innerHTML = site.notice.lines.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("");
    }

    var ft = $("#footerText");
    if (ft && site.footer) ft.textContent = site.footer;

    // 필터 칩
    var chips = $("#chips");
    if (chips && site.filters) {
      chips.innerHTML = site.filters.map(function (f) {
        return '<button type="button" class="chip' + (f.id === "all" ? " is-active" : "") +
          '" role="tab" aria-selected="' + (f.id === "all") + '" data-filter="' + esc(f.id) + '">' +
          esc(f.label) + "</button>";
      }).join("");
    }

    // 정렬
    var sel = $("#sortSelect");
    if (sel && site.sorts) {
      sel.innerHTML = site.sorts.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.label) + "</option>";
      }).join("");
    }

    // 저장 방법
    var hl = $("#howtoList");
    if (hl && site.labels && site.labels.howTo) {
      hl.innerHTML = site.labels.howTo.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    }
  }

  /* ── 카드 렌더 ─────────────────────────────────────── */
  function cardMatches(card, q) {
    if (!q) return true;
    var hay = [card.title, card.subtitle, card.category, card.vol]
      .concat(card.tags || []).concat(card.keywords || [])
      .concat((card.items || []).map(function (i) { return i.name + " " + i.desc; }))
      .join(" ").toLowerCase().replace(/\s+/g, "");
    var needle = q.toLowerCase().replace(/\s+/g, "");
    return hay.indexOf(needle) !== -1;
  }

  function visibleCards() {
    var q = state.q.trim();
    var list = CARDS.filter(function (card) {
      if (state.filter !== "all") {
        var tags = card.tags || [card.category];
        if (tags.indexOf(state.filter) === -1) return false;
      }
      return cardMatches(card, q);
    });
    list.sort(function (a, b) {
      // 공개된 콘텐츠가 항상 먼저, 곧 공개(예고) 카드는 뒤에
      var sa = a.status === "soon" ? 1 : 0, sb = b.status === "soon" ? 1 : 0;
      if (sa !== sb) return sa - sb;
      var da = a.date || "", db = b.date || "";
      if (da === db) return (a.order || 0) - (b.order || 0);
      return state.sort === "old" ? (da < db ? -1 : 1) : (da > db ? -1 : 1);
    });
    return list;
  }

  function buyLabel(card) {
    if (card.status === "soon") return (SITE.labels && SITE.labels.soon) || "곧 공개 ♡";
    return card.cta || "배경 받기 ♡";
  }

  function cardHTML(card) {
    var isSoon = card.status === "soon";
    var cover;
    if (isSoon) {
      var label = (SITE.labels && SITE.labels.soonKicker) || "COMING SOON";
      cover =
        '<div class="card__cover" aria-hidden="false">' +
          '<div class="card__soon card__soon--' + esc(card.theme || "peach") + '">' +
            '<span class="card__soon-emoji" aria-hidden="true">' + esc(card.emoji || "🎨") + "</span>" +
            '<span class="card__soon-kicker">' + esc(label) + "</span>" +
            '<span class="card__soon-label">곧 공개 ♡</span>' +
          "</div>" +
        "</div>";
    } else {
      cover =
        '<button type="button" class="card__cover is-clickable" data-open="' + esc(card.id) + '" aria-label="' + esc(card.title) + ' 미리보기">' +
          (card.badge ? '<span class="card__badge' + (card.badge === "NEW" ? " card__badge--new" : "") + '">' + esc(card.badge) + "</span>" : "") +
          (card.count ? '<span class="card__count">' + esc(card.count) + "</span>" : "") +
          '<img src="' + esc(card.cover) + '" alt="' + esc(card.title) + ' 표지" loading="lazy" decoding="async" width="1080" height="1350">' +
        "</button>";
    }
    var btnCls = "card__btn" + (isSoon ? " is-soon" : "");
    var arrow = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5M4 19.5h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var btn;
    if (isSoon) {
      btn =
        '<button type="button" class="' + btnCls + '" data-buy="' + esc(card.id) + '">' +
          "<span>" + esc(buyLabel(card)) + "</span>" +
        "</button>";
    } else {
      var href = card.teraboxUrl || "#terabox-pending";
      var ext = card.teraboxUrl ? ' target="_blank" rel="noopener"' : "";
      btn =
        '<a class="' + btnCls + '" href="' + esc(href) + '"' + ext +
          ' data-buy="' + esc(card.id) + '">' +
          arrow + "<span>" + esc(buyLabel(card)) + "</span>" +
        "</a>";
    }

    return (
      '<article class="card" data-id="' + esc(card.id) + '">' +
        cover +
        '<h3 class="card__title">' + esc(card.title) + "</h3>" +
        '<p class="card__sub">' + esc(card.subtitle || "") + "</p>" +
        btn +
      "</article>"
    );
  }

  function renderCards() {
    var grid = $("#grid");
    var empty = $("#emptyState");
    var list = visibleCards();
    if (!list.length) {
      grid.innerHTML = "";
      empty.hidden = false;
      empty.textContent = (SITE.search && SITE.search.empty) || "찾는 배경화면이 없어요 🥺";
      return;
    }
    empty.hidden = true;
    grid.innerHTML = list.map(cardHTML).join("");
  }

  /* ── 상세 시트 ─────────────────────────────────────── */
  function openSheet(card) {
    if (!card || !card.items || !card.items.length) return;
    currentCard = card;
    $("#sheetVol").textContent = [card.vol, card.category].filter(Boolean).join(" · ");
    $("#sheetTitle").textContent = card.title;
    $("#sheetSub").textContent = card.subtitle || "";
    $("#sheetGallery").innerHTML = card.items.map(function (it) {
      return (
        '<figure class="sheet__item">' +
          '<img src="' + esc(it.thumb) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async" width="360" height="640">' +
          "<figcaption><b>" + esc(it.name) + "</b><span>" + esc(it.desc || "") + "</span></figcaption>" +
        "</figure>"
      );
    }).join("");
    var buy = $("#sheetBuy");
    buy.textContent = buyLabel(card);
    buy.classList.remove("is-soon");
    buy.setAttribute("href", card.teraboxUrl || "#terabox-pending");
    if (card.teraboxUrl) { buy.setAttribute("target", "_blank"); buy.setAttribute("rel", "noopener"); }
    else { buy.removeAttribute("target"); buy.removeAttribute("rel"); }

    var sheet = $("#sheet");
    sheet.classList.add("is-open");
    sheet.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $(".sheet__close", sheet).focus({ preventScroll: true });
  }

  function closeSheet() {
    var sheet = $("#sheet");
    sheet.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    currentCard = null;
  }

  function handleBuy(card, ev) {
    if (!card) return;
    if (card.status === "soon") {
      ev.preventDefault();
      toast((SITE.labels && SITE.labels.soonNote) || "곧 공개할게요 ♡");
      return;
    }
    if (!card.teraboxUrl) {
      ev.preventDefault();
      toast(card.pendingMessage || "TeraBox 링크 준비 중 (곧 오픈!)");
      return;
    }
    // 실제 TeraBox 링크가 연결되면 새 창으로 이동합니다.
  }

  /* ── 이벤트 ────────────────────────────────────────── */
  function bind() {
    var si = $("#searchInput"), sc = $("#searchClear");
    si.addEventListener("input", function () {
      state.q = si.value;
      sc.hidden = !si.value;
      renderCards();
    });
    sc.addEventListener("click", function () {
      si.value = ""; state.q = ""; sc.hidden = true; renderCards(); si.focus();
    });

    $("#chips").addEventListener("click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip) return;
      state.filter = chip.getAttribute("data-filter");
      $$(".chip", $("#chips")).forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderCards();
    });

    $("#sortSelect").addEventListener("change", function (e) {
      state.sort = e.target.value;
      renderCards();
    });

    $("#grid").addEventListener("click", function (e) {
      var open = e.target.closest("[data-open]");
      if (open) {
        var c1 = CARDS.filter(function (c) { return c.id === open.getAttribute("data-open"); })[0];
        openSheet(c1);
        return;
      }
      var buy = e.target.closest("[data-buy]");
      if (buy) {
        var c2 = CARDS.filter(function (c) { return c.id === buy.getAttribute("data-buy"); })[0];
        handleBuy(c2, e);
      }
    });

    $("#sheet").addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) { closeSheet(); return; }
      if (e.target.closest("#sheetBuy")) { handleBuy(currentCard, e); }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && $("#sheet").classList.contains("is-open")) closeSheet();
    });
  }

  /* ── 시작 ──────────────────────────────────────────── */
  function start() {
    Promise.all([
      fetch("data/site.json").then(function (r) { if (!r.ok) throw new Error("site.json " + r.status); return r.json(); }),
      fetch("data/wallpapers.json").then(function (r) { if (!r.ok) throw new Error("wallpapers.json " + r.status); return r.json(); })
    ]).then(function (res) {
      applySite(res[0]);
      CARDS = (res[1].cards || []).slice();
      bind();
      renderCards();
    }).catch(function (err) {
      console.error(err);
      var grid = $("#grid");
      if (grid) grid.innerHTML = '<p class="empty">데이터를 불러오지 못했어요. 새로고침해 주세요 🥺</p>';
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
