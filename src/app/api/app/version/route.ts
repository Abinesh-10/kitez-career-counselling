import { appJson, appRoute } from "@/lib/app-api";
import { APP_RELEASE } from "@/lib/app-release";

export const dynamic = "force-dynamic";

/**
 * The newest app build, so a phone running an older one can say so. `downloadUrl` is optional:
 * set APP_DOWNLOAD_URL (a link to the newest file, for example in Google Drive) and the app shows
 * a Download button; without it the app only tells her a new file is ready.
 */
export const GET = appRoute({}, async () => {
  const url = (process.env.APP_DOWNLOAD_URL ?? "").trim();
  return appJson({ ...APP_RELEASE, downloadUrl: /^https:\/\//.test(url) ? url : "" });
});
