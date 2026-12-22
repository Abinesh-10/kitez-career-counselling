/**
 * Videos that are only there to test the website. They stay visible to anyone with
 * the link, but search engines are told to leave them out and the sitemap skips
 * them. Remove a slug here, or delete the video, once a real one replaces it.
 */
const NOT_FOR_SEARCH = new Set(["test-video-second-student", "demo-purpose-short-1ba856"]);

export const isHiddenFromSearch = (videoSlug: string) => NOT_FOR_SEARCH.has(videoSlug);

/** Breadcrumb markup: each crumb is a name and a path such as "/counselling" (the first is usually the home page). */
export function breadcrumbList(site: string, crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${site}${crumb.path === "/" ? "" : crumb.path}`,
    })),
  };
}
