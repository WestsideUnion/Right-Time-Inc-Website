import { initSharedLayout } from './common.js';
import {
  MAX_TOTAL_FILE_BYTES,
  MAX_UPLOAD_FILES,
  buildWhatsAppLink,
  readFileAsBase64,
  submitAppointmentRequest
} from './utils/booking.js';

const { mobileDrawer } = initSharedLayout();

// State
const state = {
  type: 'letters',      // 'letters' | 'graphic'
  surface: 'flat',      // 'flat' | 'non-flat'
  material: 'Stainless Steel',
  setupFee: 30,
  finishColor: '#9CA3AF',
  font: 'sans',
  fontLabel: 'Sans',
  fontRefFiles: [],
  text: 'A.R. · 01.12.2026',
  objectType: '',
  files: []
};

// Elements
const typeBtns = document.querySelectorAll('.eng-type-btn');
const surfaceBtns = document.querySelectorAll('.eng-surface-btn');
const matBtns = document.querySelectorAll('.eng-mat-btn');
const fontBtns = document.querySelectorAll('.eng-font-btn');
const objPresets = document.querySelectorAll('.obj-preset');

const materialSection = document.getElementById('material-section');
const materialRateHint = document.getElementById('material-rate-hint');
const objectSection = document.getElementById('object-section');
const objectTypeInput = document.getElementById('object-type-input');
const lettersSection = document.getElementById('letters-section');
const fileUploadSection = document.getElementById('file-upload-section');
const filesRequiredStar = document.getElementById('files-required-star');

const engInput = document.getElementById('engrave-input');
const engPreviewText = document.getElementById('engrave-preview-text');
const engSvg = document.getElementById('engrave-svg');
const charCountBadge = document.getElementById('char-count-badge');

const fontRefInput = document.getElementById('font-ref-files');
const fontRefStatusEl = document.getElementById('font-ref-status');
const fontRefChipList = document.getElementById('font-ref-chips');

const filesInput = document.getElementById('engraving-files');
const fileStatusEl = document.getElementById('file-upload-status');
const fileChipList = document.getElementById('file-chip-list');

const quoteTotalEl = document.getElementById('quote-total-display');
const quoteBreakdownEl = document.getElementById('quote-breakdown');
const quoteFootnoteEl = document.getElementById('quote-footnote');
const bookingQuoteMirror = document.getElementById('booking-quote-mirror');

const bookingForm = document.getElementById('engraving-booking-form');
const nameInput = document.getElementById('book-name');
const contactInput = document.getElementById('book-contact');
const dateInput = document.getElementById('book-date');
const timeInput = document.getElementById('book-time');
const notesInput = document.getElementById('book-notes');
const emailBtn = document.getElementById('book-email-btn');
const whatsappBtn = document.getElementById('book-whatsapp-btn');
const whatsappFileHint = document.getElementById('book-whatsapp-file-hint');
const confirmEl = document.getElementById('book-confirm');
const errorEl = document.getElementById('book-error');

if (dateInput) {
  dateInput.min = new Date().toISOString().split('T')[0];
}

function getCharCount(text) {
  return (text || '').replace(/\s+/g, '').length;
}

function getStyleDisplay() {
  if (state.fontRefFiles.length > 0) {
    return `${state.fontLabel} · Font Ref Photo (${state.fontRefFiles.map((f) => f.name).join(', ')})`;
  }
  return state.fontLabel;
}

function getAllAttachments() {
  return state.type === 'letters'
    ? [...state.fontRefFiles, ...state.files]
    : [...state.files];
}

function computeQuote() {
  const styleDisplay = getStyleDisplay();
  if (state.surface === 'non-flat') {
    const label = state.type === 'letters' ? 'Letters Engraving (Non-Flat Surface)' : 'Graphic Engraving (Non-Flat Surface)';
    return {
      mode: 'custom',
      totalDisplay: 'Custom Quote',
      summary: `${label} · Object: ${state.objectType || 'Pending object details'}${state.type === 'letters' ? ` · Style: ${styleDisplay}` : ''}`,
      rows: [
        ['Service', label],
        ['Object Type', state.objectType || 'Required below'],
        ...(state.type === 'letters' ? [['Style', styleDisplay]] : []),
        ['Files / Photos', state.files.length ? `${state.files.length} file(s) attached` : 'Please attach object/design file']
      ],
      footnote: 'Non-flat or curved objects require sending your file(s) and specifying the object type for an exact quote.'
    };
  }

  if (state.type === 'graphic') {
    return {
      mode: 'from60',
      totalDisplay: 'From $60+ CAD',
      summary: `Graphic Engraving (Flat Surface) · ${state.material} · Starting from $60+ CAD`,
      rows: [
        ['Base Rate (Flat Surface)', 'From $60 CAD and up'],
        ['Selected Material', state.material],
        ['Artwork File', state.files.length ? `${state.files.length} file(s) attached` : 'Attach vector or image file']
      ],
      footnote: 'Flat-surface graphic engraving starts from $60 CAD and up, depending on artwork complexity and material.'
    };
  }

  // Letters + Flat Surface
  const chars = getCharCount(state.text);
  const setup = state.material === 'Crystal' ? 60 : 30;
  const charCost = chars * 2;
  const total = setup + charCost;

  return {
    mode: 'exact',
    total,
    totalDisplay: `$${total} CAD`,
    summary: `Letters Engraving (Flat Surface) · ${state.material} · ${styleDisplay} · "${state.text || 'Custom text'}" · Setup $${setup} + ${chars} chars × $2 = $${total} CAD`,
    rows: [
      [`Setup Fee (${state.material} · Flat)`, `$${setup} CAD`],
      [`Characters (${chars} × $2)`, `$${charCost} CAD`],
      ['Style (500+ Fonts)', styleDisplay]
    ],
    footnote: 'Flat-surface letters: $30 setup + $2 per character for Stainless Steel, Gold, and Silver; $60 setup + $2 per character for Crystal.'
  };
}

function renderUI() {
  const isFlat = state.surface === 'flat';
  const isLetters = state.type === 'letters';
  const showFiles = !isFlat || !isLetters;

  materialSection?.classList.toggle('hidden', !isFlat);
  objectSection?.classList.toggle('hidden', isFlat);
  lettersSection?.classList.toggle('hidden', !isLetters);
  fileUploadSection?.classList.toggle('hidden', !showFiles);

  if (materialRateHint) {
    materialRateHint.textContent = isLetters
      ? (state.material === 'Crystal' ? '$60 setup · $2 / character' : '$30 setup · $2 / character')
      : 'Starting from $60+ CAD';
  }

  if (filesRequiredStar) {
    filesRequiredStar.classList.toggle('hidden', isFlat && isLetters);
  }

  if (charCountBadge) {
    const chars = getCharCount(state.text);
    charCountBadge.textContent = `${chars} ${chars === 1 ? 'char' : 'chars'} (spaces free) · $${chars * 2}`;
  }

  const quote = computeQuote();
  if (quoteTotalEl) quoteTotalEl.textContent = quote.totalDisplay;
  if (quoteFootnoteEl) quoteFootnoteEl.textContent = quote.footnote;
  if (bookingQuoteMirror) bookingQuoteMirror.textContent = quote.summary;

  if (quoteBreakdownEl) {
    quoteBreakdownEl.innerHTML = '';
    quote.rows.forEach(([label, value]) => {
      const row = document.createElement('div');
      row.className = 'flex justify-between gap-4';
      const l = document.createElement('span');
      l.textContent = label;
      const v = document.createElement('span');
      v.className = 'font-medium text-ink dark:text-white tabular-nums text-right';
      v.textContent = value;
      row.append(l, v);
      quoteBreakdownEl.appendChild(row);
    });
  }

  syncWhatsApp();
}

function buildDetailedNotes() {
  const parts = [];
  const quote = computeQuote();
  parts.push(quote.summary);
  if (state.type === 'letters' && state.text) {
    parts.push(`Inscription: "${state.text}" (${getStyleDisplay()})`);
  }
  if (state.surface === 'non-flat' && state.objectType) {
    parts.push(`Object Type: ${state.objectType}`);
  }
  const extra = notesInput?.value.trim();
  if (extra) parts.push(`Customer Notes: ${extra}`);
  return parts.join('\n');
}

function syncWhatsApp() {
  const quote = computeQuote();
  const fileNames = getAllAttachments().map((f) => f.name);
  whatsappFileHint?.classList.toggle('hidden', fileNames.length === 0);

  if (whatsappBtn) {
    whatsappBtn.href = buildWhatsAppLink({
      name: nameInput?.value.trim(),
      contact: contactInput?.value.trim(),
      preferredDate: dateInput?.value,
      preferredTime: timeInput?.value,
      serviceType: 'Engraving Service',
      quoteSummary: quote.summary,
      objectType: state.surface === 'non-flat' ? state.objectType : undefined,
      note: notesInput?.value.trim() || (state.type === 'letters' ? `Inscription: "${state.text}" (${getStyleDisplay()})` : 'Graphic engraving inquiry'),
      fileNames
    });
  }
}

// Event listeners: Engraving Type
typeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.type = btn.dataset.engType;
    typeBtns.forEach((b) => {
      b.className = b === btn
        ? 'eng-type-btn lg-segment-btn-active py-2 px-4 rounded-full text-[13px]'
        : 'eng-type-btn lg-segment-btn py-2 px-4 rounded-full text-[13px]';
    });
    renderUI();
  });
});

// Event listeners: Surface Type
surfaceBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.surface = btn.dataset.surface;
    surfaceBtns.forEach((b) => {
      b.className = b === btn
        ? 'eng-surface-btn lg-segment-btn-active py-2 px-4 rounded-full text-[13px]'
        : 'eng-surface-btn lg-segment-btn py-2 px-4 rounded-full text-[13px]';
    });
    renderUI();
  });
});

// Event listeners: Material
matBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.material = btn.dataset.material;
    state.setupFee = Number(btn.dataset.setup || 30);
    state.finishColor = btn.dataset.color || '#9CA3AF';
    matBtns.forEach((b) => {
      b.className = b === btn
        ? 'eng-mat-btn lg-pill-active px-3.5 py-2 rounded-full text-[12px]'
        : 'eng-mat-btn lg-pill px-3.5 py-2 rounded-full text-[12px]';
    });
    if (engSvg) engSvg.style.color = state.finishColor;
    renderUI();
  });
});

// Event listeners: Font Style
fontBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.font;
    state.font = f;
    state.fontLabel = btn.textContent.trim();
    fontBtns.forEach((b) => {
      b.className = b === btn
        ? 'eng-font-btn lg-segment-btn-active px-3 py-1 rounded-full'
        : 'eng-font-btn lg-segment-btn px-3 py-1 rounded-full';
    });
    if (engPreviewText) {
      engPreviewText.classList.remove('eng-sans', 'eng-script', 'eng-roman');
      engPreviewText.classList.add(`eng-${f}`);
      engPreviewText.setAttribute('font-size', f === 'script' ? '13' : f === 'roman' ? '9.5' : '11');
    }
    renderUI();
  });
});

// Event listeners: Text & Object Inputs
engInput?.addEventListener('input', () => {
  state.text = engInput.value.trim();
  if (engPreviewText) engPreviewText.textContent = state.text || ' ';
  renderUI();
});

objectTypeInput?.addEventListener('input', () => {
  state.objectType = objectTypeInput.value.trim();
  renderUI();
});

objPresets.forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.objectPreset || '';
    state.objectType = val;
    if (objectTypeInput) objectTypeInput.value = val;
    renderUI();
  });
});

// Shared file upload handling (artwork/object files & optional font reference photos)
function bindFileUpload({ inputEl, chipListEl, statusEl, emptyText, stateKey, otherKey }) {
  function renderChips() {
    if (!chipListEl || !statusEl) return;
    chipListEl.innerHTML = '';
    const list = state[stateKey];

    if (list.length === 0) {
      statusEl.textContent = emptyText;
      return;
    }

    const totalKb = Math.round(list.reduce((sum, f) => sum + f.size, 0) / 1024);
    statusEl.textContent = `${list.length} file(s) selected (${totalKb} KB total)`;

    list.forEach((file, idx) => {
      const chip = document.createElement('span');
      chip.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full pill-subtle text-[11px]';

      const label = document.createElement('span');
      label.textContent = file.name;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
      removeBtn.className = 'text-muted hover:text-ink dark:hover:text-white';
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', () => {
        state[stateKey].splice(idx, 1);
        if (inputEl) inputEl.value = '';
        renderChips();
        renderUI();
      });

      chip.append(label, removeBtn);
      chipListEl.appendChild(chip);
    });
  }

  inputEl?.addEventListener('change', () => {
    errorEl?.classList.add('hidden');
    const picked = Array.from(inputEl.files || []);
    const otherFiles = state[otherKey] || [];
    const remainingSlots = Math.max(0, MAX_UPLOAD_FILES - otherFiles.length);

    if (picked.length > remainingSlots) {
      if (errorEl) {
        errorEl.textContent = `You can attach up to ${MAX_UPLOAD_FILES} files total across your request.`;
        errorEl.classList.remove('hidden');
      }
    }

    const limited = picked.slice(0, remainingSlots);
    const totalBytes = [...otherFiles, ...limited].reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_TOTAL_FILE_BYTES) {
      if (errorEl) {
        errorEl.textContent = 'Selected files exceed the 2.5 MB total email limit. Please choose smaller files or send directly via WhatsApp.';
        errorEl.classList.remove('hidden');
      }
      state[stateKey] = [];
    } else {
      state[stateKey] = limited;
    }
    renderChips();
    renderUI();
  });
}

bindFileUpload({
  inputEl: fontRefInput,
  chipListEl: fontRefChipList,
  statusEl: fontRefStatusEl,
  emptyText: 'Optional — share a photo or screenshot of the font style you want',
  stateKey: 'fontRefFiles',
  otherKey: 'files'
});

bindFileUpload({
  inputEl: filesInput,
  chipListEl: fileChipList,
  statusEl: fileStatusEl,
  emptyText: 'Attach vector artwork or clear photos of your object',
  stateKey: 'files',
  otherKey: 'fontRefFiles'
});

[nameInput, contactInput, dateInput, timeInput, notesInput].forEach((el) => {
  el?.addEventListener('input', syncWhatsApp);
  el?.addEventListener('change', syncWhatsApp);
});

bookingForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  confirmEl?.classList.add('hidden');
  errorEl?.classList.add('hidden');

  if (state.surface === 'non-flat' && !state.objectType) {
    if (errorEl) {
      errorEl.textContent = 'Please specify the type of object for non-flat surface engraving.';
      errorEl.classList.remove('hidden');
    }
    objectTypeInput?.focus();
    return;
  }

  const requiresFiles = state.surface === 'non-flat' || state.type === 'graphic';
  if (requiresFiles && state.files.length === 0) {
    if (errorEl) {
      errorEl.textContent = 'Please attach your artwork or object photo file(s) so our  can confirm your quote.';
      errorEl.classList.remove('hidden');
    }
    return;
  }

  if (emailBtn) {
    emailBtn.disabled = true;
    emailBtn.textContent = 'Sending Quote…';
  }

  try {
    const attachments = await Promise.all(getAllAttachments().map(readFileAsBase64));
    const quote = computeQuote();

    const data = await submitAppointmentRequest({
      name: nameInput?.value.trim() || '',
      contact: contactInput?.value.trim() || '',
      preferredDate: dateInput?.value || '',
      preferredTime: timeInput?.value || '',
      serviceType: 'Engraving Quote & Appointment',
      quoteSummary: quote.summary,
      objectType: state.surface === 'non-flat' ? state.objectType : undefined,
      note: buildDetailedNotes(),
      attachments
    });

    if (confirmEl) {
      confirmEl.textContent = data.message || 'Confirmed — your engraving quote and appointment request have been sent.';
      confirmEl.classList.remove('hidden');
    }
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = `${err.message} You can also send this quote instantly via WhatsApp below.`;
      errorEl.classList.remove('hidden');
    }
  } finally {
    if (emailBtn) {
      emailBtn.disabled = false;
      emailBtn.textContent = 'Send Quote & Book via Email';
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    mobileDrawer?.classList.add('hidden');
  }
});

renderUI();
