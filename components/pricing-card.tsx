import Link from "next/link";
import { betaAccessHrefForPlan } from "@/lib/beta-config";
import type { ReactNode } from "react";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n-config";
import { planLimits } from "@/lib/plan-limits";
import { buttonClass } from "./button-styles";

const plans = ["starter", "pro", "premium"] as const;
type Plan = typeof plans[number];
type Props = {
  locale: Locale;
  actions?: (plan: Plan) => ReactNode;
  compare?: boolean;
};

export function PlanComparison({ locale, actions, compare }: Props) {
  const { common, pricing: copy } = getDictionary(locale);
  const rows = plans.map((plan) => {
    const limits = planLimits[plan];
    const name = plan === "starter" ? copy.free : plan === "pro" ? "Pro" : "Premium";
    const price = new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", {
      style: "currency", currency: "EUR", minimumFractionDigits: plan === "starter" ? 0 : 2,
    }).format((limits.monthlyCents ?? 0) / 100);
    return { plan, name, limits, price };
  });
  const matrix = [
    [common.clients, ...rows.map(({ limits }) => limits.clients ?? common.unlimited)],
    [copy.documents, ...rows.map(({ limits }) => limits.documentsPerMonth ?? common.unlimited)],
    ...([["companyLogo", copy.logo], ["duplicateDocuments", copy.duplicate], ["csvExport", copy.csv],
      ["monthlyBulkInvoices", copy.monthly]] as const).map(([feature, title]) =>
      [title, ...rows.map(({ limits }) => limits[feature] ? common.included : common.notIncluded)]),
  ];
  return (
    <>
      <div className="plans">
        {rows.map(({ plan, name, limits, price }) => (
          <section className={plan === "pro" ? "plan plan-pro" : "plan"} key={plan}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-semibold">{name}</h3>
              {plan === "pro" && <span className="recommend">{common.recommended}</span>}
            </div>
            <p className="mt-4"><strong className="plan-price">{price}</strong> {copy.perMonth}</p>
            <p className="mt-2 text-sm">{copy[plan]}</p>
            <ul className="my-5 space-y-2 text-sm">
              <li>{limits.clients === null ? copy.unlimited : `${limits.clients} ${copy.clients} · ${limits.documentsPerMonth} ${copy.perMonthDocs}`}</li>
              <li>{copy.basic}</li>
              <li className={limits.companyLogo ? undefined : "excluded"}>{limits.companyLogo ? copy.logo : copy.noLogo}</li>
              {limits.duplicateDocuments && <li>{copy.duplicate}</li>}
              {limits.csvExport && <li>{copy.csv}</li>}
              {limits.monthlyBulkInvoices && <li>{copy.monthly}</li>}
            </ul>
            <div className="mt-auto">
              {actions ? actions(plan) : (
                <Link href={betaAccessHrefForPlan(plan)} data-plan={plan}
                  className={buttonClass({ variant: plan === "pro" ? "primary" : "secondary", size: "full" })}>
                  {`${common.requestAccess} · ${name}`}
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
      {compare && (
        <div className="table-scroll mt-12" tabIndex={0} role="region" aria-label={copy.comparison}>
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="pb-5 text-left text-2xl font-semibold">{copy.comparison}</caption>
            <thead><tr><th scope="col">{copy.feature}</th>{rows.map(({ name }) => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>{matrix.map(([title, ...values]) => (
              <tr key={title} className="border-t border-zinc-200">
                <th scope="row" className="py-4 pr-3 font-medium">{title}</th>
                {values.map((value, i) => <td className="pr-3" key={plans[i]}>{value}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
