#!/bin/sh
# Rebuild pg.js from src/pg.js (needs Node.js)
npm i --no-save @wp-playground/client@3.1.68 esbuild@0.28.2
npx esbuild src/pg.js --bundle --format=esm --minify --target=es2022 --outfile=pg.js
