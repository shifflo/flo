"use client";

import ProductImage from "@/components/ProductImage";
import { CircleButton } from "@/components/ActionButtons";

export default function ResultCard({ product, state, onAction, showScore = true }) {
  const liked = state === "like";
  const disliked = state === "dislike";
  const saved = state === "save";

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl2 border border-stone bg-bone transition-shadow hover:shadow-[0_24px_60px_-36px_rgba(0,0,0,0.4)]">
      <div className="relative">
        <ProductImage
          product={product}
          rounded="rounded-none"
          className="aspect-[3/4] w-full"
        />
        {showScore && product.matchScore != null && (
          <div className="absolute right-3 top-3 rounded-full bg-bone/90 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur">
            {product.matchScore}% match
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[10px] uppercase tracking-[0.18em] text-ash">
              {product.brand}
            </p>
            <h3 className="mt-1 font-serif text-[17px] leading-snug">
              {product.name}
            </h3>
          </div>
          <span className="shrink-0 font-serif text-base">${product.price}</span>
        </div>

        {product.why && product.why.length > 0 && (
          <p className="mt-2 text-[12px] leading-relaxed text-ash">
            <span className="text-clay">Why:</span> {product.why.join(" · ")}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 pt-1">
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[13px] text-bone transition-colors hover:bg-black"
          >
            Visit store
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-3.5 w-3.5"
            >
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <CircleButton
            name="like"
            label="Like"
            tone="like"
            active={liked}
            onClick={() => onAction(product, "like")}
          />
          <CircleButton
            name="dislike"
            label="Dislike"
            tone="dislike"
            active={disliked}
            onClick={() => onAction(product, "dislike")}
          />
          <CircleButton
            name="save"
            label="Save"
            tone="save"
            active={saved}
            onClick={() => onAction(product, saved ? "unsave" : "save")}
          />
        </div>
      </div>
    </article>
  );
}
