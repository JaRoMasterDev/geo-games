// The picture shown when a link is shared: a headline and one line of text
// above a map with the countries in their colours.

import { ImageResponse } from "next/og";
import type { Area } from "./countries";
import { mapSvg } from "./thumbnail";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };
export const SHARE_IMAGE_TYPE = "image/png";

const MAP_HEIGHT = 410;
const PAPER = "#f6f6f2";
const INK = "#141412";

export function shareImage(area: Area, headline: string, line: string): ImageResponse {
  const { width, height } = SHARE_IMAGE_SIZE;
  const svg = mapSvg(area, {
    width,
    height: MAP_HEIGHT,
    pad: 18,
    scheme: "light",
    detail: 1,
  });
  const map = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: PAPER,
          color: INK,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            height: height - MAP_HEIGHT,
            padding: "0 56px",
          }}
        >
          <div style={{ fontSize: 100, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>
            {headline}
          </div>
          <div style={{ fontSize: 33, marginTop: 16 }}>{line}</div>
        </div>
        {/* Drawn into a PNG, not sent to a browser, so next/image has nothing to do here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={map}
          alt=""
          width={width}
          height={MAP_HEIGHT}
          style={{ borderTop: `3px solid ${INK}` }}
        />
      </div>
    ),
    SHARE_IMAGE_SIZE,
  );
}
