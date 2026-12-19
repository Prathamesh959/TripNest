const router = require("express").Router();
const ExpressError = require("../utils/expressError");

router.use(require("./user"));
router.use("/listings", require("./listing"));

router.use((req, res) => res.status(404).json({ message: "Unknown API route" }));
router.use((err, req, res, next) => {
  if (err instanceof ExpressError) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  if (err.status === 401) {
    return res.status(401).json({ message: "Incorrect username or password." });
  }
  if (err.status === 400 || err.status === 413) {
    return res.status(err.status).json({ message: "Invalid request." });
  }
  console.error("API request failed", err.name);
  res.status(500).json({ message: "Unable to load TripNest data" });
});

module.exports = router;
