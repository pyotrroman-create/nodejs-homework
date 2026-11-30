import express from "express";
import sequelize from "./config/db.js";
import User from "./models/user.js";
import bcrypt from "bcrypt";
import checkPassword from "./middleware/checkPassword.js";
import jwt from "jsonwebtoken";
import config from "./config/config.json" with { type: "json" };
import auth from "./middleware/auth.js";
import checkRole from "./middleware/checkRole.js";

const app = express();

app.use(express.json());

app.post("/register", async (req, res) => {
    const { email, password } = req.body;

    try {
        const existingUser = await User.findOne({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({
                error: "Email is already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            email,
            password: hashedPassword
        });

        res.status(201).json({
            message: "User registered successfully"
        });

    } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                error: "Email is already registered"
            });
        }

        res.status(500).json({
            error: "Server error"
        });
    }
});

app.post("/login", async (req, res, next) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({
            where: { email }
        });

        if (!user) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        const isValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isValid) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user.id },
            config.jwtSecret,
            { expiresIn: "1h" }
        );

        res.setHeader("Authorization", `Bearer ${token}`);

        req.user = user;
        req.token = token;

        next();

    } catch (error) {
        res.status(500).json({
            error: "Server error"
        });
    }
}, checkPassword, (req, res) => {
    res.json({
        message: "Login successful",
        token: req.token
    });
});

app.post("/change-password", auth, async (req, res) => {
    const { newPassword } = req.body;

    if (typeof newPassword !== "string" || !newPassword) {
        return res.status(400).json({
            error: "New password is required"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await req.user.update({
            password: hashedPassword,
            mustChangePassword: false
        });

        res.json({
            message: "Password changed successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: "Server error"
        });
    }
});

app.post("/delete-account", auth, checkPassword, async (req, res) => {
    const { password } = req.body;

    try {
        const isValid = await bcrypt.compare(
            password,
            req.user.password
        );

        if (!isValid) {
            return res.status(401).json({
                error: "Invalid password"
            });
        }

        await req.user.destroy();

        res.json({
            message: "Account deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: "Server error"
        });
    }
});

app.get("/admin", auth, checkPassword, checkRole, (req, res) => {
    res.json({
        message: "Welcome, admin"
    });
});

app.post("/change-email", auth, checkPassword, async (req, res) => {
    const { newEmail, password } = req.body;

    if (!newEmail || !password) {
        return res.status(400).json({
            error: "New email and password are required"
        });
    }

    try {
        const isValid = await bcrypt.compare(
            password,
            req.user.password
        );

        if (!isValid) {
            return res.status(401).json({
                error: "Invalid password"
            });
        }

        const existingUser = await User.findOne({
            where: { email: newEmail }
        });

        if (existingUser && existingUser.id !== req.user.id) {
            return res.status(409).json({
                error: "Email is already registered"
            });
        }

        await req.user.update({
            email: newEmail
        });

        res.json({
            message: "Email changed successfully"
        });

    } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                error: "Email is already registered"
            });
        }

        res.status(500).json({
            error: "Server error"
        });
    }
});

async function start() {
    await sequelize.sync();

    app.listen(3000, () => {
        console.log("Server started on port 3000");
    });
}

start();