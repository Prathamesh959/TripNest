const router = require("express").Router();
const passport = require("passport");
const accounts = require("../controllers/user");
const { saveRedirectUrl, isLoggedIn } = require("../middleware");
const { credentials, registration } = require("../validation/schemas");

router.use(["/login", "/signup", "/logout"], (req, res, next) => {
  if (!req.is("application/json")) {
    return res.status(415).json({ message: "Expected a JSON request." });
  }
  res.set("Cache-Control", "no-store");
  next();
}, require("express").json({ limit: "16kb" }));

function validate(schema) {
  return (req, res, next) => {
    if (schema.required().validate(req.body).error) {
      return res.status(400).json({ message: "Check your account details and try again." });
    }
    next();
  };
}

router.post("/signup", validate(registration), saveRedirectUrl, accounts.createSignup);
router.post("/login", validate(credentials), saveRedirectUrl,
  passport.authenticate("local", { failWithError: true }), accounts.createLogin);
router.post("/logout", accounts.showLogout);
router.get("/session", accounts.getSession);
router.get("/profile", isLoggedIn, accounts.getProfile);
router.route("/wishlist/:id")
  .put(isLoggedIn, accounts.updateWishlist)
  .delete(isLoggedIn, accounts.updateWishlist);

module.exports = router;
