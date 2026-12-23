import { redirect } from "next/navigation";
import AdminApp from "@/components/admin/AdminApp";
import { getLogin } from "@/server/admin/login";
import { isAdminSession } from "@/server/admin/session";
import type { AdminVideo, Connections } from "@/types/admin";
import { connectionStatus, getSettings, listVideos } from "@/server/admin/store";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ yt?: string; welcome?: string }> }) {
  if (!(await isAdminSession())) redirect("/admin/login");
  const { yt, welcome } = await searchParams;
  const justSignedIn = welcome === "1";
  let data: { videos: AdminVideo[]; connections: Connections; loginEmailMissing: boolean } | null = null;
  try {
    const [videos, settings, login] = await Promise.all([listVideos(), getSettings(), getLogin()]);
    data = { videos, connections: connectionStatus(settings), loginEmailMissing: !login.email };
  } catch (error) {
    console.error("[admin] could not load the studio", error);
  }
  if (!data) {
    return <AdminApp ytStatus={yt} welcome={justSignedIn} loadError="Could not load the videos. Check that SANITY_API_WRITE_TOKEN is set on the server." />;
  }
  return <AdminApp ytStatus={yt} welcome={justSignedIn} initialVideos={data.videos} initialConnections={data.connections} loginEmailMissing={data.loginEmailMissing} />;
}
