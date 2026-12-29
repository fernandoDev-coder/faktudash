import "server-only";
import { approvedOwner } from "@/lib/analytics-config";
import { LegalSection } from "./legal-page";

export function LegalOwner({ es, privacy }: { es: boolean; privacy: boolean }) {
  const owner = approvedOwner();
  const title = privacy ? (es ? "Responsable del tratamiento" : "Data controller") : (es ? "Titular" : "Service provider");
  return <LegalSection title={title}>
    {owner ? <>
      <p>{owner.name} · {owner.type}</p>
      <p>{owner.address}</p>
      {!privacy && <p>{es ? "NIF" : "Tax ID"} {owner.tax}</p>}
      {!privacy && owner.registry && <p>{owner.registry}</p>}
    </> : <p>{es ? "La identificación del titular está pendiente de aprobación. La medición opcional está desactivada." :
      "The provider details are awaiting approval. Optional analytics is disabled."}</p>}
  </LegalSection>;
}
