// LogicLab – main app: tab switching + roadmap checklists

const tabs = document.querySelectorAll('.tab');
const labs = document.querySelectorAll('.lab');

// Show one lab and mark its tab active.
function showLab(targetId) {
  labs.forEach(lab => lab.classList.toggle('hidden', lab.id !== targetId));

  tabs.forEach(tab => {
    const isActive = tab.dataset.target === targetId;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
  });

  // Remember the lab in the URL (#fpga-lab / #embedded-lab) so refresh keeps it.
  if (location.hash !== '#' + targetId) {
    history.replaceState(null, '', '#' + targetId);
  }
}

// Click to switch tabs.
tabs.forEach(tab => {
  tab.addEventListener('click', () => showLab(tab.dataset.target));
});

// Left/Right arrow keys move between tabs (accessibility).
tabs.forEach((tab, i) => {
  tab.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const next = tabs[(i + dir + tabs.length) % tabs.length];
    next.focus();
    showLab(next.dataset.target);
  });
});

// Back/forward buttons or manual hash edits.
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if ([...labs].some(l => l.id === id)) showLab(id);
});

// On load: open the lab named in the URL, otherwise the first one.
const startId = location.hash.slice(1);
showLab([...labs].some(l => l.id === startId) ? startId : labs[0].id);

// ---------- Roadmap checklists (saved in this browser) ----------
document.querySelectorAll('.checklist').forEach(list => {
  const storageKey = 'logiclab-roadmap-' + list.dataset.key;
  const boxes = list.querySelectorAll('input[type="checkbox"]');

  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(storageKey)) || []; } catch (e) {}

  boxes.forEach((box, i) => {
    box.checked = !!saved[i];
    box.addEventListener('change', () => {
      const state = [...boxes].map(b => b.checked);
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (e) {}
    });
  });
});