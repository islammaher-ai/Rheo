#!/bin/zsh
cd "${0:A:h}"
if ! curl -fs -o /dev/null http://127.0.0.1:4197/; then
  (sleep 1; open http://127.0.0.1:4197/) &
  /Applications/ChatGPT.app/Contents/Resources/node server.mjs
else
  open http://127.0.0.1:4197/
fi
