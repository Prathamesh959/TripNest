import { useState } from "react";
import {
  Banknote, BedDouble, Building2, Castle, ChevronLeft, ChevronRight, Flame,
  House, LayoutGrid, Mountain, Palmtree, Search, SlidersHorizontal, Snowflake, Tent, Tractor,
} from "lucide-react";
import categories from "../../../../shared/listingCategories.json";
import { FormError } from "../Feedback";

const icons = {
  rooms: BedDouble, "iconic-cities": Building2, mountains: Mountain, castles: Castle,
  arctic: Snowflake, camping: Tent, farms: Tractor, budget: Banknote,
  beachfront: Palmtree, guesthouses: House,
};

export function SearchBar({ query, update }) {
  return (
    <form role="search" onSubmit={event => {
      event.preventDefault();
      update({ q: new FormData(event.currentTarget).get("q").trim() });
    }} className="order-last flex w-full items-center gap-2 rounded-full border border-divider bg-white py-1.5 pr-1.5 pl-5 shadow-sm focus-within:ring-2 focus-within:ring-primary lg:order-none lg:max-w-md">
      <input type="search" name="q" aria-label="Search listings" maxLength={100}
        key={query} defaultValue={query} placeholder="Property name, city or country"
        className="min-w-0 flex-1 text-sm outline-none placeholder:text-secondary" />
      <button type="submit" aria-label="Search" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-white hover:bg-primary-hover">
        <Search size={18} />
      </button>
    </form>
  );
}

export function Categories({ category, sort, update }) {
  const options = [
    ["", "All", LayoutGrid], ["trending", "Trending", Flame],
    ...Object.entries(categories).map(([key, label]) => [key, label, icons[key]]),
  ];
  return (
    <div className="page-container border-b border-divider">
      <div role="group" aria-label="Categories" className="flex justify-between gap-8 overflow-x-auto pt-5 [scrollbar-width:none]">
        {options.map(([key, label, Icon]) => {
          const trending = key === "trending";
          const active = trending ? sort === "trending" : category === key && (key || sort !== "trending");
          return (
            <button type="button" key={key} aria-pressed={Boolean(active)}
              onClick={() => update(trending
                ? { sort: active ? "" : "trending" }
                : { category: active ? "" : key, sort: !key && sort === "trending" ? "" : sort })}
              className="flex shrink-0 cursor-pointer flex-col items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-xs font-medium text-secondary hover:text-dark focus-visible:-outline-offset-2 aria-pressed:border-primary aria-pressed:font-semibold aria-pressed:text-dark">
              <Icon aria-hidden="true" strokeWidth={1.8} />{label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SortControls({ sort, update, open, toggle, filtered }) {
  return (
    <div className="flex flex-wrap gap-3 text-sm font-semibold">
      <select aria-label="Sort by" value={sort || "newest"}
        onChange={event => update({ sort: event.target.value === "newest" ? "" : event.target.value })}
        className="cursor-pointer rounded-full border border-divider bg-white px-4 py-2.5 hover:border-dark">
        <option value="newest">Newest first</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
        <option value="rating">Highest rated</option>
        <option value="trending">Most reviewed</option>
      </select>
      <button type="button" onClick={toggle} aria-controls="filters" aria-expanded={open}
        className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 hover:border-dark ${filtered || open ? "border-dark bg-footer" : "border-divider"}`}>
        <SlidersHorizontal size={16} aria-hidden="true" /> Filters
      </button>
    </div>
  );
}

export function Filters({ params, update, averagePrice }) {
  const [error, setError] = useState("");
  function apply(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (values.minPrice && values.maxPrice && Number(values.minPrice) > Number(values.maxPrice)) {
      setError("Minimum price cannot exceed maximum price.");
      return;
    }
    setError("");
    update(values);
  }

  return (
    <form onSubmit={apply} className="space-y-4 sm:grid sm:grid-cols-2 sm:items-end sm:gap-4 sm:space-y-0 lg:block lg:space-y-4">
      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-bold">Price range</legend>
        {Number.isFinite(averagePrice) && (
          <p className="mb-3 text-xs text-secondary">Average nightly price: ₹{Math.round(averagePrice).toLocaleString("en-IN")}</p>
        )}
        <div className="flex items-center gap-2">
          {["minPrice", "maxPrice"].map((name, index) => (
            <label key={name} className="min-w-0 flex-1 rounded-lg border border-divider p-2 text-xs text-secondary focus-within:border-primary">
              {index ? "Maximum" : "Minimum"}
              <span className="mt-1 flex items-center gap-1 text-sm font-medium text-dark">
                ₹<input type="number" name={name} aria-label={index ? "Maximum price" : "Minimum price"}
                  className="w-full min-w-0 outline-none" min="0" step="0.01"
                  placeholder={index ? "Any" : "0"} defaultValue={params.get(name) || ""} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-bold">
        Property category
        <select name="category" defaultValue={params.get("category") || ""}
          className="mt-2 block w-full rounded-lg border border-divider bg-white p-2.5 text-sm font-medium">
          <option value="">All categories</option>
          {Object.entries(categories).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
      </label>
      {error && <div className="col-span-2"><FormError>{error}</FormError></div>}
      <div className="col-span-2 flex items-center gap-4 text-sm font-semibold sm:justify-end lg:justify-start">
        <button type="submit" className="flex-1 cursor-pointer rounded-lg bg-primary px-3 py-2.5 text-white hover:bg-primary-hover sm:flex-none sm:px-6 lg:flex-1 lg:px-3">Apply filters</button>
        <a href="/listings" className="py-2 underline">Clear all</a>
      </div>
    </form>
  );
}

export function Pagination({ page, totalPages, update }) {
  if (!(totalPages > 1)) return null;
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter(n => n >= 1 && n <= totalPages);
  const style = "grid size-9 place-items-center rounded-full hover:bg-footer cursor-pointer disabled:opacity-40 disabled:cursor-default";
  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-1 text-sm font-semibold">
      <button aria-label="Previous page" className={style} disabled={page === 1} onClick={() => update({ page: page - 1 })}><ChevronLeft size={18} /></button>
      {pages.map((n, i) => (
        <span key={n} className="flex items-center">
          {n - pages[i - 1] > 1 && <span className="px-1">…</span>}
          <button aria-label={`Page ${n}`} aria-current={page === n ? "page" : undefined}
            className={page === n ? "size-9 rounded-full bg-dark text-white" : style}
            onClick={() => update({ page: n })}>{n}</button>
        </span>
      ))}
      <button aria-label="Next page" className={style} disabled={page >= totalPages} onClick={() => update({ page: page + 1 })}><ChevronRight size={18} /></button>
    </nav>
  );
}
