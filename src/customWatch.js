import { initSharedLayout } from './common.js';
import { buildWhatsAppLink, submitAppointmentRequest } from './utils/booking.js';

const { mobileDrawer } = initSharedLayout();

const programSelect = document.getElementById('cw-program');
const sourcingSelect = document.getElementById('cw-sourcing');
const nameInput = document.getElementById('cw-name');
const contactInput = document.getElementById('cw-contact');
const dateInput = document.getElementById('cw-date');
const timeInput = document.getElementById('cw-time');
const visionInput = document.getElementById('cw-vision');

const form = document.getElementById('custom-watch-form');
const emailBtn = document.getElementById('cw-email-btn');
const whatsappBtn = document.getElementById('cw-whatsapp-btn');
const confirmEl = document.getElementById('cw-confirm');
const errorEl = document.getElementById('cw-error');
const tierBtns = document.querySelectorAll('.cw-tier-btn');

if (dateInput) {
  dateInput.min = new Date().toISOString().split('T')[0];
}

function getSummary() {
  return `${programSelect?.value || ''} · ${sourcingSelect?.value || ''}`;
}

function syncWhatsApp() {
  if (!whatsappBtn) return;
  whatsappBtn.href = buildWhatsAppLink({
    name: nameInput?.value.trim(),
    contact: contactInput?.value.trim(),
    preferredDate: dateInput?.value,
    preferredTime: timeInput?.value,
    serviceType: 'Custom Watch Design',
    quoteSummary: getSummary(),
    note: visionInput?.value.trim() || 'Interested in designing a custom watch'
  });
}

tierBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.tier || '';
    if (programSelect) programSelect.value = val;
    tierBtns.forEach((b) => {
      b.classList.toggle('ring-1', b === btn);
      b.classList.toggle('ring-current/25', b === btn);
    });
    syncWhatsApp();
  });
});

[programSelect, sourcingSelect, nameInput, contactInput, dateInput, timeInput, visionInput].forEach((el) => {
  el?.addEventListener('input', syncWhatsApp);
  el?.addEventListener('change', syncWhatsApp);
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  confirmEl?.classList.add('hidden');
  errorEl?.classList.add('hidden');

  if (emailBtn) {
    emailBtn.disabled = true;
    emailBtn.textContent = 'Sending…';
  }

  try {
    const data = await submitAppointmentRequest({
      name: nameInput?.value.trim() || '',
      contact: contactInput?.value.trim() || '',
      preferredDate: dateInput?.value || '',
      preferredTime: timeInput?.value || '',
      serviceType: 'Custom Watch Consultation',
      quoteSummary: getSummary(),
      note: `${getSummary()}\nVision: ${visionInput?.value.trim() || ''}`
    });

    if (confirmEl) {
      confirmEl.textContent = data.message || 'Confirmed — our Union Station watchmaker has received your custom watch inquiry.';
      confirmEl.classList.remove('hidden');
    }
    form.reset();
    syncWhatsApp();
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = `${err.message} You can also start your custom watch inquiry via WhatsApp below.`;
      errorEl.classList.remove('hidden');
    }
  } finally {
    if (emailBtn) {
      emailBtn.disabled = false;
      emailBtn.textContent = 'Send Inquiry via Email';
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    mobileDrawer?.classList.add('hidden');
  }
});

syncWhatsApp();
