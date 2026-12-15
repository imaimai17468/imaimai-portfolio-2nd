import { describe, expect, it } from "vite-plus/test";
import { findStandaloneUrls, pageCharset, readLinkCard } from "./link-card";

describe(findStandaloneUrls, () => {
  it("should find each URL that stands alone on its line, once, in order", () => {
    const markdown = [
      "本文です。",
      "",
      "https://example.com/a",
      "",
      "  https://example.com/b  ",
      "文中の https://example.com/c はカードにしない。",
      "https://example.com/a",
    ].join("\n");
    expect(findStandaloneUrls(markdown)).toEqual([
      "https://example.com/a",
      "https://example.com/b",
    ]);
  });

  it("should find a link whose text is its own URL, as an editor writes one", () => {
    const markdown = [
      "[https://example.com/a](https://example.com/a)",
      "[商品](https://example.com/b)",
      "[https://example.com/c](https://example.com/d)",
      "### [https://example.com/e](https://example.com/e)",
    ].join("\n");
    expect(findStandaloneUrls(markdown)).toEqual(["https://example.com/a"]);
  });

  it("should skip a URL inside a code block", () => {
    const markdown = [
      "```bash",
      "https://example.com/in-code",
      "```",
      "https://example.com/out",
    ].join("\n");
    expect(findStandaloneUrls(markdown)).toEqual(["https://example.com/out"]);
  });
});

describe(readLinkCard, () => {
  const page = "https://example.com/articles/1";

  it("should read the OGP title, description, image and site name", () => {
    const html = `<head>
      <meta property="og:title" content="記事の &amp; タイトル">
      <meta property="og:description" content='説明です'>
      <meta property="og:image" content="/images/card.png">
      <meta property="og:site_name" content="Example">
      <title>使われない</title>
    </head>`;
    expect(readLinkCard(html, page)).toEqual({
      description: "説明です",
      image: "https://example.com/images/card.png",
      siteName: "Example",
      title: "記事の & タイトル",
    });
  });

  it("should fall back to the title tag, the description and the host", () => {
    const html = `<title>ページ &#x2014; 名前</title><meta name="description" content="ふつうの説明">`;
    expect(readLinkCard(html, page)).toEqual({
      description: "ふつうの説明",
      siteName: "example.com",
      title: "ページ — 名前",
    });
  });

  it("should drop an image that is not served over https", () => {
    const html = `<meta property="og:title" content="t"><meta property="og:image" content="http://example.com/a.png">`;
    expect(readLinkCard(html, page)?.image).toBeUndefined();
  });

  it("should prefer the secure URL a page gives beside an http image", () => {
    const html = `<meta property="og:title" content="t">
      <meta property="og:image" content="http://shop.example/a.jpg">
      <meta property="og:image:secure_url" content="https://shop.example/a.jpg">`;
    expect(readLinkCard(html, page)?.image).toBe("https://shop.example/a.jpg");
  });

  it("should take a product page's main image where it has no OGP image", () => {
    const html = `<title>商品</title>
      <img id="landingImage" data-old-hires="https://m.media-amazon.com/images/I/a.jpg" src="https://m.media-amazon.com/images/I/a-small.jpg">`;
    expect(readLinkCard(html, page)?.image).toBe(
      "https://m.media-amazon.com/images/I/a.jpg"
    );
  });

  it("should give no card for a page without a title", () => {
    expect(readLinkCard("<p>no head</p>", page)).toBeUndefined();
  });
});

describe(pageCharset, () => {
  it("should take the charset the response header names", () => {
    expect(pageCharset("text/html; charset=EUC-JP", "")).toBe("euc-jp");
  });

  it("should fall back to the meta tag at the head of the page", () => {
    expect(pageCharset("text/html", '<meta charset="Shift_JIS">')).toBe(
      "shift_jis"
    );
    expect(
      pageCharset(
        null,
        '<meta http-equiv="Content-Type" content="text/html; charset=euc-jp">'
      )
    ).toBe("euc-jp");
  });

  it("should read UTF-8 where neither names one", () => {
    expect(pageCharset(null, "<title>t</title>")).toBe("utf-8");
  });
});
