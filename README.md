# TripNest

TripNest lets guests browse accommodation listings, view locations and read reviews. Signed-in users can publish a place and leave reviews. Only listing owners can edit or delete their listings, and only review authors can delete their reviews.

React, React Router and Tailwind CSS provide the interface. Express serves the Vite production build and the JSON API. Mongoose stores the data in MongoDB, while Passport and connect-mongo manage sign-in and sessions. The app uses Cloudinary for photos, Nominatim for geocoding and Leaflet with OpenStreetMap for maps.

## Project structure

TripNest uses npm workspaces with one root lockfile. Run the commands below from the repository root.

```text
backend/
  app.js          Express server, MongoDB connection and session setup
  config/         Cloudinary configuration
  controllers/    Account, listing and review operations
  middleware/     Authentication, ownership and input checks
  models/         Mongoose documents
  routes/         HTTP endpoints under /api
  services/       MongoDB listing search and ranking
  tests/          Browser and API regression tests
  utils/          Geocoding and HTTP errors
  validation/     Joi schemas
frontend/
  index.html      Vite entry document
  vite.config.js  React, Tailwind and development proxy
  src/
    main.jsx      React entry point and route definitions
    assets/       Local artwork
    auth/         Session context and account actions
    components/   Shared UI and listing components
    hooks/        Listing form actions
    pages/        Route screens
    services/     API client and page loaders
    styles/       Tailwind theme and shared styles
shared/
  listingCategories.json  Category keys and labels used by both workspaces
```

## Local setup

Use Node.js 22.20.0 and npm. Install both workspaces together.

```sh
npm ci
```

If you don't already have `backend/.env`, copy [backend/.env.example](backend/.env.example) to `backend/.env` and fill in these values.

| Variable | Purpose |
| --- | --- |
| `ATLASDB_URL` | MongoDB connection string, including the intended database name |
| `SECRET` | Private session secret, kept stable across restarts |
| `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` | Cloudinary account used for photo uploads |
| `PORT` | Express port, default 8080 |

Keep credentials in the backend environment. Startup uses existing database records.

## Development

Run `npm start` in one terminal and `npm run dev` in a second terminal, both from the root. Open [Explore](http://localhost:5173/listings) at the port Vite prints. Vite forwards API requests to Express. If changing the default port, export the same `PORT` in both terminals.

[Sign up](http://localhost:5173/signup) or [log in](http://localhost:5173/login) to [host a place](http://localhost:5173/listings/new). Each listing uses one JPG or PNG up to 5 MB. Leaving the replacement field empty keeps the existing photo. Reviews require a comment and a whole-star rating from 1 to 5.

## Profile dashboard

Sign in and open [Profile](http://localhost:5173/profile). My Listings shows properties you own with links to create, view, edit or delete a listing. Deletion requires confirmation. Reviews Given shows your reviews, newest first, with links to the original listings.

`GET /api/profile` uses the signed-in account to find listings by owner and reviews by author. It returns that account's username and email alongside the two collections of results. Guests receive HTTP 401. The dashboard uses the existing MongoDB records and needs no migration.

## Bookings

Open a listing, enter check-in, checkout and guest count, and review the quote. Guests who sign in from this form return to the same stay. Reserve opens a confirmation dialog. Confirmation reserves the entire listing. Hosts cannot reserve their own properties.

[My Bookings](http://localhost:5173/profile#bookings) shows personal stays and reservations at properties you host. Only the booking guest can cancel, before the check-in date. Dates use UTC calendar days. Checkout is exclusive, so another guest can check in on the same date. The total is the nightly rate rounded to paise times nights. Guest count is informational because listings have no capacity field. TripNest does not process payments or add fees.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/listings/:id/availability` | Check `checkIn` and `checkOut` in YYYY-MM-DD format and a positive integer `guests`. Returns availability, nights, nightly price and total. |
| `POST /api/listings/:id/bookings` | Submit the same fields and quoted `total` as JSON. The server recalculates the price. A conflict returns HTTP 409. |
| `DELETE /api/listings/:id/bookings/:bookingId` | Cancel an upcoming booking and release the dates. |

Reservations are embedded in the listing. An atomic conditional update prevents overlapping stays, including simultaneous requests. A sparse index on `bookings.guest` supports profile queries. Existing listings need no migration. Upcoming and ongoing bookings prevent listing deletion. Deleting the listing also deletes its past and cancelled reservation history.

## Wishlist

Select the heart on a listing card or Save on its detail page. Guests are prompted to sign in and return to the listing where they can select Save. Open [Profile → Wishlist](http://localhost:5173/profile#wishlist) to view saved stays. Select a filled heart to remove a stay.

The authenticated endpoints `PUT /api/wishlist/:id` and `DELETE /api/wishlist/:id` update only the current user's listing references. Repeated saves keep one copy. Existing accounts start with an empty wishlist. Deleting a listing removes its references from wishlists.

## Listing search

Explore stores the search in the URL. For example, open `/listings?q=Panaji&maxPrice=4000&sort=price-asc`. Express validates the same parameters on `GET /api/listings`.

| Parameter | Meaning |
| --- | --- |
| `q` | Up to 100 characters. Each word must occur in the title, location or country, ignoring case. |
| `category` | A key from `shared/listingCategories.json` |
| `minPrice`, `maxPrice` | Inclusive nightly prices in rupees |
| `sort` | `newest` (default), `price-asc`, `price-desc`, `rating` or `trending` |
| `page`, `limit` | Pages start at 1 with 9 listings by default and up to 48 per page. |

The response contains `listings`, `page`, `limit`, `totalPages`, `total` and `averagePrice`. The total and average cover all matches. Highest rated uses the mean of linked reviews. Trending ranks by review count across all time.

Keep the existing database. The optional `category` field and compound index on category and price require no data reset. Owners can assign or clear the category on the edit page. Older listings remain visible in general searches and only appear under a specific category once assigned. Mongoose creates the index on startup with automatic indexing enabled. Text matching scans candidate listings, so review query performance as the collection grows.

## Build and test

```sh
npm run build
npm test
```

The test suite runs the built client with a temporary MongoDB database, isolated browser sessions and simulated geocoding and uploads. The first run may download a MongoDB binary. Install Microsoft Edge on Windows or Chrome on other platforms, or set `BROWSER_CHANNEL` to the installed Playwright browser channel. Tests do not use your Atlas database or Cloudinary account.

For a single-server preview, start Express with `npm start` and open [TripNest on port 8080](http://localhost:8080/listings). Rebuild after changing client code.

## Production deployment

Deploy as a single Node web service from the repository root. Set `NODE_ENV=production` and configure the required variables above in the hosting provider. Use the provider's assigned `PORT`. The production server reads the environment directly and expects `frontend/dist/index.html` at startup.

| Setting | Command |
| --- | --- |
| Build | `npm ci --include=dev && npm run build` |
| Start | `npm start` |

Keep `frontend/dist` in the deployed build output. Express serves the React routes and hashed assets. Unknown API routes return JSON errors. Check `/listings`, refresh a detail page and verify `/api/session` after deploying. Retain the previous release for rollback.
