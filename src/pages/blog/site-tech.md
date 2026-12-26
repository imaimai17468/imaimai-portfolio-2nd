---
title: 個人サイトで使っている技術
date: 2026-12-06
description: Void、React、Three.js、Cloudflare Workers で作り直した imaim.ai の技術と実装を紹介します。
tags:
  - void
  - three.js
  - react
---

ポートフォリオサイトである [imaim.ai](https://imaim.ai/) をリニューアルしました。

以前は自作のRust製Webフレームワークであるhypersigを利用した静的サイトでしたが、今回はVoid、React、Three.js、Cloudflare Workersを組み合わせた構成に変更しています。

個人のポートフォリオサイトくらいは、普段のWeb開発ではなかなか扱わない技術を試したり、操作感や質感にこだわったりできる場所にしたいと考えています。

今回は、3Dモデルが並ぶ卓上のメニューを、スクロールやドラッグによって操作するサイトを制作しました。

あわせて、Markdownで記事を書けるブログも追加しています。

この記事では、その裏側で利用している技術や実装について紹介します。

ソースコードは以下のリポジトリで公開しています。

https://github.com/imaimai17468/imaimai-portfolio-2nd

## 技術スタック

| 領域 | 技術 |
| --- | --- |
| フレームワーク | [Void](https://void.cloud/) |
| UI | React 19 / React Compiler |
| 言語 | TypeScript 7 |
| 開発基盤 | Vite+ |
| 3Dグラフィックス | Three.js / TSL |
| グラフィックスAPI | WebGPU / WebGL 2 |
| モデリング | Blender / Blender MCP |
| モデル形式・圧縮 | GLB / Meshopt |
| スタイリング | CSS |
| ページ遷移 | View Transitions API |
| フォント | LINE Seed JP / M PLUS 3 / Fontsource |
| ブログ | @void/md / Mermaid / KaTeX |
| 音声処理 | Web Audio API |
| UIサウンド | [SND](https://snd.dev/) |
| BGM生成 | Stable Audio 3 |
| インフラ | Cloudflare Workers |
| OGP生成 | Void Image / Cloudflare Browser Run |
| コード品質 | Oxlint / Oxfmt / React Doctor |
| テスト | Vitest |
| 環境管理 | mise / pnpm |
| CI | GitHub Actions |

React Three FiberやFramer Motion、Tailwind CSSなどは利用せず、Three.jsやCSS、ブラウザAPIを直接扱っています。

## VoidとCloudflare Workers

今回、Webフレームワークには [Void](https://void.cloud/) を採用しました。

VoidはViteをベースとした、Cloudflare Workers向けのWebフレームワーク兼デプロイツールです。

ReactによるSSR、ファイルベースルーティング、HTTPエンドポイント、ミドルウェア、キャッシュ、デプロイなどを扱えます。

```ts
export default defineConfig({
  plugins: [
    voidPlugin(),
    voidReact({
      react: {
        compiler: true,
      },
    }),
  ],
});
```

React Compilerも有効にしています。

現在のサイトではReact Server Componentsは使わず、トップページはサーバーで描画したあと全体をHydrationし、ブログはデプロイ時に作ったHTMLのうち、操作する部品だけをHydrationするアイランド構成にしています。

```mermaid
flowchart TD
    accTitle: サイト全体の構成
    accDescr: React と TypeScript のコードを Vite+ と Void でビルドし、Cloudflare の Workers と静的アセットに載せる。Workers は SSR を行い、OGP 画像は Browser Run で生成する。ブラウザでは React の DOM、Three.js、Web Audio API が動く。
    Source["React / TypeScript"]
    Build["Vite+ / Void"]

    subgraph CF["Cloudflare"]
        Worker["Workers / SSR"]
        Assets["Static Assets"]
        BrowserRun["Browser Run / OGP生成"]
        Worker --> BrowserRun
    end

    subgraph Client["ブラウザ"]
        DOM["React / DOM"]
        Three["Three.js"]
        Audio["Web Audio API"]
    end

    Source --> Build
    Build --> Worker
    Build --> Assets
    Worker --> DOM
    Assets --> Client
```

CloudflareへのデプロイもVoidから行います。

```bash
pnpm exec void deploy
```

GPUや音声に依存する処理はブラウザ側で実行し、サーバー側ではHTMLの生成を担当します。

## Blender MCPによる3Dモデリング

サイト内には、メニューの各項目を表現する38個の3Dモデルがあります。

プロフィールは人形、経歴はブリーフケース、記事は万年筆といったように、それぞれの項目が持つ意味を小さな卓上オブジェクトとして表現しています。

これらの制作にはBlender MCPを利用しています。

### AIエージェントからBlenderを操作する

Blenderには `bpy` というPython APIがあり、メッシュの生成、マテリアルの設定、モディファイアの適用、エクスポートなどをプログラムから実行できます。

Blender MCPを介してAIエージェントにPythonコードを実行させ、生成されたモデルを視覚的に確認しながら制作を進めています。

```mermaid
flowchart TD
    accTitle: Blender MCP による 3D モデル制作の流れ
    accDescr: デザインと仕様を AI エージェントに渡し、エージェントが Blender MCP 経由で Python の bpy を実行して 3D モデルを作る。見た目を確かめ、直すところがあればエージェントに戻し、完成したら GLB に書き出す。
    Design["デザイン・仕様"]
    Agent["AIエージェント"]
    MCP["Blender MCP"]
    Python["Python / bpy"]
    Model["3Dモデル"]
    Review{"視覚的な確認"}
    Export["GLBへエクスポート"]

    Design --> Agent
    Agent --> MCP
    MCP --> Python
    Python --> Model
    Model --> Review
    Review -->|"修正"| Agent
    Review -->|"完成"| Export
```

テキストや画像から直接3Dモデルを生成するサービスとは異なり、Blenderの機能をプログラマブルに操作するアプローチです。

基本形状にベベルやスムーズシェーディングを組み合わせ、少ない形状と色で意味が伝わるデスクトイのようなデザインを目指しました。

### 3Dモデルのインターフェース

Webアプリケーションに組み込むことを前提として、モデルの制作時には共通の仕様を定義しています。

| 項目 | 仕様 |
| --- | --- |
| 上方向 | Y軸 |
| 原点 | 底面の中心 |
| 底面の位置 | Y = 0 |
| 最大設置面積 | 0.7 × 0.7 |
| 最大高さ | 1.3 |
| マテリアル | 共通の命名規則 |
| テクスチャ | 使用しない |
| ファイル形式 | GLB |

サウンドスイッチのように動作するモデルについては、レバーを独立したノードとして制作し、Three.jsから回転を制御できるようにしています。

モデルを単なる素材としてではなく、インターフェースを持つアプリケーションの構成要素として扱っています。

### モデルのファイルサイズ

テクスチャを利用せず、形状、マテリアル、ライティングによって質感を表現しています。

さらに、Meshoptによるメッシュデータの圧縮を利用しています。

| 項目 | サイズ |
| --- | ---: |
| モデル数 | 38個 |
| 合計 | 約827KB |
| 平均 | 約21.8KB |
| 最小 | 約7.4KB |
| 最大 | 約86.5KB |

```mermaid
xychart-beta
    accTitle: 主な 3D モデルのファイルサイズ
    accDescr: 棒グラフ。製品 7.4 KB、GitHub 9.2 KB、プロフィール 13.2 KB、スイッチ 15.8 KB、電車 30.3 KB、パレット 37.8 KB、Sizu 58.7 KB、ブログ 86.5 KB。
    title "主な3Dモデルのファイルサイズ"
    x-axis ["製品", "GitHub", "プロフィール", "スイッチ", "電車", "パレット", "Sizu", "ブログ"]
    y-axis "ファイルサイズ（KB）" 0 --> 90
    bar [7.4, 9.2, 13.2, 15.8, 30.3, 37.8, 58.7, 86.5]
```

38個すべてのモデルを合わせても1MB未満に収まっています。

## DOMとThree.jsを融合した3D UI

今回のサイトでは、UIのすべてをThree.jsで構築しているわけではありません。

HTMLとCSSによるメニューを基盤とし、その上にThree.jsによる視覚表現を重ねています。

```mermaid
flowchart TD
    accTitle: DOM と Three.js の役割分担
    accDescr: ユーザー入力でメニューの状態が変わり、その状態から HTML と CSS（レイアウト、ボタンとラベル、フォーカスとキーボード操作）と Three.js（3D モデル、ライティングと影、視覚効果）の両方を描く。3D モデルの座標はレイアウトに同期する。
    Input["ユーザー入力"]
    State["メニューの状態"]

    subgraph DOM["HTML / CSS"]
        Layout["レイアウト"]
        Button["ボタン・ラベル"]
        Focus["フォーカス・キーボード操作"]
    end

    subgraph Three["Three.js"]
        Model["3Dモデル"]
        Light["ライティング・影"]
        Effect["視覚効果"]
    end

    Input --> State
    State --> DOM
    State --> Three
    Layout -->|"座標を同期"| Model
```

ボタンやラベルは実際のDOM要素なので、クリック判定やキーボード操作、アクセシビリティなど、ブラウザが提供する機能を利用できます。

3DグラフィックスはUIそのものではなく、UIの視覚的な拡張として扱っています。

### CSSとThree.jsの座標系を同期する

CSSでメニュー全体を傾け、ラベルがテーブル上に印刷されているように見せています。

そのため、CSSの透視投影とThree.jsのカメラを一致させる必要があります。

CSSのperspective距離を p、ビューポートの高さを h とすると、対応するカメラの垂直視野角は以下の式で求められます。

```math
\theta = 2\arctan\left(\frac{h}{2p}\right)
```

Three.jsでは視野角を度数法で指定するため、ラジアンから度への変換も行います。

```ts
camera.fov =
  (2 * Math.atan(viewportHeight / 2 / board.perspective) * 180) /
  Math.PI;
```

さらに、CSSの `rotateX` と `rotateZ` に合わせて、カメラの位置や向き、モデルの座標を調整しています。

```mermaid
flowchart LR
    accTitle: DOM の座標から 3D モデルの位置への変換
    accDescr: DOM 上の基準座標とスクロール位置からボード上の座標を求め、ワールド座標に変換して 3D モデルを置く。
    DOM["DOM上の基準座標"]
    Frame["スクロール位置"]
    Board["ボード上の座標"]
    World["ワールド座標"]
    Model["3Dモデル"]

    DOM --> Board
    Frame --> Board
    Board --> World
    World --> Model
```

これによって、DOM上のラベルとThree.js上のオブジェクトを同じテーブルの上に配置しているように見せています。

### WebGPUとフォールバック

レンダラーにはThree.jsの `WebGPURenderer` を採用しています。

WebGPUが利用できない場合はWebGL 2バックエンドを利用し、それでも初期化できない場合は、Lucideによる2Dアイコンを使ったメニューを維持します。

```mermaid
flowchart TD
    accTitle: レンダラーの選び方
    accDescr: WebGPU に対応していれば WebGPU で描く。対応していなければ WebGL 2 で描けるかを確かめ、描ければ WebGL 2、描けなければ HTML と CSS の 2D 表示にする。
    Start["レンダラー初期化"]
    GPU{"WebGPU対応"}
    GL{"WebGL 2で描画可能"}
    WebGPU["WebGPU"]
    WebGL["WebGL 2"]
    DOM["HTML / CSSによる2D表示"]

    Start --> GPU
    GPU -->|"Yes"| WebGPU
    GPU -->|"No"| GL
    GL -->|"Yes"| WebGL
    GL -->|"No"| DOM
```

また、Three.js Shading Language（TSL）を利用し、Bloomなどの視覚効果も扱っています。

### 2Dと3Dで共通のデザイントークン

3Dモデルの色は、Blender上で固定するのではなく、CSSのデザイントークンから決定しています。

例えば、Blenderで `piece-blue` という名前を付けたマテリアルには、CSSの `--piece-blue` を適用します。

```mermaid
flowchart LR
    accTitle: 色の受け渡し
    accDescr: CSS の --piece-blue のトークンが HTML と CSS の色と Three.js のマテリアルの両方に使われ、GLB のマテリアル名 piece-blue がそのマテリアルに結び付く。
    GLB["GLB / piece-blue"]
    Token["CSS / --piece-blue"]
    DOM["HTML / CSS"]
    Material["Three.js Material"]

    Token --> DOM
    Token --> Material
    GLB --> Material
```

これによって、ライトモードとダークモードの切り替えも3Dモデルに反映できます。

## 自作の物理スクロールエンジン

メニューの操作には、ブラウザ標準のスクロールではなく、独自のスクロールエンジンを利用しています。

縦方向でメインメニュー、横方向でサブメニューを移動し、慣性やバネ、終端での抵抗、項目ごとのクリック感などを実装しています。

### バネによるアニメーション

スクロール終了時には、着地点に向かってバネのように移動します。

質量を1とした場合、バネの加速度は以下の式で表現できます。

```math
a = -k(x-x_{\mathrm{target}})-cv
```

臨界減衰を目標として、減衰係数を設定しています。

```math
c = 2\sqrt{k}
```

実装では、バネの周期から剛性を求め、速度と位置を更新しています。

```ts
export function stepSpring(
  state: SpringState,
  target: number,
  dt: number,
  period: number
): SpringState {
  const stiffness = ((2 * Math.PI) / period) ** 2;
  const damping = 2 * Math.sqrt(stiffness);

  const acceleration =
    -stiffness * (state.position - target) -
    damping * state.velocity;

  const velocity = state.velocity + acceleration * dt;

  return {
    position: state.position + velocity * dt,
    velocity,
  };
}
```

デルタタイムに上限を設け、1フレームの計算を4回に分けて積分することで、フレーム時間の変動による数値計算の不安定化を抑えています。

着地点については、現在位置だけでなく、ドラッグ終了時の速度も考慮して決定しています。

### Rubber Banding

スクロール可能な範囲を超えた場合には、iOSなどで見られるRubber Bandingに近い処理を行っています。

スクロール端からの超過量を d とすると、実際の移動量は以下のようになります。

```math
f(d)=\frac{d}{1+0.55d}
```

```mermaid
xychart-beta
    accTitle: Rubber Banding による移動量の変化
    accDescr: 折れ線グラフ。入力の移動量が 0 から 5 まで増えると、そのままなら実際の移動量も 0 から 5 まで増えるが、Rubber Banding では 0.65、0.95、1.13、1.25、1.33 と伸びが小さくなっていく。
    title "Rubber Bandingによる移動量の変化"
    x-axis "入力移動量" [0, 1, 2, 3, 4, 5]
    y-axis "実際の移動量" 0 --> 5
    line [0, 1, 2, 3, 4, 5]
    line [0, 0.65, 0.95, 1.13, 1.25, 1.33]
```

引っ張るほど抵抗が強くなるため、スクロールの終端を感覚的に認識できます。

### Detent

縦方向のスクロールには、物理的なダイヤルのようなクリック感を与えるため、Detentと呼ばれる処理も加えています。

最も近い項目の中心からの距離を非線形に変換します。

```math
f(d)=\frac{1}{2}\operatorname{sgn}(d)
\left(2|d|\right)^\gamma
```

縦方向では指数を1.8、横方向では1に設定しています。

```mermaid
xychart-beta
    accTitle: Detent による移動量の変化
    accDescr: 折れ線グラフ。中心からの距離が 0 から 0.5 まで増えるとき、変換後の距離は 0.028、0.096、0.199、0.335、0.5 と、中心の近くでは小さく、0.5 で元の距離に追いつく。
    title "Detentによる移動量の変化"
    x-axis "中心からの距離" [0, 0.1, 0.2, 0.3, 0.4, 0.5]
    y-axis "変換後の距離" 0 --> 0.5
    line [0, 0.1, 0.2, 0.3, 0.4, 0.5]
    line [0, 0.028, 0.096, 0.199, 0.335, 0.5]
```

項目の中心付近では動きを抑え、項目間では変化を大きくすることで、カチカチと切り替わるような操作感を表現しています。

## Reactと命令的な描画処理の共存

Reactを利用しているからといって、すべての状態をReactのStateで管理する必要はありません。

今回のサイトでは、選択中の項目や詳細画面の開閉などの離散的な状態と、スクロール位置や速度などの連続的な状態を分離しています。

```mermaid
flowchart TD
    accTitle: MenuScroller の状態の分け方
    accDescr: ユーザー入力を MenuScroller が受け、連続的な状態と離散的な状態に分ける。連続的な状態は DOM への直接描画と Three.js の更新に、離散的な状態は React の state を通して React のレンダリングに使う。
    Input["ユーザー入力"]
    Scroller["MenuScroller"]

    Input --> Scroller

    Scroller --> Continuous["連続的な状態"]
    Scroller --> Discrete["離散的な状態"]

    Continuous --> DOM["DOMへの直接描画"]
    Continuous --> Three["Three.jsの更新"]

    Discrete --> React["React State"]
    React --> Render["Reactのレンダリング"]
```

毎フレーム変化する座標については、Reactのレンダリングを介さず、DOMの `transform` やThree.jsのオブジェクトを直接更新しています。

```ts
row.mainItem.style.transform = shiftTransform;
```

一方で、選択項目の変更などはReactで管理し、イベントリスナーとの接続には `useEffectEvent` を利用しています。

宣言的なUIと命令的な描画処理を対立するものとして扱わず、それぞれの得意な領域で利用しています。

## GPU負荷に応じた品質調整

端末の性能差を考慮し、フレーム時間に応じて3Dグラフィックスの品質を調整しています。

| 品質 | DPR上限 | シャドウマップ |
| --- | ---: | ---: |
| High | 2.0 | 2048 × 2048 |
| Medium | 1.5 | 1024 × 1024 |
| Low | 1.0 | 512 × 512 |

```mermaid
xychart-beta
    accTitle: シャドウマップの相対画素数
    accDescr: 棒グラフ。High を 100 としたとき、Medium は 25、Low は 6.25。
    title "シャドウマップの相対画素数"
    x-axis ["High", "Medium", "Low"]
    y-axis "Highを100とした割合" 0 --> 100
    bar [100, 25, 6.25]
```

30サンプル以上のフレーム時間を取得し、その中央値が20msを超えた場合に品質を1段階下げます。

単一の遅いフレームではなく中央値を利用することで、一時的な負荷の影響を抑えています。

現在は品質を下げる方向にのみ調整し、操作感の安定を優先しています。

## Web Audio APIによるサウンドデザイン

操作感を構成する要素として、アニメーションだけでなく音も取り入れています。

### Audio Spriteによる効果音

UIサウンドには [SND](https://snd.dev/) のSND02というピアノ音源を利用しています。

複数の効果音を1つのファイルにまとめたAudio Spriteをデコードし、必要な区間だけを再生します。

```ts
source.start(0, offset, duration);
```

デコードした音源は再利用し、効果音ごとの通信やデコード処理を避けています。

また、メニューの移動、項目の決定、詳細画面の開閉、サウンドスイッチの切り替えで、それぞれ異なる音を鳴らしています。

### BGMのループ再生

BGMにはStable Audio 3で生成した約59.8秒のAAC音源を利用しています。

AACにはエンコーダー由来の無音サンプルが含まれる場合があり、単純なループ再生では境界に隙間が生じることがあります。

そこで、デコード後のPCMデータから有音区間を検出し、ループ範囲を設定しています。

```ts
source.loop = true;
source.loopStart = range.start;
source.loopEnd = range.end;
```

ブラウザの自動再生制限も考慮し、初期状態では音声を無効にしています。

ユーザーがサウンドスイッチを操作すると、BGMとUIサウンドが有効になります。

## Markdownで書くブログ

メニューの「機能」の列からは、ブログに移動できます。

記事は `src/pages/blog/` に置いたMarkdownファイルで、`@void/md` がページとして描画し、デプロイ時にHTMLとして書き出します。

### 必要な部品だけを動かすアイランド構成

ブログのページはVoidのアイランドページとして作っています。

ページ全体はサーバー側で描画したHTMLのまま表示し、ブラウザで動かすのは、メニューに戻るリンクと、Mermaidの図、KaTeXの数式を描く部品だけです。

```mermaid
flowchart LR
    accTitle: ブログの記事が描かれる流れ
    accDescr: Markdown をデプロイ時に HTML にする。ハイドレーションでメニューに戻るリンクが動き、ブラウザの待機中に Mermaid の図と KaTeX の数式を描く。
    MD["Markdown"]
    HTML["HTML（デプロイ時に生成）"]
    Back["メニューに戻るリンク"]
    Mermaid["Mermaidの図"]
    Math["KaTeXの数式"]

    MD --> HTML
    HTML -->|"Hydration"| Back
    HTML -->|"ブラウザの待機中に描画"| Mermaid
    HTML -->|"ブラウザの待機中に描画"| Math
```

MermaidとKaTeXは、該当するコードブロックを含む記事でのみ、ブラウザの手が空いてから読み込みます。

描画が終わるまでは元のコードが表示されるため、ライブラリを読み込めない場合も内容は読めます。

図の色はサイトのデザイントークンから取得し、ダークモードの切り替えに合わせて描き直しています。

トークンは `color-mix()` などで定義しているため、そのままではMermaidが色として解釈できません。

そこで、1ピクセルのCanvasに塗ってから読み戻し、RGBに変換して渡しています。

### メニューからのページ遷移

メニューからブログへの移動には、ページをまたぐView Transitionを利用しています。

ほかの項目と同じように3Dモデルがアイコンに変わったあと、アイコンとタイトルがブログの見出しの位置へ移動します。

ブログからメニューに戻ると、ほかの項目を閉じたときと同じように元の位置へ戻り、3Dモデルの表示に切り替わります。

### 長文向けのフォント

メニューのLINE Seed JPは太いウェイトのみを利用しているため、長文を読むブログでは、M PLUS 3のRegularとMediumを利用しています。

可変フォントから2つのウェイトを切り出し、Unicodeの範囲ごとに分割したWOFF2として配信しています。

## Cloudflare Browser RunによるOGP画像生成

OGP画像の生成には `void/image` を利用しています。

本番環境ではCloudflare Browser RunによってPNG画像を生成します。

トップページの画像に加えて、ブログの記事ごとにもタイトルを入れた画像を同じ仕組みで生成しています。

画像生成のたびにブラウザを起動するとコストがかかるため、VoidのISRキャッシュを利用しています。

```mermaid
flowchart TD
    accTitle: OGP 画像を返す流れ
    accDescr: GET /og を受けて、キャッシュにあればキャッシュ済みの PNG を返す。なければ Browser Run で画像を生成し、成功すれば PNG を返してキャッシュし、失敗すれば静的な og.png へリダイレクトする。
    Request["GET /og"]
    Cache{"キャッシュに存在するか"}
    Return["キャッシュ済みPNG"]
    Generate["Browser Runによる画像生成"]
    Result{"生成成功"}
    PNG["PNGを返却・キャッシュ"]
    Fallback["静的なog.pngへリダイレクト"]

    Request --> Cache
    Cache -->|"Yes"| Return
    Cache -->|"No"| Generate
    Generate --> Result
    Result -->|"Yes"| PNG
    Result -->|"No"| Fallback
```

再検証間隔は1年間に設定し、デプロイ時の更新を前提として生成結果を長期間再利用しています。

生成に失敗した場合は、静的なOGP画像へリダイレクトします。

### 日本語フォントのサブセット

フォントにはLINE Seed JPのBoldとExtraBoldを利用しています。

日本語フォントは収録文字数が多いため、OGP画像の生成時には、タイトルと説明文に含まれる文字から必要なFontsourceのサブセットを特定しています。

```mermaid
flowchart LR
    accTitle: OGP 画像に使うフォントの選び方
    accDescr: タイトルと説明文の文字を Unicode Range と照らし合わせ、必要な WOFF2 だけを読み込んで OGP 画像を描く。
    Text["タイトル・説明文"]
    Unicode["Unicode Rangeとの照合"]
    Fonts["必要なWOFF2"]
    Image["OGP画像"]

    Text --> Unicode
    Unicode --> Fonts
    Fonts --> Image
```

必要なフォントファイルのみを扱うことで、画像生成時のフォント取得量を抑えています。

## アーキテクチャとAI駆動開発基盤

コードの配置は、以前紹介したFunctional Vertical Slice Architecture（FVSA）に沿っています。

`src/features/menu` と `src/features/blog` に機能ごとのコードを置き、両方が使うものだけを `src/shared` と `src/domain` に移しています。

物理演算や座標計算などのロジックと、DOMやGPUを操作する副作用を伴う処理も分離しています。

機能どうしや層をまたぐimportは、テンプレートリポジトリと同じLintルールで検出しています。

設計思想については、以下の記事で詳しく紹介しています。

https://zenn.dev/imaimai17468/articles/c786a7991bc272

また、開発基盤についてもAIエージェントによる開発を前提としています。

Claude CodeのHooksを利用したルールの動的な読み込み、コマンドの実行制御、品質ゲート、Vite+による開発ツールの統合などを取り入れています。

より汎用的な構成については、フロントエンド開発用のテンプレートリポジトリで公開しています。

https://github.com/imaimai17468/imaimai-front-templete

## おわりに

今回のポートフォリオでは、Webフレームワークやアーキテクチャだけでなく、3Dモデリング、物理演算、グラフィックス、サウンドデザインなど、普段のフロントエンド開発とは少し異なる領域にも踏み込んでみました。

特に、HTMLとCSSを基盤としたまま3Dグラフィックスを取り入れることや、Reactと命令的な描画処理を共存させることは、Webならではの面白さだと感じています。

新しい技術にすべてを置き換えるのではなく、既存のWeb標準が得意とする部分を残しながら、新しい表現を組み合わせていく。

今後もポートフォリオサイトを、そうした技術やデザインを試す場所として育てていきたいと思います。
