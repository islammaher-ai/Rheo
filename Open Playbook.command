#!/bin/zsh
cd "${0:A:h}"
if ! curl -fsS -o /dev/null http://127.0.0.1:4173/app.js; then
  (sleep 1; open http://127.0.0.1:4173/) &
  /Applications/ChatGPT.app/Contents/Resources/node server.mjs
else
  open http://127.0.0.1:4173/
fi
