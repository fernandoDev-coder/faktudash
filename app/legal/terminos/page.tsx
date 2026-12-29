import { LegalPage, legalMetadata } from "@/components/legal-page";

export const generateMetadata = () => legalMetadata("terminos");

export default function Page() {
  return <LegalPage kind="terminos" />;
}
