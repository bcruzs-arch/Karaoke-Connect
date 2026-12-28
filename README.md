# Karaoke Connect V4 — Microfone sem fio (protótipo)
Base: V3.0.1 validada pelo usuário. Mantém a biblioteca V2, player oficial do YouTube, pareamento e comandos de vídeo.

## 1. Firebase (não criar outro projeto)
Abra Realtime Database > Regras no projeto existente. Substitua o conteúdo integral pelas novas regras em `firebase-rules.json` e clique em Publicar.
O Firebase continua responsável por pareamento e sinalização WebRTC; ele não transporta nem grava a voz.
Mantenha Authentication > Anônimo ativado. As ofertas e respostas WebRTC ficam somente nas salas autorizadas, com limite de tamanho e remoção ao encerrar a sessão. Não abra leitura/escrita pública do banco.

## 2. GitHub Pages
Envie os arquivos extraídos para a raiz de bcruzs-arch/Karaoke-Connect, branch main, substituindo versões antigas.
O arquivo firebase-rules.json é destinado ao console Firebase; não precisa entrar no GitHub.
Aguarde o deploy. Abra https://bcruzs-arch.github.io/Karaoke-Connect/tv.html?v=400 na TV e https://bcruzs-arch.github.io/Karaoke-Connect/controle.html?v=400 no iPhone. Confira se ambos exibem V4.
Se aparecer a versão antiga, teste uma aba privada ou limpe o cache do navegador do site.

## 3. Primeiro teste de voz (sem playback)
1. Coloque ambos os dispositivos na MESMA rede Wi-Fi, de preferência sem isolamento de clientes. Deixe a TV com volume físico baixo.
2. Gere o código de pareamento na TV e confirme o PIN do iPhone como na V3.
3. No controle, deixe o vídeo pausado e clique em Ativar microfone na TV. Permita o microfone no navegador.
4. Aguarde o sinal Voz recebida na TV. A saída de voz começa muda; selecione Ouvir voz conscientemente. O controle da interface inicia em 10%, mas a TV pode não respeitar o volume programático; também ajuste o controle físico.
5. Fale uma palavra curta em volume normal. Se tiver eco, microfonia ou atraso incômodo, use Silenciar na TV ou Desligar microfone no celular imediatamente.
6. Confira RTT, buffer de recepção e se os status indicam conexão. Leia os números após alguns segundos; alguns navegadores não disponibilizam todos os dados.
7. Teste Silenciar voz e Desligar microfone no celular. Confira se a voz para e o ícone de microfone do iPhone some.
8. Só depois repita com o vídeo tocando em volume baixo.

## Indicadores de atraso
- RTT: ida e volta de rede da conexão WebRTC, não atraso da voz.
- Buffer de recepção: tempo médio recente no jitter buffer do receptor, quando o navegador fornece a estatística.
- Nenhum indicador mede o atraso total microfone→alto-falante, que inclui processamento e saída física.
Para medir atraso acústico de ponta a ponta, use um terceiro aparelho para gravar um som curto (por exemplo, uma palma moderada) e a resposta da TV, com o playback desligado. Depois compare as duas ocorrências no áudio da gravação. Evite sons fortes e volumes elevados. A meta de 20 ms é experimental, não garantia.

## Limitações
- WebRTC direto com candidatos locais; não há servidor TURN, STUN externo nem roteamento do áudio pelo Firebase. Pode falhar se o Wi-Fi bloquear comunicação entre clientes, se o navegador não suportar WebRTC ou se o Safari/TV não trocar candidatos locais compatíveis.
- Alguns navegadores de TV podem bloquear áudio até interação com o controle.
- Não há processamento de afinação, ranking real ou pesquisa integrada YouTube.
- O volume digital da saída é limitado a 50% no controle, mas o volume físico depende do aparelho.
- Testes de lógica/sinalização foram simulados; ainda não houve teste real com microfone iOS e alto-falantes TCL.
- Protótipo de uso pessoal; antes de disponibilizar publicamente, adicionar App Check e proteção contra abuso de salas.
