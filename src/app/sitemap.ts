import type { MetadataRoute } from "next";
import { listVideos } from "@/lib/data/catalog";
import { publicEnv } from "@/lib/env";
import { isHiddenFromSearch } from "@/lib/seo";

const PAGES = ["", "/explore-careers", "/counselling", "/programmes", "/resources", "/how-it-works", "/contact"];

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalogue = await listVideos();
  // /programmes/<category> asks visitors to log in, so listing it would only send search engines to the login page
  return [...PAGES, ...catalogue.videos.filter((v) => !isHiddenFromSearch(v.slug)).map((v) => `/videos/${v.slug}`)].map((path) => ({ url: `${publicEnv.siteUrl}${path}` }));
}
