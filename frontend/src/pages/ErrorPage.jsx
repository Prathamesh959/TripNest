import { House } from "lucide-react";
import traveler from "../assets/lost-traveler.jpg";
import Logo from "../components/Logo";

export default function ErrorPage({ missing = false, listing = false }) {
  const title = missing
    ? listing ? "Listing not found" : "Oops! This page has gone on vacation"
    : "We couldn’t load this page";

  return (
    <div className="flex min-h-dvh flex-col">
      <title>{`${missing ? "404" : "Error"} | TripNest`}</title>
      <header className="grid h-20 place-items-center border-b border-divider shadow-sm">
        <Logo reloadDocument />
      </header>
      <main className="relative isolate mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        {missing && (
          <>
            <img src={traveler} alt="" className="mb-8 size-64 object-contain mix-blend-multiply md:size-80" />
            <span aria-hidden="true" className="absolute -z-10 text-[140px] font-extrabold text-primary/5 md:text-[250px]">404</span>
          </>
        )}
        <h1 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        <p className="mb-8 max-w-md text-lg text-secondary">
          {missing ? "This page may have moved or been removed." : "Please try again in a moment."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-5">
          <a href="/listings" className="flex items-center gap-2 rounded-lg bg-primary px-8 py-3 font-semibold text-white hover:bg-[#e03a44]">
            <House size={18} aria-hidden="true" /> Back to Explore
          </a>
          {!missing && <button className="cursor-pointer font-semibold underline" onClick={() => window.location.reload()}>Try again</button>}
        </div>
      </main>
    </div>
  );
}
