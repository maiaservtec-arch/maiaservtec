# Integração de contato — Apps Script
Esta revisão conserva os canais e campos do site. O JavaScript envia por POST e aguarda o recibo do aplicativo web do Google; sem URL configurada, o botão fica indisponível e os canais diretos permanecem utilizáveis.

## Implantação (conta Google empresarial)
1. Acesse https://script.google.com/ e crie um projeto Apps Script na conta empresarial MAIA.
2. Cole integralmente `Code.gs` no editor e salve.
3. Nas Configurações do projeto, Propriedades do script, adicione `MAIA_BCC` com o e-mail Gmail empresarial. O script verifica se é o proprietário efetivo.
4. No editor, execute `verificarConfiguracao` e autorize exclusivamente as permissões solicitadas pelo script (envio de e-mail e identificação do proprietário). Essa função não envia mensagens.
5. Implantar > Nova implantação > Aplicativo da Web. Executar como: Eu (conta MAIA); Quem pode acessar: Qualquer pessoa (inclusive anônima). Implantar e copiar a URL terminada em `/exec`. Não copiar tokens ou senhas.
6. Atualizar a constante `ENDPOINT` em `assets/contact.js` com essa URL. **Não mesclar antes do teste de entrega.** A URL do aplicativo web é pública por design.
7. Testar na prévia da branch e em navegador sem login Google: e-mail recebido na caixa comercial e cópia no Gmail empresarial; confirmação na página, origem correta, Reply-To, mensagens com acentos e rejeição de dados inválidos. A confirmação do script indica aceitação do envio, não comprova entrega ao destinatário.

## Limites e dados
- Até 30 solicitações em 24 horas e 5 a cada 10 minutos, com reserva atômica e reenvio idempotente para o mesmo identificador; se a cota MailApp estiver abaixo de 2 destinatários, bloqueia o envio.
- A propriedade de estado armazena apenas IDs aleatórios, hash e horário/status para deduplicação e limites; não guarda texto ou e-mail em claro. O corpo é encaminhado apenas ao e-mail comercial e ao BCC fixo.
- Não há SMS, WhatsApp automático, chamadas a IA ou cobrança automática. O Google impõe cotas (100 destinatários/dia para conta pessoal Gmail, sujeitas a mudanças).
- As origens autorizadas são o domínio oficial e o endereço estável da prévia desta branch. Antes da incorporação, remova a origem da prévia do script se não for mais necessária.
- A cópia oculta é remetida ao próprio Gmail, que pode consolidá-la no item enviado; conferir se o DOT monitora o assunto `[MAIA | SITE |` tanto na caixa de entrada quanto em Enviados, sem duplicar.
- O BCC não replica futuras respostas dadas no Zoho. Não altera ou configura o Zoho.
