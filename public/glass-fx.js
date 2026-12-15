/* SalaON · efeitos imersivos do Liquid Glass.
   Progressivo: se algo aqui falhar, a interface continua legível e funcional. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  var SURFACE = '.glass-card,.panel,.stat-card,.dashboard-kpi,.pulse-panel,.radar-panel,.agenda-live-panel,.staff-board-section,.client-next-panel,.client-history-panel,.client-booking-panel,.client-wallet-panel,.client-social-panel,.dashboard-nudge,.local-demo-access,.live-appointment,.staff-appointment,.client-appointment-card,.wallet-card-row,.demo-profile,.result-hero,.client-hero,.topbar,.app-sidebar,.modal';
  var TILT = '.dashboard-kpi,.stat-card,.demo-profile,.client-appointment-card,.wallet-card-row';
  var RIPPLE = '.button,.nav-link,.demo-profile,.wallet-card-row,.notification-button,.profile-trigger,.theme-choice,.menu-toggle,.logout-button';
  var REVEAL = '.page-head,.dash-welcome,.dashboard-nudge,.result-hero,.client-hero,.dashboard-kpi,.stat-card,.panel,.pulse-panel,.radar-panel,.agenda-live-panel,.staff-board-section,.client-next-panel,.client-history-panel,.table-wrap,.agenda-month-grid,.local-demo-access,.login-art,.login-panel';

  /* ---------- Luz global, parallax e reflexos locais ---------- */
  var cursorLight = document.querySelector('.cursor-light');
  var tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5;
  var raf = 0, activeSurface = null, latestEvent = null;
  var pressedHost = null;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function frame() {
    raf = 0;
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;

    var px = (cx - 0.5) * 2;
    var py = (cy - 0.5) * 2;
    doc.style.setProperty('--spatial-parallax-x', (px * 1.35).toFixed(3) + 'deg');
    doc.style.setProperty('--spatial-parallax-y', (py * -1.15).toFixed(3) + 'deg');
    doc.style.setProperty('--rim-from', (((px * 35) + (py * 15))).toFixed(1) + 'deg');

    if (cursorLight) {
      cursorLight.style.transform = 'translate3d(' + (cx * window.innerWidth).toFixed(1) + 'px,' + (cy * window.innerHeight).toFixed(1) + 'px,0)';
    }

    if (latestEvent) {
      var e = latestEvent;
      latestEvent = null;
      var target = e.target && e.target.closest ? e.target.closest(SURFACE) : null;
      if (activeSurface && activeSurface !== target) resetTilt(activeSurface);
      activeSurface = target;
      if (target) {
        var r = target.getBoundingClientRect();
        var x = clamp(e.clientX - r.left, 0, r.width);
        var y = clamp(e.clientY - r.top, 0, r.height);
        target.style.setProperty('--mx', x.toFixed(0) + 'px');
        target.style.setProperty('--my', y.toFixed(0) + 'px');
        if (target.matches(TILT) && r.width > 0 && r.height > 0) {
          var max = r.width > 260 ? 2.6 : 4.2;
          target.style.setProperty('--ry', (((x / r.width) - 0.5) * max * 2).toFixed(2) + 'deg');
          target.style.setProperty('--rx', ((0.5 - (y / r.height)) * max * 2).toFixed(2) + 'deg');
        }
      }
    }

    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || latestEvent) {
      raf = requestAnimationFrame(frame);
    }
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
    tx = clamp(e.clientX / Math.max(1, window.innerWidth), 0, 1);
    ty = clamp(e.clientY / Math.max(1, window.innerHeight), 0, 1);
    latestEvent = e;
    schedule();
  }

  function onPointerLeave() {
    tx = 0.5;
    ty = 0.5;
    latestEvent = null;
    resetTilt(activeSurface);
    activeSurface = null;
    doc.classList.remove('fx-pointer');
    schedule();
  }

  if (finePointer.matches) {
    document.addEventListener('pointermove', onMove, { passive: true });
    doc.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (activeSurface && (!e.relatedTarget || !activeSurface.contains(e.relatedTarget))) resetTilt(activeSurface);
    }, { passive: true });
  }

  /* ---------- Ripple e compressão curta no toque/clique ---------- */
  document.addEventListener('pointerdown', function (e) {
    if (!e.target || !e.target.closest) return;
    var host = e.target.closest(RIPPLE);
    if (!host || host.disabled) return;

    if (pressedHost && pressedHost !== host) pressedHost.classList.remove('fx-pressed');
    pressedHost = host;
    if (!reduceMotion.matches) host.classList.add('fx-pressed');

    if (reduceMotion.matches || (e.pointerType === 'touch' && !host.matches('.nav-link,.button'))) return;
    var r = host.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'fx-ripple';
    dot.style.left = (e.clientX - r.left) + 'px';
    dot.style.top = (e.clientY - r.top) + 'px';
    if (getComputedStyle(host).overflow === 'visible') host.style.overflow = 'hidden';
    host.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); }, { once: true });
  }, { passive: true });

  function releasePress() {
    if (!pressedHost) return;
    pressedHost.classList.remove('fx-pressed');
    pressedHost = null;
  }
  document.addEventListener('pointerup', releasePress, { passive: true });
  document.addEventListener('pointercancel', releasePress, { passive: true });
  window.addEventListener('blur', releasePress);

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
  window.addEventListener('load', onScroll, { once: true });
})();
