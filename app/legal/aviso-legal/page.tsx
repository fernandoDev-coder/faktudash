import { LegalPage, legalMetadata } from "@/components/legal-page";

export const generateMetadata = () => legalMetadata("aviso-legal");

export default function Page() {
  return <LegalPage kind="aviso-legal" />;
}
