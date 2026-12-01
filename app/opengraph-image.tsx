import { ImageResponse } from "next/og";
import { AREA_BY_SLUG } from "@/lib/countries";
import { SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import { mapSvg } from "@/lib/thumbnail";

// The picture shown when a link to the site is shared: the name above a world
// map with every country in its colour.

export const alt = SHARE_IMAGE.alt;
export const size = { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height };
export const contentType = "image/png";

const MAP_HEIGHT = 410;

export default function OpenGraphImage() {
  const svg = mapSvg(AREA_BY_SLUG.get("world")!, {
    width: size.width,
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
          background: "#f6f6f2",
          color: "#141412",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            height: size.height - MAP_HEIGHT,
            padding: "0 56px",
          }}
        >
          <div style={{ fontSize: 100, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>
            {SITE_NAME}
          </div>
          <div style={{ fontSize: 33, marginTop: 16 }}>
            Three map games for learning where the countries of the world are.
          </div>
        </div>
        <img
          src={map}
          alt=""
          width={size.width}
          height={MAP_HEIGHT}
          style={{ borderTop: "3px solid #141412" }}
        />
      </div>
    ),
    size,
  );
}
