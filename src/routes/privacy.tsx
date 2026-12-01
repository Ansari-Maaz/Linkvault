import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — LinkVault" },
      {
        name: "description",
        content: "How LinkVault collects, uses, stores, and shares information.",
      },
      { property: "og:url", content: absoluteUrl("/privacy") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/privacy") }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="This notice explains how LinkVault handles information when you use the LinkVault web app."
    >
      <LegalSection title="Information we handle">
        <p>Depending on how you use LinkVault, this may include:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-foreground">Account information:</strong> your email address,
            account identifier, and sign-in state. Supabase Auth handles password authentication. If
            you choose Google sign-in, we receive the basic account and profile information Google
            provides, such as your email and name. LinkVault does not request access to Gmail or
            Google Drive.
          </li>
          <li>
            <strong className="text-foreground">Vault content:</strong> saved URLs, titles,
            descriptions, notes, folders, tags, favorites, pins, reading status, and related
            timestamps or activity records.
          </li>
          <li>
            <strong className="text-foreground">Profile information:</strong> details you choose to
            add, such as your display name, bio, location, website, social links, and avatar.
          </li>
          <li>
            <strong className="text-foreground">Files:</strong> files you upload and related file
            names, types, sizes, and storage URLs.
          </li>
          <li>
            <strong className="text-foreground">Browser data:</strong> your authentication session
            and functional preferences such as theme, layout, and recent command searches. These are
            stored in browser storage; the sidebar also uses a functional cookie.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="How information is used">
        <p>
          LinkVault uses this information to provide sign-in, save and organize your vault, display
          profiles and items, generate page previews when you request them, provide exports, protect
          the service, and respond to support or privacy requests.
        </p>
        <p>
          When you ask LinkVault to fetch metadata for a URL, our server requests that web address
          to read publicly available page metadata. The website you submitted receives that request.
        </p>
      </LegalSection>

      <LegalSection title="Service providers and AI features">
        <p>
          LinkVault relies on third-party providers to operate. Supabase provides authentication,
          database, and storage services. Vercel hosts the application and may process technical
          request information in its infrastructure. Google processes sign-in when you choose Google
          as your login provider.
        </p>
        <p>
          AI summaries and tag suggestions are optional. If the deployment operator enables the
          feature and you request a summary, the saved item&apos;s title, URL, description, and
          content are sent to the configured OpenAI-compatible AI provider. The provider and its
          data practices depend on the deployment configuration. Do not submit sensitive content for
          AI processing.
        </p>
        <p>LinkVault currently does not include advertising or third-party analytics trackers.</p>
      </LegalSection>

      <LegalSection title="Private data and public sharing">
        <p>
          Vault records are private to your account by default and protected with database access
          policies. If you create a folder share, anyone with its link can view the selected folder,
          its nested folders, and the information included for their items. Folder shares may
          include note content.
        </p>
        <p>
          A profile share exposes the profile details, folders, and saved-item information shown on
          its public page. Note bodies are omitted from profile-share snapshots. You can revoke a
          share in LinkVault, but people may retain copies or screenshots they already accessed.
        </p>
        <p>
          Uploaded files use public, unlisted storage URLs. Anyone who obtains a file URL may be
          able to access that file, even if they do not have a LinkVault account. Do not upload
          sensitive files or include them in a share unless you intend to make them accessible by
          link.
        </p>
      </LegalSection>

      <LegalSection title="Storage, retention, and your choices">
        <p>
          Account and vault data is processed by Supabase. LinkVault does not control the exact
          infrastructure regions or backup-retention schedules of its providers; their own privacy
          and service terms also apply.
        </p>
        <p>
          Items moved to Trash are automatically purged after 15 days. Settings also lets you empty
          Trash or delete vault items, folders, tags, and activity records. The in-app delete-all
          control does not delete your Supabase sign-in account or every profile and storage object.
          To request removal of your account and remaining associated data, contact us using the
          email below.
        </p>
        <p>
          You can export your saved items from Settings. Depending on where you live, you may also
          have rights to request access, correction, deletion, or restriction of personal
          information. Email us to make a request.
        </p>
      </LegalSection>

      <LegalSection title="Security and changes">
        <p>
          We use account authentication and database access controls designed to keep private vault
          records separated. No online service can guarantee absolute security. Keep your
          credentials private and use public share links carefully.
        </p>
        <p>
          We may update this policy when the service or its providers change. The updated date at
          the top of this page indicates the latest revision.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
