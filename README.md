# NEROXI V0.15.1 — QR USDT CORRIGIDO

## Correção
- O QR Code USDT foi incorporado diretamente no HTML como imagem PNG em Base64.
- A imagem do cartão USDT e a imagem ampliada do diálogo usam o mesmo QR incorporado.
- A abertura por `content://` no Android não depende mais de encontrar `icons/usdt-qr.png` ao lado do HTML.
- O arquivo original `icons/usdt-qr.png` permanece no pacote para manutenção e publicação.

## Publicação
Substitua os arquivos do repositório pelos arquivos deste pacote. Publique a raiz com `index.html`, `manifest.webmanifest` e `icons/`.

## Segurança
Antes de utilizar ou divulgar o QR Code para receber fundos, confira com seu aplicativo de carteira se ele corresponde ao endereço USDT exibido e às redes Ethereum (ERC20) e Polygon. A revisão aqui confirma que a imagem é carregada corretamente, não valida a carteira ou o destino do QR.
