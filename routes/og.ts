import { defineHandler } from "void";
import { respondWithCard } from "../src/lib/og-image/card-response";
import { SITE_METADATA } from "../src/lib/site-metadata/site-metadata";

export const GET = defineHandler((c) =>
  respondWithCard(SITE_METADATA, new URL(c.req.url).origin)
);
