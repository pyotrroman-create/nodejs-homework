import express from "express";
import sequelize from "./config/db.js";
import Book from "./models/book.js";

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Server is running");
});

app.get("/books", async (req, res) => {
    try {
        const books = await Book.findAll();
        res.json(books);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch books" });
    }
});

app.post("/books", async (req, res) => {
    try {
        const { title, author, year } = req.body;

        const book = await Book.create({
            title,
            author,
            year
        });

        res.status(201).json(book);
    } catch (error) {
        res.status(500).json({ error: "Failed to create book" });
    }
});

app.put("/books/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { title, author, year } = req.body;

        const [updated] = await Book.update(
            { title, author, year },
            { where: { id } }
        );

        if (updated === 0) {
            return res.status(404).json({ error: "Book not found" });
        }

        const book = await Book.findByPk(id);

        res.status(200).json(book);
    } catch (error) {
        res.status(500).json({ error: "Failed to update book" });
    }
});

app.delete("/books/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const deleted = await Book.destroy({
            where: { id }
        });

        if (deleted === 0) {
            return res.status(404).json({ error: "Book not found" });
        }

        res.status(200).json({ message: "Book deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete book" });
    }
});

async function start() {
    try {
        await sequelize.authenticate();
        console.log("Database connected successfully");

        app.listen(PORT, () => {
            console.log(`Server started on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Unable to start server:", error);
    }
}

start();