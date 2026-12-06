---
title: 記事の見た目を確かめるための見本
date: 2026-12-06
description: 開発中だけ表示される見本の記事です。本番には出ません。
tags:
  - void
  - markdown
---

この記事は `pages/blog/sample.dev.md` にあり、`pnpm run dev` のときだけ `/blog/sample` に出ます。ファイル名の `.dev` が、本番のビルドから外す印です。

## 見出し

本文の段落です。**太字**と[リンク](https://imaim.ai)と `インラインのコード` を確かめます。

- 箇条書きの 1 つ目
- 箇条書きの 2 つ目

> 引用のブロックです。

```ts
export function greet(name: string): string {
  return `こんにちは、${name}`;
}
```

::: tip
補足のコンテナです。
:::

## 図

```mermaid
graph LR
  A["メニュー"] --> B["ブログ"]
  B --> C["記事"]
  C -->|戻る| B
```

## グラフ

```mermaid
xychart-beta
  title "月ごとの閲覧数"
  x-axis ["1月", "2月", "3月", "4月"]
  y-axis "閲覧数" 0 --> 500
  bar [120, 340, 410, 280]
  line [120, 340, 410, 280]
```

```mermaid
pie title 書いた記事の内訳
  "React" : 5
  "Cloudflare" : 3
  "そのほか" : 2
```

## 数式

文中の数式は使わず、式はブロックで書きます。

```math
e^{i\pi} + 1 = 0
```

```math
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
```
