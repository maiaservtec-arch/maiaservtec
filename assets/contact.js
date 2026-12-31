/* Envio em segundo plano pelo aplicativo do Google Apps Script da MAIA. */
(() => {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyzk8d0NWe3azKuN3Zkkmliq9UAcektyPjyXQVObA257HqRRTt4TdeGeyCvp_3nv5piuQ/exec';
  const CONFIGURED = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(ENDPOINT);
  const statuses = {
    success: 'Solicitação enviada. A MAIA retornará pelo e-mail informado.',
    invalid: 'Revise o e-mail e a descrição da solicitação.',
    limit: 'Limite temporário atingido. Utilize WhatsApp ou e-mail.',
    busy: 'O formulário está ocupado. Tente novamente em instantes.',
    unavailable: 'Envio temporariamente indisponível. Utilize WhatsApp ou e-mail.',
    unknown: 'Não foi possível confirmar o envio. Sua mensagem pode ter sido recebida; utilize um canal direto se necessário.'
  };
  const isGoogleReceipt = origin => /^https:\/\/(?:script\.google\.com|(?:[a-z0-9-]+-)?script\.googleusercontent\.com)$/.test(origin);
  const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2,'0')).join('');
  document.querySelectorAll('form[data-request-form]').forEach(form => {
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[data-request-status]');
    const email = form.elements.EMAIL;
    const description = form.elements.DESCRICAO_LIVRE;
    let pending = null;
    let lastPayload = null;
    let lastId = null;
    function show(message) { status.textContent = message; status.hidden = false; }
    if (!CONFIGURED) {
      show('Envio pelo site temporariamente indisponível. Utilize WhatsApp ou e-mail.');
      return;
    }
    form.action = ENDPOINT;
    form.method = 'POST';
    button.disabled = false;
    const iframe = document.createElement('iframe');
    iframe.name = 'maia-receipt-' + randomId();
    iframe.hidden = true;
    iframe.title = 'Confirmação de envio';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    form.after(iframe);
    form.target = iframe.name;
    form.elements.RETURN_ORIGIN.value = window.location.origin;
    const finish = (type) => {
      if (!pending) return;
      clearTimeout(pending.timer);
      pending = null;
      button.disabled = false;
      email.readOnly = false;
      description.readOnly = false;
      form.removeAttribute('aria-busy');
      show(statuses[type] || statuses.unknown);
      if (type === 'success') {
        form.reset();
        lastPayload = null;
        lastId = null;
        form.elements.RETURN_ORIGIN.value = window.location.origin;
      }
    };
    window.addEventListener('message', ev => {
      if (!pending || !isGoogleReceipt(ev.origin) || !ev.data || ev.data.type !== 'maia.request.receipt' || ev.data.id !== pending.id || !Object.prototype.hasOwnProperty.call(statuses,ev.data.status)) return;
      finish(ev.data.status);
    });
    description.addEventListener('input', () => description.setCustomValidity(''));
    form.addEventListener('submit', event => {
      if (pending) { event.preventDefault(); return; }
      if (!description.value.trim()) {
        event.preventDefault();
        description.setCustomValidity('Descreva o atendimento que você precisa.');
        description.reportValidity();
        return;
      }
      // Keep the same ID for retry of unchanged content, avoiding duplicate emails when a response is lost.
      const payload = JSON.stringify([email.value.trim(),description.value.trim(),form.elements.PAGE.value]);
      if (payload !== lastPayload || !lastId) {
        lastPayload = payload;
        lastId = randomId();
      }
      form.elements.REQUEST_ID.value = lastId;
      form.elements.RETURN_ORIGIN.value = window.location.origin;
      pending = {id:lastId, timer:setTimeout(() => finish('unknown'), 45000)};
      button.disabled = true;
      email.readOnly = true;
      description.readOnly = true;
      form.setAttribute('aria-busy','true');
      show('Enviando solicitação…');
      // No mailto, WhatsApp handoff or navigation; native POST targets the invisible response frame.
    });
  });
})();