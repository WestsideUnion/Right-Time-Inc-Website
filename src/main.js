import { initSharedLayout } from './common.js';
import { buildWhatsAppLink, submitAppointmentRequest } from './utils/booking.js';

const { mobileDrawer } = initSharedLayout();

// =========================================================================
// WATCH & JEWELRY SERVICES
// =========================================================================
const SERVICES = [
  {
    title: 'Mechanical Overhaul',
    price: 'From $295 CAD',
    time: 'Turnaround: 2–4 Weeks · 18-Month Warranty',
    desc: 'Complete movement disassembly, ultrasonic cleaning, Swiss synthetic oiling, and five-position timing regulation.'
  },
  {
    title: 'Quartz Movement Repair',
    price: 'Upon Inspection',
    time: '18-Month Warranty',
    desc: 'Quartz calibre diagnosis, circuit and coil testing, movement repair or replacement, and precision timing verification.'
  },
  {
    title: 'Battery & Pressure Reseal',
    price: 'From $25 CAD',
    time: 'Same-Day Express · 1-Year Battery Warranty',
    desc: 'Swiss silver-oxide cell replacement, optional silicone gasket renewal, and 10 ATM dry-vacuum water-resistance verification.',
    tiers: [
      ['Battery Only', 'From $25 CAD'],
      ['With Pressure Reseal', 'From $45 CAD']
    ]
  },
  {
    title: 'Crystal & Refinishing',
    price: 'From $55 CAD',
    time: 'Turnaround: 3–7 Business Days',
    desc: 'Mineral or anti-reflective sapphire crystal replacement, plus factory-angle satin brushing and mirror bevel lapping.',
    tiers: [
      ['Mineral Crystal', 'From $55 CAD'],
      ['Anti-Reflective Sapphire Crystal', 'From $120 CAD'],
      ['Refinishing', 'From $120 CAD']
    ]
  },
  {
    title: 'Fine Jewelry Repair',
    price: 'From $65 CAD',
    time: 'Turnaround: 2–5 Business Days',
    desc: '14K/18K gold and platinum ring sizing, claw retipping, micro-laser chain soldering, and rhodium refinishing.'
  }
];

const svcBookBtn = document.getElementById('svc-book-btn');
const svcTiersEl = document.getElementById('svc-tiers');

document.querySelectorAll('.svc-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const s = SERVICES[Number(btn.dataset.svc || 0)];
    document.querySelectorAll('.svc-pill').forEach((b) => {
      b.className = b === btn
        ? 'svc-pill lg-pill-active px-3.5 py-2 rounded-full text-[12px]'
        : 'svc-pill lg-pill px-3.5 py-2 rounded-full text-[12px] font-normal';
    });
    document.getElementById('svc-title').textContent = s.title;
    document.getElementById('svc-price').textContent = s.price;
    document.getElementById('svc-time').textContent = s.time;
    document.getElementById('svc-desc').textContent = s.desc;
    if (svcTiersEl) {
      svcTiersEl.innerHTML = '';
      if (s.tiers && s.tiers.length > 0) {
        s.tiers.forEach(([label, tierPrice]) => {
          const li = document.createElement('li');
          li.className = 'flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl pill-subtle';
          const nameSpan = document.createElement('span');
          nameSpan.className = 'text-muted font-light';
          nameSpan.textContent = label;
          const priceSpan = document.createElement('span');
          priceSpan.className = 'font-medium tabular-nums shrink-0';
          priceSpan.textContent = tierPrice;
          li.append(nameSpan, priceSpan);
          svcTiersEl.appendChild(li);
        });
        svcTiersEl.classList.remove('hidden');
      } else {
        svcTiersEl.classList.add('hidden');
      }
    }
    if (svcBookBtn) svcBookBtn.dataset.openAppt = `${s.title} (${s.price})`;
  });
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
      'Our Union Station  uses precision fiber-laser engraving for clean depth on 316L stainless steel, sterling silver, 18K gold, and crystal — inscribing crisp Sans, italic Script, or Roman capitals without applying mechanical torque to the movement inside.',
      'Visit our dedicated Engraving Studio page to calculate your instant online quote and book your drop-off or same-week turnaround with our team.'
    ]
  }
];

const blogModal = document.getElementById('blog-modal');
const blogBodyEl = document.getElementById('blog-modal-body');
const blogCtaBtn = document.getElementById('blog-modal-cta');
let activeBlogCtaService = ' Drop-Off / Consultation';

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
//  APPOINTMENT MODAL (RESEND EMAIL API + WHATSAPP BUSINESS)
// =========================================================================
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
  dateInput.min = new Date().toISOString().split('T')[0];
}

function syncWhatsAppLink() {
  if (!apptWhatsappBtn) return;
  apptWhatsappBtn.href = buildWhatsAppLink({
    name: nameInput?.value.trim(),
    contact: contactInput?.value.trim(),
    preferredDate: dateInput?.value,
    preferredTime: timeInput?.value,
    note: noteInput?.value.trim() || ' Watch / Jewelry Consultation'
  });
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
    const data = await submitAppointmentRequest(payload);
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
