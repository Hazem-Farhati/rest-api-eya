const express = require("express");
const userRouter = express.Router();
const User = require("../models/user");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");

const jwt = require("jsonwebtoken");
const {
  loginRules,
  registerRules,
  Validation,
} = require("../middleware/auth-validator");
const isAuth = require("../middleware/passport");

process.on("warning", (warning) => {
  if (warning.code === "ESOCKET") return; // ignore self-signed cert warning
  console.warn(warning.name, warning.message);
});
//  ****************************************************************************************
// ---------------------------------- BON AUTH ---------------------------------------------------
// ********************************** REGISTER *****************************
userRouter.post("/register", async (req, res) => {
  const { username, nom, prenom, email, password } = req.body;
  try {
    // Vérifier si l'email existe
    const searchedUser = await User.findOne({ email });
    if (searchedUser) {
      return res.status(400).send({ msg: "Email already exists" });
    }
    // Hasher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    // Créer l'utilisateur
    // const activationToken = jwt.sign({ email }, process.env.SecretOrKey, {
    //   expiresIn: "1d",
    // });
    const newUser = new User({
      username,
      nom,
      prenom,
      email,
      password: hashedPassword,
      isActivated: false,
    });
    await newUser.save();
    res.status(201).send({ msg: "User registered", user: newUser });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ msg: "Erreur lors de l'enregistrement de l'utilisateur" });
  }
});
// ********************************** END REGISTER *****************************

// ********************************** LOGIN *****************************
userRouter.post("/login", loginRules(), Validation, async (req, res) => {
  const { email, password } = req.body;
  try {
    //fin of the user exist
    const searchedUser = await User.findOne({ email });
    //if the email not exist
    if (!searchedUser) {
      return res.status(400).send({ msg: "bad credential" });
    }
    //password are
    const match = await bcrypt.compare(password, searchedUser.password);

    if (!match) {
      return res.status(400).send({ msg: "bad credential" });
    }
    //cree un token
    const payload = {
      _id: searchedUser.id,
      nom: searchedUser.nom,
    };
    const token = await jwt.sign(payload, process.env.SecretOrKey, {
      expiresIn: 1000 * 3600 * 24,
    });
    console.log(token);
    //send the user
    res
      .status(200)
      .send({ user: searchedUser, msg: "success", token: `Bearer ${token}` });
  } catch (error) {
    res.send({ msg: "can not get th user" });
  }
});
// ********************************** END LOGIN *****************************

//  ****************************************************************************************
// ---------------------------------- END BON AUTH ---------------------------------------------------

// ********************************************************************************************************
// --------------------------------------- WEEK AUTH -------------------------------------------------------

let users = []; // stockage temporaire

// *************** REGISTER ***************
userRouter.post("/week/register", (req, res) => {
  const { username, nom, prenom, email, password } = req.body;

  // Vérifier si email existe déjà
  const existingUser = users.find((u) => u.email === email);
  if (existingUser) {
    return res.status(400).json({ msg: "Email already exists" });
  }

  // Enregistrer directement (mot de passe en clair ❌)
  const newUser = { id: Date.now(), username, nom, prenom, email, password };
  users.push(newUser);

  res.status(201).json({ msg: "User registered", user: newUser });
});

// *************** LOGIN ***************
userRouter.post("/week/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);

  if (!user) {
    return res.status(400).json({ msg: "Bad credentials" });
  }

  res.status(200).json({ msg: "Login success", user });
});
// debug route — uniquement en dev !
userRouter.post("/debug/find", async (req, res) => {
  try {
    const found = await User.findOne(req.body);
    return res.status(200).json({ found });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ msg: "Server error" });
  }
});

// -------------------------------------------- CRUD USER ----------------------------------
//get all users
userRouter.get("/all", async (req, res) => {
  try {
    let result = await User.find();
    res.send({
      users: result,
      msg: "all users",
    });
  } catch (error) {
    console.log(error);
  }
});

// Autoriser uniquement les admins

userRouter.get("/adminrole/all", isAuth(), async (req, res) => {
  try {
    // Vérifie si l'utilisateur connecté est admin
    if (req.user.role !== "admin") {
      return res.status(403).send({ msg: "Access denied: Admin only" });
    }

    const users = await User.find().select("-password -activationToken");
    res.status(200).send({ msg: "All users", users });
  } catch (error) {
    console.error(error);
    res.status(500).send({ msg: "Server error" });
  }
});

///get  users by id
userRouter.get("/getbyid/:id", async (req, res) => {
  try {
    let result = await User.findById(req.params.id);
    res.send({
      users: result,
      msg: "this is user by id",
    });
  } catch (error) {
    console.log(error);
  }
});

//update user by id

userRouter.put("/update/:id", async (req, res) => {
  try {
    let result = await User.findByIdAndUpdate(
      { _id: req.params.id },
      { $set: { ...req.body } },
      { new: true }
    );
    res.send({ newUser: result, msg: "User updated" });
  } catch (error) {
    console.log(error);
  }
});

//delete user

userRouter.delete("/delete/:id", async (req, res) => {
  try {
    let result = await User.findByIdAndDelete(req.params.id);
    res.send({ msg: "user is delete" });
  } catch (error) {
    console.log(error);
  }
});


module.exports = userRouter;
