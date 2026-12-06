# Imaimai Portfolio

[imaim.ai](https://imaim.ai)

imaimai17468 のポートフォリオサイト。React と [Void](https://void.cloud) で作り、Cloudflare Workers に配信する。トップページはメニューのプロトタイプで、縦スクロールでメインメニュー、横スクロールでサブメニューを切り替える。

## 構成

| パス | 役割 |
|------|------|
| `src/pages/`、`src/routes/`、`src/middleware/` | Void がファイル名で読むところ。ページ、API ルート、ミドルウェア |
| `src/features/` | 機能ごとのコード。`menu/` がトップのメニュー、`blog/` がブログ |
| `src/domain/`、`src/shared/` | 機能をまたいで使うコード。`src/styles.css` が全ページの CSS |
| `public/` | そのまま配信する画像。`avatar.png`、`icon.png`、`og.png` は旧サイトから引き継いだもの |
| `vite.config.ts` / `void.config.ts` | Vite と Void の設定 |

## 開発

Node 24.22+ か 26.12+ が必要。`mise.toml` で Node と pnpm の版を固定している。

```bash
mise install
pnpm install
pnpm run dev
```

## デプロイ

```bash
npx void deploy
```

Cloudflare のアカウントに対して実行する。

## クレジット

- フォント：[LINE Seed JP](https://seed.line.me/)（SIL Open Font License 1.1）を [Fontsource](https://fontsource.org/fonts/line-seed-jp) 経由で配信
- UI サウンド：[SND](https://snd.dev/) の SND02 piano（演奏 Ayako Taniguchi）
