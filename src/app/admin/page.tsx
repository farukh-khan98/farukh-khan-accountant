import { redirect } from "next/navigation";
import AdminApp from "@/components/admin/AdminApp";
import { isAdminSession } from "@/server/admin/session";
import type { AdminVideo, Connections } from "@/types/admin";
import { connectionStatus, getSettings, listVideos } from "@/server/admin/store";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ yt?: string }> }) {
  if (!(await isAdminSession())) redirect("/admin/login");
  const { yt } = await searchParams;
  let data: { videos: AdminVideo[]; connections: Connections } | null = null;
  try {
    const [videos, settings] = await Promise.all([listVideos(), getSettings()]);
    data = { videos, connections: connectionStatus(settings) };
  } catch (error) {
    console.error("[admin] could not load the studio", error);
  }
  if (!data) {
    return <AdminApp ytStatus={yt} loadError="Could not load the videos. Check that SANITY_API_WRITE_TOKEN is set on the server." />;
  }
  return <AdminApp ytStatus={yt} initialVideos={data.videos} initialConnections={data.connections} />;
}
