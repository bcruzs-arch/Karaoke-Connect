# Karaoke Connect — V2: player YouTube

## Instalação no GitHub Pages
Extraia o ZIP e envie os quatro arquivos para a raiz do repositório, substituindo os da V1. Faça commit na branch main. Aguarde a publicação e recarregue a página (se necessário, feche e reabra o site para atualizar o cache).

## Teste no iPhone
1. Abra o site publicado por HTTPS.
2. Entre em Músicas. No YouTube, escolha um vídeo que você tem autorização para reproduzir e que permita incorporação; use Compartilhar > Copiar link.
3. Cole o link, dê um nome opcional e toque em Adicionar e abrir palco.
4. Toque em Play no player oficial.
5. Ative o microfone abaixo do vídeo. Permita o acesso e confira o medidor.
6. Volte à biblioteca e confira se o vídeo foi salvo. O armazenamento é local.
7. Saia do palco: o player é desmontado e, ao sair das telas de microfone/palco, a captura é encerrada.

Aceita links watch, youtu.be, shorts, live e embed, ou identificadores de 11 caracteres. Não usa chave da API, não busca nem baixa mídia automaticamente. A reprodução ocorre no player oficial com seus controles, anúncios e restrições.

## Limitações
- A pesquisa na biblioteca é local; ainda não existe pesquisa integrada pela Data API.
- A reprodução depende de internet, permissão de incorporação e condições do YouTube.
- A captação foi integrada ao palco, mas não transmite nem amplifica a voz.
- Pareamento com TV, pontuação por afinação e ranking online ainda não foram implementados.
- Letras são exibidas pelo próprio vídeo; não há letras sincronizadas independentes.
- A atualização do service worker substitui o cache antigo e prefere a rede; pode exigir reabrir a página após a publicação.
