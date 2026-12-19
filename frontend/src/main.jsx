import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from "react-router";
import { loadExplore, loadListing, loadSession } from "./services/api";
import { AuthProvider } from "./auth/Auth";
import AccountPage from "./pages/AccountPage";
import Explore, { ExploreView } from "./pages/Explore";
import Layout from "./components/Layout";
import ErrorPage from "./pages/ErrorPage";
import "./styles/index.css";

function LoadingScreen() {
  const { pathname } = useLocation();
  if (/^\/listings\/?$/i.test(pathname)) return <ExploreView />;
  if (!/^\/listings\/[a-f\d]{24}\/?$/i.test(pathname)) {
    return <p role="status" className="page-container py-12">Loading TripNest…</p>;
  }
  return (
    <Layout>
      <div role="status" className="mx-auto max-w-7xl px-6 py-8 md:px-12 lg:px-20">
        <span className="sr-only">Loading listing</span>
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="h-10 w-2/3 max-w-md rounded-lg bg-divider" />
          <div className="my-5 flex gap-4">
            <div className="h-4 w-28 rounded bg-divider" />
            <div className="h-4 w-40 rounded bg-divider" />
          </div>
          <div className="listing-hero bg-divider" />
        </div>
      </div>
    </Layout>
  );
}

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/listings" replace /> },
  {
    loader: loadSession,
    Component: AuthProvider,
    errorElement: <ErrorPage />,
    HydrateFallback: LoadingScreen,
    children: [
      { path: "/login", element: <AccountPage /> },
      { path: "/signup", element: <AccountPage signup /> },
      { path: "/profile", lazy: () => import("./pages/Profile") },
      { path: "/listings", loader: loadExplore, Component: Explore },
      { path: "/listings/new", lazy: () => import("./pages/ListingForm") },
      { path: "/listings/:id/edit", loader: loadListing, lazy: () => import("./pages/ListingForm") },
      {
        path: "/listings/:id",
        loader: loadListing,
        lazy: () => import("./pages/ListingDetails"),
      },
      {
        path: "*",
        element: <ErrorPage missing />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
