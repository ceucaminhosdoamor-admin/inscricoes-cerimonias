# Checklist de teste (janeiro, com a equipe)

Para testar sem esperar as datas reais, crie na aba **Agenda** uma linha de teste com uma data daqui a 5 dias (por exemplo `TESTE`, data, `Cerimônia de teste`, abre hoje). Ela vira a "próxima cerimônia". Apague a linha ao terminar.

## Inscrição
- [ ] Abrir o site no celular: aparecem a cerimônia certa, a data e o horário.
- [ ] Inscrever 3 pessoas da equipe: uma que nunca consagrou, uma que consagrou em outro lugar e uma da casa.
- [ ] As 3 aparecem na aba Inscrições e na aba Irmãos.
- [ ] A pergunta "Foi no Céu?" só aparece para quem marca que já consagrou.
- [ ] Inscrever de novo o mesmo celular: não cria linha nova, só atualiza.
- [ ] Data de nascimento de alguém com 15 anos: o site recusa.
- [ ] 16 ou 17 anos: aceita e avisa sobre o termo.
- [ ] Celular sem DDD ou fixo: o site pede para conferir.

## Confirmação
- [ ] Em `/confirmar`, celular certo com data de nascimento errada: não confirma.
- [ ] Dados certos com "Vou": a coluna Resposta vira "Vou".
- [ ] Trocar para "Desta vez não vou": a resposta muda.

## Rotinas (use o menu Céu)
- [ ] **Enviar aviso da segunda agora**: o e-mail chega para todos de EMAILS_EQUIPE, com o texto e o link de confirmar.
- [ ] **Gerar e enviar a lista do dia agora**: o PDF chega, abre no celular e imprime bem em A4.
- [ ] Na lista: totais certos, "Não · pulseira" para quem nunca consagrou, menores com "termo".
- [ ] **Atualizar painel agora**: os números batem com a aba Inscrições.
- [ ] **Fazer backup agora**: aparece a cópia na pasta "Backups Céu Inscrições" do Drive.

## Plano B
- [ ] O Google Forms antigo continua funcionando e o link está guardado.
- [ ] Todos da equipe sabem trocar o link da bio.

## Depois do teste
- [ ] Apagar a linha de teste da Agenda e as inscrições de teste.
- [ ] Trocar o link da bio pelo site.
