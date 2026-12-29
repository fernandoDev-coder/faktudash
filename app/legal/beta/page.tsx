import { LegalPage, legalMetadata } from "@/components/legal-page";

export const generateMetadata = () => legalMetadata("beta");

export default function Page() {
  return <LegalPage kind="beta" />;
}
