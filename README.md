# Daruma — Daruma-otoshi for WordPress

**Play:** https://mt8.github.io/wp-daruma/

A joke game. A real WordPress runs in your browser through the official WordPress Playground. Pick files in the file list and pull them out one by one, like the blocks of a Daruma-otoshi. Each pull scores points. When the home page or the admin breaks, the daruma falls and the game is over. You can post your score to X with `#Daruma #WPDaruma`.

- A file's points stay hidden until you pull it. Files closer to the core are worth more, and break things more easily.
- Pull several files at once for a multiplier, up to ×3 with 9 files.
- Japanese and English UI. The WordPress inside is in English.

Inspired by Daruma-otoshi, a traditional Japanese toy.

## 日本語

**遊ぶ:** https://mt8.github.io/wp-daruma/

ジョークゲームです。公式のWordPress Playgroundで、ブラウザの中に本物のWordPressが動きます。ファイル一覧から選んだファイルを、だるま落としのように1本ずつ抜いていきます。抜くたびに得点が入り、トップページか管理画面が崩れたらゲームオーバーです。結果は `#Daruma #WPDaruma` を付けてXに投稿できます。

だるま落としから着想を得たゲームです。

## How it works

- `index.html` — the game UI.
- `pg.js` — starts the official WordPress Playground (`@wp-playground/client`) with `blueprint.json`, lists the files, deletes them and checks whether the site still works.
- `blueprint.json` — latest WordPress, PHP 8.3, logged in, networking off.
- `og.png` — the share image for X and other social sites (built by `src/og.py`).

Everything runs in your browser. Deleted files only disappear from your own in-browser WordPress; a reload starts a fresh one.

## Disclaimer

This is a joke project. It is not affiliated with or endorsed by the WordPress Foundation, WordPress.org or the WordPress Playground project. WordPress is a trademark of the WordPress Foundation.

## License

GPL-2.0-or-later. `pg.js` bundles `@wp-playground/client` (GPL-2.0-or-later).
