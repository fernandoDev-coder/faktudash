import { LegalPage, legalMetadata } from "@/components/legal-page";

export const generateMetadata = () => legalMetadata("privacidad");

export default function Page() {
  return <LegalPage kind="privacidad" />;
}
