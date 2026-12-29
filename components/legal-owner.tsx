import "server-only";
import { approvedOwner } from "@/lib/analytics-config";
import { LegalSection } from "./legal-page";

export function LegalOwner({ es, privacy }: { es: boolean; privacy: boolean }) {
  const owner = approvedOwner();
  const title = privacy ? (es ? "Responsable del tratamiento" : "Data controller") : (es ? "Titular" : "Service provider");
  return <LegalSection title={title}>
    {owner && <p>{owner.name}</p>}
    <p>{privacy ? (es ? "La persona física que gestiona FaktuDash es responsable de los datos de cuenta, las consultas, la seguridad y la medición opcional." :
      "The individual running FaktuDash is the controller for account data, enquiries, security and optional analytics.") :
      (es ? "FaktuDash es un proyecto personal gestionado por una persona física. La beta es gratuita y el proyecto no genera ingresos. FaktuDash es el nombre del proyecto y no existe una sociedad constituida." :
      "FaktuDash is a personal project run by an individual. The beta is free and the project earns no income. FaktuDash is the project name. No company has been incorporated.")}</p>
    {!owner && !privacy && <p>{es ? "Queda por determinar si deben publicarse el NIF y el domicilio en esta fase y antes de una posible comercialización." :
      "Tax ID and address disclosure requirements still need assessment for this phase and before any commercial launch."}</p>}
  </LegalSection>;
}
