document.getElementById('year').textContent = new Date().getFullYear();

// Keep the source links usable independently of the optional project notes.
const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  for (const card of document.querySelectorAll('.project')) {
    const opener = card.querySelector('.more');
    const source = card.querySelector('h3 a');
    const name = source.textContent.trim();
    opener.hidden = false;
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.setAttribute('aria-label', 'Behind the build for ' + name);
    opener.addEventListener('click', () => {
      const title = document.createElement('h2');
      title.id = 'detail-title';
      title.textContent = name;
      const link = source.cloneNode(true);
      link.className = 'button primary';
      link.firstChild.textContent = 'View on GitHub ';
      dialog.querySelector('.detail-body').replaceChildren(
        card.querySelector('.cover').cloneNode(),
        title,
        card.querySelector('.tags').cloneNode(true),
        card.querySelector('template').content.cloneNode(true),
        link
      );
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const copy = document.getElementById('copy');
if (navigator.clipboard?.writeText) {
  const address = document.querySelector('.email a');
  const status = document.querySelector('.copy-status');
  let clearStatus;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(clearStatus);
    try {
      await navigator.clipboard.writeText(address.textContent);
      status.textContent = 'Email copied';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      status.textContent = 'Email selected. Copy it with your device’s copy command.';
    }
    clearStatus = setTimeout(() => { status.textContent = ''; }, 3500);
  });
}
