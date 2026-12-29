import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Dashboard } from "@/components/dashboard";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession(await headers());
  if (!session) redirect("/sign-in");

  return <Dashboard viewerName={session.name || session.email || "traveler"} />;
}
