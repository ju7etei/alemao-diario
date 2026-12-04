#!/bin/bash
# Dê dois cliques neste arquivo para abrir o site no seu Mac.
# Ele liga um pequeno servidor local (o site precisa dele para ler os arquivos JSON).
# Para desligar, feche a janela do Terminal.
cd "$(dirname "$0")"
echo "Abrindo o Alemão Diário em http://localhost:8000 ..."
( sleep 1; open "http://localhost:8000" ) &
ruby -run -e httpd . -p 8000
