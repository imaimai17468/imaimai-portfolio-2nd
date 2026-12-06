import { PostListPage } from "@/features/blog/post-list-page";
import { POSTS } from "@/features/blog/posts";
// Void finds a page's islands by reading the specifier as written, and it
// resolves a relative one but not the `@/` alias.
import PostBrowser from "../../features/blog/post-browser" with {
  island: "load",
};

export default function BlogIndex() {
  return (
    <PostListPage>
      <PostBrowser posts={POSTS} />
    </PostListPage>
  );
}
