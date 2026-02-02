const User = require("../models/user");

module.exports.showSignup = (req, res) => {
    res.render("users/signup.ejs");
}

module.exports.createSignup = async (req, res) => {
    try {
        let { username, email, password } = req.body;
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }
            req.flash("success", "Welcome to TripNest!")
            res.redirect("/listings");
        })
    } catch (err) {
        req.flash("error", err.message);
        res.redirect("/signup");

    }
}

module.exports.showLogin = (req, res) => {
    res.render("users/login.ejs");
}

module.exports.createLogin = async (req, res) => {
    req.flash("success", "Welcome to TripNest!");
    let redirectUrl = res.locals.redirectUrl || "/listings";
    return res.redirect(redirectUrl);
}

module.exports.showLogout = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "You are logged out!");
        res.redirect("/listings");
    })
}