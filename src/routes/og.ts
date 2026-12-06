import { defineHandler } from "void";
import { SITE_METADATA } from "@/domain/site-metadata";
import { respondWithCard } from "@/shared/infrastructure/og-image/card-response";

export const GET = defineHandler((c) =>
  respondWithCard(SITE_METADATA, new URL(c.req.url).origin)
);
