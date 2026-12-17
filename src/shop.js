import { initSharedLayout } from './common.js';

const { watchController, mobileDrawer } = initSharedLayout();

const shopStatusEl = document.getElementById('lightspeed-status');
const storeMountEl = document.getElementById('my-store-108509540');

function openLightspeedBrand(brand) {
  if (window.Ecwid && typeof window.Ecwid.openPage === 'function') {
    try {
      if (brand) {
        window.Ecwid.openPage('search', { keyword: brand });
      } else {
        window.Ecwid.openPage('category', { id: 0 });
      }
      return;
    } catch {
      // Fallback to hash routing if Ecwid API isn't ready
    }
  }
  if (brand) {
    window.location.hash = `!/~/search/keywords=${encodeURIComponent(brand)}`;
  }
}

const hideLightspeedStatus = () => {
  if (shopStatusEl) shopStatusEl.classList.add('hidden');
  setTimeout(() => watchController?.updateScrollTarget(), 250);
};

if (storeMountEl && storeMountEl.children.length > 0) {
  hideLightspeedStatus();
} else if (storeMountEl) {
  const observer = new MutationObserver(() => {
    if (storeMountEl.children.length > 0) {
      hideLightspeedStatus();
      observer.disconnect();
    }
  });
  observer.observe(storeMountEl, { childList: true });
}

window.ecwid_onBodyDone = hideLightspeedStatus;

// Apply initial ?brand= filter if user clicked a brand pill on the landing page
const initialBrand = new URLSearchParams(window.location.search).get('brand') || '';

const onEcwidReady = () => {
  hideLightspeedStatus();
  if (initialBrand) {
    openLightspeedBrand(initialBrand);
  }
};

if (window.Ecwid?.OnAPILoaded) {
  window.Ecwid.OnAPILoaded.add(onEcwidReady);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    mobileDrawer?.classList.add('hidden');
  }
});
