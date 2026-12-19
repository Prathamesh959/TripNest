import ListingPhoto from "./ListingPhoto";
import WishlistButton from "./WishlistButton";
import { Star } from "lucide-react";
import categories from "../../../../shared/listingCategories.json";

const priceFormat = new Intl.NumberFormat("en-IN");

export default function ListingCard({ listing, eager, square }) {
  const { _id, title, location, country, price, rating, category } = listing;

  return (
    <article className="relative min-w-0 motion-safe:transition-transform motion-safe:hover:-translate-y-1">
      <a href={`/listings/${_id}`} className="group block rounded-image">
        <div className={`mb-3 grid w-full grid-cols-1 grid-rows-1 place-items-center overflow-hidden rounded-image bg-footer ${square ? "aspect-square" : "h-80"}`}>
          <ListingPhoto listing={listing} eager={eager} />
        </div>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-bold wrap-anywhere">{title}</h2>
          {Number.isFinite(rating) && (
            <span className="flex items-center gap-1 text-sm font-semibold" aria-label={`${rating.toFixed(1)} out of 5`}>
              <Star size={15} fill="currentColor" aria-hidden="true" />{rating.toFixed(1)}
            </span>
          )}
        </div>
        <p className="text-sm text-secondary wrap-anywhere">{[location, country].filter(Boolean).join(", ")}</p>
        {category && <p className="text-sm text-secondary">{categories[category]}</p>}
        {Number.isFinite(price) && (
          <p className="mt-2 font-semibold">
            ₹{priceFormat.format(price)} <span className="font-normal text-secondary">/ night</span>
          </p>
        )}
      </a>
      <WishlistButton listing={listing} />
    </article>
  );
}
