import Image from "next/image";
import type { HazardImage } from "@/lib/types";

export const CONTEXT_LABEL: Record<HazardImage["context"], string> = {
  "in-ground": "In the ground",
  "as-found": "As found",
  recovered: "Recovered, weathered",
  "found-in-iraq": "Found in Iraq",
  display: "Inert / museum example",
  reference: "Reference photograph",
  historical: "Historical photograph",
};

/** An identification photograph with its context, caption and full attribution. */
/** Reference photographs (white background, often long items) are shown whole; field photos fill the frame. */
export const fitClass = (image: HazardImage) => (image.context === "reference" ? "object-contain bg-white" : "object-cover");

export function HazardFigure({ image, sizes, eager = false, compact = false }: { image: HazardImage; sizes: string; eager?: boolean; compact?: boolean }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-rule bg-surface">
      <div className="relative bg-surface-2">
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          className={`h-auto w-full ${fitClass(image)}`}
          style={compact ? { aspectRatio: "4 / 3" } : undefined}
        />
        <span className="absolute left-2 top-2 rounded bg-ink/80 px-1.5 py-0.5 text-[0.68rem] font-medium text-white">{CONTEXT_LABEL[image.context]}</span>
      </div>
      <figcaption className="space-y-1.5 p-3 text-xs leading-relaxed">
        <p className={compact ? "text-ink" : "text-sm text-ink"}>{image.caption}</p>
        <p className="text-ink-3">{image.location_note}</p>
        <p className="text-ink-3">
          Photo: {image.credit} ·{" "}
          {image.license_url ? (
            <a href={image.license_url} className="underline underline-offset-2" rel="license noopener noreferrer" target="_blank">
              {image.license}
            </a>
          ) : (
            image.license
          )}{" "}
          ·{" "}
          <a href={image.source_page} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">
            Wikimedia Commons
          </a>
          {image.modifications !== "None" ? ` · ${image.modifications.toLowerCase()}` : ""}
        </p>
      </figcaption>
    </figure>
  );
}
