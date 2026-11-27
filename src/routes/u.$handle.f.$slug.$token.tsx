import { createFileRoute } from "@tanstack/react-router";
import { SharedFolderView } from "@/components/share/SharedFolderView";

/** Readable alias for shared links: /u/<name>/f/<folder>/<token>. */
export const Route = createFileRoute("/u/$handle/f/$slug/$token")({
  head: () => ({
    meta: [
      { title: "Shared folder — LinkVault" },
      { name: "description", content: "A read-only folder shared from LinkVault." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

function Page() {
  const { token } = Route.useParams();
  return <SharedFolderView token={token} />;
}
