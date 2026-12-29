export function InvoiceLogo({ src, reserveSpace = false }: { src?: string | null; reserveSpace?: boolean }) {
  if (!src) {
    return reserveSpace ? <div className="mb-5 h-20 max-w-56" aria-hidden="true" /> : null;
  }

  return (
    // Plain img keeps this compatible with external company logos.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      referrerPolicy="no-referrer"
      src={src}
      alt="Logo de empresa"
      width={224}
      height={80}
      className="mb-5 h-20 max-w-56 object-contain object-left"
    />
  );
}
