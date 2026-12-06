import { defineHandler } from "void";
import { SITE_METADATA } from "@/domain/site-metadata";
import { respondWithCard } from "@/shared/infrastructure/og-image/card-response";
import { assetReader } from "@/shared/infrastructure/og-image/render-card";

export const GET = defineHandler((c) =>
  respondWithCard(
    SITE_METADATA,
    new URL(c.req.url).origin,
    assetReader(c.env.ASSETS)
  )
);
