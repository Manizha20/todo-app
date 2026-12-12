import express from "express";
import "dotenv/config";
import mongoose from "mongoose";

// instantiate express
const app = express();

// config ejs
app.set("view engine", "ejs");

// Serve static files from the "public" directory
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

const todoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: "",
    trim: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

const Todo = mongoose.models.Todo || mongoose.model("Todo", todoSchema);

// Connect to MongoDB once and reuse the connection (needed on Vercel,
// where the app runs as a serverless function)
let connectionPromise;
function connectDB() {
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI);
  }
  return connectionPromise;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (e) {
    console.error(`${e}: error while connecting to database`);
    res.status(500).send("Database connection error");
  }
});

// 1. Read All
app.get("/", async (req, res) => {
  const todos = await Todo.find();
  res.render("home", { todos });
});

// 2. Create
app.post("/todo", async (req, res) => {
  await Todo.create({
    title: req.body.title?.trim(),
    description: req.body.description?.trim(),
  });
  res.redirect("/");
});

// Update Todo
app.post("/todo/:id", async (req, res) => {
  try {
    await Todo.findByIdAndUpdate(req.params.id, {
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
    });
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating todo");
  }
});

// Delete Todo
app.delete("/todo/:id", async (req, res) => {
  try {
    await Todo.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// Run a normal server locally; on Vercel the exported app is used instead
if (!process.env.VERCEL) {
  app.listen(4000, () =>
    console.log(`Server is running at http://localhost:4000`),
  );
}

export default app;