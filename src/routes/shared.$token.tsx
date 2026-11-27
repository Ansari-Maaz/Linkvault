import { createFileRoute } from "@tanstack/react-router";
import { SharedFolderView } from "@/components/share/SharedFolderView";

export const Route = createFileRoute("/shared/$token")({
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
