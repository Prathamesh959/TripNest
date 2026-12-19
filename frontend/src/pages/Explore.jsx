import { useState } from "react";
import { useLoaderData, useSearchParams, useNavigation, Link } from "react-router";
import { SearchX } from "lucide-react";
import Layout from "../components/Layout";
import ListingCard from "../components/listings/ListingCard";
import { Categories, Filters, Pagination, SearchBar, SortControls } from "../components/listings/SearchControls";
import { useSession } from "../auth/Auth";
import { FormError } from "../components/Feedback";

export default function Explore() {
  const session = useSession();
  const { listings, total, averagePrice, page, totalPages, error } = useLoaderData();
  const [params, setParams] = useSearchParams();
  const navigation = useNavigation();
  const query = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "";
  const filtered = Boolean(query || category || params.get("minPrice") || params.get("maxPrice") || sort);
  const [showFilters, setShowFilters] = useState(null);
  const open = showFilters ?? (filtered && window.matchMedia("(min-width: 1024px)").matches);

  function update(changes) {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value === "" || (key === "page" && value === 1)) next.delete(key);
      else next.set(key, value);
    }
    if (!changes.page) setShowFilters(null);
    setParams(next);
    window.scrollTo(0, 0);
  }

  return (
    <Layout search={<SearchBar query={query} update={update} />}>
      <Categories category={category} sort={sort} update={update} />
      <section className={`page-container py-9 md:py-12 ${open ? "mx-auto max-w-[1600px]" : ""}`} aria-label="Listings" aria-busy={navigation.state === "loading"}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          {filtered ? (
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight wrap-anywhere md:text-3xl">
                {error ? "Search results" : total + (total === 1 ? " stay" : " stays")}
                {query && <> for “{query}”</>}
              </h1>
              {!open && <Link className="text-sm font-semibold underline" to="/listings">Clear all</Link>}
            </div>
          ) : (
            <div className="text-center md:text-left">
              <h1 className="mb-4 text-[2rem] leading-tight font-extrabold tracking-tight md:text-[2.6rem]">
                Find your next <span className="text-primary">stay</span>
              </h1>
              <p className="max-w-2xl text-lg font-medium text-secondary">
                Discover extraordinary homes, unforgettable experiences, and comfortable retreats around the globe.
              </p>
            </div>
          )}
          <SortControls sort={sort} update={update} open={open} toggle={() => setShowFilters(!open)} filtered={filtered} />
        </div>
        {(!session || error) && (
          <FormError>
            {error || "We couldn’t check your login status."}{" "}
            <a href={window.location.href} className="font-semibold text-dark underline">Try again</a>{" "}
            <Link to="/listings" className="underline">Reset search</Link>
          </FormError>
        )}
        <div className={open ? "grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]" : ""}>
          <aside id="filters" hidden={!open} className="rounded-xl border border-divider p-4 lg:sticky lg:top-28">
            {open && <Filters key={params.toString()} params={params} update={update} averagePrice={averagePrice} />}
          </aside>
          <div className="min-w-0">
            {listings?.length === 0 && (
              <div role="status" className="rounded-2xl bg-footer px-5 py-16 text-center">
                <SearchX className="mx-auto mb-4 text-secondary" size={36} aria-hidden="true" />
                {total > 0 ? (
                  <button className="cursor-pointer font-semibold underline" onClick={() => update({ page: 1 })}>Return to the first page</button>
                ) : filtered ? (
                  <>
                    <h2 className="text-xl font-bold">No stays found</h2>
                    <p className="mt-2 mb-5 text-secondary">Try a different destination or widen your price range.</p>
                    <Link to="/listings" className="font-semibold underline">Show all stays</Link>
                  </>
                ) : <p>No listings available yet.</p>}
              </div>
            )}
            {listings?.length > 0 && (
              <>
                <div className={open ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "listing-grid"}>
                  {listings.map((listing, index) => (
                    <ListingCard key={listing._id} listing={listing} eager={index < 3} square={open || filtered} />
                  ))}
                </div>
                <Pagination page={page} totalPages={totalPages} update={update} />
              </>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
