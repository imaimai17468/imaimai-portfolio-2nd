import { ArrowLeft, Keyboard } from "lucide-react";
import "./_components/blog.css";

export default function BlogPage() {
  return (
    <main className="blog">
      <a className="blog-back" href="/">
        <ArrowLeft aria-hidden="true" />
        メニューに戻る
      </a>
      <h1 className="blog-title">
        <Keyboard aria-hidden="true" />
        ブログ
      </h1>
      <p className="blog-empty">まだ記事はありません。</p>
    </main>
  );
}
