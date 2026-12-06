import { describe, expect, it } from "vite-plus/test";
import { assetReader } from "./render-card";

const answer = (status: number, body = "") => new Response(body, { status });
const fetchUrl = () => Promise.resolve(answer(200, "fetched"));

describe(assetReader, () => {
  it("should read a file from the static assets binding where it has it", async () => {
    const read = assetReader(
      { fetch: () => Promise.resolve(answer(200, "from assets")) },
      () => Promise.reject(new Error("fetched"))
    );
    await expect((await read("https://imaim.ai/a.woff2")).text()).resolves.toBe(
      "from assets"
    );
  });

  it("should fetch the file where the binding lacks it or is missing", async () => {
    const missing = assetReader(
      { fetch: () => Promise.resolve(answer(404)) },
      fetchUrl
    );
    const unbound = assetReader(undefined, fetchUrl);
    await expect(
      (await missing("http://localhost/a.woff2")).text()
    ).resolves.toBe("fetched");
    await expect(
      (await unbound("http://localhost/a.woff2")).text()
    ).resolves.toBe("fetched");
  });
});
