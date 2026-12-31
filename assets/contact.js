/* Monta a mensagem localmente. Nenhuma solicitação é enviada por este script. */
(() => {
  document.querySelectorAll('[data-request-composer]').forEach(composer => {
    const form = composer.querySelector('[data-request-form]');
    const description = form?.querySelector('textarea');
    if (!form || !description) return;

    description.addEventListener('input', () => description.setCustomValidity(''));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const channel = event.submitter?.dataset.channel;
      if (channel !== 'whatsapp' && channel !== 'email') return;

      const text = description.value.trim();
      if (!text) {
        description.setCustomValidity('Descreva o atendimento que você precisa.');
        description.reportValidity();
        return;
      }
      description.setCustomValidity('');
      if (!description.reportValidity()) return;

      const message = [
        'Olá! Gostaria de solicitar atendimento.',
        'Origem: ' + form.dataset.origin,
        'Página: ' + form.dataset.page,
        'Descrição:\n' + text
      ].join('\n\n');

      if (channel === 'whatsapp') {
        window.location.assign('https://wa.me/5521973057956?text=' + encodeURIComponent(message));
      } else {
        const emailBody = message.replace(/\r?\n/g, '\r\n');
        window.location.assign('mailto:comercial@maiaservtec.com.br?subject=' +
          encodeURIComponent(form.dataset.subject) + '&body=' + encodeURIComponent(emailBody));
      }
    });
    // Se o JavaScript não carregar, os links diretos continuam disponíveis.
    composer.hidden = false;
  });
})();
