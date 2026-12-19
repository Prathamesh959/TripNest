# TripNest

**[Open the live demo](https://tripnest-849343645407.asia-south1.run.app/listings)** · [Try a filtered search](https://tripnest-849343645407.asia-south1.run.app/listings?q=India&minPrice=3000&maxPrice=5000&sort=rating) · [Engineering highlights](#engineering-highlights) · [Run locally](#run-locally)

TripNest is a full-stack vacation rental app. Guests can compare stays, save favorites and reserve dates. Hosts can publish properties and track incoming reservations from the same account.

I migrated TripNest from server-rendered EJS pages to **React and Tailwind CSS**, retaining the **Express and MongoDB** backend. The app runs as a single service on **Google Cloud Run**.

[![TripNest Explore page with category filters, nightly prices and ratings for three stays](docs/screenshots/explore.jpg)](https://tripnest-849343645407.asia-south1.run.app/listings)

## Try the booking flow

Browse without an account. Open a property and choose future dates to see availability and the nightly breakdown. Sign in to confirm a stay, then open **Profile → My Bookings** to view or cancel it.

The showcase properties and reviews are fictional. The app stores reservations for demonstration purposes and collects no payments.

| 1. Choose a stay | 2. Review the quote | 3. Manage the booking |
| --- | --- | --- |
| [![Cedar Peak Cabin in Banff with its rating and saved heart](docs/screenshots/detail.jpg)](docs/screenshots/detail.jpg) | [![Quote for two guests at ₹7,900 per night for three nights, totaling ₹23,700](docs/screenshots/quote.jpg)](docs/screenshots/quote.jpg) | [![Confirmed Cedar Peak Cabin reservation and cancellation control in My Bookings](docs/screenshots/bookings.jpg)](docs/screenshots/bookings.jpg) |

| Search by destination, price and rating | Save stays to a private wishlist |
| --- | --- |
| [![Stays in India between ₹3,000 and ₹5,000, sorted by rating](docs/screenshots/search.jpg)](docs/screenshots/search.jpg) | [![Signed-in profile showing three saved properties](docs/screenshots/wishlist.jpg)](docs/screenshots/wishlist.jpg) |

## Engineering highlights

### Preventing double bookings

Two guests can see the same available dates before either confirms. At confirmation, the [booking controller](backend/controllers/booking.js) recalculates the total and writes the reservation only if the price still matches and no active stay overlaps. MongoDB checks those conditions and appends the booking in a single atomic update.

The [integration test](backend/tests/tripnest.test.js) submits both requests concurrently and expects one **201 Created** and one **409 Conflict**. It also verifies that another guest can arrive on checkout day and that cancelling releases the dates.

### Search and account access

- **Shareable search.** [React Router](frontend/src/pages/Explore.jsx) keeps filters and pagination in the URL. A [MongoDB aggregation](backend/services/searchListings.js) returns the current page, total matches and average nightly price together. For most sort orders, it calculates ratings only for the visible page.
- **Ownership checks.** [Express middleware](backend/middleware/index.js) checks listing ownership and review authorship before allowing changes. Only the booking guest can cancel before check-in.
- **Responsive interface.** The [listing cards](frontend/src/components/listings/ListingCard.jsx) reserve space for photos while results load. [Wishlist controls](frontend/src/components/listings/WishlistButton.jsx) expose the saved state to screen readers and respect reduced-motion preferences.

## Technology

| Layer | Tools |
| --- | --- |
| Frontend | React, React Router, Tailwind CSS, Vite |
| API and authentication | Node.js, Express, Joi, Passport, MongoDB-backed sessions |
| Data and media | MongoDB Atlas, Mongoose, Cloudinary |
| Maps | Leaflet, OpenStreetMap, Nominatim |
| Testing and hosting | Node.js test runner, Playwright, MongoDB Memory Server, Google Cloud Run |

## Run locally

Use Node.js 22.20.0 and npm. The repository uses npm workspaces, so run commands from the project root.

```sh
git clone https://github.com/Prathamesh959/TripNest.git
cd TripNest
npm ci
```

Copy [backend/.env.example](backend/.env.example) to `backend/.env` and set the following values. Use a development database and keep the file out of Git.

| Variable | Purpose |
| --- | --- |
| `ATLASDB_URL` | MongoDB connection string including the database name |
| `SECRET` | Private session secret, stable across restarts |
| `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` | Cloudinary credentials for property photos |
| `PORT` | Optional Express port, defaults to 8080 |

Run `npm start` in one terminal and `npm run dev` in another. Open [Explore](http://localhost:5173/listings) at the address Vite prints. A fresh database starts empty. Sign up and choose **Host your place** to add a listing.

## Tests

```sh
npm run build
npm test
```

The suite runs the production build against a temporary MongoDB database with isolated browser sessions. It simulates geocoding and uploads without writing to Atlas or Cloudinary. The first run may download a MongoDB binary.

Install Edge on Windows or Chrome on other platforms, or set `BROWSER_CHANNEL` to an installed Playwright browser channel.

[Developer guide](docs/development.md) · [Booking API](docs/development.md#bookings) · [Search parameters](docs/development.md#listing-search) · [Deployment](docs/development.md#production-deployment)
