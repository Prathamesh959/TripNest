import { useLocation } from "react-router";
import Logo from "./Logo";
import { Compass, HousePlus, LogIn, LogOut, Menu, Search, UserPlus, UserRound } from "lucide-react";
import { useAccountAction, useSession } from "../auth/Auth";
import { FormError, Notice, Notifications } from "./Feedback";

function AccountLinks({ user, mobile = false }) {
  const { pathname } = useLocation();
  const items = user
    ? [["/profile", "Profile", UserRound], ["/logout", "Logout", LogOut]]
    : [["/signup", "Sign Up", UserPlus], ["/login", "Login", LogIn]];

  if (mobile) {
    items.unshift(["/listings", "Explore", Compass], ["/listings/new", "Host your place", HousePlus]);
  }

  return items.map(([href, label, Icon]) => href === "/logout" ? (
    <Logout key={href} mobile={mobile} />
  ) : (
    <a
      key={href}
      href={href}
      aria-current={href === pathname ? "page" : undefined}
      className={mobile
        ? "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium text-secondary aria-[current=page]:text-primary"
        : href === "/login"
          ? "rounded-full border border-primary bg-primary px-4 py-2 text-white transition-colors hover:border-primary-hover hover:bg-primary-hover"
          : "rounded-full border border-dark px-4 py-2 transition-colors hover:bg-footer"}
    >
      {mobile && <Icon aria-hidden="true" size={22} />}
      {label}
    </a>
  ));
}

function Logout({ mobile }) {
  const { submit, pending, error } = useAccountAction("logout");
  return (
    <form onSubmit={submit} method="post">
      <button type="submit" disabled={pending} className={mobile
        ? "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium text-secondary"
        : "cursor-pointer rounded-full bg-primary px-4 py-2 text-white hover:opacity-90"}>
        {mobile && <LogOut size={22} aria-hidden="true" />}
        {pending ? "Logging out…" : "Logout"}
      </button>
      {error && <Notifications><FormError>{error}</FormError></Notifications>}
    </form>
  );
}

function ProfileTools({ username }) {
  return (
    <div className="flex items-center gap-6">
      <form role="search" action="/listings" className="hidden items-center rounded-full border border-divider bg-footer px-4 py-2 hover:shadow-sm md:flex">
        <input name="q" type="search" aria-label="Search listings" maxLength={100}
          placeholder="Search everywhere" className="w-48 text-sm placeholder:text-secondary" />
        <button aria-label="Search" className="cursor-pointer rounded-full bg-primary p-1.5 text-white hover:bg-primary-hover">
          <Search size={18} />
        </button>
      </form>
      <button popoverTarget="profile-menu" aria-label="Account menu"
        className="flex cursor-pointer items-center gap-2 rounded-full border border-divider p-2 pl-3 hover:shadow-md">
        <Menu size={20} className="text-secondary" />
        <span className="grid size-8 place-items-center rounded-full bg-red-50 font-bold text-primary-hover">
          {Array.from(username)[0]?.toUpperCase()}
        </span>
      </button>
      <div id="profile-menu" popover="auto" className="fixed inset-auto top-18 right-6 rounded-xl border border-divider bg-white p-3 text-sm shadow-lg">
        <div className="grid min-w-44 gap-2 text-center font-semibold">
          <a href="/listings" className="rounded-lg p-2 hover:bg-footer">Explore</a>
          <a href="/listings/new" className="rounded-lg p-2 hover:bg-footer">Host your place</a>
          <Logout />
        </div>
      </div>
    </div>
  );
}

export default function Layout({ children, search, profileName }) {
  const session = useSession();
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <header className={profileName
        ? "sticky top-0 z-10 flex h-20 items-center justify-between border-b border-divider bg-white px-6 shadow-sm md:px-8"
        : "page-container sticky top-0 z-10 flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-divider bg-white py-4 shadow-sm"}>
        <Logo />
        {search}
        {profileName ? <ProfileTools username={profileName} /> : <nav aria-label="Main" className="flex items-center gap-4 text-sm font-semibold">
          <a href="/listings/new" className="hover:underline">Host your place</a>
          {session && (
            <div className="hidden gap-2 md:flex">
              <AccountLinks user={session.user} />
            </div>
          )}
        </nav>}
      </header>
      <main className="flex-1">
        <Notifications>
          {session?.success.map((message, i) => <Notice key={i + message} message={message} />)}
          {session?.error.map((message, i) => <Notice key={i + message} message={message} error />)}
        </Notifications>
        {children}
      </main>
      <footer className={`flex flex-wrap justify-between gap-4 border-t border-divider bg-footer text-sm text-secondary ${profileName ? "px-6 py-6 md:ml-[280px] md:px-8" : "page-container py-8"}`}>
        <span>© TripNest Private Limited</span>
        <a href="/listings" className="hover:underline">Explore</a>
      </footer>
      {session && (
        <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-10 flex h-16 items-center justify-around border-t border-divider bg-white md:hidden">
          <AccountLinks user={session.user} mobile />
        </nav>
      )}
    </div>
  );
}
