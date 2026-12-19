const path = require("node:path");
if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({ path: path.join(__dirname, ".env") });
}

const express = require("express");
const mongoose = require("mongoose");
const { existsSync } = require("node:fs");
const { once } = require("node:events");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user");
const apiRouter = require("./routes/api");

const clientDir = path.join(__dirname, "..", "frontend", "dist");
const index = path.join(clientDir, "index.html");

async function start(port = Number(process.env.PORT || 8080)) {
  if (!process.env.ATLASDB_URL || !process.env.SECRET) {
    throw new Error("Set ATLASDB_URL and SECRET before starting TripNest.", { cause: "config" });
  }
  if (process.env.NODE_ENV === "production" && !existsSync(index)) {
    throw new Error("React build missing. Run npm run build first.", { cause: "config" });
  }

  await mongoose.connect(process.env.ATLASDB_URL);
  const store = MongoStore.create({
    client: mongoose.connection.getClient(),
    dbName: mongoose.connection.name,
    touchAfter: 24 * 3600,
  });
  store.on("error", (err) => console.error("MongoDB session error", err.name));
  await store.collectionP;

  const app = express();
  app.use("/assets", express.static(path.join(clientDir, "assets"), {
    immutable: true, maxAge: "1y", fallthrough: false,
  }));
  app.get("/", (req, res) => res.redirect("/listings"));

  app.use(session({
    store,
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
  }));
  app.use(passport.initialize());
  app.use(passport.session());
  passport.use(new LocalStrategy(User.authenticate()));
  passport.serializeUser(User.serializeUser());
  passport.deserializeUser(User.deserializeUser());

  app.use("/api", apiRouter);
  // Keep the original logout URL working for existing links.
  app.get("/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      req.session.flash = { success: ["You are logged out!"] };
      res.redirect("/listings");
    });
  });

  function sendClient(req, res) {
    if (!existsSync(index)) {
      return res.status(503).type("text").send("Run npm run dev for Vite or npm run build for the Express preview.");
    }
    res.set("Cache-Control", "no-cache");
    res.sendFile(index);
  }
  app.get(["/login", "/signup", "/profile", "/listings", "/listings/:id", "/listings/:id/edit"], sendClient);
  app.use((req, res) => {
    res.status(404);
    if (req.method === "GET" && req.accepts("html")) return sendClient(req, res);
    res.json({ message: "Page not found." });
  });
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status === 404 ? 404 : 500;
    if (status === 500) console.error("Request failed", err.name);
    res.status(status).json({ message: status === 404 ? "Not found." : "Something went wrong. Please try again." });
  });

  const server = app.listen(port);
  await once(server, "listening");
  console.log(`Connected to MongoDB. Server listening on port ${server.address().port}.`);
  return server;
}

module.exports = { start };

if (require.main === module) {
  start().catch(async (err) => {
    if (err.cause === "config") {
      console.error(err.message);
    } else if (err.code === "EADDRINUSE") {
      console.error(`Port ${err.port} is already in use. Stop the previous server or set PORT.`);
    } else if (err.syscall === "querySrv" && err.code === "ENOTFOUND") {
      console.error(`MongoDB DNS record not found for ${err.hostname}. Check Atlas and ATLASDB_URL.`);
    } else {
      console.error("TripNest startup failed:", err.name, err.code || "");
    }
    process.exitCode = 1;
    await mongoose.disconnect();
  });
}
