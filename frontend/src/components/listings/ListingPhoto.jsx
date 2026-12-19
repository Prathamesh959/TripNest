import { useState } from "react";
import { ImageOff } from "lucide-react";

export default function ListingPhoto({ listing: { title, image }, eager }) {
  const [failed, setFailed] = useState(false);
  return image?.url && !failed ? (
    <img
      className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
      src={image.url}
      alt={title}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  ) : (
    <ImageOff aria-label="Photo unavailable" className="text-secondary" />
  );
}
