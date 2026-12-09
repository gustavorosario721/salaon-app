/* SalaON · efeitos imersivos do Liquid Glass.
   Progressivo: se algo aqui falhar, a interface continua legível e funcional. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  // Refração real do vidro só onde o navegador aceita url() em backdrop-filter (Chromium).
  try {
    if (window.chrome && window.CSS && CSS.supports('backdrop-filter', 'url(#a)')) doc.classList.add('fx-refract');
  } catch (_) {}

  var SURFACE = '.glass-card,.panel,.stat-card,.dashboard-kpi,.pulse-panel,.radar-panel,.agenda-live-panel,.staff-board-section,.client-next-panel,.client-history-panel,.dashboard-nudge,.local-demo-access,.live-appointment,.staff-appointment,.client-appointment-card,.demo-profile,.result-hero,.client-hero,.topbar,.modal';
  var TILT = '.dashboard-kpi,.stat-card,.demo-profile,.client-appointment-card';
  var RIPPLE = '.button,.nav-link,.demo-profile,.notification-button,.profile-trigger';
  var REVEAL = '.page-head,.dash-welcome,.dashboard-nudge,.result-hero,.client-hero,.dashboard-kpi,.stat-card,.panel,.pulse-panel,.radar-panel,.agenda-live-panel,.staff-board-section,.client-next-panel,.client-history-panel,.table-wrap,.agenda-month-grid,.local-demo-access,.login-art,.login-panel';

  /* ---------- Luz que acompanha o cursor ---------- */
  var cursorLight = document.querySelector('.cursor-light');
  var tx = 0.5, ty = 0.3, cx = 0.5, cy = 0.3, raf = 0, activeSurface = null;

  function frame() {
    raf = 0;
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;
    doc.style.setProperty('--gx', ((cx - 0.5) * 2).toFixed(3));
    doc.style.setProperty('--gy', ((cy - 0.5) * 2).toFixed(3));
    // A luz vem do cursor: o aro especular gira levemente em direção a ele.
    doc.style.setProperty('--rim-from', (((cx - 0.5) * 70) + ((cy - 0.5) * 30)).toFixed(1) + 'deg');
    if (cursorLight) cursorLight.style.transform = 'translate3d(' + (cx * innerWidth).toFixed(1) + 'px,' + (cy * innerHeight).toFixed(1) + 'px,0)';
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(frame);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(frame); }

  function resetTilt(el) {
    if (!el) return;
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
  }

  function onMove(e) {
    if (e.pointerType === 'touch' || reduceMotion.matches) return;
    doc.classList.add('fx-pointer');
    tx = e.clientX / innerWidth;
    ty = e.clientY / innerHeight;
    schedule();
    var target = e.target && e.target.closest ? e.target.closest(SURFACE) : null;
    if (activeSurface && activeSurface !== target) resetTilt(activeSurface);
    activeSurface = target;
    if (!target) return;
    var r = target.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    target.style.setProperty('--mx', x.toFixed(0) + 'px');
    target.style.setProperty('--my', y.toFixed(0) + 'px');
    var tiltEl = target.matches(TILT) ? target : null;
    if (tiltEl) {
      var max = r.width > 260 ? 3 : 5;
      tiltEl.style.setProperty('--ry', (((x / r.width) - 0.5) * max * 2).toFixed(2) + 'deg');
      tiltEl.style.setProperty('--rx', ((0.5 - (y / r.height)) * max * 2).toFixed(2) + 'deg');
    }
  }
  if (finePointer.matches) {
    document.addEventListener('pointermove', onMove, { passive: true });
    doc.addEventListener('pointerleave', function () { resetTilt(activeSurface); activeSurface = null; doc.classList.remove('fx-pointer'); });
    document.addEventListener('pointerout', function (e) {
      if (activeSurface && (!e.relatedTarget || !activeSurface.contains(e.relatedTarget))) { resetTilt(activeSurface); }
    }, { passive: true });
  }

  /* ---------- Ondulação líquida nos botões ---------- */
  document.addEventListener('pointerdown', function (e) {
    if (reduceMotion.matches || !e.target || !e.target.closest) return;
    var host = e.target.closest(RIPPLE);
    if (!host || host.disabled) return;
    var r = host.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'fx-ripple';
    dot.style.left = (e.clientX - r.left) + 'px';
    dot.style.top = (e.clientY - r.top) + 'px';
    if (getComputedStyle(host).overflow === 'visible') host.style.overflow = 'hidden';
    host.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); });
  }, { passive: true });

  /* ---------- Barra superior reage à rolagem ---------- */
  var scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function () {
      scrollTick = false;
      var bar = document.querySelector('.topbar');
      if (bar) bar.classList.toggle('is-scrolled', window.scrollY > 10);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Entrada em cascata ---------- */
  var app = document.getElementById('app');
  var revealUntil = performance.now() + 2600;
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
  }
  function revealAll() {
    document.querySelectorAll('.fx-reveal:not(.is-in)').forEach(function (el) { el.classList.add('is-in'); });
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.nav-link,.brand-lockup,.demo-profile,#login-form button[type="submit"]')) {
      revealUntil = performance.now() + 2600;
    }
  }, true);
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'login-form') revealUntil = performance.now() + 4000;
  }, true);

  if (app && !reduceMotion.matches && 'MutationObserver' in window) {
    doc.classList.add('fx-ready');
    var mo = new MutationObserver(function (list) {
      if (performance.now() > revealUntil) return;
      var order = 0, fresh = [];
      list.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.matches && n.matches(REVEAL)) fresh.push(n);
          if (n.querySelectorAll) n.querySelectorAll(REVEAL).forEach(function (c) { fresh.push(c); });
        });
      });
      fresh.forEach(function (el) {
        if (el.classList.contains('fx-reveal')) return;
        el.classList.add('fx-reveal');
        el.style.setProperty('--i', String(Math.min(order++, 14)));
        if (io) io.observe(el); else el.classList.add('is-in');
      });
      if (fresh.length) setTimeout(revealAll, 2800); // rede de segurança: nada fica invisível
    });
    mo.observe(app, { childList: true, subtree: true });
  }
  window.addEventListener('load', function () { onScroll(); });
})();
