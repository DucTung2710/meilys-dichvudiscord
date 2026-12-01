// React Bits GooeyNav — Progressive-Enhancement Fluid Menu Controller for Meilys Dashboard
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SVG_DEFS_ID = 'su-gooey-svg-defs';
  const REDUCED_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  // Smooth cubic-bezier interpolation matching React Bits GooeyNav liquid travel
  const bezier = (a, b, c, d, t) => {
    const u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  };

  // Snappy ease-out quint/expo blend for pill glide (zero overshoot so settled rect is exact)
  const pillEase = (t) => 1 - Math.pow(1 - clamp01(t), 3.6);

  // Smooth ease-in-out-out for flying droplets
  const dropEase = (t) => {
    const x = clamp01(t);
    return x < 0.28 ? 2.2 * x * x : 1 - Math.pow(1 - x, 2.7) * 0.828;
  };

  function ensureSvgFilters() {
    if (document.getElementById(SVG_DEFS_ID)) return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.id = SVG_DEFS_ID;
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;overflow:hidden;z-index:-1';

    svg.innerHTML = `
      <defs>
        <filter id="su-gooey-filter" x="-45%" y="-110%" width="190%" height="320%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo" />
        </filter>
        <filter id="su-gooey-filter-sidebar" x="-22%" y="-12%" width="144%" height="124%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo" />
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  // Shared cross-page state for Mobile .auto-switch (duplicated across #page-chat, #page-mention, #page-chatpool)
  const autoSwitchBridge = {
    fromPage: null,
    clickAt: 0,
  };

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const autoLink = target.closest('.auto-switch a[data-page]');
      if (autoLink) {
        const currentPage = autoLink.closest('.page.active');
        if (currentPage && currentPage.id.startsWith('page-')) {
          autoSwitchBridge.fromPage = currentPage.id.slice(5);
          autoSwitchBridge.clickAt = performance.now();
        }
      }
    },
    { capture: true }
  );

  function createGooeyController(container, options) {
    if (!container || container.hasAttribute('data-gooey-ready')) return null;

    const {
      itemSelector,
      isActive,
      particleCount = 14,
      animationTime = 600,
      timeVariance = 280,
      spread = 26,
      scrollable = false,
      crossPageAutoSwitch = false,
    } = options;

    const fxLayer = document.createElement('div');
    fxLayer.className = 'gooey-fx-layer';
    fxLayer.setAttribute('aria-hidden', 'true');

    const pillEl = document.createElement('div');
    pillEl.className = 'gooey-pill';

    const tailEl = document.createElement('div');
    tailEl.className = 'gooey-tail';

    fxLayer.append(tailEl, pillEl);
    container.prepend(fxLayer);
    container.setAttribute('data-gooey-ready', '');

    let activeEl = null;
    let hasVisibleMeasurement = false;
    let currentBox = { x: 0, y: 0, w: 0, h: 0 };
    let fromBox = null;
    let toBox = null;
    let pillStart = 0;
    let pillDuration = 390;
    let tailStart = 0;
    let tailDuration = 270;
    let particles = [];
    let rafId = 0;
    let cleanupTimer = 0;

    function syncLayerBounds() {
      if (!scrollable) return;
      fxLayer.style.width = '100%';
      fxLayer.style.height = '100%';
      const h = container.scrollHeight;
      if (h > container.clientHeight) {
        fxLayer.style.height = h + 'px';
      }
    }

    function isContainerVisible() {
      const rect = container.getBoundingClientRect();
      return rect.width > 1 && rect.height > 1;
    }

    function measureItem(el) {
      if (!el || el.hidden) return null;
      const cRect = container.getBoundingClientRect();
      if (cRect.width <= 1 || cRect.height <= 1) return null;
      const iRect = el.getBoundingClientRect();
      if (iRect.width <= 0.5 || iRect.height <= 0.5) return null;
      return {
        x: iRect.left - cRect.left - container.clientLeft + container.scrollLeft,
        y: iRect.top - cRect.top - container.clientTop + container.scrollTop,
        w: iRect.width,
        h: iRect.height,
      };
    }

    function findActiveItem() {
      const items = container.querySelectorAll(itemSelector);
      for (const item of items) {
        if (!item.hidden && isActive(item, container)) return item;
      }
      return null;
    }

    function applyBox(el, box, scaleX = 1, scaleY = 1) {
      el.style.width = box.w + 'px';
      el.style.height = box.h + 'px';
      if (scaleX === 1 && scaleY === 1) {
        el.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
      } else {
        el.style.transform = `translate3d(${box.x}px, ${box.y}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
      }
    }

    function clearParticles() {
      for (let i = 0; i < particles.length; i++) {
        particles[i].el.remove();
      }
      particles = [];
      fxLayer.querySelectorAll('.gooey-particle').forEach((node) => node.remove());
    }

    function stopAnimation() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (cleanupTimer) {
        clearTimeout(cleanupTimer);
        cleanupTimer = 0;
      }
    }

    function settleNow(targetEl) {
      stopAnimation();
      clearParticles();
      tailEl.removeAttribute('data-visible');
      tailEl.style.opacity = '0';

      activeEl = targetEl;
      if (!targetEl) {
        pillEl.removeAttribute('data-visible');
        hasVisibleMeasurement = isContainerVisible();
        return;
      }

      syncLayerBounds();
      const box = measureItem(targetEl);
      if (!box) {
        hasVisibleMeasurement = false;
        return;
      }

      currentBox = { ...box };
      toBox = { ...box };
      fromBox = null;
      hasVisibleMeasurement = true;
      applyBox(pillEl, box);
      pillEl.setAttribute('data-visible', 'true');
    }

    function spawnParticles(origin, dest, now) {
      // Keep max concurrent DOM droplets bounded on rapid clicking
      if (particles.length > 24) {
        const dropCount = particles.length - 12;
        for (let i = 0; i < dropCount; i++) {
          particles[i].el.remove();
        }
        particles.splice(0, dropCount);
      }

      const cWidth = Math.max(container.clientWidth, 40);
      const oCx = origin.x + origin.w * 0.5;
      const oCy = origin.y + origin.h * 0.5;
      const dCx = dest.x + dest.w * 0.5;
      const dCy = dest.y + dest.h * 0.5;
      const dx = dCx - oCx;
      const dy = dCy - oCy;
      const dist = Math.hypot(dx, dy);

      const bridgeCount = dist > 8 ? Math.round(particleCount * 0.42) : 0;
      const burstCount = particleCount - bridgeCount;

      const clampX = (x, r) => {
        if (!scrollable) return x;
        return Math.max(r + 2, Math.min(cWidth - r - 2, x));
      };

      // 1. Bridge droplets arcing from origin pill -> destination pill
      for (let i = 0; i < bridgeCount; i++) {
        const el = document.createElement('span');
        el.className = i % 4 === 1 ? 'gooey-particle gooey-particle--warm' : 'gooey-particle';
        const size = 9 + Math.random() * 8;
        const r = size * 0.5;
        el.style.width = size.toFixed(1) + 'px';
        el.style.height = size.toFixed(1) + 'px';

        const sx = clampX(oCx + (Math.random() - 0.5) * origin.w * 0.55, r);
        const sy = oCy + (Math.random() - 0.5) * origin.h * 0.45;
        const ex = clampX(dCx + (Math.random() - 0.5) * dest.w * 0.5, r);
        const ey = dCy + (Math.random() - 0.5) * dest.h * 0.4;

        const perpX = dist > 1 ? -dy / dist : 0;
        const perpY = dist > 1 ? dx / dist : 1;
        const arc = (Math.random() - 0.5) * spread * 1.5;

        const c1x = clampX(sx + dx * 0.3 + perpX * arc, r);
        const c1y = sy + dy * 0.3 + perpY * arc;
        const c2x = clampX(sx + dx * 0.72 - perpX * arc * 0.55, r);
        const c2y = sy + dy * 0.72 - perpY * arc * 0.55;

        const dur = Math.max(380, Math.min(730, animationTime + (Math.random() - 0.5) * timeVariance));
        const delay = i * 14 + Math.random() * 32;

        fxLayer.appendChild(el);
        particles.push({
          el,
          r,
          mode: 'bridge',
          path: [sx, sy, c1x, c1y, c2x, c2y, ex, ey],
          start: now + delay,
          dur,
          end: now + delay + dur,
          peakScale: 0.95 + Math.random() * 0.35,
        });
      }

      // 2. Organic radial splash droplets erupting around destination pill & re-absorbing
      for (let i = 0; i < burstCount; i++) {
        const el = document.createElement('span');
        el.className = i % 4 === 2 ? 'gooey-particle gooey-particle--warm' : 'gooey-particle';
        const size = 8 + Math.random() * 9;
        const r = size * 0.5;
        el.style.width = size.toFixed(1) + 'px';
        el.style.height = size.toFixed(1) + 'px';

        const angle = (i / Math.max(1, burstCount)) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        // Start near edge of destination pill so metaball neck stretches visibly!
        const edgeX = cos * Math.min(dest.w * 0.38, 42);
        const edgeY = sin * (dest.h * 0.36);
        const sx = clampX(dCx + edgeX * 0.65, r);
        const sy = dCy + edgeY * 0.65;

        const reach = spread * (0.58 + Math.random() * 0.62);
        const mx = clampX(dCx + edgeX + cos * reach, r);
        const my = dCy + edgeY + sin * reach * (scrollable ? 0.88 : 0.95);

        // Gently curve and pull slightly back as droplet shrinks
        const pullBack = i % 2 === 0 ? 0.55 : 0.88;
        const ex = clampX(dCx + edgeX * pullBack + cos * reach * (i % 2 === 0 ? 0.25 : 0.72), r);
        const ey = dCy + edgeY * pullBack + sin * reach * (i % 2 === 0 ? 0.25 : 0.72);

        const dur = Math.max(420, Math.min(740, animationTime + (Math.random() - 0.5) * timeVariance));
        const delay = 25 + Math.random() * 75;

        fxLayer.appendChild(el);
        particles.push({
          el,
          r,
          mode: 'burst',
          path: [sx, sy, mx, my, mx, my, ex, ey],
          start: now + delay,
          dur,
          end: now + delay + dur,
          peakScale: 0.9 + Math.random() * 0.4,
        });
      }
    }

    function tick(now) {
      rafId = 0;

      // Keep target rect synced to live DOM in case fonts/layout shifted slightly
      const liveTarget = activeEl ? measureItem(activeEl) : null;
      if (liveTarget) toBox = liveTarget;

      let pillDone = true;
      if (toBox && fromBox) {
        const t = clamp01((now - pillStart) / pillDuration);
        const e = pillEase(t);
        currentBox = {
          x: fromBox.x + (toBox.x - fromBox.x) * e,
          y: fromBox.y + (toBox.y - fromBox.y) * e,
          w: fromBox.w + (toBox.w - fromBox.w) * e,
          h: fromBox.h + (toBox.h - fromBox.h) * e,
        };
        // Subtle organic liquid stretch at midpoint, 1.0000 at rest
        const stretch = Math.sin(Math.PI * t) * 0.045;
        const movingHoriz = Math.abs(toBox.x - fromBox.x) >= Math.abs(toBox.y - fromBox.y);
        const sx = t < 1 ? (movingHoriz ? 1 + stretch : 1 - stretch * 0.5) : 1;
        const sy = t < 1 ? (movingHoriz ? 1 - stretch * 0.5 : 1 + stretch) : 1;
        applyBox(pillEl, t >= 1 ? toBox : currentBox, sx, sy);
        pillEl.setAttribute('data-visible', 'true');
        if (t < 1) pillDone = false;
        else {
          currentBox = { ...toBox };
          fromBox = null;
        }
      } else if (toBox) {
        currentBox = { ...toBox };
        applyBox(pillEl, toBox);
      }

      // Outgoing tail residue shrinking at origin
      let tailDone = true;
      if (tailEl.hasAttribute('data-visible') && fromBox) {
        const tt = clamp01((now - tailStart) / tailDuration);
        if (tt < 1) {
          const s = 1 - pillEase(tt);
          applyBox(tailEl, fromBox, Math.max(0.05, s * 0.92), Math.max(0.05, s * 0.86));
          tailEl.style.opacity = String((1 - tt).toFixed(3));
          tailDone = false;
        } else {
          tailEl.removeAttribute('data-visible');
          tailEl.style.opacity = '0';
        }
      } else {
        tailEl.removeAttribute('data-visible');
        tailEl.style.opacity = '0';
      }

      // Update flying droplets & remove finished nodes
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (now < p.start) continue;
        if (now >= p.end) {
          p.el.remove();
          particles.splice(i, 1);
          continue;
        }
        const t = clamp01((now - p.start) / p.dur);
        const e = dropEase(t);
        const [x0, y0, x1, y1, x2, y2, x3, y3] = p.path;
        const x = bezier(x0, x1, x2, x3, e) - p.r;
        const y = bezier(y0, y1, y2, y3, e) - p.r;

        // Swell out of pill -> hold liquid bead -> decay smoothly to 0
        const scale =
          t < 0.2
            ? (t / 0.2) * p.peakScale
            : p.peakScale * Math.pow(1 - (t - 0.2) / 0.8, 1.45);

        p.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${Math.max(0, scale).toFixed(3)})`;
      }

      if (!pillDone || !tailDone || particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else if (activeEl) {
        const settled = measureItem(activeEl);
        if (settled) {
          currentBox = { ...settled };
          applyBox(pillEl, settled);
        }
      }
    }

    function animateTo(nextEl, explicitOriginBox) {
      if (REDUCED_QUERY.matches) {
        settleNow(nextEl);
        return;
      }

      syncLayerBounds();
      const dest = measureItem(nextEl);
      if (!dest) {
        activeEl = nextEl;
        hasVisibleMeasurement = false;
        return;
      }

      const origin = explicitOriginBox || (hasVisibleMeasurement && currentBox.w > 0 ? { ...currentBox } : null);
      if (!origin) {
        settleNow(nextEl);
        return;
      }

      activeEl = nextEl;
      hasVisibleMeasurement = true;
      const now = performance.now();

      fromBox = origin;
      toBox = dest;
      pillStart = now;
      pillDuration = 390;

      tailStart = now;
      tailDuration = 260;
      applyBox(tailEl, origin, 0.96, 0.92);
      tailEl.style.opacity = '1';
      tailEl.setAttribute('data-visible', 'true');
      pillEl.setAttribute('data-visible', 'true');

      spawnParticles(origin, dest, now);

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }

      // Deterministic cleanup guarantee so zero particle nodes ever leak even if tab backgrounds
      if (cleanupTimer) clearTimeout(cleanupTimer);
      cleanupTimer = setTimeout(() => {
        cleanupTimer = 0;
        const ts = performance.now();
        for (let i = particles.length - 1; i >= 0; i--) {
          if (ts >= particles[i].end) {
            particles[i].el.remove();
            particles.splice(i, 1);
          }
        }
        if (particles.length === 0 && !rafId && activeEl) {
          const finalBox = measureItem(activeEl);
          if (finalBox) applyBox(pillEl, finalBox);
          tailEl.removeAttribute('data-visible');
          tailEl.style.opacity = '0';
        }
      }, 920);
    }

    function refresh(allowAnimate = true) {
      const visible = isContainerVisible();
      const nextActive = findActiveItem();

      if (!visible) {
        activeEl = nextActive;
        hasVisibleMeasurement = false;
        stopAnimation();
        clearParticles();
        return;
      }

      syncLayerBounds();

      // Special case: Mobile .auto-switch waking up on newly activated #page-chat / #page-mention / #page-chatpool
      if (crossPageAutoSwitch && !hasVisibleMeasurement && nextActive) {
        const now = performance.now();
        if (autoSwitchBridge.fromPage && now - autoSwitchBridge.clickAt < 320) {
          const myPage = nextActive.getAttribute('data-page');
          if (myPage && autoSwitchBridge.fromPage !== myPage) {
            const originLink = container.querySelector(`a[data-page="${autoSwitchBridge.fromPage}"]`);
            const originBox = measureItem(originLink);
            autoSwitchBridge.fromPage = null;
            if (originBox) {
              animateTo(nextActive, originBox);
              return;
            }
          }
        }
        settleNow(nextActive);
        return;
      }

      if (!nextActive) {
        settleNow(null);
        return;
      }

      if (!hasVisibleMeasurement) {
        settleNow(nextActive);
        return;
      }

      if (nextActive !== activeEl) {
        if (allowAnimate) animateTo(nextActive);
        else settleNow(nextActive);
        return;
      }

      // Same active element — keep 0.00px alignment if not mid-flight
      if (!rafId) {
        const box = measureItem(nextActive);
        if (box) {
          currentBox = { ...box };
          applyBox(pillEl, box);
          pillEl.setAttribute('data-visible', 'true');
        }
      }
    }

    // Re-trigger liquid burst even if user clicks the already-active item? Keep subtle settle or burst on change;
    // MutationObserver handles all active class / aria-selected / hidden mutations!
    const mo = new MutationObserver(() => {
      refresh(true);
    });
    mo.observe(container, {
      attributes: true,
      subtree: true,
      childList: true,
      attributeFilter: ['class', 'aria-selected', 'hidden'],
    });

    const ro = new ResizeObserver(() => {
      refresh(false);
    });
    ro.observe(container);
    container.querySelectorAll(itemSelector).forEach((el) => ro.observe(el));

    if (scrollable) {
      container.addEventListener(
        'scroll',
        () => {
          if (!rafId && activeEl && hasVisibleMeasurement) {
            const box = measureItem(activeEl);
            if (box) {
              currentBox = { ...box };
              applyBox(pillEl, box);
            }
          }
        },
        { passive: true }
      );
    }

    refresh(false);

    return { refresh };
  }

  function initDashboardGooeyNav() {
    ensureSvgFilters();
    const controllers = [];

    // 1. Desktop Sidebar Navigation (#tabs:not(.mobile-tabs) -> a[data-page])
    const desktopTabs = document.querySelector('#tabs:not(.mobile-tabs)');
    if (desktopTabs) {
      const ctrl = createGooeyController(desktopTabs, {
        itemSelector: 'a[data-page]',
        isActive: (el) => el.classList.contains('active'),
        particleCount: 15,
        animationTime: 600,
        timeVariance: 280,
        spread: 24,
        scrollable: true,
      });
      if (ctrl) controllers.push(ctrl);
    }

    // 2. Deposit Method Segmented Tabs (.deposit-tabs -> button[role="tab"])
    document.querySelectorAll('.deposit-tabs').forEach((el) => {
      const ctrl = createGooeyController(el, {
        itemSelector: 'button[role="tab"]',
        isActive: (btn) => btn.getAttribute('aria-selected') === 'true',
        particleCount: 14,
        animationTime: 600,
        timeVariance: 280,
        spread: 26,
      });
      if (ctrl) controllers.push(ctrl);
    });

    // 3. Admin Account Filter Chips (.admin-chips -> button[data-admin-filter])
    document.querySelectorAll('.admin-chips').forEach((el) => {
      const ctrl = createGooeyController(el, {
        itemSelector: 'button[data-admin-filter]',
        isActive: (btn) => btn.classList.contains('active'),
        particleCount: 14,
        animationTime: 600,
        timeVariance: 280,
        spread: 24,
      });
      if (ctrl) controllers.push(ctrl);
    });

    // 4. Mobile Auto Switch (.auto-switch -> a[data-page])
    document.querySelectorAll('.auto-switch').forEach((el) => {
      const ctrl = createGooeyController(el, {
        itemSelector: 'a[data-page]',
        isActive: (link, nav) => {
          if (link.classList.contains('active')) return true;
          const page = nav.closest('.page');
          return Boolean(page && page.id === 'page-' + link.getAttribute('data-page'));
        },
        particleCount: 14,
        animationTime: 600,
        timeVariance: 280,
        spread: 24,
        crossPageAutoSwitch: true,
      });
      if (ctrl) controllers.push(ctrl);
    });

    // 5. Mobile 5-Tab Bottom Dock (.mobile-bottom-dock -> a.dock-btn[data-page], excluding #dockMenuToggle)
    document.querySelectorAll('.mobile-bottom-dock').forEach((el) => {
      const ctrl = createGooeyController(el, {
        itemSelector: 'a.dock-btn[data-page]',
        isActive: (link) => link.classList.contains('active'),
        particleCount: 14,
        animationTime: 600,
        timeVariance: 280,
        spread: 26,
      });
      if (ctrl) controllers.push(ctrl);
    });

    const syncAll = (animate = false) => {
      for (const ctrl of controllers) ctrl.refresh(animate);
    };

    // Observe page visibility & topbar dropdown changes so newly revealed tabs align immediately
    const mainEl = document.querySelector('main');
    if (mainEl) {
      const pageObserver = new MutationObserver(() => syncAll(true));
      pageObserver.observe(mainEl, {
        attributes: true,
        subtree: false,
        childList: false,
      });
      document.querySelectorAll('main > .page').forEach((page) => {
        pageObserver.observe(page, {
          attributes: true,
          attributeFilter: ['class', 'hidden'],
        });
      });
    }

    const topbar = document.querySelector('.topbar');
    if (topbar) {
      new MutationObserver(() => syncAll(false)).observe(topbar, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    window.addEventListener('resize', () => syncAll(false), { passive: true });
    window.addEventListener('dashboard-home-ready', () => syncAll(false));
    document.fonts?.ready?.then(() => syncAll(false));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboardGooeyNav, { once: true });
  } else {
    initDashboardGooeyNav();
  }
})();
