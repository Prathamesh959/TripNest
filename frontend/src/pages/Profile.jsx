import { Link, useLoaderData, useLocation } from "react-router";
import { CalendarDays, Heart, HousePlus, MessageSquareText, Pencil, Plus, Star } from "lucide-react";
import Bookings from "../components/listings/Bookings";
import WishlistButton from "../components/listings/WishlistButton";
import Layout from "../components/Layout";
import { FormError } from "../components/Feedback";
import DeleteListing from "../components/listings/DeleteListing";
import ListingPhoto from "../components/listings/ListingPhoto";
import { requestJson } from "../services/api";

export async function loader({ request }) {
  try {
    return await requestJson("/api/profile", { signal: request.signal });
  } catch (error) {
    return { error: error.message };
  }
}

function Rating({ value }) {
  if (!Number.isFinite(value)) return null;
  return (
    <span className="flex items-center gap-1 text-sm font-semibold" aria-label={value.toFixed(1) + " out of 5"}>
      <Star size={15} fill="currentColor" aria-hidden="true" />{value.toFixed(1)}
    </span>
  );
}

function Property({ listing, managed }) {
  const path = "/listings/" + listing._id;
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-divider bg-white motion-safe:transition hover:shadow-lg motion-safe:hover:-translate-y-1">
      <a href={path} className="group flex-1 focus-visible:-outline-offset-2">
        <div className="relative grid h-56 w-full grid-cols-1 grid-rows-1 place-items-center overflow-hidden bg-footer">
          <ListingPhoto listing={listing} />
          <span className="absolute top-4 left-4 flex items-center gap-1.5 rounded-md bg-white/90 px-3 py-1 text-xs font-bold tracking-wide uppercase shadow-sm"><span className="size-2 rounded-full bg-green-500" />Active</span>
        </div>
        <div className="space-y-2 p-5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="truncate text-lg font-bold" title={listing.title}>{listing.title}</h2>
            <Rating value={listing.rating} />
          </div>
          <p className="truncate text-sm text-secondary">{[listing.location, listing.country].filter(Boolean).join(", ")}</p>
          {Number.isFinite(listing.price) && <p className="mt-5 border-t border-divider pt-4 text-sm text-secondary"><strong className="text-lg text-dark">₹{listing.price.toLocaleString("en-IN")}</strong> / night</p>}
        </div>
      </a>
      <WishlistButton listing={listing} />
      {managed && <div className="grid grid-cols-2 gap-2 border-t border-divider bg-white/95 p-2 text-sm font-semibold backdrop-blur-md motion-safe:transition-transform xl:gap-3 xl:p-4 [@media(hover:hover)]:absolute [@media(hover:hover)]:inset-x-0 [@media(hover:hover)]:bottom-0 [@media(hover:hover)]:translate-y-full group-hover:translate-y-0! group-focus-within:translate-y-0!">
        <a href={path + "/edit"} className="flex items-center justify-center gap-2 rounded-lg border border-divider py-2 hover:bg-footer">
          <Pencil size={16} aria-hidden="true" /> Edit
        </a>
        <DeleteListing compact title={listing.title} path={path} />
      </div>}
    </article>
  );
}

function GivenReview({ review }) {
  return (
    <article className="rounded-xl border border-divider p-5">
      <a href={"/listings/" + review.listing._id + "#reviews"} className="group flex items-center gap-4">
        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-footer">
          <ListingPhoto listing={review.listing} />
        </div>
        <div>
          <h2 className="mb-1 font-bold group-hover:underline">{review.listing.title}</h2>
          <Rating value={review.rating} />
        </div>
      </a>
      <p className="mt-4 whitespace-pre-wrap">{review.comment}</p>
      {review.createdAt && <time className="mt-3 block text-sm text-secondary" dateTime={review.createdAt}>
        {new Date(review.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
      </time>}
    </article>
  );
}

const tabs = [
  ["", "My Listings", HousePlus],
  ["#bookings", "My Bookings", CalendarDays],
  ["#wishlist", "Wishlist", Heart],
  ["#reviews-given", "Reviews Given", MessageSquareText],
];

export function Component() {
  const { error, username, email, listings, reviews, wishlist, bookings } = useLoaderData();
  const { hash } = useLocation();
  const [active, heading] = tabs.find(([tab]) => tab === hash) || tabs[0];
  if (error) return (
    <Layout>
      <div className="page-container py-10">
        <FormError>{error} <a href="/profile" className="underline">Try again</a></FormError>
      </div>
    </Layout>
  );
  return (
    <Layout profileName={username}>
      <title>{heading + " | TripNest"}</title>
      <div className="wrap-anywhere md:pl-[280px]">
        <aside className="border-b border-divider bg-white md:fixed md:inset-y-0 md:top-20 md:left-0 md:w-[280px] md:overflow-y-auto md:border-r md:border-b-0">
          <div className="border-b border-divider p-6 text-center md:p-8">
            <div aria-hidden="true" className="mx-auto mb-4 grid size-20 place-items-center rounded-full border-2 border-divider bg-red-50 text-3xl font-bold text-primary-hover md:size-[100px]">
              {Array.from(username)[0]?.toUpperCase()}
            </div>
            <p className="text-lg font-bold">{username}</p>
            <p className="mt-1 text-sm text-secondary">{email}</p>
          </div>
          <nav aria-label="Profile" className="grid grid-cols-2 gap-2 p-3 text-xs sm:grid-cols-4 md:grid-cols-1 md:p-6 md:text-sm">
            {tabs.map(([tab, label, Icon]) => (
              <Link key={label} to={"/profile" + tab} aria-current={active === tab ? "page" : undefined}
                className="flex flex-col items-center justify-center gap-2 rounded-lg px-1 py-3 text-secondary hover:bg-footer hover:text-dark aria-[current=page]:bg-footer aria-[current=page]:font-semibold aria-[current=page]:text-dark md:flex-row md:justify-start md:gap-3 md:px-4">
                <Icon size={22} className={active === tab ? "text-primary" : ""} aria-hidden="true" />{label}
              </Link>
            ))}
          </nav>
        </aside>
        <section className="mx-auto max-w-7xl px-5 py-8 sm:p-8 lg:p-12">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h1>
            {!active && <a href="/listings/new" className="flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-primary-hover hover:shadow-lg sm:px-6">
              <Plus size={18} aria-hidden="true" /> Add New
            </a>}
          </div>
          {active === "#bookings" ? <Bookings bookings={bookings} /> : active === "#reviews-given" ? (
            reviews.length ? <div className="grid gap-5">{reviews.map(review => <GivenReview key={review._id} review={review} />)}</div>
              : <p>You haven’t written any reviews yet. <a className="font-semibold underline" href="/listings">Explore stays</a></p>
          ) : active === "#wishlist" && !wishlist.length ? (
            <p>Your wishlist is empty. <a className="font-semibold underline" href="/listings">Explore stays</a></p>
          ) : !active && !listings.length ? (
            <p>You haven’t published any listings yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {(active === "#wishlist" ? wishlist : listings).map(listing => (
                <Property key={listing._id} listing={listing} managed={!active} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
