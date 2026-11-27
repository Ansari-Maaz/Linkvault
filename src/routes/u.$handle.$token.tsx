import { createFileRoute } from "@tanstack/react-router";
import { SharedProfileView } from "@/components/share/SharedProfileView";

/** Readable public profile link: /u/<name>/<unguessable-token>. */
export const Route = createFileRoute("/u/$handle/$token")({
  head: () => ({
    meta: [
      { title: "Shared profile — LinkVault" },
      { name: "description", content: "A read-only profile shared from LinkVault." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Shared profile — LinkVault" },
      {
        property: "og:description",
        content: "Browse a read-only LinkVault profile, folders and links.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { token } = Route.useParams();
  return <SharedProfileView token={token} />;
}
