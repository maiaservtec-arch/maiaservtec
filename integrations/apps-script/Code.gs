// MAIA — formulário público; implantar como conta empresarial, não como visitante.
// Configure MAIA_BCC nas propriedades do script. O destinatário não é fornecido pelo navegador.
const SITE = 'https://maiaservtec.com.br';
const TO = 'comercial@maiaservtec.com.br';
const ALLOWED_ORIGINS = [
  "https://maiaservtec.com.br",
  "https://www.maiaservtec.com.br",
  "https://maiaservtec-git-revisao-conta-d7996a-maiaservtec-2372s-projects.vercel.app"
];
const ROUTES = {
  "/atendimento-tecnico-em-campo/": [
    "Empresarial",
    "ATENDIMENTO TÉCNICO EM CAMPO"
  ],
  "/calibracao-ensaios/": [
    "Empresarial",
    "CALIBRAÇÃO E ENSAIOS"
  ],
  "/empresas/": [
    "Empresarial",
    "EMPRESARIAL"
  ],
  "/gestao-metrologica-analise-certificados/": [
    "Empresarial",
    "GESTÃO METROLÓGICA E ANÁLISE DE CERTIFICADOS"
  ],
  "/": [
    "Geral",
    "HOME"
  ],
  "/manutencao-tecnica/equipamentos-rotativos/": [
    "Empresarial",
    "EQUIPAMENTOS ROTATIVOS E SISTEMAS DE AGITAÇÃO"
  ],
  "/manutencao-tecnica/": [
    "Empresarial",
    "MANUTENÇÃO TÉCNICA"
  ],
  "/manutencao-tecnica/instrumentacao-controle/": [
    "Empresarial",
    "INSTRUMENTAÇÃO, CONTROLE E AUTOMAÇÃO"
  ],
  "/manutencao-tecnica/sistemas-termicos/": [
    "Empresarial",
    "SISTEMAS TÉRMICOS E AQUECIMENTO ELÉTRICO"
  ],
  "/manutencao-tecnica/ventilacao-exaustao-fluxo-ar/": [
    "Empresarial",
    "SISTEMAS DE VENTILAÇÃO, EXAUSTÃO E FLUXO DE AR"
  ],
  "/monitoramento-temperatura-umidade/": [
    "Empresarial",
    "SISTEMAS DE MONITORAMENTO DE TEMPERATURA E UMIDADE"
  ],
  "/residencial/": [
    "Residencial",
    "RESIDENCIAL"
  ],
  "/residencial/lavadoras/": [
    "Residencial",
    "RESIDENCIAL - LAVADORAS"
  ]
};
const MAX_DAILY = 30;
const MAX_10_MIN = 5;
const MAX_MESSAGE = 3000;
const ID_RE = /^[a-f0-9]{32}$/;
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/;
const STATUS = {
  success: 'Solicitação enviada. A MAIA retornará pelo e-mail informado.',
  invalid: 'Não foi possível validar a solicitação. Revise os campos.',
  limit: 'Limite temporário de envio atingido. Utilize o contato direto por e-mail ou WhatsApp.',
  busy: 'O formulário está ocupado. Tente novamente em instantes.',
  unavailable: 'Envio temporariamente indisponível. Utilize o contato direto por e-mail ou WhatsApp.',
  unknown: 'Não foi possível confirmar o envio. Utilize um dos canais diretos se necessário.'
};

function doGet() {
  return HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>MAIA — Solicitações</title><p>Serviço de formulário da MAIA. Utilize o site para enviar uma solicitação.</p><a href="https://maiaservtec.com.br/">Voltar ao site</a></html>');
}

// Executar no editor apenas para conferir a autorização e a cota; não envia mensagens.
function verificarConfiguracao() {
  const bcc = PropertiesService.getScriptProperties().getProperty('MAIA_BCC') || '';
  const owner = Session.getEffectiveUser().getEmail();
  if (!EMAIL_RE.test(bcc) || bcc.toLowerCase() !== owner.toLowerCase()) throw new Error('Configure MAIA_BCC com o e-mail da conta empresarial que implantará o aplicativo.');
  return { configurado: true, cotaRestante: MailApp.getRemainingDailyQuota() };
}

function doPost(e) {
  const p = e && e.parameter || {};
  const origin = ALLOWED_ORIGINS.includes(p.RETURN_ORIGIN) ? p.RETURN_ORIGIN : '';
  const id = ID_RE.test(p.REQUEST_ID || '') ? p.REQUEST_ID : '';
  function finish(status) { return receipt_(status, origin, id); }

  const email = String(p.EMAIL || '').trim();
  const message = String(p.DESCRICAO_LIVRE || '').trim();
  const route = Object.prototype.hasOwnProperty.call(ROUTES, p.PAGE) ? ROUTES[p.PAGE] : null;
  const fields = ['RETURN_ORIGIN','REQUEST_ID','EMAIL','DESCRICAO_LIVRE','PAGE','_honey'];
  if (!origin || !id || !route || !e || e.contentLength > 20000 ||
      fields.some(k => !e.parameters || !Array.isArray(e.parameters[k]) || e.parameters[k].length !== 1) ||
      String(p._honey || '') !== '' || email.length > 254 || !EMAIL_RE.test(email) ||
      !message || message.length > MAX_MESSAGE) return finish('invalid');

  // Only fixed, authorized addressees; no HTML, attachments or user-controlled headers except validated Reply-To.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return finish('busy');

  let reserved = false;
  try {
    const props = PropertiesService.getScriptProperties();
    const bcc = props.getProperty('MAIA_BCC') || '';
    const owner = Session.getEffectiveUser().getEmail();
    if (!EMAIL_RE.test(bcc) || bcc.toLowerCase() !== owner.toLowerCase()) return finish('unavailable');
    const now = Date.now();
    const saved = props.getProperty('MAIA_REQUEST_STATE');
    let state = saved ? JSON.parse(saved) : null;
    if (!state || !state.requests) state = {requests: {}};
    for (const key of Object.keys(state.requests)) if (now - state.requests[key].at >= 86400000) delete state.requests[key];
    const prior = Object.prototype.hasOwnProperty.call(state.requests, id) ? state.requests[id] : null;
    const hash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([email, message, p.PAGE])));
    if (prior) {
      if (prior.hash !== hash) return finish('invalid');
      return finish(prior.status === 'accepted' ? 'success' : 'unknown');
    }
    const entries = Object.values(state.requests);
    if (entries.length >= MAX_DAILY || entries.filter(x => now-x.at < 600000).length >= MAX_10_MIN) return finish('limit');
    if (MailApp.getRemainingDailyQuota() < 2) return finish('limit');

    // Reserve atomically; if the provider result is ambiguous a retry must not send twice.
    state.requests[id] = {at:now, hash:hash, status:'pending'};
    props.setProperty('MAIA_REQUEST_STATE', JSON.stringify(state));
    reserved = true;
    MailApp.sendEmail({
      to: TO,
      bcc: bcc,
      replyTo: email,
      name: 'MAIA Serviços Técnicos — Site',
      subject: '[MAIA | SITE | ' + route[0] + '] Nova solicitação de atendimento',
      body: [
        'Nova solicitação recebida pelo site da MAIA.',
        'Divisão: ' + route[0],
        'Origem: ' + route[1],
        'Página: ' + SITE + p.PAGE,
        'Recebida em: ' + Utilities.formatDate(new Date(now), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm:ss') + ' (Brasília)',
        'Protocolo: ' + id,
        'E-mail para retorno: ' + email,
        '',
        'Mensagem:',
        message
      ].join('\n')
    });
    state.requests[id].status = 'accepted';
    props.setProperty('MAIA_REQUEST_STATE', JSON.stringify(state));
    return finish('success');
  } catch (error) {
    // Avoid logging submitted data, credentials or mail provider errors.
    return finish(reserved ? 'unknown' : 'unavailable');
  } finally {
    lock.releaseLock();
  }
}

// The response exposes only a status and the random request ID, never the submitted data.
// Allow framing only for this non-interactive receipt; postMessage targets an exact approved origin.
function receipt_(status, origin, id) {
  const result = JSON.stringify({type:'maia.request.receipt', id:id, status:status}).replace(/</g,'\\u003c');
  const callback = origin && id ? '<script>window.top.postMessage(' + result + ',' + JSON.stringify(origin) + ');</script>' : '';
  return HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>MAIA — Solicitação</title><p>' + STATUS[status] + '</p><a href="' + SITE + '/#contato">Voltar ao site</a>' + callback + '</html>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
