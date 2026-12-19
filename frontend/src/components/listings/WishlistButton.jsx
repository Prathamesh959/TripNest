import { useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { Heart } from "lucide-react";
import { useSession } from "../../auth/Auth";
import { requestJson } from "../../services/api";

export default function WishlistButton({ listing, inline = false }) {
  const session = useSession();
  const { revalidate } = useRevalidator();
  const heart = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const saved = session?.user?.wishlist?.includes(listing._id) ?? false;

  async function toggle() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      if (!session?.user) {
        await requestJson("/api/session?returnTo=/listings/" + listing._id);
      }
      await requestJson("/api/wishlist/" + listing._id, { method: saved ? "DELETE" : "PUT" });
      await revalidate();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        heart.current?.animate(
          [{ transform: "scale(0.88)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
          { duration: 280, easing: "ease-out" }
        );
      }
    } catch (err) {
      if (err.status === 401) {
        window.location.assign("/login");
        return;
      }
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={inline ? "relative ml-auto" : "absolute top-3 right-3"}>
      <button type="button" aria-label={(saved ? "Remove from wishlist: " : "Save to wishlist: ") + listing.title}
        aria-pressed={saved} disabled={pending} onClick={toggle}
        className={`grid size-10 cursor-pointer place-items-center rounded-full motion-safe:transition motion-safe:hover:scale-105 motion-safe:active:scale-90 disabled:cursor-wait disabled:opacity-70 ${inline
          ? "hover:bg-red-50" : "bg-white/95 shadow-sm"}`}>
        <Heart ref={heart} aria-hidden="true" size={inline ? 24 : 21}
          className={saved ? "fill-primary text-primary" : "text-dark"} />
      </button>
      {error && <p role="alert" className="absolute top-full right-0 z-10 mt-2 w-48 rounded-lg bg-white p-3 text-sm text-red-800 shadow-md">{error}</p>}
    </div>
  );
}
