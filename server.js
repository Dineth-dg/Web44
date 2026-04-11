const express = require('express');
const app = express();
const cors = require("cors");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");

dotenv.config();

const userService = require("./user-service.js");

const HTTP_PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cors());

/* =========================
   JWT AUTH MIDDLEWARE
========================= */
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
}


app.post("/api/user/register", (req, res) => {
    userService.registerUser(req.body)
        .then(() => {
            res.json({ message: "User created successfully" });
        })
        .catch((err) => {
            res.status(422).json({ message: err.toString() });
        });
});


app.post("/api/user/login", (req, res) => {
    userService.checkUser(req.body)
        .then((user) => {

            const payload = {
                _id: user._id,
                userName: user.userName
            };

            const token = jwt.sign(payload, process.env.JWT_SECRET, {
                expiresIn: "1h"
            });

            res.json({
                message: "login successful",
                token: token
            });

        })
        .catch((err) => {
            res.status(422).json({ message: err.toString() });
        });
});


app.get("/api/user/favourites", authenticateToken, (req, res) => {
    userService.getFavourites(req.user._id)
        .then(data => {
            res.json(data);
        })
        .catch(err => {
            res.status(422).json({ message: err.toString() });
        });
});


app.put("/api/user/favourites/:id", authenticateToken, (req, res) => {
    userService.addFavourite(req.user._id, req.params.id)
        .then(data => {
            res.json(data);
        })
        .catch(err => {
            res.status(422).json({ message: err.toString() });
        });
});


app.delete("/api/user/favourites/:id", authenticateToken, (req, res) => {
    userService.removeFavourite(req.user._id, req.params.id)
        .then(data => {
            res.json(data);
        })
        .catch(err => {
            res.status(422).json({ message: err.toString() });
        });
});


userService.connect()
    .then(() => {
        app.listen(HTTP_PORT, () => {
            console.log("API listening on: " + HTTP_PORT);
        });
    })
    .catch((err) => {
        console.log("unable to start the server: " + err);
        process.exit();
    });