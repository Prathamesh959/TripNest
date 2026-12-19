import { useLoaderData } from "react-router";
import ErrorPage from "./ErrorPage";
import { FormError } from "../components/Feedback";
import DeleteListing from "../components/listings/DeleteListing";
import { MapPin, Star, UserRound } from "lucide-react";
import Layout from "../components/Layout";
import ListingMap from "../components/listings/ListingMap";
import ListingPhoto from "../components/listings/ListingPhoto";
import WishlistButton from "../components/listings/WishlistButton";
import Reviews from "../components/listings/Reviews";
import BookingForm from "../components/listings/BookingForm";
import { useSession } from "../auth/Auth";


function PricePanel({ price, owner, path, title }) {
  if (!Number.isFinite(price) && !owner) return null;
  return (
    <aside className="min-w-0 self-start rounded-2xl border border-divider p-5 shadow-[0_12px_28px_rgba(0,0,0,0.10)] sm:p-6">
      {Number.isFinite(price) && <p>
        <strong className="text-2xl">₹{price.toLocaleString("en-IN")}</strong>
        <span className="text-secondary"> / night</span>
      </p>}
      {!owner && <BookingForm key={path} path={path} title={title} />}
      {owner && (
        <div className="mt-5 grid gap-3 text-center text-sm font-semibold sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <a className="rounded-lg bg-primary px-4 py-3 text-white hover:bg-primary-hover" href={`${path}/edit`}>Edit listing</a>
          <DeleteListing title={title} path={path} />
        </div>
      )}
    </aside>
  );
}

export function Component() {
  const { listing, missing } = useLoaderData();
  const session = useSession();
  if (!listing) return <ErrorPage missing={missing} listing />;

  const { title, description, location, country, owner, geometry, price, reviews = [] } = listing;
  const user = session?.user;
  const path = `/listings/${listing._id}`;
  const place = [location, country].filter(Boolean).join(", ");
  const average = reviews.length && reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const summary = reviews.length
    ? `${average.toFixed(1)} · ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`
    : "No reviews yet";

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-6 py-8 wrap-anywhere md:px-12 lg:px-20">
        <title>{`${title} | TripNest`}</title>
        {!session && <FormError>We couldn’t check your login status. <a className="underline" href={path}>Try again</a></FormError>}
        <h1 className="mb-2 text-3xl font-bold tracking-tight md:text-[2rem]">{title}</h1>
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
          <a href="#reviews" className="flex items-center gap-1 transition-colors hover:text-primary-hover">
            <Star size={16} fill="currentColor" aria-hidden="true" />{summary}
          </a>
          <a href="#location" className="flex items-center gap-1 transition-colors hover:text-primary-hover">
            <MapPin size={16} aria-hidden="true" />{place}
          </a>
          <WishlistButton listing={listing} inline />
        </div>
        <div className="listing-hero relative isolate grid grid-cols-1 grid-rows-1 place-items-center bg-footer">
          <ListingPhoto listing={listing} eager showFull />
        </div>
        <div className="grid grid-cols-1 gap-8 border-b border-divider py-10 lg:grid-cols-[minmax(0,3fr)_minmax(22rem,2fr)] lg:gap-16">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-divider pb-6">
              <h2 className="text-xl font-bold">{owner ? `Hosted by ${owner.username}` : "Host unavailable"}</h2>
              <UserRound aria-hidden="true" className="size-12 shrink-0 rounded-full bg-footer p-3" />
            </div>
            <h2 className="mt-6 mb-4 text-xl font-bold">About this space</h2>
            <p className="leading-relaxed whitespace-pre-line">{description}</p>
          </div>
          <PricePanel title={title} price={price} owner={user && user._id === owner?._id} path={path} />
        </div>
        <section id="location" className="scroll-mt-20 border-b border-divider py-12">
          <h2 className="mb-6 text-xl font-bold">Where you’ll be</h2>
          <p className="mb-4">{place}</p>
          <ListingMap coordinates={geometry?.coordinates} />
        </section>
        <Reviews reviews={reviews} summary={summary} listingPath={path} user={user} />
      </div>
    </Layout>
  );
}
