import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function ListingMap({ coordinates }) {
  const container = useRef(null);
  const [lng, lat] = Array.isArray(coordinates) ? coordinates : [];
  const valid = Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lng) && Math.abs(lng) <= 180;

  useEffect(() => {
    if (!valid) return;
    const point = [lat, lng];
    const map = L.map(container.current, { scrollWheelZoom: false }).setView(point, 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const icon = L.divIcon({
      className: "rounded-full border-4 border-white bg-primary shadow-lg",
      iconSize: [28, 28],
    });
    L.marker(point, { icon, title: "Listing location" }).addTo(map).bindPopup("Listing location");
    return () => map.remove();
  }, [valid, lat, lng]);

  return valid ? (
    <div ref={container} aria-label="Listing location" role="region"
      className="isolate h-[300px] overflow-hidden rounded-xl border border-divider shadow-sm" />
  ) : null;
}
