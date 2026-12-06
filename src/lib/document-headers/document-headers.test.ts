import { describe, expect, it } from "vite-plus/test";
import { DOCUMENT_HEADERS, pickDocumentHeaders } from "./document-headers";

describe(pickDocumentHeaders, () => {
  it("should give an HTML document every security header", () => {
    expect(pickDocumentHeaders("text/html; charset=utf-8")).toStrictEqual(
      DOCUMENT_HEADERS
    );
  });

  it.each([["application/json"], ["model/gltf-binary"], [null]])(
    "should give a %s response none of them",
    (contentType) => {
      expect(pickDocumentHeaders(contentType)).toStrictEqual({});
    }
  );
});
