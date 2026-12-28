# Karaoke Connect V3 — Pareamento de TV (protótipo)
Mantém a V2, com player oficial do YouTube, biblioteca local e medidor de microfone. Acrescenta **tv.html** e **controle.html**.

## Antes de publicar
No console Firebase do projeto Karaoke Connect:
1. Realtime Database > Regras. Substitua o texto pelo conteúdo integral de `firebase-rules.json` e clique em Publicar. Não utilize regras abertas.
2. Authentication > Método de login: Anônimo ativado.
3. Authentication > Configurações > Domínios autorizados: se necessário, adicione `bcruzs-arch.github.io`.
4. A configuração pública do SDK web está em `firebase-config.js`, transcrita da tela de registro do aplicativo. Confira com Configurações do projeto > Seus apps caso a autenticação falhe. Não utilize chaves de conta de serviço nem uma chave da API do YouTube nesta configuração.

## Publicar
Extraia o ZIP e envie os arquivos de aplicativo à raiz do repositório, mantendo a branch main. O arquivo firebase-rules.json é destinado ao console Firebase; não é necessário enviá-lo ao GitHub. Faça commit e aguarde a publicação. Recarregue o aplicativo e feche/reabra abas se o cache antigo persistir.

## Testar
1. Na TV abra https://bcruzs-arch.github.io/Karaoke-Connect/tv.html e selecione Gerar código de pareamento.
2. No iPhone abra https://bcruzs-arch.github.io/Karaoke-Connect/controle.html ou Início > Conexão > Modo controle.
3. Digite os seis números da TV. O celular mostra um PIN de quatro números para confirmar.
4. Na TV autorize somente o PIN idêntico ao do seu celular.
5. No celular escolha um vídeo da biblioteca ou cole um link de um vídeo autorizado para o teste. Toque Enviar para a TV.
6. Caso a TV bloqueie autoplay, pressione Play no player do YouTube com o controle remoto. Teste os comandos Reproduzir e Pausar no iPhone.
7. Encerre a sessão na TV ou desconecte o telefone.

## Segurança e limites
- Autenticação anônima, código expira em 10 min, sala em 2h.
- Sem leitura pública do banco ou listagem de códigos. O PIN é uma confirmação visual; não é senha de login. Somente o celular autorizado pode escrever comandos e o dono da sala pode aprová-lo.
- Este é um protótipo para testes pessoais. Antes de publicar amplamente, configure App Check compatível com os dispositivos e controles de abuso/rate limiting; regras do banco não limitam tentativas de códigos.
- A comunicação de comandos usa Firebase pela internet, não transporta áudio; WebRTC e latência de voz ainda pendentes. A pesquisa integrada no YouTube também está pendente. Não há download/extrator de áudio; player oficial e restrições do YouTube são mantidos.
- Alguns navegadores de TV podem ser incompatíveis com o SDK ou bloquear autoplay. Testes reais no Firebase/iPhone/TCL ainda necessários.
