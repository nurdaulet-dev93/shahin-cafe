/* =========================================================================
   Кафе «Шахин» · Шымкент
   Меню, галерея, бронирование в WhatsApp, мобильная навигация, анимации
   Данные меню — в js/menu-data.js (window.SHAHIN_MENU)
   ========================================================================= */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  root.classList.add("js");

  var prefersReduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var PHONE_PRIMARY = "+77056966163";

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function plural(n, one, few, many) {
    var n10 = Math.abs(n) % 10;
    var n100 = Math.abs(n) % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* -----------------------------------------------------------------------
     Хедер и индикатор прокрутки
     ----------------------------------------------------------------------- */
  var header = doc.querySelector("[data-header]");
  var progressBar = doc.querySelector("[data-progress]");
  var scrollQueued = false;

  function onScroll() {
    scrollQueued = false;
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (progressBar) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.width = (ratio * 100).toFixed(2) + "%";
    }
  }
  function queueScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScroll);
  }
  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll, { passive: true });
  onScroll();

  /* -----------------------------------------------------------------------
     Мобильное меню
     ----------------------------------------------------------------------- */
  var burger = doc.querySelector("[data-burger]");
  var mobileNav = doc.querySelector("[data-mobile-nav]");
  var mobileOpen = false;
  var mobileLastFocus = null;

  function mobileFocusables() {
    if (!mobileNav) return [];
    return Array.prototype.slice.call(
      mobileNav.querySelectorAll('a[href], button:not([disabled])')
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function setMobileNav(open, returnFocus) {
    if (!burger || !mobileNav) return;
    mobileOpen = open;
    mobileNav.classList.toggle("is-open", open);
    mobileNav.setAttribute("aria-hidden", String(!open));
    try { mobileNav.inert = !open; } catch (err) { /* старые браузеры */ }
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    doc.body.classList.toggle("menu-open", open);

    if (open) {
      mobileLastFocus = burger;
      window.requestAnimationFrame(function () {
        var items = mobileNav.querySelectorAll("[data-mobile-link]");
        var first = items.length ? items[0] : mobileFocusables()[0];
        if (first) first.focus({ preventScroll: true });
      });
    } else if (returnFocus && mobileLastFocus && typeof mobileLastFocus.focus === "function") {
      mobileLastFocus.focus({ preventScroll: true });
    }
  }

  if (burger && mobileNav) {
    burger.addEventListener("click", function () {
      setMobileNav(!mobileOpen, true);
    });
    Array.prototype.forEach.call(mobileNav.querySelectorAll("[data-mobile-link]"), function (link) {
      link.addEventListener("click", function () { setMobileNav(false, false); });
    });
    doc.addEventListener("keydown", function (e) {
      if (!mobileOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileNav(false, true);
        return;
      }
      if (e.key !== "Tab") return;
      // Фокус остаётся в меню и на кнопке-бургере
      var list = [burger].concat(mobileFocusables());
      var first = list[0];
      var last = list[list.length - 1];
      var active = doc.activeElement;
      if (e.shiftKey && (active === first || list.indexOf(active) === -1)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (mobileOpen && window.innerWidth > 1080) setMobileNav(false, false);
    }, { passive: true });
  }

  /* -----------------------------------------------------------------------
     Меню: вкладки и список блюд
     ----------------------------------------------------------------------- */
  var MENU = window.SHAHIN_MENU || { categories: [] };
  var categories = Array.isArray(MENU.categories) ? MENU.categories : [];
  var numberFormat = new Intl.NumberFormat("ru-RU");

  var tabsWrap = doc.querySelector("[data-tabs]");
  var listWrap = doc.querySelector("[data-menu-list]");
  var titleEl = doc.querySelector("[data-menu-title]");
  var countEl = doc.querySelector("[data-menu-count]");
  var catNoteEl = doc.querySelector("[data-menu-catnote]");
  var currentCat = categories.length ? categories[0].id : null;

  function money(value) {
    return numberFormat.format(value) + " ₸";
  }

  function priceMarkup(item) {
    if (item.priceFrom != null && item.priceTo != null) {
      return "от " + money(item.priceFrom).replace(" ₸", "") + " до " + money(item.priceTo);
    }
    if (item.priceFrom != null) return "от " + money(item.priceFrom);
    if (item.price != null) return money(item.price);
    if (item.priceTo != null) return "до " + money(item.priceTo);
    return "цену уточняйте";
  }

  function itemMarkup(item, index) {
    var tags = "";
    if (item.variant) tags += '<span class="menu-item__tag">' + escapeHtml(item.variant) + "</span>";
    if (item.unit) tags += '<span class="menu-item__tag">' + escapeHtml(item.unit) + "</span>";
    return (
      '<li class="menu-item" style="--i:' + Math.min(index, 16) + '">' +
        '<h4 class="menu-item__name">' + escapeHtml(item.name) + (tags ? " " + tags : "") + "</h4>" +
        '<span class="menu-item__dots" aria-hidden="true"></span>' +
        '<span class="menu-item__price">' + escapeHtml(priceMarkup(item)) + "</span>" +
      "</li>"
    );
  }

  function centerTab(tab) {
    if (!tabsWrap || !tab) return;
    if (tabsWrap.scrollWidth <= tabsWrap.clientWidth + 1) return;
    var left = tab.offsetLeft - (tabsWrap.clientWidth - tab.offsetWidth) / 2;
    if (typeof tabsWrap.scrollTo === "function") {
      tabsWrap.scrollTo({ left: Math.max(0, left), behavior: prefersReduced ? "auto" : "smooth" });
    } else {
      tabsWrap.scrollLeft = Math.max(0, left);
    }
  }

  function getCategory(id) {
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === id) return categories[i];
    }
    return categories[0] || null;
  }

  function selectCategory(id, focusTab) {
    var cat = getCategory(id);
    if (!cat) return;
    currentCat = cat.id;

    var tabs = tabsWrap ? tabsWrap.querySelectorAll('[role="tab"]') : [];
    Array.prototype.forEach.call(tabs, function (tab) {
      var active = tab.getAttribute("data-cat") === cat.id;
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
      tab.classList.toggle("is-active", active);
      if (active && focusTab) {
        tab.focus({ preventScroll: true });
        centerTab(tab);
      }
    });

    if (titleEl) titleEl.textContent = cat.label;
    var items = Array.isArray(cat.items) ? cat.items : [];
    if (countEl) {
      countEl.textContent = items.length + " " + plural(items.length, "позиция", "позиции", "позиций");
    }
    if (catNoteEl) {
      if (cat.note) {
        catNoteEl.textContent = cat.note;
        catNoteEl.hidden = false;
      } else {
        catNoteEl.textContent = "";
        catNoteEl.hidden = true;
      }
    }
    if (listWrap) {
      listWrap.innerHTML = items.map(itemMarkup).join("");
      listWrap.setAttribute("aria-labelledby", "menu-tab-" + cat.id);
      listWrap.scrollTop = 0;
    }
  }

  function buildTabs() {
    if (!tabsWrap) return;
    tabsWrap.innerHTML = "";
    categories.forEach(function (cat) {
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "tab";
      btn.id = "menu-tab-" + cat.id;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", "false");
      btn.setAttribute("aria-controls", "menu-panel");
      btn.setAttribute("tabindex", "-1");
      btn.setAttribute("data-cat", cat.id);
      btn.textContent = cat.label;
      btn.addEventListener("click", function () {
        if (currentCat !== cat.id) selectCategory(cat.id, false);
        centerTab(btn);
      });
      tabsWrap.appendChild(btn);
    });

    tabsWrap.addEventListener("keydown", function (e) {
      var tabs = Array.prototype.slice.call(tabsWrap.querySelectorAll('[role="tab"]'));
      var idx = tabs.indexOf(doc.activeElement);
      if (idx === -1) return;
      var next = null;
      if (e.key === "ArrowRight") next = tabs[(idx + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      selectCategory(next.getAttribute("data-cat"), true);
    });
  }

  if (categories.length) {
    buildTabs();
    selectCategory(currentCat, false);
  }

  /* -----------------------------------------------------------------------
     Появление блоков при прокрутке
     ----------------------------------------------------------------------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll("[data-reveal]"));

  function revealAll() {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -5% 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });

    // Страховка: если что-то пошло не так — показать всё скрытое в зоне видимости
    window.setTimeout(function () {
      revealEls.forEach(function (el) {
        if (el.classList.contains("is-visible")) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          el.classList.add("is-visible");
          revealObserver.unobserve(el);
        }
      });
    }, 2600);
  }

  /* -----------------------------------------------------------------------
     Галерея и лайтбокс
     ----------------------------------------------------------------------- */
  var galleryItems = Array.prototype.slice.call(doc.querySelectorAll("[data-lightbox]"));
  var lb = doc.querySelector("[data-lightbox-root]");
  var lbImg = doc.querySelector("[data-lightbox-img]");
  var lbCap = doc.querySelector("[data-lightbox-cap]");
  var lbCount = doc.querySelector("[data-lightbox-count]");
  var lbClose = doc.querySelector("[data-lightbox-close]");
  var lbPrev = doc.querySelector("[data-lightbox-prev]");
  var lbNext = doc.querySelector("[data-lightbox-next]");
  var lbIndex = 0;
  var lbOpen = false;
  var lbLastFocus = null;
  var lbCloseTimer = 0;
  var touchStartX = 0;
  var touchStartY = 0;

  function slideData(i) {
    var btn = galleryItems[i];
    var thumb = btn.querySelector("img");
    return {
      src: btn.getAttribute("data-full") || (thumb ? thumb.currentSrc || thumb.src : ""),
      alt: thumb ? thumb.alt : "",
      cap: btn.getAttribute("data-caption") || ""
    };
  }

  function preloadSlide(i) {
    if (!galleryItems.length) return;
    var data = slideData((i + galleryItems.length) % galleryItems.length);
    if (!data.src) return;
    var im = new Image();
    im.src = data.src;
  }

  function showSlide(i) {
    if (!galleryItems.length || !lbImg) return;
    lbIndex = (i + galleryItems.length) % galleryItems.length;
    var data = slideData(lbIndex);
    lbImg.classList.add("is-loading");
    lbImg.src = data.src;
    lbImg.alt = data.alt;
    if (lbCap) lbCap.textContent = data.cap;
    if (lbCount) lbCount.textContent = pad2(lbIndex + 1) + " / " + pad2(galleryItems.length);
    preloadSlide(lbIndex + 1);
    preloadSlide(lbIndex - 1);
  }

  function lightboxKeydown(e) {
    if (!lbOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }
    if (e.key === "ArrowRight") { e.preventDefault(); showSlide(lbIndex + 1); return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); showSlide(lbIndex - 1); return; }
    if (e.key === "Tab") {
      var list = [lbClose, lbPrev, lbNext].filter(Boolean);
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      var active = doc.activeElement;
      if (e.shiftKey && (active === first || list.indexOf(active) === -1)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function openLightbox(i) {
    if (!lb || !lbImg) return;
    if (lbCloseTimer) { window.clearTimeout(lbCloseTimer); lbCloseTimer = 0; }
    lbLastFocus = doc.activeElement;
    lbOpen = true;
    showSlide(i);
    lb.hidden = false;
    // принудительный reflow, чтобы сработал transition
    void lb.offsetWidth;
    lb.classList.add("is-open");
    doc.body.classList.add("lb-open");
    doc.body.style.overflow = "hidden";
    doc.addEventListener("keydown", lightboxKeydown);
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lb || !lbOpen) return;
    lbOpen = false;
    lb.classList.remove("is-open");
    doc.body.classList.remove("lb-open");
    doc.body.style.overflow = "";
    doc.removeEventListener("keydown", lightboxKeydown);
    var finish = function () {
      if (lbOpen) return;
      lb.hidden = true;
      if (lbLastFocus && typeof lbLastFocus.focus === "function") {
        lbLastFocus.focus({ preventScroll: true });
      }
    };
    if (prefersReduced) {
      finish();
    } else {
      lbCloseTimer = window.setTimeout(function () {
        lbCloseTimer = 0;
        finish();
      }, 330);
    }
  }

  if (lb && lbImg && galleryItems.length) {
    galleryItems.forEach(function (btn, i) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        openLightbox(i);
      });
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { showSlide(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { showSlide(lbIndex + 1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    lbImg.addEventListener("load", function () { lbImg.classList.remove("is-loading"); });
    lbImg.addEventListener("error", function () { lbImg.classList.remove("is-loading"); });

    // Свайпы на сенсорных экранах
    lb.addEventListener("touchstart", function (e) {
      if (!lbOpen || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (!lbOpen || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      showSlide(dx < 0 ? lbIndex + 1 : lbIndex - 1);
    }, { passive: true });
  }

  /* -----------------------------------------------------------------------
     Бронирование: форма → WhatsApp
     ----------------------------------------------------------------------- */
  var bookingForm = doc.querySelector("[data-booking-form]");
  var bookingStatus = doc.querySelector("[data-booking-status]");
  var bookingDate = bookingForm ? bookingForm.querySelector("#bk-date") : null;

  function isoToday() {
    var now = new Date();
    return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
  }

  function formatDateRu(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return "";
    var date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(date.getTime())) return "";
    try {
      return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(/\s*г\.$/, "");
    } catch (err) {
      return String(m[3]) + "." + m[2] + "." + m[1];
    }
  }

  function buildBookingMessage() {
    var data = new FormData(bookingForm);
    var get = function (key) { return String(data.get(key) || "").trim(); };
    var guestsRaw = get("guests");
    var guestsText;
    if (guestsRaw === "more") {
      guestsText = "больше 10 (банкет)";
    } else {
      var n = parseInt(guestsRaw, 10);
      guestsText = isNaN(n) ? guestsRaw : n + " " + plural(n, "гость", "гостя", "гостей");
    }

    var lines = ["Здравствуйте! Хочу забронировать столик в кафе «Шахин»."];
    var bookingDay = get("date");
    // Время после полуночи относится к ночи после выбранной даты.
    if (bookingDay && /^00:/.test(get("time"))) {
      var parts = bookingDay.split("-").map(Number);
      var nextDay = new Date(parts[0], parts[1] - 1, parts[2] + 1, 12);
      bookingDay = nextDay.getFullYear() + "-" + pad2(nextDay.getMonth() + 1) + "-" + pad2(nextDay.getDate());
    }
    var dateText = formatDateRu(bookingDay);
    if (dateText) lines.push("Дата: " + dateText);
    if (get("time")) lines.push("Время: " + get("time"));
    if (guestsText) lines.push("Гостей: " + guestsText);
    if (get("zone")) lines.push("Где посадить: " + get("zone"));
    if (get("name")) lines.push("Имя: " + get("name"));
    if (get("phone")) lines.push("Телефон: " + get("phone"));
    if (get("comment")) lines.push("Комментарий: " + get("comment"));
    return lines.join("\n");
  }

  if (bookingForm) {
    if (bookingDate) {
      bookingDate.min = isoToday();
      var quickDays = bookingForm.querySelector(".booking-date__quick");
      if (quickDays) {
        quickDays.hidden = false;
        var dayButtons = Array.prototype.slice.call(quickDays.querySelectorAll("[data-booking-day]"));
        function syncDayButtons() {
          dayButtons.forEach(function (button) {
            var day = new Date();
            day.setDate(day.getDate() + Number(button.getAttribute("data-booking-day")));
            var iso = day.getFullYear() + "-" + pad2(day.getMonth() + 1) + "-" + pad2(day.getDate());
            button.setAttribute("aria-pressed", String(bookingDate.value === iso));
          });
        }
        dayButtons.forEach(function (button) {
          button.addEventListener("click", function () {
            var day = new Date();
            day.setDate(day.getDate() + Number(button.getAttribute("data-booking-day")));
            bookingDate.min = isoToday();
            bookingDate.value = day.getFullYear() + "-" + pad2(day.getMonth() + 1) + "-" + pad2(day.getDate());
            bookingDate.dispatchEvent(new Event("change", { bubbles: true }));
          });
        });
        bookingDate.addEventListener("change", syncDayButtons);
        bookingDate.addEventListener("input", syncDayButtons);
        syncDayButtons();
      }
      bookingDate.addEventListener("click", function () {
        if (typeof bookingDate.showPicker === "function") {
          try { bookingDate.showPicker(); } catch (err) { /* обычный ввод остаётся доступным */ }
        }
      });
    }
    bookingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (typeof bookingForm.reportValidity === "function" && !bookingForm.reportValidity()) return;

      var url = "https://wa.me/" + PHONE_PRIMARY.replace(/[^\d]/g, "") + "?text=" + encodeURIComponent(buildBookingMessage());

      var opened = null;
      try { opened = window.open(url, "_blank"); } catch (err) { opened = null; }
      if (opened) {
        // Разрываем связь со страницей-источником вручную (аналог rel="noopener")
        try { opened.opener = null; } catch (err2) { /* игнорируем */ }
      }

      if (bookingStatus) {
        bookingStatus.textContent = "";
        bookingStatus.appendChild(doc.createTextNode("Открываем WhatsApp с готовым сообщением… Если чат не открылся, "));
        var waLink = doc.createElement("a");
        waLink.href = url;
        waLink.target = "_blank";
        waLink.rel = "noopener";
        waLink.textContent = "откройте его здесь";
        bookingStatus.appendChild(waLink);
        bookingStatus.appendChild(doc.createTextNode(" или позвоните: "));
        var telLink = doc.createElement("a");
        telLink.href = "tel:" + PHONE_PRIMARY;
        telLink.textContent = "+7 705 696 61 63";
        bookingStatus.appendChild(telLink);
        bookingStatus.appendChild(doc.createTextNode("."));
        bookingStatus.classList.add("is-visible");
      }
      // Если браузер заблокировал новое окно — открываем WhatsApp в этой же вкладке
      if (!opened) window.location.href = url;
    });
  }

  /* -----------------------------------------------------------------------
     Мелочи
     ----------------------------------------------------------------------- */
  var yearEl = doc.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
