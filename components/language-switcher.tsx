import { setLocaleAction } from "@/app/actions/locale";
import { locales, type Locale } from "@/lib/i18n-config";

export function LanguageSwitcher({
  locale,
  labels,
}: {
  locale: Locale;
  labels: { language: string; es: string; en: string };
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-app-surface p-1" role="group" aria-label={labels.language}>
      {locales.map((item) => (
        <form key={item} action={setLocaleAction}>
          <input type="hidden" name="locale" value={item} />
          <button
            type="submit"
            aria-pressed={locale === item}
            className={`h-9 sm:h-7 rounded px-2 text-xs font-semibold transition ${
              locale === item ? "bg-action text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            {item === "es" ? labels.es : labels.en}
          </button>
        </form>
      ))}
    </div>
  );
}
