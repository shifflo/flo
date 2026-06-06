"use client";

import { useState } from "react";

// Real product photo with a graceful fallback. If the image fails to load
// (bad URL, offline, rate-limited), we render an elegant generated swatch
// keyed to the garment's color + category — so a card is never broken.

const GLYPH = {
  Dresses: "M30 8c4 0 6 3 6 6l8 40c0 4-4 8-14 8s-14-4-14-8l8-40c0-3 2-6 6-6z",
  Skirts: "M22 20h16l8 32c0 4-6 6-16 6s-16-2-16-6z",
  Tops: "M18 14l12-6 12 6 6 8-8 6v22H20V28l-8-6z",
  Bottoms: "M22 8h16v20l-2 32h-8l-2-26-2 26h-8l-2-32z",
  Outerwear: "M16 14l14-6 14 6 4 10-7 4v28H19V28l-7-4z",
  Knitwear: "M18 16l12-6 12 6 5 8-7 5v23H20V29l-7-5z",
  Denim: "M22 8h16v18l-2 34h-8l-2-28-2 28h-8l-2-34z",
  Suiting: "M18 12l12-5 12 5 5 10-8 5v25H21V27l-8-5z",
  Shoes: "M10 38h22l14 6c4 1 6 3 6 6H10z",
};

function Fallback({ product }) {
  const hex = product.color_hex || "#cdbfae";
  const path = GLYPH[product.category] || GLYPH.Tops;
  return (
    <div
      className="absolute inset-0 h-full w-full"
      style={{ background: `linear-gradient(160deg, ${hex}22, ${hex}55)` }}
      aria-label={`${product.color} ${product.category}`}
    >
      <span className="absolute left-3 top-3 z-10 text-[10px] kicker text-ink/40">
        {product.category}
      </span>
      <svg
        viewBox="0 0 60 70"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <g transform="translate(0,1)">
          <path
            d={path}
            fill={hex}
            fillOpacity="0.8"
            stroke="#0a0a0a"
            strokeOpacity="0.08"
            strokeWidth="0.5"
          />
        </g>
      </svg>
    </div>
  );
}

export default function ProductImage({
  product,
  className = "",
  rounded = "rounded-xl2",
}) {
  const [failed, setFailed] = useState(false);
  const hasPhoto = product.image && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-sand ${rounded} ${className}`}
      aria-label={`${product.color} ${product.category}`}
    >
      {hasPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image}
          alt={`${product.name} by ${product.brand}`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Fallback product={product} />
      )}
    </div>
  );
}
