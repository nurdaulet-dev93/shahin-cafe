/* =========================================================
   Кафе «Шахин» — Шымкент
   Меню, галерея, навигация, анимации
   ========================================================= */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Данные меню ----------
     Поле price оставлено пустым (null): реальные цены добавляются здесь.
     Как только укажете число — оно отобразится в формате «1 500 ₸».
  */
  var MENU = [
    {
      id: "grill",
      label: "Гриль и шашлык",
      img: "cat-grill",
      alt: "Шашлык на мангале",
      items: [
        { name: "Шашлык из баранины", desc: "маринованное мясо на углях, лук и зелень", price: null },
        { name: "Шашлык из курицы", desc: "нежное филе на мангале", price: null },
        { name: "Люля-кебаб", desc: "рубленое мясо на шампуре со специями", price: null },
        { name: "Кебаб-ассорти", desc: "несколько видов мяса на одной подаче", price: null }
      ]
    },
    {
      id: "hot",
      label: "Горячие блюда",
      img: "cat-hot",
      alt: "Плов",
      items: [
        { name: "Плов", desc: "рис, баранина, морковь и специи", price: null },
        { name: "Манты", desc: "на пару, с мясом, со сметаной", price: null },
        { name: "Лагман", desc: "домашняя лапша с овощами и мясом", price: null },
        { name: "Куырдак", desc: "жареное мясо с картофелем и луком", price: null }
      ]
    },
    {
      id: "appetizers",
      label: "Закуски и выпечка",
      img: "cat-appetizers",
      alt: "Самса",
      items: [
        { name: "Самса", desc: "слоёное тесто, начинка из мяса", price: null },
        { name: "Салат «Ачичук»", desc: "помидоры, лук и зелень", price: null },
        { name: "Лепёшка тандырная", desc: "свежая, из тандыра", price: null },
        { name: "Сырная тарелка", desc: "сыры и орехи к чаю", price: null }
      ]
    },
    {
      id: "drinks",
      label: "Напитки и чай",
      img: "cat-drinks",
      alt: "Ароматный чай",
      items: [
        { name: "Чай чёрный", desc: "в чайнике, к любому блюду", price: null },
        { name: "Чай зелёный", desc: "освежающий", price: null },
        { name: "Айран", desc: "натуральный кисломолочный", price: null },
        { name: "Кофе по-восточному", desc: "крепкий, с кардамоном", price: null }
      ]
    }
  ];

  var nf = new Intl.NumberFormat("ru-RU");

  /* ---------- Хедер + прогресс ---------- */
  var header = document.querySelector("[data-header]");
  var progressBar = document.querySelector("[data-progress]");
  var lastScroll = -1;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (y !== lastScroll) {
      lastScroll = y;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (progressBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progressBar.style.width = (ratio * 100).toFixed(2) + "%";
      }
    }
  }
  window.addEventListener("scroll", function () {
    window.requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  /* ---------- Мобильное меню ---------- */
  var burger = document.querySelector("[data-burger]");
  var mobileNav = document.querySelector("[data-mobile-nav]");

  function closeMobileNav() {
    if (!mobileNav || !burger) return;
    mobileNav.classList.remove("is-open");
    mobileNav.setAttribute("aria-hidden", "true");
    burger.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  if (burger && mobileNav) {
    burger.addEventListener("click", function () {
      var isOpen = mobileNav.classList.toggle("is-open");
      mobileNav.setAttribute("aria-hidden", String(!isOpen));
      burger.classList.toggle("is-open", isOpen);
      burger.setAttribute("aria-expanded", String(isOpen));
      document.body.classList.toggle("menu-open", isOpen);
    });
    mobileNav.querySelectorAll("[data-mobile-link]").forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobileNav();
    });
  }

  /* ---------- Меню ---------- */
  var tabsWrap = document.querySelector("[data-tabs]");
  var listWrap = document.querySelector("[data-menu-list]");
  var menuImg = document.querySelector("[data-menu-img]");
  var currentCat = MENU[0].id;

  function renderTabs() {
    if (!tabsWrap) return;
    tabsWrap.innerHTML = "";
    MENU.forEach(function (cat) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab" + (cat.id === currentCat ? " is-active" : "");
      btn.textContent = cat.label;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(cat.id === currentCat));
      btn.dataset.cat = cat.id;
      btn.addEventListener("click", function () {
        if (cat.id === currentCat) return;
        currentCat = cat.id;
        tabsWrap.querySelectorAll(".tab").forEach(function (t) {
          var active = t === btn;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderCategory(true);
      });
      tabsWrap.appendChild(btn);
    });
  }

  function itemMarkup(item) {
    var price = item.price != null
      ? '<span class="menu-item__price">' + nf.format(item.price) + " ₸</span>"
      : '<span class="menu-item__price">—</span>';
    return (
      '<li class="menu-item">' +
        '<div class="menu-item__text">' +
          '<h3 class="menu-item__name">' + item.name + "</h3>" +
          '<p class="menu-item__desc">' + item.desc + "</p>" +
        "</div>" +
        '<span class="menu-item__dots" aria-hidden="true"></span>' +
        price +
      "</li>"
    );
  }

  function renderCategory(animate) {
    var cat = MENU.filter(function (c) { return c.id === currentCat; })[0] || MENU[0];
    if (listWrap) listWrap.innerHTML = cat.items.map(itemMarkup).join("");

    if (menuImg) {
      var nextSrc = "assets/img/" + cat.img + ".webp";
      if (menuImg.getAttribute("src") !== nextSrc) {
        if (animate && !prefersReduced) {
          menuImg.classList.add("is-fading");
          window.setTimeout(function () {
            menuImg.src = nextSrc;
            menuImg.alt = cat.alt;
            menuImg.classList.remove("is-fading");
          }, 200);
        } else {
          menuImg.src = nextSrc;
          menuImg.alt = cat.alt;
        }
      } else {
        menuImg.alt = cat.alt;
      }
    }
  }

  renderTabs();
  renderCategory(false);

  /* ---------- Появление секций ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if ("IntersectionObserver" in window && !prefersReduced) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add("is-visible");
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Лайтбокс ---------- */
  var galleryLinks = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
  var lb = document.querySelector("[data-lightbox-root]");
  var lbImg = document.querySelector("[data-lightbox-img]");
  var lbCap = document.querySelector("[data-lightbox-cap]");
  var lbClose = document.querySelector("[data-lightbox-close]");
  var lbPrev = document.querySelector("[data-lightbox-prev]");
  var lbNext = document.querySelector("[data-lightbox-next]");
  var lbIndex = 0;
  var lastFocus = null;

  function showSlide(i) {
    if (!galleryLinks.length) return;
    lbIndex = (i + galleryLinks.length) % galleryLinks.length;
    var link = galleryLinks[lbIndex];
    var img = link.querySelector("img");
    var cap = link.querySelector(".gallery__cap");
    if (lbImg) {
      lbImg.src = link.getAttribute("href");
      lbImg.alt = img ? img.alt : "";
    }
    if (lbCap) lbCap.textContent = cap ? cap.textContent : "";
  }

  function openLightbox(i) {
    if (!lb) return;
    lastFocus = document.activeElement;
    showSlide(i);
    lb.hidden = false;
    window.requestAnimationFrame(function () { lb.classList.add("is-open"); });
    document.body.style.overflow = "hidden";
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove("is-open");
    document.body.style.overflow = "";
    window.setTimeout(function () {
      lb.hidden = true;
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }, 320);
  }

  galleryLinks.forEach(function (link, i) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      openLightbox(i);
    });
  });
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", function () { showSlide(lbIndex - 1); });
  if (lbNext) lbNext.addEventListener("click", function () { showSlide(lbIndex + 1); });
  if (lb) {
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") showSlide(lbIndex + 1);
    if (e.key === "ArrowLeft") showSlide(lbIndex - 1);
  });

  /* ---------- Год ---------- */
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
