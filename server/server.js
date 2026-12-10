require("dotenv").config();
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
const path = require("path");
const express = require("express");
const cors = require("cors");
const connectDb = require("./config/db");
const { seedAll } = require("./config/seed");

const PORT = process.env.PORT || 3000;

if (!process.env.MONGODB_URI) {
  console.error("Missing MONGODB_URI. Add it to your .env file.");
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "../client/dist")));

app.use("/api", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/activities", require("./routes/activityRoutes"));
app.use("/api", (req, res) => res.status(404).json({ error: "Endpoint not found." }));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
  console.error(err);
  res.status(500).json({ error: "Server error. Try again." });
});

connectDb()
  .then(seedAll)
  .then(() => app.listen(PORT, () => console.log(`InSyst running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("Could not start the server:", err.message);
    process.exit(1);
  });