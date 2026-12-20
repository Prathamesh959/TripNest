const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const { chromium } = require("playwright-core");
const mongoose = require("mongoose");

// Only the local test database and browser are used. No Atlas or Cloudinary writes.
test("TripNest production client and API", async (t) => {
  const mongo = await MongoMemoryServer.create();
  process.env.NODE_ENV = "production";
  process.env.ATLASDB_URL = mongo.getUri("tripnest_test");
  process.env.SECRET = "local-test-only";

  let server, browser;
  t.after(async () => {
    await browser?.close();
    if (server) {
      server.close();
      await once(server, "close");
    }
    await mongoose.disconnect();
    await mongo.stop();
  });

  const photo = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  const file = { name: "photo.png", mimeType: "image/png", buffer: photo };
  let uploads = 0;
  let failUpload = false;
  t.mock.method(require("../config/cloudinary"), "uploadImage", async () => {
    if (failUpload) throw new (require("../utils/expressError"))(502, "Photo upload failed.");
    return { url: "data:image/png;base64," + photo.toString("base64"), filename: "photo" + ++uploads };
  });
  t.mock.method(require("../utils/geocode"), "geocodeLocation", async (city) => {
    if (city === "invalid") return null;
    return city === "Mumbai" ? { lng: 72, lat: 19 } : { lng: 73, lat: 18 };
  });

  server = await require("../app").start(0);
  const baseURL = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === "win32" ? "msedge" : "chrome"),
  });
  const errors = [];
  async function openPage() {
    const page = await browser.newPage({ baseURL });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("**/*", (route) => route.request().url().startsWith(baseURL + "/")
      ? route.continue() : route.abort());
    return page;
  }
  const owner = await openPage();
  const guest = await openPage();
  const author = await openPage();
  async function checkCardPhoto(page, expectedHeight) {
    const card = page.locator("article").first();
    const photo = await card.locator("img").boundingBox();
    assert.equal(photo.height, expectedHeight ?? photo.width);
    const heart = await card.getByRole("button", { name: /wishlist/i }).boundingBox();
    assert.ok(heart.x >= photo.x && heart.x + heart.width <= photo.x + photo.width);
    assert.ok(heart.y >= photo.y && heart.y + heart.height <= photo.y + photo.height);
  }
  const credentials = { username: "host", password: "test-password", email: "host@example.com" };
  const submit = () => owner.locator("main button[type=submit]").click();
  async function checkLayout(page) {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      await page.evaluate(() => document.fonts.ready);
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), page.url());
      assert(await page.evaluate(() => [...document.images].every(img => img.hasAttribute("alt") || img.closest(".leaflet-container"))));
      assert(await page.evaluate(() => [...document.querySelectorAll("input,textarea")].every(
        input => input.labels.length || input.hasAttribute("aria-label"))));
    }
  }

  async function checkSkeleton(page, pattern, navigate, label) {
    const gate = Promise.withResolvers();
    const pause = async route => {
      await gate.promise;
      await route.fallback();
    };
    await page.route(pattern, pause);
    try {
      await navigate();
      await page.getByRole("status").filter({ hasText: label }).waitFor({ state: "attached" });
      assert.equal(await page.locator("main article").count(), 0);
      assert.ok(await page.locator("main .motion-safe\\:animate-pulse").first().isVisible());
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    } finally {
      gate.resolve();
      await page.unroute(pattern, pause);
    }
  }

  await checkSkeleton(guest, "**/api/listings*", () => guest.goto("/"), "Loading listings");
  await guest.getByText("No listings available yet.").waitFor();
  await checkLayout(guest);
  const unknown = await guest.request.get("/api/unknown");
  assert.equal(unknown.status(), 404);
  assert.match(unknown.headers()["content-type"], /application\/json/);
  assert.equal((await guest.request.post("/api/listings")).status(), 401);
  assert.equal((await guest.request.get("/api/profile")).status(), 401);
  assert.equal((await guest.request.get("/api/listings/invalid")).status(), 404);
  assert.equal((await guest.goto("/missing")).status(), 404);
  await guest.getByText("Back to Explore").waitFor();
  await checkLayout(guest);

  await owner.goto("/signup");
  await owner.locator("#username").waitFor();
  assert.equal(await owner.getByRole("button", { name: "Log in as demo guest" }).count(), 0);
  await t.test("One-click demo login uses the capital-D account and restores the requested page", async () => {
    const visitor = await openPage();
    const user = require("../models/user");
    await user.register(new user({ username: "Demo", email: "demo@gmail.com" }), "demo@123");
    await visitor.goto("/profile");
    const demo = visitor.getByRole("region", { name: "Demo account" });
    await demo.getByText("Demo", { exact: true }).waitFor();
    await demo.getByText("demo@123", { exact: true }).waitFor();
    await checkLayout(visitor);
    await demo.getByRole("button", { name: "Log in as demo guest" }).click();
    await visitor.waitForURL("**/profile");
    await visitor.locator("aside").getByText("Demo", { exact: true }).waitFor();
    await visitor.close();
  });
  await checkLayout(owner);
  for (const [name, value] of Object.entries(credentials)) await owner.fill("#" + name, value);
  await submit();
  await owner.getByText("Welcome to TripNest!").waitFor();
  await owner.reload();
  await owner.getByRole("button", { name: "Logout" }).waitFor();
  assert.equal(await owner.getByText("Welcome to TripNest!").count(), 0);
  await owner.getByRole("button", { name: "Logout" }).click();
  await owner.getByText("You are logged out!").waitFor();
  assert.equal((await owner.request.post("/api/signup", { data: credentials })).status(), 409);
  await owner.goto("/listings/new");
  await owner.getByText("Log in to manage your listings.").waitFor();
  await checkLayout(owner);
  await owner.fill("#username", credentials.username);
  await owner.fill("#password", "incorrect");
  await submit();
  await owner.getByText("Incorrect username or password.").waitFor();
  await owner.fill("#password", credentials.password);
  await owner.locator("#password").press("Enter");
  await owner.waitForURL("**/listings/new");
  await owner.locator("#title").waitFor();
  await checkLayout(owner);

  const fields = { title: "Cottage", description: "Near the hills", location: "Pune", country: "India", price: "125000" };
  for (const [key, value] of Object.entries(fields)) await owner.fill("#" + key, value);
  await owner.getByText("Mountains", { exact: true }).click();
  await owner.setInputFiles("#image", file);
  await submit();
  await owner.getByText("New listing created!").waitFor();
  await owner.getByText(/₹1,25,000/).waitFor();
  await checkLayout(owner);
  await owner.locator("article a").click();
  await owner.locator(".leaflet-marker-icon").waitFor();
  await owner.setViewportSize({ width: 1366, height: 768 });
  const detailPhoto = owner.getByRole("img", { name: fields.title, exact: true });
  assert.ok(await detailPhoto.evaluate(img => {
    const frame = img.parentElement;
    return getComputedStyle(img).objectFit === "contain" &&
      img.clientWidth === frame.clientWidth && img.clientHeight === frame.clientHeight;
  }));
  await checkLayout(owner);
  const path = new URL(owner.url()).pathname;
  const api = "/api" + path;
  const getListing = async () => (await (await owner.request.get(api)).json()).listing;
  const saved = await getListing();
  assert.equal(saved.category, "mountains");
  assert.deepEqual(Object.keys(saved.owner).sort(), ["_id", "username"]);
  assert.deepEqual(saved.geometry.coordinates, [73, 18]);
  await owner.goBack();
  await owner.locator("article").waitFor();
  await owner.goForward();
  await owner.getByText("Edit listing").click();
  await owner.locator("#title").waitFor();
  await checkLayout(owner);
  assert.equal(await owner.inputValue("#title"), fields.title);
  await owner.fill("#location", "invalid");
  await submit();
  await owner.getByText(/Location not found/).waitFor();
  assert.equal((await getListing()).location, "Pune");
  await owner.fill("#location", "Mumbai");
  await submit();
  await owner.getByText("Listing Edited!").waitFor();
  assert.deepEqual((await getListing()).geometry.coordinates, [72, 19]);
  assert.equal((await getListing()).category, "mountains");
  assert.equal(uploads, 1);
  await owner.getByText("Edit listing").click();
  await owner.setInputFiles("#image", file);
  failUpload = true;
  await submit();
  await owner.getByText(/Photo upload failed/).waitFor();
  failUpload = false;
  await submit();
  await owner.getByText("Listing Edited!").waitFor();
  assert.equal(uploads, 2);

  await checkSkeleton(guest, "**" + api, () => guest.goto(path), "Loading listing");
  await guest.getByText("About this space").waitFor();
  assert.equal(await guest.locator("textarea").count(), 0);
  assert.equal((await author.request.post("/api/signup", {
    data: { ...credentials, username: "guest", email: "guest@example.com" },
  })).status(), 201);
  for (const method of ["put", "delete"]) {
    assert.equal((await author.request[method](api)).status(), 403);
  }
  const reviews = api + "/reviews";
  assert.equal((await guest.request.post(reviews)).status(), 401);
  for (const [rating, comment] of [[6, "ok"], [2.5, "ok"], [3, "  "]]) {
    assert.equal((await author.request.post(reviews, { data: { review: { rating, comment } } })).status(), 400);
  }
  await t.test("Booking confirmation, overlap protection and cancellation", async () => {
    const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const stay = { checkIn: day(10), checkOut: day(13), guests: 2 };
    const data = { ...stay, total: 375000 };
    const url = api + "/bookings";
    const availability = async dates => (await guest.request.get(api + "/availability", { params: dates })).json();
    const mine = async page => (await (await page.request.get("/api/profile")).json()).bookings;
    assert.equal((await guest.request.post(url, { data })).status(), 401);
    assert.equal((await owner.request.post(url, { data })).status(), 403);
    for (const invalid of [{ checkIn: day(-1) }, { checkOut: day(10) }, { checkIn: "2099-02-30" },
      { guests: 0 }, { guests: 1.5 }, { total: 1 }]) {
      const result = await author.request.post(url, { data: { ...data, ...invalid } });
      assert.equal(result.status(), invalid.total ? 409 : 400);
    }
    const visitor = await openPage();
    await visitor.goto(path);
    await visitor.locator("input[name=checkIn]").fill(stay.checkIn);
    await visitor.locator("input[name=checkOut]").fill(stay.checkOut);
    await visitor.getByRole("button", { name: "Log in to reserve" }).click();
    await visitor.getByText("Log in to book this stay.").waitFor();
    await visitor.fill("#username", "guest");
    await visitor.fill("#password", credentials.password);
    await visitor.locator("#password").press("Enter");
    await visitor.waitForURL("**" + path);
    await visitor.getByText(/3 nights/).waitFor();
    assert.equal(await visitor.inputValue("input[name=checkIn]"), stay.checkIn);
    await visitor.close();
    await author.goto(path);
    await author.locator("input[name=checkIn]").fill(stay.checkIn);
    await author.locator("input[name=checkOut]").fill(stay.checkOut);
    await author.locator("input[name=guests]").fill("2");
    await author.getByText(/3 nights/).waitFor();
    await checkLayout(author);
    await author.getByRole("button", { name: "Reserve", exact: true }).click();
    await author.getByRole("button", { name: "Confirm booking" }).click();
    await author.getByText("Booking confirmed").waitFor();
    const [booking] = await mine(author);
    assert.equal(booking.total, data.total);
    assert.equal(booking.listing._id, saved._id);
    const [hosted] = await mine(owner);
    assert.equal(hosted.hosting, true);
    assert.equal(hosted.guestName, "guest");
    assert.equal(booking.hosting, false);
    const hostView = await openPage();
    await hostView.request.post("/api/login", { data: { username: credentials.username, password: credentials.password } });
    await hostView.goto("/profile#bookings");
    await hostView.getByText("Booked by guest").waitFor();
    assert.equal(await hostView.getByRole("button", { name: "Cancel booking" }).count(), 0);
    await hostView.close();
    assert.equal("bookings" in await getListing(), false);
    assert.equal((await owner.request.delete(url + "/" + booking._id)).status(), 404);
    assert.equal((await owner.request.delete(api)).status(), 409);
    assert.equal((await availability(stay)).available, false);
    assert.equal((await availability({ ...stay, checkIn: day(9), checkOut: day(11) })).available, false);
    assert.equal((await availability({ ...stay, checkIn: day(13), checkOut: day(14) })).available, true);
    await author.getByText("View my bookings").click();
    await author.getByText("Cancel booking").click();
    await author.getByText("Keep booking").click();
    await checkLayout(author);
    await author.getByText("Cancel booking").click();
    await author.getByText("Confirm cancellation").click();
    await author.getByText("Cancelled", { exact: true }).waitFor();
    assert.equal((await availability(stay)).available, true);
    const rival = await openPage();
    assert.equal((await rival.request.post("/api/signup", {
      data: { ...credentials, username: "rival", email: "rival@example.com" },
    })).status(), 201);
    const clients = [author, rival];
    assert.deepEqual(await mine(rival), []);
    const results = await Promise.all(clients.map(page => page.request.post(url, { data })));
    assert.deepEqual(results.map(r => r.status()).sort(), [201, 409]);
    const winner = results.findIndex(r => r.status() === 201);
    const { bookingId } = await results[winner].json();
    const adjacent = await clients[1 - winner].request.post(url, {
      data: { ...data, checkIn: day(13), checkOut: day(16) },
    });
    assert.equal(adjacent.status(), 201);
    assert.equal((await clients[1 - winner].request.delete(url + "/" + (await adjacent.json()).bookingId)).status(), 200);
    assert.equal((await clients[winner].request.delete(url + "/" + bookingId)).status(), 200);
    await rival.close();
  });
  const wishlistUrl = "/api/wishlist/" + saved._id;
  await t.test("Wishlist privacy, persistence and removal", async () => {
    assert.equal((await guest.request.put(wishlistUrl)).status(), 401);
    assert.equal((await guest.request.delete(wishlistUrl)).status(), 401);
    assert.equal((await author.request.put("/api/wishlist/000000000000000000000001")).status(), 404);
    const visitor = await openPage();
    await visitor.goto(path);
    await visitor.getByRole("button", { name: /Save to wishlist/ }).click();
    await visitor.getByText("Log in to save this stay.").waitFor();
    await visitor.fill("#username", credentials.username);
    await visitor.fill("#password", credentials.password);
    await visitor.locator("#password").press("Enter");
    await visitor.waitForURL("**" + path);
    await visitor.close();
    await author.goto("/listings");
    await checkCardPhoto(author, 320);
    const save = author.getByRole("button", { name: /Save to wishlist/ });
    const unsave = author.getByRole("button", { name: /Remove from wishlist/ });
    await save.click();
    await unsave.waitFor();
    await author.reload();
    await unsave.waitFor();
    assert.equal((await author.request.put(wishlistUrl)).status(), 200);
    assert.equal((await (await author.request.get("/api/profile")).json()).wishlist.length, 1);
    assert.deepEqual((await (await owner.request.get("/api/profile")).json()).wishlist, []);
    await author.locator("article a").click();
    await unsave.click();
    await save.click();
    await unsave.waitFor();
    await author.getByRole("link", { name: "Profile", exact: true }).click();
    await author.getByRole("link", { name: "Wishlist" }).click();
    await author.getByRole("heading", { name: fields.title }).waitFor();
    await checkLayout(author);
    await checkCardPhoto(author, 224);
    assert.equal(await author.getByRole("button", { name: "Delete listing" }).count(), 0);
    await unsave.click();
    await author.getByText(/Your wishlist is empty/).waitFor();
    await author.reload();
    await author.getByText(/Your wishlist is empty/).waitFor();
  });
  await author.goto(path);
  await author.locator("textarea").fill("Wonderful stay");
  assert.equal(await author.getByText("Edit listing").count(), 0);
  await author.locator("fieldset label").nth(3).click();
  await author.getByText("Submit review").click();
  await author.getByText("Review added.").waitFor();
  await author.locator("h2").filter({ hasText: "4.0 · 1 review" }).waitFor();
  const [review] = (await getListing()).reviews;
  await t.test("Private profile, login return, listing actions and reviews given", async () => {
    const host = await openPage();
    await host.goto("/profile");
    await host.getByText("Log in to view your profile.").waitFor();
    await host.fill("#username", credentials.username);
    await host.fill("#password", credentials.password);
    await host.locator("#password").press("Enter");
    await host.waitForURL("**/profile");
    await host.getByText(credentials.email).waitFor();
    await host.getByRole("heading", { name: fields.title }).waitFor();
    await checkLayout(host);
    await checkCardPhoto(host, 224);
    const sidebar = await host.locator("aside").boundingBox();
    const avatar = await host.locator("aside [aria-hidden=true]").first().boundingBox();
    assert.equal(sidebar.width, 280);
    assert.equal(avatar.width, 100);
    assert.equal(avatar.height, avatar.width);
    assert.ok((await host.locator("h1").boundingBox()).x > sidebar.width);
    await host.getByRole("button", { name: "Account menu" }).click();
    await host.locator("#profile-menu").waitFor();
    await host.keyboard.press("Escape");
    await host.locator("article").hover();
    assert.equal(await host.getByText("Edit", { exact: true }).getAttribute("href"), path + "/edit");
    await host.getByRole("button", { name: "Delete listing" }).click();
    await host.getByRole("button", { name: "Cancel" }).click();
    await host.getByText("Reviews Given").click();
    await host.getByText(/written any reviews yet/).waitFor();
    await host.close();

    const response = await author.request.get("/api/profile?user=" + saved.owner._id);
    assert.equal(response.headers()["cache-control"], "no-store");
    const profile = await response.json();
    assert.deepEqual(Object.keys(profile).sort(), ["bookings", "email", "listings", "reviews", "username", "wishlist"]);
    assert.deepEqual(profile.listings, []);
    assert.equal(profile.reviews.length, 1);
    assert.equal(profile.reviews[0]._id, review._id);
    assert.equal(profile.reviews[0].listing.title, fields.title);
    assert.equal(profile.email, "guest@example.com");
    await author.getByRole("link", { name: "Profile", exact: true }).click();
    await author.getByText(/published any listings yet/).waitFor();
    await author.getByText("Reviews Given").click();
    await author.getByText("Wonderful stay").waitFor();
    await checkLayout(author);
    await author.reload();
    await author.locator("article a").click();
    await author.getByText("Wonderful stay").waitFor();
  });
  assert.equal((await owner.request.delete(reviews + "/" + review._id)).status(), 403);
  const wrongListing = "/api/listings/000000000000000000000001/reviews/" + review._id;
  assert.equal((await author.request.delete(wrongListing)).status(), 404);
  await author.getByText("Delete review").click();
  await author.getByText("Review deleted.").waitFor();
  assert.deepEqual((await (await author.request.get("/api/profile")).json()).reviews, []);
  assert.equal((await getListing()).reviews.length, 0);
  let deletes = 0;
  owner.on("request", request => {
    if (request.method() === "DELETE" && new URL(request.url()).pathname === api) deletes++;
  });
  const remove = owner.getByRole("button", { name: "Delete listing", exact: true });
  const dialog = owner.getByRole("dialog");
  await remove.click();
  assert.match(await dialog.innerText(), /Cottage/);
  assert.equal(await owner.evaluate(() => document.activeElement.textContent), "Cancel");
  await dialog.getByText("Cancel").click();
  await owner.setViewportSize({ width: 375, height: 820 });
  await remove.click();
  await owner.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(deletes, 0);
  assert.equal((await getListing()).title, fields.title);
  assert.equal((await author.request.put(wishlistUrl)).status(), 200);
  await remove.click();
  await dialog.getByRole("button", { name: "Delete listing" }).click();
  await owner.getByText("Listing Deleted!").waitFor();
  assert.deepEqual((await (await author.request.get("/api/session")).json()).user.wishlist, []);
  assert.equal(deletes, 1);
  assert.equal((await guest.request.get(api)).status(), 404);
  await t.test("Search, sorting, categories and pagination", async () => {
    const scores = await mongoose.model("Review").insertMany([5, 3, 4].map(rating => ({ rating })));
    await mongoose.model("Listing").insertMany(Array.from({ length: 11 }, (_, i) => ({
      title: "Seaside " + i, location: "Panaji", country: "India", price: i * 100,
      geometry: { type: "Point", coordinates: [73.83, 15.5] }, category: i ? "beachfront" : undefined,
      image: saved.image,
      reviews: i === 0 ? scores.slice(0, 1) : i === 1 ? scores.slice(1) : [],
    })));
    const search = async query => (await guest.request.get("/api/listings?" + query)).json();
    const results = await search("q=SEA+panaji,+india&minPrice=100&maxPrice=300&category=beachfront&sort=price-desc");
    assert.deepEqual(results.listings.map(x => x.price), [300, 200, 100]);
    assert.equal(results.averagePrice, 200);
    assert.equal(results.listings[2].rating, 3.5);
    assert.equal("reviews" in results.listings[2], false);
    assert.equal((await search("sort=rating&limit=1")).listings[0].price, 0);
    assert.equal((await search("sort=trending")).listings[0].reviewCount, 2);
    assert.equal((await search("maxPrice=0")).total, 1);
    assert.equal((await search("q=.*")).total, 0);
    for (const invalid of ["page=0", "limit=49", "category=unknown", "minPrice=20&maxPrice=10", "sort=other"]) {
      assert.equal((await guest.request.get("/api/listings?" + invalid)).status(), 400);
    }
    await guest.goto("/listings");
    const input = guest.getByLabel("Search listings");
    await input.fill("Panaji");
    await guest.setViewportSize({ width: 375, height: 820 });
    await checkSkeleton(guest, "**/api/listings?*", () => input.press("Enter"), "Loading listings");
    await guest.getByText(/11 stays/).waitFor();
    await guest.setViewportSize({ width: 1440, height: 820 });
    await checkCardPhoto(guest);
    await guest.getByLabel("Sort by").selectOption("price-asc");
    await guest.waitForURL(/sort=price-asc/);
    assert.equal(await guest.locator("article h2").first().innerText(), "Seaside 0");
    await checkSkeleton(guest, "**/api/listings?*", () => guest.getByLabel("Next page").click(), "Loading listings");
    await guest.waitForURL(/page=2/);
    assert.equal(await guest.locator("article").count(), 2);
    await guest.goBack();
    await guest.getByRole("button", { name: "Beachfront" }).click();
    await guest.getByText(/10 stays/).waitFor();
    await guest.getByLabel("Minimum price").fill("300");
    await guest.getByLabel("Maximum price").fill("200");
    await guest.getByText("Apply filters").click();
    await guest.getByText(/Minimum price cannot/).waitFor();
    await guest.getByLabel("Maximum price").fill("400");
    await guest.getByText("Apply filters").click();
    await guest.getByText(/2 stays/).waitFor();
    await checkLayout(guest);
    await guest.setViewportSize({ width: 375, height: 820 });
    await guest.reload();
    await guest.getByText(/2 stays/).waitFor();
    await input.fill("Nowhere");
    await input.press("Enter");
    await guest.getByText("No stays found").waitFor();
    await guest.getByText("Show all stays").click();
    await guest.waitForURL("**/listings");
    assert.equal(await guest.locator("article").count(), 9);
  });
  assert.deepEqual(errors, []);
});
