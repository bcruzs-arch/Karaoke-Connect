# Karaoke Connect — V1

## O que esta versão já faz
- Interface mobile responsiva (PWA).
- Biblioteca demonstrativa com busca e seleção.
- Prévia de palco e letras ilustrativas.
- Solicita permissão e capta o microfone real do celular.
- Exibe medidor de nível de áudio em tempo real.
- Guarda um recorde local demonstrativo no navegador (estrutura pronta para evolução).

## O que ainda NÃO faz
- Não transmite voz para a televisão.
- Não descobre TVs automaticamente nem faz pareamento real.
- Não reproduz instrumentais licenciados nem vídeos do YouTube.
- Não calcula afinação, ritmo ou pontuação vocal real.
- O ranking entre amigos ainda usa dados ilustrativos.

## Como testar
1. Hospede a pasta em um serviço HTTPS (por exemplo, GitHub Pages ou outro host estático).
2. Abra o endereço HTTPS no Safari (iPhone) ou Chrome (Android).
3. Autorize o microfone na tela Microfone.
4. Fale ou cante e observe o medidor de áudio.
5. Para instalar como app, use "Adicionar à Tela de Início" no iPhone ou "Instalar app/Adicionar à tela inicial" no Android, se o navegador oferecer.

**Importante:** o acesso ao microfone exige contexto seguro (HTTPS ou localhost). Abrir o HTML diretamente como arquivo pode impedir a permissão.
