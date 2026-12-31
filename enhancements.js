
document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('modal-overlay');
  const box = document.getElementById('modal-content');
  const toast = document.getElementById('toast-msg');

  const voiceSelect = document.getElementById('voice-gender');
  if (voiceSelect && window.AudioGuide) voiceSelect.value = window.AudioGuide.getGender();

  if (toast) {
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
  }
  if (!overlay || !box) return;

  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.tabIndex = -1;


  let lastFocus = null;
  let wasOpen = false;
  new MutationObserver(() => {
    const open = !overlay.classList.contains('hidden');
    if (open === wasOpen) return;
    wasOpen = open;
    if (open) {
      lastFocus = document.activeElement;
      box.focus({ preventScroll: true });
    } else if (lastFocus && lastFocus.isConnected) {
      lastFocus.focus({ preventScroll: true });
    }
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
});
