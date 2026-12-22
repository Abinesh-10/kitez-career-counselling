import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Player } from "@/components/player";
import { EmptyState, ViewAllowance } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getVideoBySlug } from "@/lib/data/catalog";
import { playbackLifetime, signedEmbedUrl } from "@/lib/bunny";
import { getLibrary } from "@/lib/data/student";
import { isAdminDbConfigured, isBunnyConfigured } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Watch", robots: { index: false } };

/**
 * Admins watch without buying. This signs the player directly and never starts a
 * viewing session, so it can't use up a student's viewings or touch any purchase.
 */
async function AdminWatch({ slug, videoId, title }: { slug: string; videoId: string; title: string }) {
  let embedUrl: string | null = null;
  if (isBunnyConfigured() && isAdminDbConfigured()) {
    const { data } = await createAdminClient()
      .from("videos").select("bunny_video_id, duration_seconds, upload_status").eq("id", videoId).maybeSingle();
    if (data?.bunny_video_id && data.upload_status === "ready") {
      embedUrl = signedEmbedUrl(data.bunny_video_id, playbackLifetime(data.duration_seconds ?? 0));
    }
  }
  return (
    <div className="container-page max-w-4xl py-8">
      <Link href={`/videos/${slug}`} className="text-link inline-block py-2 text-sm">← Video details</Link>
      <h1 className="mb-2 mt-3 text-2xl font-extrabold sm:text-3xl">{title}</h1>
      <p className="mb-5 text-sm text-muted">Admin view. No viewings are used and nothing is recorded.</p>
      {embedUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-sm bg-brand-dark">
          <iframe
            src={embedUrl}
            title={title}
            className="absolute inset-0 size-full border-0"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ) : (
        <EmptyState title="This video can’t be played yet">
          It has no uploaded file, or the file is still being processed.
        </EmptyState>
      )}
    </div>
  );
}

export default async function WatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await requireUser(`/videos/${slug}/watch`);
  const video = await getVideoBySlug(slug);
  if (!video) notFound();

  if (viewer.role === "admin") return <AdminWatch slug={slug} videoId={video.id} title={video.title} />;

  const purchases = (await getLibrary(viewer.id)).filter((item) => item.video.id === video.id);
  if (!purchases.length) redirect(`/videos/${slug}`);
  const current = purchases.find((p) => p.viewsUsed < p.viewsAllowed);

  return (
    <div className="container-page max-w-4xl py-8">
      <Link href="/dashboard" className="text-link inline-block py-2 text-sm">← My videos</Link>
      <h1 className="mb-2 mt-3 text-2xl font-extrabold sm:text-3xl">{video.title}</h1>
      {current ? (
        // the player shows the "views left" label itself, so it changes the moment a viewing completes
        <Player
          videoId={video.id}
          title={video.title}
          hasUnfinishedViewing={Boolean(current.progress)}
          nextViewNumber={current.viewsUsed + 1}
          viewsAllowed={current.viewsAllowed}
          viewsLeft={current.viewsAllowed - current.viewsUsed}
        />
      ) : (
        <>
          <div className="mb-5"><ViewAllowance remaining={0} total={purchases[0].viewsAllowed} /></div>
          <EmptyState
            title="You’ve completed both viewings"
            action={<Link href={`/videos/${slug}`} className="btn btn-outline">Video details</Link>}
          >
            Playback is now closed for this purchase. If you need to watch it again, contact Kitez.
          </EmptyState>
        </>
      )}
      <p className="hint mt-6">
        Your place is saved as you watch. A viewing counts only once most of the video has actually been played.{" "}
        <Link href="/how-it-works" className="text-link">Viewing rules</Link>
      </p>
    </div>
  );
}
