import { LegalPage, legalMetadata } from "@/components/legal-page";

export const generateMetadata = () => legalMetadata("encargo");

export default function Page() {
  return <LegalPage kind="encargo" />;
}
