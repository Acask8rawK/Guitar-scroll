import { ImageResponse } from "next/og";

export const alt = "Aster One acoustic guitar — shaped from the inside out";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "stretch",
        background: "#f4f2ed",
        color: "#181816",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: "64px 72px",
        width: "100%",
      }}
    >
      <div style={{ fontSize: 24, letterSpacing: "0.16em", textTransform: "uppercase" }}>
        Aster Instruments
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ color: "#92754a", fontSize: 22, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          The Aster One
        </div>
        <div style={{ fontSize: 76, fontWeight: 500, letterSpacing: "-0.055em", lineHeight: 0.95, maxWidth: 950 }}>
          Every note begins with what you can’t see.
        </div>
      </div>
    </div>,
    size,
  );
}
