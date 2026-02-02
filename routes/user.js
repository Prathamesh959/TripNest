const express = require("express");
const router = express.Router();
const User = require("../models/user");
const wrapAsync = require("../utils/wrapAsync");
const passport = require("passport");
const { saveRedirectUrl } = require("../middleware");
const userController = require("../controllers/user");

router
    .route("/signup")
    .get(userController.showSignup)
    .post(wrapAsync(userController.createSignup));

router
    .route("/login")
    .get(userController.showLogin)
    .post(saveRedirectUrl, passport.authenticate("local",
        { failureRedirect: "/login", failureFlash: true }),
        userController.createLogin
    )


router.get("/logout", userController.showLogout);

module.exports = router;