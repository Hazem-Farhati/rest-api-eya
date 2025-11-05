const mongoose = require("mongoose");
require("dotenv").config();

// Filtrer le warning self-signed certificate
process.on("warning", (warning) => {
  if (warning.code === "ESOCKET") return; // ignore self-signed cert warning
  console.warn(warning.name, warning.message);
});

const db_connect = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      ssl: true, // utiliser SSL
    });
    console.log("data base is connected");
  } catch (error) {
    console.log(error);
  }
};

module.exports = db_connect;
