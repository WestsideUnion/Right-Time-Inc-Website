import './styles/main.css';
import { initCalibreWatch } from './watch/calibre52.js';
import { getTorontoTime } from './utils/torontoTime.js';

// =========================================================================
// THEME & 3D WATCH ENGINE INITIALIZATION
// =========================================================================
const syncThemeUI = ({ isNightLume, darkActive }) => {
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

  const heroLumeTxt = document.getElementById('hero-lume-text');
  if (heroLumeTxt) heroLumeTxt.textContent = isNightLume ? 'Daylight View' : 'Test Night Lume';

  const heroLumeDot = document.getElementById('hero-lume-dot');
  if (heroLumeDot) {
    heroLumeDot.className = isNightLume
      ? 'w-1.5 h-1.5 rounded-full bg-[#39FF5A] shadow-[0_0_8px_#39FF5A]'
      : 'w-1.5 h-1.5 rounded-full bg-emerald-500';
  }

  const studioPill = document.getElementById('hero-studio-pill');
  if (studioPill) studioPill.textContent = darkActive ? 'Alabaster Backdrop' : 'Dark Studio';
};

const watchController = initCalibreWatch({
  canvas: document.getElementById('watch-bg-canvas'),
  readoutEl: document.getElementById('disassemble-readout'),
  onThemeChange: syncThemeUI
});

document.getElementById('lume-toggle-btn')?.addEventListener('click', () => watchController?.toggleNightLume());
document.getElementById('hero-lume-pill')?.addEventListener('click', () => watchController?.toggleNightLume());
document.getElementById('hero-studio-pill')?.addEventListener('click', () => watchController?.toggleStudioBackdrop());

// =========================================================================
// LIVE TORONTO BOUTIQUE CLOCK & OPEN/CLOSED BADGE
// =========================================================================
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

// =========================================================================
// MOBILE NAVIGATION DRAWER
// =========================================================================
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

// =========================================================================
// SHOP ONLINE — LIGHTSPEED ECOM (STORE ID 108509540) + BRAND FILTERING
// =========================================================================
const shopCard = document.getElementById('shop-card');
const shopExpandBtn = document.getElementById('shop-expand-btn');
const shopStatusEl = document.getElementById('lightspeed-status');
const brandPills = document.querySelectorAll('.brand-pill');
let isShopExpanded = false;

function setShopExpanded(expand) {
  isShopExpanded = expand;
  if (!shopCard) return;
  shopCard.classList.toggle('is-expanded', expand);
  shopCard.classList.toggle('max-w-[460px]', !expand);
  shopCard.classList.toggle('max-w-5xl', expand);
  if (shopExpandBtn) {
    shopExpandBtn.textContent = expand ? 'Compact View' : 'Expand Catalog';
  }
  setTimeout(() => watchController?.updateScrollTarget(), 360);
}

shopExpandBtn?.addEventListener('click', () => setShopExpanded(!isShopExpanded));

function openLightspeedSearch(keyword) {
  setShopExpanded(true);
  if (window.Ecwid && typeof window.Ecwid.openPage === 'function') {
    try {
      if (keyword) {
        window.Ecwid.openPage('search', { keyword });
      } else {
        window.Ecwid.openPage('category', { id: 0 });
      }
      return;
    } catch {
      // Fallback to hash routing if Ecwid API isn't ready
    }
  }
  if (keyword) {
    window.location.hash = `!/~/search/keywords=${encodeURIComponent(keyword)}`;
  }
}

brandPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const brand = pill.dataset.brand || '';
    brandPills.forEach((p) => {
      const active = p === pill;
      p.className = active
        ? 'brand-pill px-3 py-1 rounded-full bg-ink text-alabaster dark:bg-white dark:text-obsidian text-[11px] font-medium transition-all'
        : 'brand-pill px-3 py-1 rounded-full pill-subtle text-[11px] font-normal hover:opacity-80 transition-all';
    });
    openLightspeedSearch(brand);
  });
});

// Hide loading indicator once Lightspeed/Ecwid mounts content
const storeMountEl = document.getElementById('my-store-108509540');
const hideLightspeedStatus = () => {
  if (shopStatusEl) shopStatusEl.classList.add('hidden');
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
if (window.Ecwid?.OnAPILoaded) {
  window.Ecwid.OnAPILoaded.add(hideLightspeedStatus);
}

// =========================================================================
// WATCH & JEWELRY SERVICES
// =========================================================================
const SERVICES = [
  {
    title: 'Mechanical Overhaul',
    price: 'From $295 CAD',
    time: 'Turnaround: 2–4 Weeks · 12-Mo Warranty',
    desc: 'Complete movement disassembly, ultrasonic cleaning, Swiss synthetic oiling, and five-position timing regulation.'
  },
  {
    title: 'Battery & Pressure Reseal',
    price: 'From $45 CAD',
    time: 'Turnaround: Same-Day Concourse Express',
    desc: 'Swiss silver-oxide cell replacement, silicone gasket renewal, and 10 ATM dry-vacuum water-resistance verification.'
  },
  {
    title: 'Crystal & Refinishing',
    price: 'From $120 CAD',
    time: 'Turnaround: 3–7 Business Days',
    desc: 'Anti-reflective sapphire crystal replacement paired with factory-angle satin brushing and mirror bevel lapping.'
  },
  {
    title: 'Fine Jewelry Repair',
    price: 'From $65 CAD',
    time: 'Turnaround: 2–5 Business Days',
    desc: '14K/18K gold and platinum ring sizing, claw retipping, micro-laser chain soldering, and rhodium refinishing.'
  }
];

const svcBookBtn = document.getElementById('svc-book-btn');

document.querySelectorAll('.svc-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const s = SERVICES[Number(btn.dataset.svc || 0)];
    document.querySelectorAll('.svc-pill').forEach((b) => {
      b.className = b === btn
        ? 'svc-pill px-3.5 py-2 rounded-full bg-ink text-alabaster dark:bg-white dark:text-obsidian text-[12px] font-medium transition-all'
        : 'svc-pill px-3.5 py-2 rounded-full pill-subtle text-[12px] font-normal text-muted hover:text-current transition-all';
    });
    document.getElementById('svc-title').textContent = s.title;
    document.getElementById('svc-price').textContent = s.price;
    document.getElementById('svc-time').textContent = s.time;
    document.getElementById('svc-desc').textContent = s.desc;
    if (svcBookBtn) svcBookBtn.dataset.openAppt = `${s.title} (${s.price})`;
  });
});

// =========================================================================
// CUSTOMIZATION SERVICES — LIVE ENGRAVING PREVIEW + BOOKING HANDOFF
// =========================================================================
const engInput = document.getElementById('engrave-input');
const engText = document.getElementById('engrave-preview-text');
const engSvg = document.getElementById('engrave-svg');
let selectedEngFont = 'Sans';
let selectedEngFinish = '316L Steel';

engInput?.addEventListener('input', () => {
  if (engText) engText.textContent = engInput.value.trim() || ' ';
});

document.querySelectorAll('.eng-finish-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedEngFinish = btn.textContent.trim();
    document.querySelectorAll('.eng-finish-btn').forEach((b) => {
      b.className = b === btn
        ? 'eng-finish-btn px-2.5 py-1 rounded-full border hairline font-medium'
        : 'eng-finish-btn px-2.5 py-1 rounded-full pill-subtle text-muted';
    });
    if (engSvg) engSvg.style.color = btn.dataset.finish;
  });
});

document.querySelectorAll('.eng-font-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.font;
    selectedEngFont = btn.textContent.trim();
    document.querySelectorAll('.eng-font-btn').forEach((b) => {
      b.className = b === btn
        ? 'eng-font-btn px-3 py-1 rounded-full bg-ink text-alabaster dark:bg-white dark:text-obsidian transition-all'
        : 'eng-font-btn px-3 py-1 rounded-full text-muted transition-all';
    });
    if (engText) {
      engText.classList.remove('eng-sans', 'eng-script', 'eng-roman');
      engText.classList.add(`eng-${f}`);
      engText.setAttribute('font-size', f === 'script' ? '13' : f === 'roman' ? '9.5' : '11');
    }
  });
});

document.getElementById('engrave-book-btn')?.addEventListener('click', () => {
  const inscription = engInput?.value.trim() || 'Custom inscription';
  openAppointmentModal(
    `Caseback Engraving — "${inscription}" (${selectedEngFont}, ${selectedEngFinish})`
  );
});

// =========================================================================
// BLOG JOURNAL MODAL (FULL ARTICLES)
// =========================================================================
const POSTS = [
  {
    kicker: 'Horology · 4 min read',
    title: 'Inside an 18,000 vph Hand-Wound Overhaul',
    ctaService: 'Mechanical Overhaul (From $295 CAD)',
    paragraphs: [
      'In a classic 2.5 Hz hand-wound calibre, the 15-tooth club escape wheel impulses the ruby pallet stones five times per second — 18,000 vibrations per hour. Every tick relies on microscopic oil reservoirs held inside synthetic ruby jewel bearings.',
      'Over 4–6 years of daily wear, synthetic oils migrate or oxidize, increasing friction across the mainspring barrel, centre wheel, and balance pivots. At our Union Station bench, we perform a complete teardown of every bridge, gear, and keyless lever.',
      'Each component is ultrasonically cleaned in three specialized baths, inspected under 40× stereo magnification, lubricated with Swiss Moebius oils to factory tolerances, and regulated across five positions on a Witschi ChronoScope before final casing and dry-vacuum pressure verification.'
    ]
  },
  {
    kicker: 'Care · 3 min read',
    title: 'Protecting Watch Gaskets in Toronto Winters',
    ctaService: 'Battery & Pressure Reseal (From $45 CAD)',
    paragraphs: [
      'Stepping from −15°C Front Street air into the heated Union Station concourse subjects a watch case to sudden thermal expansion and contraction. Over time, temperature cycling hardens nitrile and silicone gaskets around the caseback, crystal, and crown tube.',
      'Even a hairline compression gap lets microscopic condensation enter the dial side when a cold watch meets warm indoor humidity — leading to fogging under the sapphire crystal or corrosion on steel pinions.',
      'We recommend an annual 10 ATM dry-vacuum pressure test. Our express Union Station service inspects your seals, lubricates or replaces worn gaskets, and tests water resistance without ever exposing your movement to moisture.'
    ]
  },
  {
    kicker: 'Bespoke · 3 min read',
    title: 'Guide to Corporate & Milestone Engravings',
    ctaService: 'Bespoke Caseback Engraving',
    paragraphs: [
      'A milestone watch marks a career anniversary, wedding, or graduation for decades. Choosing the right engraving style ensures the message stays crisp and balanced against the curvature of the caseback.',
      'Our Union Station atelier uses precision fiber-laser engraving for clean depth on 316L stainless steel, Grade 5 titanium, and 18K gold — inscribing crisp Sans, italic Script, or Roman capitals without applying mechanical torque to the movement inside.',
      'Use our live caseback preview above to test your initials, date, or corporate emblem, then book a drop-off or same-week turnaround with our team.'
    ]
  }
];

const blogModal = document.getElementById('blog-modal');
const blogBodyEl = document.getElementById('blog-modal-body');
const blogCtaBtn = document.getElementById('blog-modal-cta');
let activeBlogCtaService = 'Atelier Drop-Off / Consultation';

function closeBlogModal() {
  blogModal?.classList.add('hidden');
}

document.querySelectorAll('.blog-row').forEach((row) => {
  row.addEventListener('click', () => {
    const p = POSTS[Number(row.dataset.post || 0)];
    document.getElementById('blog-modal-kicker').textContent = p.kicker;
    document.getElementById('blog-modal-title').textContent = p.title;
    if (blogBodyEl) {
      blogBodyEl.innerHTML = '';
      p.paragraphs.forEach((text) => {
        const para = document.createElement('p');
        para.textContent = text;
        blogBodyEl.appendChild(para);
      });
    }
    activeBlogCtaService = p.ctaService;
    blogModal?.classList.remove('hidden');
  });
});

blogCtaBtn?.addEventListener('click', () => {
  closeBlogModal();
  openAppointmentModal(activeBlogCtaService);
});
document.getElementById('blog-modal-close')?.addEventListener('click', closeBlogModal);
blogModal?.addEventListener('click', (e) => {
  if (e.target === blogModal) closeBlogModal();
});

// =========================================================================
// ATELIER APPOINTMENT MODAL (RESEND EMAIL API + WHATSAPP BUSINESS)
// =========================================================================
const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '14169776565').replace(/\D/g, '');
const apptModal = document.getElementById('appt-modal');
const apptForm = document.getElementById('concierge-form');
const apptSubmitBtn = document.getElementById('concierge-submit');
const apptConfirmEl = document.getElementById('concierge-confirm');
const apptErrorEl = document.getElementById('concierge-error');
const apptWhatsappBtn = document.getElementById('appt-whatsapp-btn');

const nameInput = document.getElementById('concierge-name');
const contactInput = document.getElementById('concierge-contact');
const dateInput = document.getElementById('concierge-date');
const timeInput = document.getElementById('concierge-time');
const noteInput = document.getElementById('concierge-note');

if (dateInput) {
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
}

function buildWhatsAppUrl() {
  const name = nameInput?.value.trim() || 'Guest';
  const contact = contactInput?.value.trim();
  const date = dateInput?.value;
  const windowSlot = timeInput?.value;
  const note = noteInput?.value.trim() || 'Atelier Watch / Jewelry Consultation';

  const lines = [
    'Hello Right Time Inc. (Union Station),',
    `I would like to book an appointment:`,
    `• Service / Inquiry: ${note}`,
    `• Name: ${name}`
  ];
  if (contact) lines.push(`• Contact: ${contact}`);
  if (date) lines.push(`• Preferred Date: ${date}${windowSlot ? ` (${windowSlot})` : ''}`);

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function syncWhatsAppLink() {
  if (apptWhatsappBtn) {
    apptWhatsappBtn.href = buildWhatsAppUrl();
  }
}

[nameInput, contactInput, dateInput, timeInput, noteInput].forEach((el) => {
  el?.addEventListener('input', syncWhatsAppLink);
  el?.addEventListener('change', syncWhatsAppLink);
});

function openAppointmentModal(prefillNote) {
  if (noteInput && prefillNote) noteInput.value = prefillNote;
  apptConfirmEl?.classList.add('hidden');
  apptErrorEl?.classList.add('hidden');
  syncWhatsAppLink();
  apptModal?.classList.remove('hidden');
  setTimeout(() => nameInput?.focus(), 40);
}

function closeAppointmentModal() {
  apptModal?.classList.add('hidden');
}

document.querySelectorAll('[data-open-appt]').forEach((btn) => {
  btn.addEventListener('click', () => openAppointmentModal(btn.dataset.openAppt));
});

document.getElementById('appt-modal-close')?.addEventListener('click', closeAppointmentModal);
apptModal?.addEventListener('click', (e) => {
  if (e.target === apptModal) closeAppointmentModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAppointmentModal();
    closeBlogModal();
    mobileDrawer?.classList.add('hidden');
    if (isShopExpanded) setShopExpanded(false);
  }
});

apptForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  apptConfirmEl?.classList.add('hidden');
  apptErrorEl?.classList.add('hidden');

  const payload = {
    name: nameInput?.value.trim() || '',
    contact: contactInput?.value.trim() || '',
    preferredDate: dateInput?.value || '',
    preferredTime: timeInput?.value || '',
    note: noteInput?.value.trim() || ''
  };

  if (apptSubmitBtn) {
    apptSubmitBtn.disabled = true;
    apptSubmitBtn.textContent = 'Sending…';
  }

  try {
    const res = await fetch('/api/appointment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not submit via email right now.');
    }

    if (apptConfirmEl) {
      apptConfirmEl.textContent = data.message || 'Confirmed — our Union Station watchmaker will reply shortly.';
      apptConfirmEl.classList.remove('hidden');
    }
    apptForm.reset();
    syncWhatsAppLink();
  } catch (err) {
    if (apptErrorEl) {
      apptErrorEl.textContent = `${err.message} You can also send this request instantly via WhatsApp below.`;
      apptErrorEl.classList.remove('hidden');
    }
  } finally {
    if (apptSubmitBtn) {
      apptSubmitBtn.disabled = false;
      apptSubmitBtn.textContent = 'Send Email Request';
    }
  }
});
