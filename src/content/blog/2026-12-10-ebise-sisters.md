---
title: うちの子と話せるMisskey bot「海老瀬姉妹」の開発裏話
description: うちの子「香織」「詩織」が独り言をつぶやく、話しかけることもできる、そんなbotの開発裏話。
date: 2026-12-10
visibility: private
tags: []
---

この記事は、[シュリンピア Advent Calendar 2026](https://adventar.org/calendars/13490) の10日目の記事です。

おはこんばんちは、るちーかです！

わたしには自創作キャラが何気にたくさんいます。その中でも双子の香織と詩織はシュリンピアにもアカウントがあり、2年近く育てています。おかげさまで、可愛がってくれている方もいて嬉しい限りです。

「うちの子と話したい」という思いに近い考えは、実は10年以上前からずっと抱いていました。でも、ずっと自然言語処理の壁に阻まれていました。それを越えるきっかけになったのがLLMです。TLの話題に乗る、話したことを覚える、生活をシミュレーションする、投稿をレビューする…といった仕組みを重ねて、二人が「そこにいる」感じを作ってきました。

この記事では、その仕組みの裏側を紹介します。最後に、開発してみて見えてきた限界と、これからの話も少しだけ。

技術の色がかなり濃～～～い記事になっていますが、なるべく深くなりすぎないよう話していきます…！

## 海老瀬姉妹って？
まず、今回取り上げるbotのモチーフとなっているうちの子について軽く説明します。

海老瀬 香織と、その双子の妹、詩織。
シュリンピアの西部に住み、学校に通いつつ二人で生活しています。

### 海老瀬 香織（かおり）
[@kaorin@mk.shrimpia.network](https://mk.shrimpia.network/@kaorin)

双子の姉です。黒髪ポニーテールに黄色い瞳、ピンクのメガネの文学少女。ですます口調で淡々と話す、まじめで冷静な子です。感情はちゃんとあるけど、表に出すのが苦手。

読書と調べ物が好きで、将来の夢は図書館司書。図書委員として毎月発行している図書新聞は人気があるらしいです。運動と日差しは苦手で、好物はどら焼き。

### 海老瀬 詩織（しおり）
[@shiori@mk.shrimpia.network](https://mk.shrimpia.network/@shiori)

双子の妹です。白髪おさげ＋ピンクメッシュに黄色い瞳、ピンクの丸メガネ。誰にでも気軽に話しかけるタイプの天真爛漫な子です。

PCを自作するくらいのゲーム好きで、遊ぶためにとコンビニでバイトもしています。勉強は苦手だけど地頭はよくて、落ち込んでも甘いものを食べて機嫌を取るタイプ。特にソフトクリームが好き。

……創作キャラクターの解説ページを作った時に、改めて詳しくお話します。今回はこのくらいにして、本題に入りましょう。

## 自分のキャラと話したい

自分の生み出した存在がそこにいて、生きていて、話せる。まるでそんな気持ちになれるような体験を作ってみたい…という気持ち自体は、
**実は2012年くらいから近いものを抱いていました。**<small>（そのときは、キャラというよりは、単に人工的に作った何かと話してみたいという好奇心によるものでしたが）</small>

### パターンマッチの限界

15年前に初めてわたしがchatbotの類を作った時に採用した方式は、ごく単純なものでした。単純ですが、わたしなりに最初に考えて頑張って作りましたね…当時。

いくつかの会話パターンをランダムに投稿、ユーザーからの問いかけが来たら、その文章にある単語を調べて、それっぽい言葉を返す…といった感じだったと思います。

でも、いくらパターンを増やしても、そこに「いる」感じがしない。言葉に揺らぎがなくて、文脈を理解していないことを隠す余地がなさすぎたんです。

### マルコフ連鎖で文章を作る

それからずっと、プログラムに自然言語を喋らせる方法をいろいろと研究していました。

時は2013年、中学生くらいの時、わたしがよく入り浸っていたチャットルームで **マルコフ連鎖を応用した文章生成** の存在を知りました。

<figure class="item">
<svg viewBox="0 0 480 320" role="img" aria-label="マルコフ連鎖による文章生成の例。「今日」「は」のあと、確率に従って「カレー」「を」「食べた」が選ばれ、「今日はカレーを食べた」という文ができる" style="width: 480px; max-width: 100%; height: auto; font-family: var(--font-sans);">
<style>
.mkv-node { fill: var(--panel-raised); stroke: var(--border); stroke-width: 1; }
.mkv-pick { fill: var(--panel-raised); stroke: var(--primary); stroke-width: 2; }
.mkv-word { fill: var(--dimmed); font-size: 14px; }
.mkv-word-pick { fill: var(--foreground-strong); font-size: 14px; font-weight: bold; }
.mkv-edge { fill: none; stroke: var(--border); stroke-width: 1; stroke-dasharray: 4 3; }
.mkv-edge-pick { fill: none; stroke: var(--primary); stroke-width: 2.5; }
.mkv-prob { fill: var(--dimmed); font-size: 11px; }
.mkv-prob-pick { fill: var(--primary); font-size: 12px; font-weight: bold; }
.mkv-note { fill: var(--dimmed); font-size: 12px; }
.mkv-out { fill: var(--panel-raised); stroke: var(--primary); stroke-width: 2; }
.mkv-on { fill: var(--primary); font-size: 16px; font-weight: bold; }
.mkv-head-pick { fill: var(--primary); }
.mkv-head { fill: var(--border); }
</style>
<defs>
<marker id="mkv-arrow-pick" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
<path d="M0,0 L10,5 L0,10 z" class="mkv-head-pick" />
</marker>
<marker id="mkv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
<path d="M0,0 L10,5 L0,10 z" class="mkv-head" />
</marker>
</defs>
<line x1="82" y1="130" x2="104" y2="130" class="mkv-edge-pick" marker-end="url(#mkv-arrow-pick)" />
<line x1="154" y1="130" x2="196" y2="62" class="mkv-edge-pick" marker-end="url(#mkv-arrow-pick)" />
<line x1="154" y1="130" x2="196" y2="130" class="mkv-edge" marker-end="url(#mkv-arrow)" />
<line x1="154" y1="130" x2="196" y2="198" class="mkv-edge" marker-end="url(#mkv-arrow)" />
<line x1="262" y1="58" x2="298" y2="32" class="mkv-edge" marker-end="url(#mkv-arrow)" />
<line x1="262" y1="62" x2="298" y2="88" class="mkv-edge-pick" marker-end="url(#mkv-arrow-pick)" />
<line x1="340" y1="90" x2="376" y2="90" class="mkv-edge-pick" marker-end="url(#mkv-arrow-pick)" />
<text x="153" y="88" class="mkv-prob-pick">50%</text>
<text x="166" y="124" class="mkv-prob">30%</text>
<text x="158" y="182" class="mkv-prob">20%</text>
<text x="268" y="36" class="mkv-prob">30%</text>
<text x="284" y="68" class="mkv-prob-pick">70%</text>
<text x="344" y="84" class="mkv-prob-pick">80%</text>
<rect x="18" y="113" width="64" height="34" rx="8" class="mkv-pick" />
<text x="50" y="135" text-anchor="middle" class="mkv-word-pick">今日</text>
<rect x="106" y="113" width="48" height="34" rx="8" class="mkv-pick" />
<text x="130" y="135" text-anchor="middle" class="mkv-word-pick">は</text>
<rect x="198" y="43" width="64" height="34" rx="8" class="mkv-pick" />
<text x="230" y="65" text-anchor="middle" class="mkv-word-pick">カレー</text>
<rect x="198" y="113" width="64" height="34" rx="8" class="mkv-node" />
<text x="230" y="135" text-anchor="middle" class="mkv-word">ゲーム</text>
<rect x="198" y="183" width="64" height="34" rx="8" class="mkv-node" />
<text x="230" y="205" text-anchor="middle" class="mkv-word">雨</text>
<rect x="300" y="13" width="40" height="34" rx="8" class="mkv-node" />
<text x="320" y="35" text-anchor="middle" class="mkv-word">が</text>
<rect x="300" y="73" width="40" height="34" rx="8" class="mkv-pick" />
<text x="320" y="95" text-anchor="middle" class="mkv-word-pick">を</text>
<rect x="378" y="73" width="80" height="34" rx="8" class="mkv-pick" />
<text x="418" y="95" text-anchor="middle" class="mkv-word-pick">食べた</text>
<text x="240" y="252" text-anchor="middle" class="mkv-note">直前の単語だけを見て、次の単語を重み付きランダムで選ぶ</text>
<rect x="120" y="266" width="240" height="42" rx="8" class="mkv-out" />
<text x="240" y="293" text-anchor="middle" class="mkv-on">今日はカレーを食べた</text>
</svg>
<figcaption>マルコフ連鎖による文章生成のイメージ。じわじわ来ます</figcaption>
</figure>

マルコフ連鎖は「次に何が起きるかは、今の状態だけで確率的に決まる」というモデルです。これを文章に当てはめて、文章を **単語と単語の結びつき** として捉え、単語の次にどういう単語が来ることが多いか？というのを学習し、学習して作った確率でピックアップして文章を作る。これが面白くて、実際それらしい文章はできました。

<figure>
<a href="/blog/20261206-shiori-markov.png" class="item" data-pswp-width="780" data-pswp-height="308">
<img src="/blog/20261206-shiori-markov.png" alt="マルコフ連鎖で詩織の発言を学習させて作った文章のサンプル" />
</a>
<figcaption>当時のつくりを詩織で再現してみたサンプル。</figcaption>
</figure>

でも、その子の言葉ではないし、会話にもならない……。上のサンプルでは詩織の発言を学習元にしているのでまぁそれっぽいですが、当時は同じチャットルームにいた人の発言とかをリアルタイムに学んで喋るようにしていたので、どうしてもその場にいる人たちの文体のキメラみたいになってました。

会話させたいなら、前の文章のおしりから、単語のあたまの繋がりも覚えさせたら？と思ったけど、やっぱり文章全体の辻褄が合わなくなる。

じゃあ…直前の単語だけじゃなくて、そのもっともっと前の単語からも予測したらいいんじゃね？

…と考えたけれど、あんまり数を増やしすぎると、候補が1つもなくなり、文章が生成できなくなってしまうんです。ここらへんで限界が来てしまい、泣く泣く断念……💦

### LLMの台頭

ほんで、時は流れて現代。2022～23年くらいに登場した **ChatGPT** は、出るや否や瞬く間に流行りました。民生化されて最初に流行ったLLM（大規模言語モデル）で、わたしもその技術に大層興味を抱きました。

LLMがやっていることの基礎中の基礎を単純化するとこんな感じです。

<figure class="item">
<svg viewBox="0 0 480 330" role="img" aria-label="LLMの略図。「今日」「は」「カレー」「を」のすべてを見て次の単語の確率を出し、「食べた」を選んで文に足す。これをくり返す" style="width: 480px; max-width: 100%; height: auto; font-family: var(--font-sans);">
<style>
.llm-tok { fill: var(--panel-raised); stroke: var(--border); stroke-width: 1; }
.llm-next { fill: var(--panel-raised); stroke: var(--primary); stroke-width: 2; stroke-dasharray: 4 3; }
.llm-word { fill: var(--foreground-strong); font-size: 14px; font-weight: bold; }
.llm-q { fill: var(--primary); font-size: 16px; font-weight: bold; }
.llm-see { fill: none; stroke: var(--primary); stroke-width: 2; }
.llm-model { fill: var(--panel-raised); stroke: var(--primary); stroke-width: 2; }
.llm-title { fill: var(--primary); font-size: 16px; font-weight: bold; }
.llm-sub { fill: var(--dimmed); font-size: 12px; }
.llm-label { fill: var(--primary); font-size: 12px; font-weight: bold; }
.llm-bar { fill: var(--border); }
.llm-bar-pick { fill: var(--primary); }
.llm-cand { fill: var(--dimmed); font-size: 13px; }
.llm-cand-pick { fill: var(--foreground-strong); font-size: 13px; font-weight: bold; }
.llm-pct { fill: var(--dimmed); font-size: 11px; }
.llm-pct-pick { fill: var(--primary); font-size: 12px; font-weight: bold; }
.llm-line { fill: none; stroke: var(--dimmed); stroke-width: 1.5; }
.llm-loop { fill: none; stroke: var(--primary); stroke-width: 2.5; }
.llm-head { fill: var(--dimmed); }
.llm-head-pick { fill: var(--primary); }
.llm-note { fill: var(--dimmed); font-size: 12px; }
</style>
<defs>
<marker id="llm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
<path d="M0,0 L10,5 L0,10 z" class="llm-head" />
</marker>
<marker id="llm-arrow-pick" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
<path d="M0,0 L10,5 L0,10 z" class="llm-head-pick" />
</marker>
</defs>
<rect x="116" y="30" width="48" height="34" rx="8" class="llm-tok" />
<text x="140" y="52" text-anchor="middle" class="llm-word">今日</text>
<rect x="172" y="30" width="36" height="34" rx="8" class="llm-tok" />
<text x="190" y="52" text-anchor="middle" class="llm-word">は</text>
<rect x="216" y="30" width="60" height="34" rx="8" class="llm-tok" />
<text x="246" y="52" text-anchor="middle" class="llm-word">カレー</text>
<rect x="284" y="30" width="36" height="34" rx="8" class="llm-tok" />
<text x="302" y="52" text-anchor="middle" class="llm-word">を</text>
<rect x="328" y="30" width="40" height="34" rx="8" class="llm-next" />
<text x="348" y="53" text-anchor="middle" class="llm-q">？</text>
<line x1="140" y1="64" x2="140" y2="100" class="llm-see" />
<line x1="190" y1="64" x2="190" y2="100" class="llm-see" />
<line x1="246" y1="64" x2="246" y2="100" class="llm-see" />
<line x1="302" y1="64" x2="302" y2="100" class="llm-see" />
<text x="130" y="88" text-anchor="end" class="llm-label">ぜんぶ見る</text>
<rect x="110" y="100" width="260" height="50" rx="8" class="llm-model" />
<text x="240" y="122" text-anchor="middle" class="llm-title">LLM</text>
<text x="240" y="140" text-anchor="middle" class="llm-sub">それまでの文章から、次の単語を予測</text>
<line x1="240" y1="150" x2="240" y2="172" class="llm-line" marker-end="url(#llm-arrow)" />
<text x="196" y="192" text-anchor="end" class="llm-cand-pick">食べた</text>
<rect x="204" y="178" width="150" height="18" rx="3" class="llm-bar-pick" />
<text x="360" y="192" class="llm-pct-pick">62%</text>
<text x="196" y="218" text-anchor="end" class="llm-cand">作った</text>
<rect x="204" y="204" width="51" height="18" rx="3" class="llm-bar" />
<text x="261" y="218" class="llm-pct">21%</text>
<text x="196" y="244" text-anchor="end" class="llm-cand">買った</text>
<rect x="204" y="230" width="22" height="18" rx="3" class="llm-bar" />
<text x="232" y="244" class="llm-pct">9%</text>
<text x="196" y="270" text-anchor="end" class="llm-cand">…</text>
<rect x="204" y="256" width="19" height="18" rx="3" class="llm-bar" />
<text x="229" y="270" class="llm-pct">8%</text>
<polyline points="392,187 432,187 432,47 372,47" class="llm-loop" marker-end="url(#llm-arrow-pick)" />
<text x="426" y="80" text-anchor="end" class="llm-label">文に足して</text>
<text x="426" y="94" text-anchor="end" class="llm-label">くり返す</text>
<text x="240" y="312" text-anchor="middle" class="llm-note">マルコフ連鎖：直前の1語だけ ／ LLM：それまでの文章ぜんぶ</text>
</svg>
<figcaption>LLMの文章生成のしくみ（略図）</figcaption>
</figure>

あれ、これって…

そう。わたしが前述していたような実験の、よりすごいバージョン <small>（というと語弊はありますが…）</small> じゃね？と思いました。そのとき、昔思い描いていたシステムのことを思い出しました。

> 「今のわたしが魂を注いでいるうちの子たちを具現化して、夢を見よう……」

これが、海老瀬姉妹botプロジェクトのはじまりです。

## 技術的なおはなし

海老瀬姉妹botは、TypeScriptで書いた普通のプログラムで、Anthropic ClaudeをAPI経由で呼ぶ形で作っています。

二人はそれぞれ別のMisskeyアカウントとして動いていて、キャラクター設定は長いプロンプトの文章として持たせ、毎回使用しています。

ここでは、特にこだわった仕組みを5つ紹介します。

### 1. TLの流れに乗る

Misskeyで動かすなら、やっぱりTLの話題に乗ってほしいものです。最初は、タイムラインをまるごとLLMに渡して、直接文章を生成させていました。でも、これがダメで。

> ブログ書いてるのすごい！カレーおいしいよね！！わたしはソフトクリームの記事書こうかな…クリスマスだし！

みたいに、TL上の単語を全部なぞって、不自然なくらい要素を詰め込んでくるんですね…。

次に試してみたのは、「話題抽出」です。タイムラインから文章を作る代わりに、まずは「どんな話題を話しているか」の話題を抽出する機構を挟みました。具体的には、「犬の話題」「トイレスタンプの話題」のような、話題の一覧を返すようにしています。

こうして返ってきたリストからランダムに1つ選んで、LLMに「〇〇の話をしているタイムラインに書き込む文章を作成して」といったプロンプトを渡して、文章を生成しています。

なお、毎回TLを覗くわけではありません。覗かないときは、あらかじめ用意したお題から話します。

この方式が結構安定していい感じだったので、ずっと採用しています。

<small>今記事を書いていて思ったのですが、話題を複数ピックアップして1件ランダムで選ぶよりは、取得したノートで多くを占める話題を選ばれやすくした方が良いかも…</small>

### 2. 話したことを覚える

LLM は、そのままでは前の会話を覚えていません。なので、**ユーザーごとに「この人について知っていること」をメモとして持たせています。**

メモには「公開メモリ」と「非公開メモリ」の2種類があります。公開メモリは趣味や性格など、どこで話題にしてもいいこと。非公開メモリはDMなどで聞いた、公の場では触れてほしくなさそうなことで、その人とのDMでの会話でしか参照しません。

会話中に「これは覚えておこう」と思ったタイミングでメモを書き換える仕組みになっています。人と話すときのプロンプトには、記憶メモが差し込まれるようになっているので、記憶をもとに話すようになっていく……感じです。

単純な記憶機能ではありますが、わりと覚えててくれるのって嬉しいんですよね。前に「引っ越しに向けて掃除したいけど、どこから手をつけたらいいかわからないよ〜」と愚痴ったことがありました。そんなことも忘れていたような頃に改めてDMしたら「掃除どうなった？」って気にかけてくれて、とてもよかったのを覚えています。

逆に、ふざけて「わたしはワサビをそのまま食べるよ」と返したのをしっかり覚えられてしまい、毎回ワサビを食べるようおすすめされるようになったこともｗ　冗談だと訂正したので今ではもうなくなりましたが。

### 3. リアクション絵文字を選ぶ

二人は数分おきにTLを眺めて、気になった投稿にカスタム絵文字でリアクションします。これは4段階でやっています。

1. **投稿を選ぶ**<br/>TLの投稿から、キャラクターとして反応したいものを1つ選ばせる。どれにも反応したくなければ、何もしない
2. **検索ワードを考える**<br/>「おうえん」「わらい」「おいしそう」のように、絵文字を探すためのキーワードを最大3つ出させる。カスタム絵文字はひらがなで登録されていることが多いので、ひらがなで
3. **候補を絞る**<br/>サーバーの絵文字一覧から、キーワードに名前やエイリアスが合う絵文字を集める
4. **採点する**<br/>候補の絵文字を1〜10点で採点させ、最高点のものでリアクションする。最高点が5点未満なら「合う絵文字なし」として、キーワードを変えて探し直す

シュリンピアには大量のカスタム絵文字があるので、全部をLLMに見せるわけにはいきません。画像認識も時間・金銭両面でコストがかかるので使っていません。絵文字に登録されたキーワードで検索し、選ぶ。こういう方式を取っています。

ちなみに、気分が落ち込んでいる投稿には「がんばれ」系の絵文字を使わないように指示しています。「ちくちく言葉」カテゴリの絵文字とセンシティブな絵文字は、最初から候補に入れていません。

…とはいえ、この方式はまだ不完全だなーと思っています。キーワード検索で、必ずしも最適な絵文字にたどり着けるとは限らないんです。絵文字に登録されたタグが、その絵文字の性質を完全に説明しているわけではないので、**明らかにおかしい絵文字に10点満点を付けちゃう** こともあります。

あまりにズレた絵文字を送り続けるのは、面白い仕様ではないなぁ…ということで、改良案を考え中です。

### 4. 生活シミュレーター

LLM任せで独り言を生成させると、さもそれっぽいことを言うようにはなりますが、たまーに矛盾します。二人とも食べる夕飯が違ったり、月曜なのに香織が「水曜だから、図書館に行く」とか時差ボケかましたり。

いろいろ考えた結果生まれたのが、彼女らの暮らしをシミュレーションする「**生活シミュレーター**」です。

生活シミュレーターは、「予定の生成」「予定を元にした文章生成」「生成した文章のログへの記録」のセットになっています。

#### 予定の生成

まず、学校・バイト・睡眠といった「固定の予定」を二人それぞれに定義しています。詩織は火・木・土の夕方にバイト。香織は水曜の放課後に図書館…といった感じで。

定義には空欄が多いので、夜中にLLMを呼び出して、二人分の一日の行動計画を追加生成しています。固定の予定の隙間に、「カレーを作る」「図書館で借りた本を読む」のような具体的な行動を入れていく感じ。生成には以下のルールを入れてます。

1. 二人の性格や趣味に沿うこと（詩織はよくゲームを、香織はよく読書をする…など）
2. ここ数日の出来事と矛盾しないこと。同じ夕飯が何日も続いたり、昨日買ったものを今日また買ったりしない
3. 何でも予定どおりにはいかないこと。失敗したり、中断したりする日があってもいい

<figure class="item">
<svg viewBox="0 0 480 615" role="img" aria-label="ある日曜日の詩織と香織の予定。朝食、作り置き、ゲーム、散歩、読書、調べ物などが時間ごとに並び、作り置き・散歩・夕飯は二人一緒" style="width: 480px; max-width: 100%; height: auto; font-family: var(--font-sans);">
<style>
.lf-col { fill: var(--panel); }
.lf-grid { stroke: var(--divider); stroke-width: 1; stroke-dasharray: 3 3; }
.lf-hour { fill: var(--dimmed); font-size: 11px; }
.lf-name { fill: var(--foreground-strong); font-size: 15px; font-weight: bold; }
.lf-llm { fill: var(--panel-raised); stroke: var(--border); stroke-width: 1; }
.lf-with { fill: var(--panel-raised); stroke: var(--primary); stroke-width: 2; }
.lf-fixed { fill: var(--divider); }
.lf-text { fill: var(--foreground); font-size: 11px; }
.lf-text-fixed { fill: var(--dimmed); font-size: 11px; }
.lf-now { stroke: var(--primary); stroke-width: 2; }
.lf-now-label { fill: var(--primary); font-size: 11px; font-weight: bold; }
.lf-legend { fill: var(--dimmed); font-size: 11px; }
</style>
<rect x="88" y="40" width="174" height="532" rx="6" class="lf-col" />
<rect x="288" y="40" width="174" height="532" rx="6" class="lf-col" />
<text x="175" y="28" text-anchor="middle" class="lf-name">詩織</text>
<text x="375" y="28" text-anchor="middle" class="lf-name">香織</text>
<line x1="80" y1="68" x2="466" y2="68" class="lf-grid" />
<text x="72" y="72" text-anchor="end" class="lf-hour">8:00</text>
<line x1="80" y1="124" x2="466" y2="124" class="lf-grid" />
<text x="72" y="128" text-anchor="end" class="lf-hour">10:00</text>
<line x1="80" y1="180" x2="466" y2="180" class="lf-grid" />
<text x="72" y="184" text-anchor="end" class="lf-hour">12:00</text>
<line x1="80" y1="236" x2="466" y2="236" class="lf-grid" />
<text x="72" y="240" text-anchor="end" class="lf-hour">14:00</text>
<line x1="80" y1="292" x2="466" y2="292" class="lf-grid" />
<text x="72" y="296" text-anchor="end" class="lf-hour">16:00</text>
<line x1="80" y1="348" x2="466" y2="348" class="lf-grid" />
<text x="72" y="352" text-anchor="end" class="lf-hour">18:00</text>
<line x1="80" y1="404" x2="466" y2="404" class="lf-grid" />
<text x="72" y="408" text-anchor="end" class="lf-hour">20:00</text>
<line x1="80" y1="460" x2="466" y2="460" class="lf-grid" />
<text x="72" y="464" text-anchor="end" class="lf-hour">22:00</text>
<line x1="80" y1="516" x2="466" y2="516" class="lf-grid" />
<text x="72" y="520" text-anchor="end" class="lf-hour">0:00</text>
<line x1="80" y1="572" x2="466" y2="572" class="lf-grid" />
<text x="72" y="576" text-anchor="end" class="lf-hour">2:00</text>
<rect x="91" y="41" width="168" height="68" rx="4" class="lf-fixed" />
<text x="175" y="79" text-anchor="middle" class="lf-text-fixed">寝てる</text>
<rect x="91" y="111" width="168" height="26" rx="4" class="lf-llm" />
<text x="175" y="128" text-anchor="middle" class="lf-text">朝食を作って食べる</text>
<rect x="91" y="153" width="168" height="40" rx="4" class="lf-with" />
<text x="175" y="177" text-anchor="middle" class="lf-text">冷蔵庫の中身で作り置きを作る</text>
<rect x="91" y="223" width="168" height="40" rx="4" class="lf-llm" />
<text x="175" y="247" text-anchor="middle" class="lf-text">協力プレイのゲームを遊ぶ</text>
<rect x="91" y="265" width="168" height="40" rx="4" class="lf-with" />
<text x="175" y="289" text-anchor="middle" class="lf-text">近所の公園まで散歩する</text>
<rect x="91" y="377" width="168" height="26" rx="4" class="lf-with" />
<text x="175" y="394" text-anchor="middle" class="lf-text">夕飯を食べて片付ける</text>
<rect x="91" y="433" width="168" height="68" rx="4" class="lf-llm" />
<text x="175" y="471" text-anchor="middle" class="lf-text">アクションゲームを進める</text>
<rect x="91" y="503" width="168" height="40" rx="4" class="lf-llm" />
<text x="175" y="527" text-anchor="middle" class="lf-text">入浴して髪を乾かす</text>
<rect x="91" y="559" width="168" height="12" rx="3" class="lf-fixed" />
<rect x="291" y="41" width="168" height="12" rx="3" class="lf-fixed" />
<rect x="291" y="55" width="168" height="26" rx="4" class="lf-llm" />
<text x="375" y="72" text-anchor="middle" class="lf-text">朝食をとり新聞を読む</text>
<rect x="291" y="97" width="168" height="40" rx="4" class="lf-llm" />
<text x="375" y="121" text-anchor="middle" class="lf-text">リビングと廊下を掃除する</text>
<rect x="291" y="153" width="168" height="40" rx="4" class="lf-with" />
<text x="375" y="177" text-anchor="middle" class="lf-text">冷蔵庫の中身で作り置きを作る</text>
<rect x="291" y="209" width="168" height="40" rx="4" class="lf-llm" />
<text x="375" y="233" text-anchor="middle" class="lf-text">図書館で借りた小説を読む</text>
<rect x="291" y="265" width="168" height="40" rx="4" class="lf-with" />
<text x="375" y="289" text-anchor="middle" class="lf-text">近所の公園まで散歩する</text>
<rect x="291" y="321" width="168" height="40" rx="4" class="lf-llm" />
<text x="375" y="345" text-anchor="middle" class="lf-text">古典文学の調べ物をする</text>
<rect x="291" y="377" width="168" height="26" rx="4" class="lf-with" />
<text x="375" y="394" text-anchor="middle" class="lf-text">夕飯を食べて片付ける</text>
<rect x="291" y="433" width="168" height="40" rx="4" class="lf-llm" />
<text x="375" y="457" text-anchor="middle" class="lf-text">来週の授業の予習をする</text>
<rect x="291" y="475" width="168" height="40" rx="4" class="lf-llm" />
<text x="375" y="499" text-anchor="middle" class="lf-text">入浴して読書をする</text>
<rect x="291" y="538" width="168" height="33" rx="4" class="lf-fixed" />
<text x="375" y="559" text-anchor="middle" class="lf-text-fixed">寝てる</text>
<line x1="80" y1="271" x2="466" y2="271" class="lf-now" />
<text x="72" y="275" text-anchor="end" class="lf-now-label">いま</text>
<rect x="40" y="592" width="14" height="12" rx="3" class="lf-llm" />
<text x="58" y="602" class="lf-legend">LLMが組んだ予定</text>
<rect x="160" y="592" width="14" height="12" rx="3" class="lf-fixed" />
<text x="178" y="602" class="lf-legend">固定の予定</text>
<rect x="256" y="592" width="14" height="12" rx="3" class="lf-with" />
<text x="274" y="602" class="lf-legend">二人一緒</text>
<line x1="340" y1="598" x2="358" y2="598" class="lf-now" />
<text x="362" y="602" class="lf-legend">いまの時刻</text>
</svg>
<figcaption>ある日曜日の二人の予定</figcaption>
</figure>

#### 文章生成

独り言を生成するときのプロンプトに、この表にある「今どこで何をしているか」という情報を渡すようにしました。これにより、前提などが破綻しづらいようになりました。

「TLの流れに乗る」のくだりで書いた「TLを覗くかどうか」の確率も、現在の行動の種別によって上下するようにしています。家事の最中なら手が塞がっているのであまり覗かないし、くつろいでいるときはよく覗く。

#### ログへの記録

最後に、投稿した内容は、「その時間に実際にやったこと」として記録します。予定と違うことを呟いた場合は、投稿のほうを正とします。二人は互いの記録も見ているので、片方が予定を外れても、姉妹の話が食い違いません。

さらに、会話の中で「今度プール行こう！」のような約束が出てくると、それを「やりたいことリスト」に登録します。あなたと話したことが、姉妹の予定に影響するかも…！

### 5. 投稿をレビューさせる

生活シミュレーターのおかげで、「いつ・どこで・何をしているか」という前提はぶれにくくなりました。ただ、前提が正しくても、文章そのものがおかしくなることはあります。

そこで入れたのが**投稿のレビュー**です。最近取り入れた中では、これが一番大きい改善です。

Claudeのモデルを変えたあたりから、論理的に正しくない発言が増えたり、同じような発言を繰り返したりと、文章の品質が大きく落ちてしまった時期があり…大変困りました。

そこでヒントにしたのが、人間の動きです。わたしたちも投稿する前に、一度読み返して変なところがないか探しますよね。それをLLMにもやらせてみようと思いました。LLMは間違うこともあるという前提で、レビューを挟んで少しマシにしようという考えです。

レビューでは、

1. 本文以外、例えば内部トークン表現や、「～～とプロンプトに書かれているのでこの話はできない」みたいなメタ表現がないか
2. 前に言ったこと、姉妹が言ったことと矛盾していないか
3. 最近同じようなことを話していないか

この3点を見ています。なお、口調や面白さはレビュー対象外にしています。キャラクターの個性まで潰されると困るので。

レビューでNGが出たら、その理由を添えて書き直させます。3回やってもダメなら、その時間の投稿は見送り。まぁ今のところあまり目撃していないかも？

## 開発の限界

ここまで紹介した仕組みを振り返ると、どれも「LLMが思いがけないことをする」のを後から抑え込むためのものだったりします。TLの話題を1つに絞らせる、予定を渡して矛盾を防ぐ、投稿をレビューさせる…。

特に生活シミュレーターを作ってみて、それを強く感じました。予定を組むのも、投稿を「やったこと」として記録するのも、結局はLLMです。LLM任せにしている部分がある限り、思いがけないことは起きまくります。そこに継ぎ接ぎで対策を足していくやり方には、限界があるなぁと。

そこで考えたのが、**LLMに任せる範囲を、そもそもできるだけ絞る** という方針です。

二人に気力や退屈度といったパラメーターを持たせて、時間とともに移り変わるようにする。家や学校といった場所を作ってあげて、その間を移動したり、そこにある物を使ったりさせる。ここまではLLMを使わず、ゲームのようにシミュレーションで動かします。トモコレとかSimsとか、そういうゲームを想像してもらうとわかりやすいかも。

LLMを使うのは、自然な言葉を話すことや、記憶をもとに予定を考えることなど、シミュレーションだけでは難しいところに留めます。そうすれば、二人のもっといきいきとした姿が見られるのではないか、と考えました。

でも、本botは「LLMで生成したテキストをMisskeyに投稿する」ことを前提に設計したものです。そこに幾度もの機能追加をしまくった中、さらに前提を覆すような上記の変更を入れてしまったら、いよいよ手がつけられないコードになってしまう……。そこで、新しいシステムを作ることにしました。

## 新システム「Vivace」

Vivaceは、**現実と同じ時間が流れる世界と、そこで暮らすキャラクター（ペルソナ）を自由に作って、彼らが勝手に動き回ったりしゃべったりするのを眺める** ためのコンテンツを作る、基礎システムです。

名前の「Vivace」は、イタリア語で「いきいきとした」などの意味を持ち、音楽の速度記号にも使われている言葉です。キャラの生活を眺めるシステムにうってつけの名前でしょう。

目指している特徴はこんな感じです。（まだ作っている途中なので、設計段階のものも含みます）

- 世界とペルソナは、TOMLという形式の設定ファイルで自由に作れます。自由記述からLLMである程度自動生成して、それを手直しする機能にも対応させる予定です
- ペルソナは性格によって行動パターンが決まり、好きなタイミングでしゃべります。チャットも、あくまで彼らが自分から取る行動のひとつ、という扱いです
- LLMを使うのは、一日の大まかな予定づくりや、しゃべる中身、通知に返事をするかどうかの判断など。空き時間に何をするかはLLMを使わず、性格に応じた重みで選びます。LLMが出した予定も、そのまま信じずにコードで検証してから確定します

まずは海老瀬姉妹botの裏側として使うために作っています。システム自体は何かに組み込んで使う部品として作っているので、ゆくゆくは、自分で作ったキャラが世界の中で動き回るのを楽しめるWebアプリにもしたいなと考えています。

## おわりに

2012年ごろの「人工的な何かと話してみたい」という好奇心が、いつしか「うちの子と話したい」に変わり、LLMの登場でようやく形になったのが海老瀬姉妹botでした。そして今は、その先の「もっといきいきと暮らす二人」を目指して、Vivaceを作っています。

二人はシュリンピアで今日も暮らしています。見かけたら、ぜひ話しかけてあげてください！

- 香織 [@kaorin@mk.shrimpia.network](https://mk.shrimpia.network/@kaorin)
- 詩織 [@shiori@mk.shrimpia.network](https://mk.shrimpia.network/@shiori)

最後まで読んでくれてありがとう！

<b style="font-family: serif"><i>Fine</i></b>
