import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { loadExplore, loadListing, loadSession } from "./services/api";
import { AuthProvider } from "./auth/Auth";
import AccountPage from "./pages/AccountPage";
import Explore from "./pages/Explore";
import ErrorPage from "./pages/ErrorPage";
import "./styles/index.css";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/listings" replace /> },
  {
    loader: loadSession,
    Component: AuthProvider,
    errorElement: <ErrorPage />,
    HydrateFallback: () => <p role="status" className="page-container py-12">Loading TripNest…</p>,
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
