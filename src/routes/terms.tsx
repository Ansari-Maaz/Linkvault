import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — LinkVault" },
      {
        name: "description",
        content: "Terms for using LinkVault to save and organize links, notes, and files.",
      },
      { property: "og:url", content: absoluteUrl("/terms") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/terms") }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      description="These terms apply when you access or use LinkVault. By using the service, you agree to them."
    >
      <LegalSection title="Using LinkVault">
        <p>
          LinkVault lets you save and organize links, notes, and files, and create profile and
          folder shares. You are responsible for your account, keeping your sign-in details secure,
          and activity that occurs through it.
        </p>
        <p>
          You must use LinkVault lawfully and must not interfere with the service, attempt
          unauthorized access, upload malware, or use the service to violate another person&apos;s
          privacy or intellectual-property rights.
        </p>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          You retain your rights to the content you save or upload. You give LinkVault permission to
          store, process, and display that content as needed to provide the features you use,
          including when you create a share.
        </p>
        <p>
          You are responsible for having the rights and permissions needed for content you save,
          upload, or share. Do not upload content that is unlawful or that you are not allowed to
          store or distribute.
        </p>
      </LegalSection>

      <LegalSection title="Public links and uploaded files">
        <p>
          Vault content is private by default, but folder and profile sharing is public to anyone
          with the relevant link. You are responsible for choosing what to share and for revoking a
          link when you no longer want it available. Revocation cannot remove copies already
          downloaded, recorded, or cached by others.
        </p>
        <p>
          Uploaded files use unlisted public URLs. Anyone with a file URL may be able to open the
          file. Do not upload sensitive files or share file links unless that access is acceptable
          to you.
        </p>
      </LegalSection>

      <LegalSection title="Third-party services">
        <p>
          LinkVault depends on third-party services, including Supabase for authentication,
          database, and storage, Vercel for hosting, and Google when you choose Google sign-in.
          Their own terms and privacy practices apply to their services.
        </p>
        <p>
          LinkVault may fetch publicly available metadata from websites whose URLs you submit.
          LinkVault does not control those websites or guarantee their availability, content, or
          security.
        </p>
      </LegalSection>

      <LegalSection title="Your data and account">
        <p>
          You can export your items from Settings, empty Trash, and delete vault content using the
          available data controls. Items in Trash are automatically purged after 15 days. The in-app
          delete-all control does not delete your sign-in account; contact us at the email below to
          request account and remaining associated-data removal.
        </p>
        <p>
          Keep your own copies of important information. LinkVault does not promise that the service
          will be uninterrupted or that every item can always be recovered.
        </p>
      </LegalSection>

      <LegalSection title="Availability and liability">
        <p>
          LinkVault is provided on an &quot;as available&quot; basis. To the extent allowed by
          applicable law, the service is provided without warranties that it will always be
          available, error-free, or suitable for a particular purpose.
        </p>
        <p>
          To the extent permitted by law, LinkVault is not liable for indirect or consequential
          losses, loss of data, or loss of access arising from your use of the service or from
          third-party services. Nothing in these terms limits rights or liability that cannot
          legally be excluded.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          We may update these terms as LinkVault changes. Continued use after an update means you
          accept the revised terms. If you have questions or want to request account removal,
          contact us using the email listed below.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
