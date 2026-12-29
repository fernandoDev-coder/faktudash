import Link from "next/link";
import { getLocale } from "@/lib/i18n";
import { buttonClass } from "@/components/button-styles";

export async function PreviewAccessNotice() {
  const es = await getLocale() === "es";
  return <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl space-y-5 px-4 py-16">
    <h1 className="text-2xl font-semibold">{es ? "Vista previa del producto" : "Product preview"}</h1>
    <p>{es ? "El acceso con cuenta aún no está disponible en esta vista previa. Consulta la guía de uso." : "Account access is not yet available in this preview. Read the help guide."}</p>
    <Link href="/support" className={buttonClass({ variant: "primary" })}>{es ? "Consultar ayuda" : "Visit support"}</Link>
  </main>;
}
