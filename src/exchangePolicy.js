import { initSharedLayout } from './common.js';

const { mobileDrawer } = initSharedLayout();

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    mobileDrawer?.classList.add('hidden');
  }
});
