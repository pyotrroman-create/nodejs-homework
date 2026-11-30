export default function checkPassword(req, res, next) {
    if (req.user.mustChangePassword) {
        return res.redirect(303, "/change-password");
    }

    next();
}