import './styles/main.css';
import { inject as injectAnalytics } from '@vercel/analytics';
import { initCalibreWatch } from './watch/calibre52.js';
import { getTorontoTime } from './utils/torontoTime.js';

/**
 * Mounts a floating Liquid Glass "Back to Top" button across all pages.
 */
function initBackToTop() {
  if (document.getElementById('back-to-top-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'back-to-top-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Back to top');
  btn.className =
    'fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-30 lg-btn-secondary h-10 px-3.5 rounded-full gap-1.5 text-[12px] font-medium opacity-0 translate-y-3 pointer-events-none transition-all duration-300';
  btn.innerHTML = `
    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
    </svg>
    <span class="hidden sm:inline">Top</span>
  `;

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.body.appendChild(btn);

  const toggleVisibility = () => {
    const visible = window.scrollY > 240;
    btn.classList.toggle('opacity-0', !visible);
    btn.classList.toggle('translate-y-3', !visible);
    btn.classList.toggle('pointer-events-none', !visible);
    btn.classList.toggle('opacity-100', visible);
    btn.classList.toggle('translate-y-0', visible);
    btn.classList.toggle('pointer-events-auto', visible);
  };

  toggleVisibility();
  window.addEventListener('scroll', toggleVisibility, { passive: true });
}

/**
 * Initializes shared site-wide features across all pages:
 * - 3D Calibre 5.2 Watch background canvas & Night Lume / Dark Studio toggles
 * - Live Toronto EST/EDT clock & boutique open/closed badge
 * - Mobile navigation drawer
 * - Floating Back to Top Liquid Glass button
 * - Vercel Web Analytics initialization
 */
export function initSharedLayout() {
  injectAnalytics();

  const syncThemeUI = ({ isNightLume }) => {
    document.getElementById('lume-icon-sun')?.classList.toggle('hidden', !isNightLume);
    document.getElementById('lume-icon-moon')?.classList.toggle('hidden', isNightLume);

    const lbl = document.getElementById('lume-label');
    if (lbl) lbl.textContent = isNightLume ? 'Lume Active' : 'Night Lume';

    const navDot = document.getElementById('lume-dot');
    if (navDot) {
      navDot.className = isNightLume
        ? 'w-2 h-2 rounded-full bg-[#39FF5A] shadow-[0_0_10px_#39FF5A] transition-all'
        : 'w-2 h-2 rounded-full bg-emerald-500/60 transition-all';
    }
  };

  const watchController = initCalibreWatch({
    canvas: document.getElementById('watch-bg-canvas'),
    readoutEl: document.getElementById('disassemble-readout'),
    onThemeChange: syncThemeUI
  });

  document.getElementById('lume-toggle-btn')?.addEventListener('click', () => watchController?.toggleNightLume());

  function refreshBoutiqueBadge() {
    const { hours, minutes, seconds, tzName, isOpen } = getTorontoTime();
    const dot = document.getElementById('est-status-dot');
    const txt = document.getElementById('est-status-text');
    const heroClock = document.getElementById('hero-est-clock');
    const h12 = hours % 12 || 12;
    const ampm = hours >= 12 ? 'PM' : 'AM';

    if (dot && txt) {
      dot.className = isOpen
        ? 'w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse'
        : 'w-1.5 h-1.5 rounded-full bg-amber-500';
      txt.textContent = `${isOpen ? 'Open Now' : 'Closed'} · ${h12}:${String(minutes).padStart(2, '0')} ${ampm} ${tzName}`;
    }
    if (heroClock) {
      heroClock.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${tzName}`;
    }
  }

  refreshBoutiqueBadge();
  setInterval(refreshBoutiqueBadge, 1000);

  const mobileBtn = document.getElementById('mobile-nav-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  mobileBtn?.addEventListener('click', () => {
    const isHidden = mobileDrawer?.classList.toggle('hidden');
    mobileBtn.setAttribute('aria-expanded', String(!isHidden));
  });
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer?.classList.add('hidden');
      mobileBtn?.setAttribute('aria-expanded', 'false');
    });
  });

  initBackToTop();

  return { watchController, mobileDrawer };
}
