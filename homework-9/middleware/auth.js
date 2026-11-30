import jwt from "jsonwebtoken";
import User from "../models/user.js";
import config from "../config/config.json" with { type: "json" };

export default async function auth(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Authorization required"
        });
    }

    const token = authorization.split(" ")[1];

    try {
        const decoded = jwt.verify(token, config.jwtSecret);

        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({
                error: "User not found"
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.log(error.message);
        res.status(401).json({
            error: "Invalid or expired token"
        });
    }
}