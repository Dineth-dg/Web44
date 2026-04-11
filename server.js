const express = require('express');
const app = express();
const cors = require("cors");
const dotenv = require("dotenv");
const passport = require("passport");
const passportJWT = require("passport-jwt");
const jwt = require("jsonwebtoken");

dotenv.config();

const userService = require("./user-service.js");

app.use(express.json());
app.use(cors());
app.use(passport.initialize());

const ExtractJwt = passportJWT.ExtractJwt;
const JwtStrategy = passportJWT.Strategy;

const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderWithScheme("JWT"),
    secretOrKey: process.env.JWT_SECRET
};

const strategy = new JwtStrategy(jwtOptions, async (jwt_payload, done) => {
    try {
        return done(null, {
            _id: jwt_payload._id,
            userName: jwt_payload.userName
        });
    } catch (err) {
        return done(err, false);
    }
});

passport.use(strategy);

// connect once
let connectionPromise = userService.connect();

app.post("/api/user/register", async (req, res) => {
    try {
        await connectionPromise;
        const msg = await userService.registerUser(req.body);
        res.json({ message: msg });
    } catch (msg) {
        res.status(422).json({ message: msg });
    }
});

app.post("/api/user/login", async (req, res) => {
    try {
        await connectionPromise;
        const user = await userService.checkUser(req.body);

        const payload = {
            _id: user._id,
            userName: user.userName
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET);

        res.json({
            message: "login successful",
            token: token
        });
    } catch (msg) {
        res.status(422).json({ message: msg });
    }
});

app.get(
    "/api/user/favourites",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            await connectionPromise;
            const data = await userService.getFavourites(req.user._id);
            res.json(data);
        } catch (msg) {
            res.status(422).json({ error: msg });
        }
    }
);

app.put(
    "/api/user/favourites/:id",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            await connectionPromise;
            const data = await userService.addFavourite(req.user._id, req.params.id);
            res.json(data);
        } catch (msg) {
            res.status(422).json({ error: msg });
        }
    }
);

app.delete(
    "/api/user/favourites/:id",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            await connectionPromise;
            const data = await userService.removeFavourite(req.user._id, req.params.id);
            res.json(data);
        } catch (msg) {
            res.status(422).json({ error: msg });
        }
    }
);

module.exports = app;