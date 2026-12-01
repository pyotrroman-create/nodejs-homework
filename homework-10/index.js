import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const app = express();
const PORT = 3000;

const JWT_SECRET = process.env.JWT_SECRET || 'homework-10-secret';

let users = [
    {
        id: 1,
        username: 'user1',
        email: 'alex123@gmail.com',
        password: bcrypt.hashSync('password123', 10),
        role: 'admin'
    },
    {
        id: 2,
        username: 'user2',
        email: 'bob345@gmail.com',
        password: bcrypt.hashSync('password321', 10),
        role: 'user'
    }
];

app.use(express.json());

const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access token is required'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        req.user = jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return res.status(403).json({
            message: 'Invalid or expired token'
        });
    }

    next();
};

const authorizeRole = (role) => {
    return (req, res, next) => {
        const user = users.find(user => user.id === req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.role !== role) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        next();
    };
};

app.get('/', (req, res) => {
    res.send('Server is running');
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
            message: 'Username and password are required'
        });
    }

    const user = users.find(user => user.username === username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({
            message: 'Invalid username or password'
        });
    }

    const token = jwt.sign(
        { id: user.id },
        JWT_SECRET,
        { expiresIn: '12h' }
    );

    res.json({ token });
});

app.put('/update-email', authenticateJWT, (req, res) => {
    try {
        const { email } = req.body || {};

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                message: 'New email is required'
            });
        }

        const user = users.find(user => user.id === req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        user.email = email.trim();

        res.status(200).json({
            message: 'Email updated successfully',
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Error updating email:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
});

app.delete('/delete-account', authenticateJWT, (req, res) => {
    try {
        const userId = req.user.id;

        const user = users.find(user => user.id === userId);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        users = users.filter(user => user.id !== userId);

        res.status(200).json({
            message: 'Account deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting account:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
});

app.put('/update-role', authenticateJWT, authorizeRole('admin'), (req, res) => {
    try {
        const { id, role } = req.body || {};

        if (!Number.isInteger(id) || !['admin', 'user'].includes(role)) {
            return res.status(400).json({
                message: 'Valid user ID and role are required'
            });
        }

        const user = users.find(user => user.id === id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        user.role = role;

        res.status(200).json({
            message: 'Role updated successfully',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Error updating role:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
});

app.post('/refresh-token', authenticateJWT, (req, res) => {
    try {
        const user = users.find(user => user.id === req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const newToken = jwt.sign(
            { id: user.id },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.status(200).json({
            message: 'Token refreshed successfully',
            token: newToken
        });
    } catch (error) {
        console.error('Error refreshing token:', error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});