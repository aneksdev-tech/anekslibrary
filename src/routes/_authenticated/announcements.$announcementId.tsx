import { createFileRoute } from "@tanstack/react-router";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ExternalLink,
  Loader2,
  Megaphone,
  ArrowLeft,
} from "lucide-react";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute(
  "/_authenticated/announcements/$announcementId",
)({
  head: () => ({
    meta: [
      { title: "Announcement | Aneks Library" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AnnouncementDetailsPage,
});

function AnnouncementDetailsPage() {
  const { announcementId } = Route.useParams();
  const queryClient = useQueryClient();

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "/announcements";
    }
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["announcement", announcementId],
    queryFn: async () => {
      const {
        data: announcement,
        error: announcementError,
      } = await supabase
        .from("announcements")
        .select(
          "id, title, body, content, link, is_active, deleted_at",
        )
        .eq("id", announcementId)
        .is("deleted_at", null)
        .maybeSingle();

      if (announcementError) {
        throw announcementError;
      }

      return announcement;
    },
  });

  useEffect(() => {
    if (!data) {
      return;
    }

    const markAsRead = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user;

      if (!user) {
        return;
      }

      const { error: markAsReadError } = await supabase.rpc(
        "mark_announcement_as_read",
        {
          _announcement_id: data.id,
        },
      );

      if (markAsReadError) {
        console.error(
          "Failed to mark announcement as read:",
          markAsReadError,
        );

        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["announcements", user.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["announcement-count", user.id],
        }),
      ]);
    };

    void markAsRead();
  }, [data, queryClient]);

  if (isLoading) {
    return (
      <section className="grid min-h-[35vh] place-items-center sm:min-h-[40vh]">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground sm:gap-2 sm:text-sm">
          <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
          Loading announcement…
        </div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="grid min-h-[35vh] place-items-center px-3 sm:min-h-[40vh] sm:px-0">
        <div className="max-w-md text-center">
          <Megaphone className="mx-auto h-6 w-6 text-muted-foreground sm:h-8 sm:w-8" />

          <h1 className="mt-3 font-display text-base font-semibold sm:mt-4 sm:text-xl">
            Announcement not found
          </h1>

          <p className="mt-1.5 text-xs leading-5 text-muted-foreground sm:mt-2 sm:text-sm sm:leading-6">
            This announcement may have been deleted or is no
            longer available to you.
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-4 inline-flex h-9 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-primary sm:mt-5 sm:h-10"
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <Button
  type="button"
  variant="ghost"
  onClick={handleBack}
  className="-ml-2 h-8 gap-1.5 px-2 mb-4 text-xs transition-colors hover:bg-transparent hover:text-muted-foreground sm:h-9 sm:gap-2 sm:text-sm"
>
  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
    Back
  </Button>
  
<article>
  <div className="pt-1 pb-3.5 sm:pt-1 sm:pb-6">
    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold sm:text-xs">
      Announcement
    </p>
          <h1 className="mt-2 font-display text-base font-semibold leading-tight sm:mt-3 sm:text-2xl">
            {data.title}
          </h1>

          <p className="mt-2 text-xs leading-5 text-muted-foreground sm:mt-3 sm:text-sm sm:leading-6 lg:text-lg">
            {data.body}
          </p>
        </div>

  <div className="pt-1">
  <div className="whitespace-pre-wrap text-xs leading-5 text-muted-foreground sm:text-base sm:leading-7">
    {data.content?.trim()
      ? data.content
      : data.body}
  </div>

  {data.link && (
    <div className="mt-5 pt-3.5 sm:mt-8 sm:pt-6">
      <Button
        asChild
        className="h-9 text-xs sm:h-10 sm:text-sm"
      >
        <a
          href={data.link}
          target={
            data.link.startsWith("/")
              ? undefined
              : "_blank"
          }
          rel={
            data.link.startsWith("/")
              ? undefined
              : "noopener noreferrer"
          }
        >
          View related resource
          <ExternalLink className="ml-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </a>
      </Button>
    </div>
  )}
</div>
      </article>
    </section>
  );
}
