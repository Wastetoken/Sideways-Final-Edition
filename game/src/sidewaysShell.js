/* Game-first Map Maker integration. No engine, physics or audio changes. */
(() => {
  'use strict';
  const origin = location.origin;
  const bus = 'sideways.editor.v1';
  const embedded = window.parent !== window && new URLSearchParams(location.search).get('sidewaysEditor') === '1';
  const $ = id => document.getElementById(id);
  const send = (target, type, extra = {}) => target.postMessage({ bus, type, ...extra }, origin);
  const isMessage = (e, source) => e.origin === origin && e.source === source && e.data?.bus === bus;
  function status(text, error = false) {
    const el = $('swEditorStatus');
    if (el) { el.textContent = text; el.dataset.error = error ? 'true' : 'false'; }
  }

  function installGarage() {
    if ($('swOpenEditor')) return;
    const top = $('gTools') || $('gTop');
    if (!top) return;
    const css = document.createElement('style');
    css.textContent = `#swEditorShell{position:fixed;inset:0;z-index:2147483000;background:#0c1012;display:flex;flex-direction:column;color:#d8dcda;text-align:left;font:13px system-ui;}
#swEditorShell[hidden]{display:none!important}#swEditorBar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:48px;padding:8px 12px;background:#161b1d;border-bottom:1px solid #3b4142;flex:none}#swEditorBar strong{letter-spacing:.12em;color:#d6a65d;font-size:12px}#swEditorBar button{background:#242b2e;color:#e1e5e3;border:1px solid #566064;padding:8px 12px;border-radius:4px;cursor:pointer}#swEditorStatus{flex:1;min-width:140px;line-height:1.35;color:#aebbb9}#swEditorStatus[data-error=true]{color:#ffae9d}#swEditorFrame{border:0;width:100%;flex:1;min-height:0;background:#151819}#swOpenEditor{white-space:nowrap}`;
    document.head.append(css);
    const button = document.createElement('button');
    button.id = 'swOpenEditor'; button.type = 'button'; button.className = 'btn small';
    button.textContent = 'MAP MAKER'; button.title = 'Build a real-world track inside Sideways';
    top.append(button);
    const shell = document.createElement('section');
    shell.id = 'swEditorShell'; shell.hidden = true;
    shell.setAttribute('aria-label', 'Sideways Map Maker');
    shell.innerHTML = '<div id="swEditorBar"><strong>SIDEWAYS / MAP MAKER</strong><span id="swEditorStatus" role="status" aria-live="polite">Build or edit a route.</span><button type="button" id="swEditorClose">BACK TO GARAGE</button></div>';
    const frame = document.createElement('iframe');
    frame.id = 'swEditorFrame'; frame.title = 'Map Maker'; frame.allow = 'fullscreen; clipboard-write';
    shell.append(frame); document.body.append(shell);
    let opened = false, transferring = false;
    const importerReady = () => {
      const input = $('localFile'), importButton = $('localMap');
      return input?.type === 'file' && typeof input.onchange === 'function' && importButton && !importButton.disabled;
    };
    function showEditor() {
      if (document.body.dataset.screen !== 'menu') return;
      if (!importerReady()) { alert('Sideways is still initializing, or the installed map importer is missing. Wait for the garage to finish loading.'); return; }
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
      shell.hidden = false;
      if (!opened) { frame.src = '/?sidewaysEditor=1'; opened = true; }
      status('Build a route, then select Drive in Sideways. Your selected car stays selected.');
      frame.focus();
    }
    function closeEditor() {
      if (transferring) return;
      shell.hidden = true;
      if (opened) send(frame.contentWindow, 'suspend');
      button.focus();
    }
    button.onclick = showEditor;
    $('swEditorClose').onclick = closeEditor;
    window.addEventListener('message', e => {
      if (!isMessage(e, frame.contentWindow) || shell.hidden) return;
      if (e.data.type === 'back') { closeEditor(); return; }
      if (e.data.type === 'status') { status(String(e.data.text || '').slice(0, 300), !!e.data.error); return; }
      if (e.data.type !== 'import') return;
      const reply = (ok, message) => send(frame.contentWindow, 'ack', { id: e.data.id, ok, message });
      if (transferring || !importerReady() || document.body.dataset.screen !== 'menu') { reply(false, 'The game importer is busy. Return to the garage and retry.'); return; }
      const file = e.data.file;
      if (!(file instanceof File) || !/\.zip$/i.test(file.name) || !file.size || file.size > 1800000000) { reply(false, 'Expected a nonempty Sideways map ZIP under 1.8 GB.'); return; }
      try {
        transferring = true;
        const input = $('localFile');
        const transfer = new DataTransfer(); transfer.items.add(file); input.files = transfer.files;
        if (input.files.length !== 1) throw Error('Browser did not accept the map file.');
        // Reuse the exact same importer as the original Open Map button.
        // Hide the editor before the game's existing loading/error UI appears.
        shell.hidden = true;
        reply(true, 'Map sent to Sideways.');
        send(frame.contentWindow, 'suspend');
        window.focus();
        input.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (err) {
        shell.hidden = false;
        reply(false, err.message || 'Map handoff failed.');
      } finally { transferring = false; }
    });
    window.addEventListener('keydown', e => { if (!shell.hidden) { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); closeEditor(); } } }, true);
  }

  function installEditor() {
    if (!embedded) return; // standalone editor and export links stay unchanged
    const drive = $('drive9'), download = $('download');
    if (!drive || !download) { send(parent, 'status', { text: 'Map Maker interface is missing its build controls.', error: true }); return; }
    let pending = null;
    const restore = () => { drive.disabled = false; drive.textContent = 'Drive in Sideways'; };
    restore();
    function error(message) {
      send(parent, 'status', { text: message, error: true });
      restore(); pending = null;
    }
    function setSidewaysDefault() {
      const select = $('mm-format');
      if (!select || select.tagName !== 'SELECT') return false;
      const option = [...select.options].find(o => /sideways/i.test(o.textContent) && /zip/i.test(o.textContent));
      if (!option) return false;
      if (select.value !== option.value) { select.value = option.value; select.dispatchEvent(new Event('change', { bubbles:true })); }
      const collision = $('mm-collision');
      if (collision?.type === 'checkbox' && !collision.checked) { collision.checked = true; collision.dispatchEvent(new Event('change', { bubbles:true })); }
      return true;
    }
    // studio.js injects its export controls after initial HTML parsing.
    if (!setSidewaysDefault()) {
      const observer = new MutationObserver(() => { if (setSidewaysDefault()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => observer.disconnect(), 30000);
    }
    const back = document.querySelector('footer a[href="./game/"]');
    if (back) { back.textContent = 'Back to Sideways garage'; back.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); send(parent, 'back'); }, true); }
    function closePreview() {
      if ($('preview') && !$('preview').hidden) $('preview-close')?.click();
    }
    window.addEventListener('message', e => {
      if (!isMessage(e, parent)) return;
      if (e.data.type === 'suspend') {
        closePreview();
        if (pending) { clearTimeout(pending.timer); pending = null; restore(); }
        return;
      }
      if (e.data.type !== 'ack' || !pending || pending.id !== e.data.id) return;
      clearTimeout(pending.timer);
      if (!e.data.ok) { error(e.data.message || 'The game rejected the map handoff.'); return; }
      pending = null; restore();
    });
    // Capture before studio's legacy popup handler. Export the completed ZIP
    // via its existing download URL; no rebuilding, extra tab, or engine copy.
    drive.addEventListener('click', async e => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (pending) return;
      const select = $('mm-format');
      const format = select?.selectedOptions?.[0]?.textContent || '';
      if (format && !/sideways/i.test(format)) { error('Choose SIDEWAYS ZIP in export settings, enable collision, and rebuild before driving.'); return; }
      const name = download.getAttribute('download') || '';
      const raw = download.getAttribute('href');
      if (!raw || raw === '#' || (name && !/\.zip$/i.test(name))) { error('No completed Sideways ZIP found. Choose SIDEWAYS ZIP and rebuild, or download the ZIP and import it in the garage.'); return; }
      let url;
      try { url = new URL(raw, location.href); } catch { error('Invalid export link. Rebuild the route.'); return; }
      if (url.origin !== origin || !['blob:', 'http:', 'https:'].includes(url.protocol)) { error('The completed export is not a local map ZIP.'); return; }
      drive.disabled = true; drive.textContent = 'Sending map…';
      const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random();
      pending = { id, timer: null };
      send(parent, 'status', { text: 'Preparing your completed map for the game…' });
      try {
        const response = await fetch(url.href);
        if (!response.ok) throw Error('Could not read completed export (HTTP ' + response.status + ').');
        const blob = await response.blob();
        const signature = new Uint8Array(await blob.slice(0,4).arrayBuffer());
        if (signature[0] !== 0x50 || signature[1] !== 0x4b || signature[2] !== 3 || signature[3] !== 4) throw Error('The export is not a map ZIP. Select SIDEWAYS ZIP and rebuild.');
        if (!pending || pending.id !== id) return;
        const file = new File([blob], name || 'mapmaker.zip', { type: 'application/zip' });
        pending.timer = setTimeout(() => error('The game did not acknowledge this map. Retry or import the downloaded ZIP from the garage.'), 10000);
        send(parent, 'import', { id, file });
      } catch (err) { error(err.message || 'Could not prepare the map.'); }
    }, true);
  }
  const run = () => location.pathname.startsWith('/game/') ? installGarage() : installEditor();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
