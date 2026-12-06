import { defineMiddleware } from "void";
import { findPostAt, postHead } from "../src/lib/blog/post-head";
import { POSTS } from "../src/lib/blog/posts";

// A post's share tags replace the site's by property; every other page keeps
// the site's.
export default defineMiddleware((c, next) => {
  const post = findPostAt(POSTS, c.req.path);
  if (post !== undefined) {
    const defaults = c.get("headDefaults") ?? {};
    const { meta = [] } = postHead(post);
    c.set("headDefaults", {
      ...defaults,
      meta: [...(defaults.meta ?? []), ...meta],
    });
  }
  return next();
});
