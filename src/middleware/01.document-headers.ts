import { defineMiddleware } from "void";
import { pickDocumentHeaders } from "@/shared/lib/document-headers";

export default defineMiddleware(async (c, next) => {
  await next();
  const headers = pickDocumentHeaders(c.res.headers.get("Content-Type"));
  for (const [name, value] of Object.entries(headers)) {
    c.header(name, value);
  }
});
