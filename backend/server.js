const express = require("express");
const cors = require("cors");
const db_connect = require("./config/db_connect");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();

// Connect to database
db_connect();

// Middlewares
app.use(express.json());
app.use(cors());

// ✅ Rate limiter configuration
const limiter = rateLimit({
  windowMs: 10 * 1000, // 10 secondes
  max: 2, // maximum 2 requêtes par IP dans 10 secondes
  message: {
    status: 429,
    error: "Trop de requêtes. Veuillez réessayer après 10 secondes.",
  },
  standardHeaders: true, // Ajoute les infos RateLimit-* dans les headers
  legacyHeaders: false, // Désactive les anciens headers X-RateLimit-*
});

// ✅ Appliquer le rate limiter à toutes les routes
app.use(limiter);

// Routes
app.use("/user", require("./routes/userRoute"));

// Get port from .env
const PORT = process.env.PORT || 5000;

// Test our server
app.listen(PORT, (err) =>
  err ? console.log(err) : console.log(`Server is running on port ${PORT}`)
);
