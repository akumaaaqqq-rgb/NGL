(function () {
    const API = 'https://oreo.gleeze.com/api/nglbomb';

    const el = id => document.getElementById(id);
    const themeBtn    = el('themeBtn');
    const sendBtn     = el('sendBtn');
    const nglLink     = el('nglLink');
    const message     = el('message');
    const amount      = el('amount');
    const progressWrap = el('progressWrap');
    const progFill    = el('progFill');
    const progCount   = el('progCount');
    const statusBox   = el('statusBox');
    const statusIcon  = el('statusIcon');
    const statusText  = el('statusText');
    const logBox      = el('logBox');
    const statSent    = el('statSent');
    const statFailed  = el('statFailed');
    const statTotal   = el('statTotal');
    const html        = document.documentElement;

    const saved = localStorage.getItem('ngl-theme') || 'dark';
    html.setAttribute('data-theme', saved);

    themeBtn.addEventListener('click', () => {
        const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem('ngl-theme', next);
    });

    function setStatus(type, msg) {
        statusBox.className = 'status-box on ' + (type === 'success' ? 'ok' : 'err');
        statusText.textContent = msg;
        statusIcon.innerHTML = type === 'success'
            ? '<polyline points="20 6 9 17 4 12"/>'
            : '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
    }

    function addLog(i, ok) {
        logBox.classList.add('on');
        const row = document.createElement('div');
        row.className = 'log-entry ' + (ok ? 'ok' : 'err');
        row.innerHTML = `<span class="log-num">#${i}</span>${ok ? 'Delivered' : 'Failed'}`;
        logBox.appendChild(row);
        logBox.scrollTop = logBox.scrollHeight;
    }

    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    sendBtn.addEventListener('click', async () => {
        const link = nglLink.value.trim();
        const msg  = message.value.trim();
        const amt  = parseInt(amount.value, 10);

        statusBox.className = 'status-box';
        logBox.className = 'log-box';
        logBox.innerHTML = '';

        if (!link)          { nglLink.focus();  setStatus('error', 'Enter an NGL link first.'); return; }
        if (!msg)           { message.focus();   setStatus('error', 'Enter a message to send.'); return; }
        if (!amt || amt < 1){ amount.focus();    setStatus('error', 'Amount must be at least 1.'); return; }

        const cap = Math.min(amt, 500);

        statTotal.textContent  = cap;
        statSent.textContent   = '0';
        statFailed.textContent = '0';

        sendBtn.disabled = true;
        sendBtn.innerHTML = '<div class="spinner"></div> Sending...';
        progressWrap.classList.add('on');
        progFill.style.width = '0%';
        progCount.textContent = `0 / ${cap}`;

        let sent = 0, failed = 0;

        try {
            const url = `${API}?link=${encodeURIComponent(link)}&message=${encodeURIComponent(msg)}&amount=${cap}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const ok = data && (data.status === true || data.success === true || data.status === 'success');

            for (let i = 1; i <= cap; i++) {
                addLog(i, ok);
                progFill.style.width = ((i / cap) * 100) + '%';
                progCount.textContent = `${i} / ${cap}`;
                if (ok) { sent++; statSent.textContent = sent; }
                else    { failed++; statFailed.textContent = failed; }
                await sleep(28);
            }

            setStatus(ok ? 'success' : 'error',
                ok
                    ? `${cap} message${cap > 1 ? 's' : ''} sent successfully.`
                    : 'API responded but reported a failure. Check the link and try again.'
            );
        } catch {
            failed = cap;
            statFailed.textContent = cap;
            setStatus('error', 'Request failed. Check your connection or the NGL link.');
        }

        sendBtn.disabled = false;
        sendBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Send Messages`;
    });
})();
