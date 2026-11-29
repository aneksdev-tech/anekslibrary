import {
  createFileRoute,
  Link,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  FileText,
  Shield,
  ShieldCheck,
  NotebookPen,
  UserRoundSearch,
  Presentation,
  ClipboardList,
  UserRound,
  Microscope,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  getContributorLevel,
  getLevelProgress,
  getNextContributorLevel,
} from "@/lib/reputation";
import { Button } from "@/components/ui/button";
import { StatusPill } from "./dashboard";

export const Route = createFileRoute(
  "/_authenticated/profile/$userId",
)({
  component: PublicProfilePage,
});

const roleLabels: Record<string, string> = {
  admin: "Administrator",
  "co-admin": "Co-admin",
  lecturer: "Lecturer",
  staff: "Staff",
  student: "Student",
  researcher: "Researcher",
  guest: "Guest",
};

const roleIcons: Record<string, typeof UserRound> = {
  admin: ShieldCheck,
  "co-admin": Shield,
  lecturer: Presentation,
  staff: ClipboardList,
  student: NotebookPen,
  researcher: Microscope,
  guest: UserRoundSearch,
};

function formatFileSize(bytes: number | null): string {
  if (bytes == null || bytes <= 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, index);

  return `${size.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function PublicProfilePage() {
  const { userId } = Route.useParams();

  const {
    data: profile,
    isLoading,
  } = useQuery({
    queryKey: ["public-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_public_profile", {
          _user_id: userId,
        })
        .single();

      if (error) throw error;

      return data;
    },
  });

  function formatDateTime(value: string) {
  return new Date(value)
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/gi, (match) => match.toUpperCase());
}

  const {
    data: resources,
    isLoading: resourcesLoading,
    isError: resourcesError,
  } = useQuery({
    queryKey: ["public-profile-resources", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resources")
        .select(`
          id,
          title,
          download_count,
          created_at,
          file_name,
          file_size,
          category:categories(name, deleted_at)
        `)
        .eq("uploader_id", userId)
        .eq("status", "approved")
        .is("deleted_at", null)
        .order("created_at", {
          ascending: false,
        });

      if (error) throw error;

      return data ?? [];
    },
  });

  const reputation = profile?.reputation ?? 0;

  const totalDownloads =
    resources?.reduce(
      (sum, resource) =>
        sum + (resource.download_count ?? 0),
      0,
    ) ?? 0;

  const contributor = getContributorLevel(reputation);

  const progress = getLevelProgress(reputation);

  const nextLevel = getNextContributorLevel(reputation);

  const joinedDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(
        undefined,
        {
          month: "long",
          year: "numeric",
        },
      )
    : null;

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center px-4 text-sm sm:text-base">
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex h-[60vh] items-center justify-center px-4 text-sm sm:text-base">
        This profile could not be found.
      </div>
    );
  }

  const roleKey = profile.primary_role ?? "guest";

  const roleLabel =
    roleLabels[roleKey] ?? "Member";

  const RoleIcon =
    roleIcons[roleKey] ?? UserRound;

  const planKey = profile.subscription_plan ?? "free";

  const isPremium = planKey === "premium";
  const planLabel = isPremium ? "Premium Account" : "Free Account";

  const initials = (() => {
    const name = profile.full_name?.trim();

    if (!name) {
      return "?";
    }

    const parts = name.split(/\s+/);

    if (parts.length === 1) {
      return parts[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  })();

  return (
    <div className="mx-auto max-w-8xl space-y-4 sm:space-y-4">
      <div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => window.history.back()}
          className="-ml-2 h-8 gap-1.5 px-2 text-xs transition-colors hover:bg-transparent hover:text-muted-foreground sm:h-9 sm:gap-2 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          Back
        </Button>
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold sm:text-xs">
          Public Profile
        </p>

        <h1 className="mt-1 font-display text-xl font-semibold sm:text-3xl">
          Member Profile
        </h1>

        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          View this member's profile and approved contributions.
        </p>
      </div>
      
      <div className="grid gap-4 sm:gap-6 min-[820px]:grid-cols-[minmax(0,1fr)_220px]">
        <main className="min-w-0 space-y-4 sm:space-y-6">
          <section className="overflow-hidden rounded-md border border-border bg-card shadow-soft">
            <div className="border-b border-border bg-muted/20 p-4 sm:p-8">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
                <div className="shrink-0">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={
                        profile.full_name ??
                        "Profile picture"
                      }
                      className="h-28 w-24 rounded-md border-2 border-primary/30 object-cover shadow-xl sm:h-40 sm:w-32"
                    />
                  ) : (
                    <div className="flex h-28 w-24 items-center justify-center rounded-md border-2 border-primary/30 bg-muted text-3xl font-semibold shadow-lg sm:h-40 sm:w-32 sm:text-4xl">
                      {initials}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-[10px] font-medium text-gold sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                      <RoleIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      {roleLabel}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-[10px] font-medium text-gold sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                      <contributor.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      {contributor.name}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
                        isPremium
                          ? "bg-gold/10 text-gold"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {planLabel}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-semibold sm:mt-4 sm:text-3xl">
                    {profile.full_name ?? "Unknown user"}
                  </h2>

                  {profile.bio && (
                    <p className="mt-2 max-w-2xl text-xs leading-5 text-muted-foreground sm:mt-2 sm:text-sm sm:leading-relaxed">
                      {profile.bio}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-muted-foreground sm:mt-1.5 sm:gap-x-5 sm:gap-y-2 sm:text-sm">
                    {joinedDate && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Member since {joinedDate}
                      </span>
                    )}
                    
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-8">
              <div className="grid grid-cols-3 text-center">
                <div className="min-w-0 px-1.5 sm:px-2">
                  <div className="text-xl font-semibold sm:text-2xl">
                    {resourcesLoading || resourcesError
                      ? "—"
                      : resources?.length ?? 0}
                  </div>

                  <div className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-sm">
                    Approved Resources
                  </div>
                </div>

                <div className="min-w-0 border-x px-1.5 sm:px-2">
                  <div className="text-xl font-semibold sm:text-2xl">
                    {resourcesLoading || resourcesError
                      ? "—"
                      : totalDownloads}
                  </div>

                  <div className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-sm">
                    Downloads Received
                  </div>
                </div>

                <div className="min-w-0 px-1.5 sm:px-2">
                  <div className="text-xl font-semibold sm:text-2xl">
                    {reputation}
                  </div>

                  <div className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-sm">
                    Contribution Points
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-border bg-card p-3.5 shadow-soft sm:p-6">
            {resourcesLoading ? (
              <div className="py-7 text-center text-sm text-muted-foreground">
                Loading approved resources...
              </div>
            ) : resourcesError ? (
              <div className="py-7 text-center text-sm text-muted-foreground">
                Unable to load approved resources. Please try again.
              </div>
            ) : resources && resources.length > 0 ? (
              <ul className="divide-y divide-border border-y border-border">
                {resources.map((resource) => {
  const categoryName =
    resource.category?.deleted_at == null &&
    resource.category?.name?.trim()
      ? resource.category.name.trim()
      : "Uncategorized";

  const downloadCount = resource.download_count ?? 0;

  return (
    <li key={resource.id}>
      <Link
        to="/preview/$resourceId"
        params={{
          resourceId: resource.id,
        }}
        className="block py-3 transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset sm:py-4"
      >
        <div className="min-w-0">
          {/* Resource status */}
          <div className="mb-1.5">
          <StatusPill status="approved" />
          </div>

          {/* Resource category */}
          <p
            className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground sm:text-xs"
            title={categoryName}
          >
            {categoryName}
          </p>

          {/* Resource title */}
          <p
            className="truncate text-xs font-medium sm:text-sm"
            title={resource.title || "Untitled resource"}
          >
            {resource.title || "Untitled resource"}
          </p>

          {/* Resource filename */}
          <p
            className="mt-1 truncate text-[10px] text-muted-foreground sm:text-xs"
            title={resource.file_name || "No file name"}
          >
            {resource.file_name || "No file name"}
          </p>

          {/* Resource metadata */}
          <div className="mt-1 flex min-w-0 items-center gap-x-1.5 overflow-hidden whitespace-nowrap text-[10px] text-muted-foreground sm:text-xs">
            <span>
              {formatFileSize(resource.file_size)}
            </span>

            <span aria-hidden="true">·</span>

            <span className="inline-flex items-center gap-1">
              <Download className="h-3 w-3" />
              {downloadCount.toLocaleString()}
            </span>

            <span aria-hidden="true">·</span>

            <span>
              {formatDateTime(resource.created_at)}
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
})}
              </ul>
            ) : (
              <div className="border-y border-dashed py-7 text-center sm:py-8">
                <FileText className="mx-auto h-7 w-7 text-muted-foreground/60 sm:h-8 sm:w-8" />

                <p className="mt-2.5 text-xs text-muted-foreground sm:mt-3 sm:text-sm">
                  No approved resources to display yet.
                </p>
              </div>
            )}
          </section>
        </main>

        <aside className="space-y-4 sm:space-y-6">
          {/* Reputation */}
          <section className="rounded-md border border-border bg-card p-3.5 shadow-soft sm:p-6">
            <div className="flex flex-col items-start gap-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:text-xs">
                Reputation
              </p>
            </div>

            <div className="mb-2 flex items-center gap-2.5 sm:gap-3">
              <div>
                <p className="inline-flex items-center gap-1 mt-2 py-0.5 text-[10px] font-medium text-gold sm:gap-1.5 sm:py-1 sm:text-xs">
                    <contributor.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    {contributor.name}
                  </p>

                <p className="mt-4 text-[10px] text-muted-foreground sm:mt-3 sm:text-xs">
                  Contribution points
                </p>

                <span className="text-base font-semibold sm:text-md">
                  {reputation}

                  <span className="ml-1 text-[10px] font-normal text-muted-foreground sm:text-xs">
                    pts
                  </span>
                </span>
              </div>
            </div>

            <div className="h-1.5 overflow-hidden rounded-sm bg-muted sm:h-2">
              <div
                className="h-full rounded-sm bg-gradient-emerald transition-all duration-500"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

            <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground sm:mt-2 sm:text-xs">
  {nextLevel ? (
    <>
      {nextLevel.pointsNeeded} pts until{" "}
      {nextLevel.name}
    </>
  ) : (
    "Highest reputation level reached"
  )}
</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
