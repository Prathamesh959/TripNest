import { useState } from "react";
import { ImageOff } from "lucide-react";

export default function ListingPhoto({ listing: { title, image }, eager, showFull = false }) {
  const [failed, setFailed] = useState(false);
  if (!image?.url || failed) return <ImageOff aria-label="Photo unavailable" className="text-secondary" />;

  return (
    <>
      {showFull && (
        <img alt="" aria-hidden="true" src={image.url}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-75" />
      )}
      <img
        className={`min-h-0 min-w-0 h-full w-full ${showFull
          ? "relative object-contain"
          : "object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"}`}
        src={image.url}
        alt={title}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
      />
    </>
  );
}
