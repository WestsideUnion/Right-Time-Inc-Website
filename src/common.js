import './styles/main.css';
import { initCalibreWatch } from './watch/calibre52.js';
import { getTorontoTime } from './utils/torontoTime.js';

/**
 * Initializes shared site-wide features across landing and shop pages:
 * - 3D Calibre 5.2 Watch background canvas & Night Lume / Dark Studio toggles
 * - Live Toronto EST/EDT clock & boutique open/closed badge
 * - Mobile navigation drawer
 */
export function initSharedLayout() {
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

  return { watchController, mobileDrawer };
}
