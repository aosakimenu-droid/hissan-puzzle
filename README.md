# ひっさんパズル

[筆算と九九の無料ゲームを開く](https://hissan-puzzle.pages.dev/)

「商を書くのはどこ？」「繰り上がりの数はいつ足すの？」と迷ったら、オレンジのマスをひとつずつ埋めてみてください。小学生向けの算数ゲームです。登録不要で、タブレットの数字ボタンとキーボードで遊べます。

[![筆算をといて、ネコをあつめよう！](./assets/home-preview-v2.jpg)](https://hissan-puzzle.pages.dev/)

## いっしょに試すなら

- [掛け算の筆算で繰り上がりを書く](https://hissan-puzzle.pages.dev/seo-carry-multiplication)では、19×7 を例に、6 を書く場所とタイミングを確認できます。
- [割り算の筆算を順番に解く](https://hissan-puzzle.pages.dev/seo-division-confusing)では、72÷3 から始めて、商の途中に 0 が入る 306÷3 も試せます。
- [答えを隠せる九九表](https://hissan-puzzle.pages.dev/kuku-table)では、丸の数を見て、好きな段から3問練習できます。

## 保護者・先生へ

[答え付きの無料プリント](https://hissan-puzzle.pages.dev/print-practice)は1枚6問です。同じ問題のリンクをコピーして、紙とタブレットで使えます。[配布用の練習カード](https://hissan-puzzle.pages.dev/classroom)からは、教材を開けるQRコード付きカードを印刷できます。

ゲーム内のコインやガチャは無料です。コインと学習記録は、使っている端末のブラウザに残ります。[保護者向けガイド](https://hissan-puzzle.pages.dev/parent-guide)と[プライバシーについて](https://hissan-puzzle.pages.dev/privacy)もご覧ください。

## 開発

静的HTMLとJavaScriptで動作します。ページは拡張子なしのURLを使用します。公開先は Cloudflare Pages です。学習回数の集計仕様は [ANALYTICS.md](./ANALYTICS.md) にまとめています。

Node.js 24 で `node --test tests/*.test.mjs` を実行すると、練習問題や記録の動作を確認できます。見出しには M PLUS Rounded 1c のサブセットを使用しています。[フォントのライセンス](./assets/MPLUS-LICENSE.txt)
