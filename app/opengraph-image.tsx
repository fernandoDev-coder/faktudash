import { ImageResponse } from "next/og";

export const alt = "FaktuDash · Facturación mensual";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", background: "#eef8f3", color: "#0b3934",
      padding: 88, width: "100%", height: "100%", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 46, fontWeight: 700 }}>
        <svg width="70" height="70" viewBox="0 0 40 40"><path fill="#075d53" d="M4 36V12Q4 4 12 4H37L30 12H13V36Z"/><path fill="#079779" d="M16 17h15l-7 8h-8z"/><path fill="#df693d" d="M27 29h9l-6 7h-9z"/></svg> FaktuDash
      </div>
      <div style={{ fontSize: 93, fontWeight: 700, letterSpacing: -4 }}>Factura cada mes sin empezar de cero.</div>
    </div>, size);
}
