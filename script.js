(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // 1. Live clinic status (Guaratinguetá/SP - America/Sao_Paulo)
  function updateLiveStatus() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const day = dayMap[map.weekday] ?? now.getDay();
    const mins = Number(map.hour) * 60 + Number(map.minute);

    let open = false;
    let label = 'FECHADO AGORA';

    if (day === 1) {
      if (mins >= 480 && mins < 1170) {
        open = true;
        label = 'ABERTO AGORA · ATÉ 19H30';
      } else {
        label = mins < 480 ? 'ABRE HOJE ÀS 08H' : 'ABRE TERÇA ÀS 08H';
      }
    } else if (day >= 2 && day <= 5) {
      if (mins >= 480 && mins < 1140) {
        open = true;
        label = 'ABERTO AGORA · ATÉ 19H';
      } else {
        label = mins < 480 ? 'ABRE HOJE ÀS 08H' : (day === 5 ? 'ABRE SÁBADO 08H30' : 'ABRE AMANHÃ ÀS 08H');
      }
    } else if (day === 6) {
      if (mins >= 510 && mins < 780) {
        open = true;
        label = 'ABERTO AGORA · ATÉ 13H';
      } else {
        label = mins < 510 ? 'ABRE HOJE ÀS 08H30' : 'ABRE SEGUNDA 08H';
      }
    } else {
      label = 'FECHADO · ABRE SEGUNDA 08H';
    }

    [
      { box: $('#liveStatusPill'), txt: $('#liveStatusText') },
      { box: $('#hoursStatusBadge'), txt: $('#hoursStatusText') }
    ].forEach(({ box, txt }) => {
      if (!box || !txt) return;
      box.classList.toggle('is-open', open);
      box.classList.toggle('is-closed', !open);
      txt.textContent = label;
    });

    $$('#hoursList li').forEach((li) => {
      li.classList.toggle('is-today', Number(li.dataset.day) === day);
    });
  }

  // 2. Scroll progress & header elevation
  const header = $('#siteHeader');
  const progress = $('#scrollProgress');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progress && docH > 0) {
        progress.style.width = `${Math.min(100, (y / docH) * 100)}%`;
      }
      if (header) {
        header.classList.toggle('is-scrolled', y > 24);
      }
      ticking = false;
    });
  }

  // 3. Scroll reveal with catch-up
  function initReveal() {
    const els = $$('.reveal');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const checkVisible = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      els.forEach((el) => {
        if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < vh * 0.96) {
          el.classList.add('is-in');
        }
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );
    els.forEach((el) => io.observe(el));
    window.addEventListener('scroll', checkVisible, { passive: true });
    window.addEventListener('hashchange', () => setTimeout(checkVisible, 60));
    checkVisible();
  }

  // 4. Protocol steps highlight
  function initProtocolSteps() {
    const steps = $$('#protocolSteps .step-card');
    steps.forEach((btn) => {
      btn.addEventListener('click', () => {
        steps.forEach((s) => s.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });
  }

  // 5. Filterable Specialties
  function initFilter() {
    const filterBtns = $$('.filter-btn');
    const cards = $$('#specCards .spec-card');

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        cards.forEach((card) => {
          const show = cat === 'all' || card.dataset.cat === cat;
          card.classList.toggle('is-hidden', !show);
          if (show) card.classList.add('is-in');
        });
      });
    });
  }

  // 6. Smart WhatsApp Scheduler
  function initScheduler() {
    const state = {
      name: '',
      spec: 'Implantes & Carga Imediata',
      time: 'Manhã (08h às 12h)'
    };

    const nameInput = $('#patientName');
    const preview = $('#waPreview');
    const waBtn = $('#waSendBtn');
    const specBtns = $$('#specGroup .pill-opt');
    const timeBtns = $$('#timeGroup .pill-opt');

    function updateMessage() {
      const intro = state.name.trim()
        ? `Olá! Me chamo ${state.name.trim()}, vi`
        : 'Olá! Vi';
      const msg = `${intro} o site da Odontoart Guaratinguetá e gostaria de agendar uma avaliação para ${state.spec}, com preferência no período: ${state.time}.`;
      if (preview) preview.textContent = `Prévia da mensagem: "${msg}"`;
      if (waBtn) {
        waBtn.href = `https://wa.me/5512997888512?text=${encodeURIComponent(msg)}`;
      }
    }

    function pickSpecialty(val) {
      if (!val) return;
      state.spec = val;
      specBtns.forEach((b) => b.classList.toggle('is-selected', b.dataset.val === val));
      updateMessage();
    }

    $$('[data-pick]').forEach((el) => {
      el.addEventListener('click', () => pickSpecialty(el.dataset.pick));
    });

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        state.name = nameInput.value;
        updateMessage();
      });
    }

    specBtns.forEach((b) => {
      b.addEventListener('click', () => pickSpecialty(b.dataset.val));
    });

    timeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        timeBtns.forEach((o) => o.classList.remove('is-selected'));
        b.classList.add('is-selected');
        state.time = b.dataset.val;
        updateMessage();
      });
    });

    updateMessage();
  }

  // 7. Mobile Drawer
  function initDrawer() {
    const drawer = $('#mobileDrawer');
    const openBtn = $('#menuToggle');
    const closeBtn = $('#menuClose');
    if (!drawer || !openBtn || !closeBtn) return;

    const setOpen = (open) => {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      openBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };

    openBtn.addEventListener('click', () => setOpen(true));
    closeBtn.addEventListener('click', () => setOpen(false));
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) setOpen(false);
    });
    $$('.drawer__link', drawer).forEach((l) => l.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false);
    });
  }

  // 8. Toast, Clipboard & Back to Top
  let toastTimer = null;
  function showToast(msg) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function initExtras() {
    const copyBtn = $('#copyAddrBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const addr = 'Rua Monsenhor Filippo, 306 - Centro, Guaratinguetá - SP, 12501-410';
        try {
          await navigator.clipboard.writeText(addr);
          showToast('Endereço copiado para a área de transferência.');
        } catch {
          showToast(addr);
        }
      });
    }

    const backTop = $('#backTopBtn');
    if (backTop) {
      backTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      });
    }
  }

  updateLiveStatus();
  setInterval(updateLiveStatus, 60000);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  initReveal();
  initProtocolSteps();
  initFilter();
  initScheduler();
  initDrawer();
  initExtras();
})();
