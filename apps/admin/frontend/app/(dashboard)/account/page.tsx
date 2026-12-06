import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppearanceCard } from "@/components/appearance/AppearanceCard";
import { PageHeader } from "@/components/layout/PageContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SESSION_COOKIE } from "@/lib/cookie";
import { readSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Sprint 15a (round 2): the operator's own page. Who you are, and how the console looks for you (the Appearance card, the same one as in the seller portal). */
export default async function AccountPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  const session = await readSession(token);
  if (session.status !== "ok") redirect("/login");

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="Account" description="Who you are signed in as, and how the console looks for you." />
      <AppearanceCard />
      <Card>
        <CardHeader>
          <CardTitle>Signed in as</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid max-w-xl gap-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted-foreground">Name</dt>
            <dd className="break-words font-medium">{session.user.name}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="break-words font-medium">{session.user.email}</dd>
            <dt className="text-muted-foreground">Level</dt>
            <dd className="font-medium capitalize">{session.adminLevel}</dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
