import { Router } from "express";
import { signup, login, googleAuth, me } from "../controllers/authController.js";
import { authRequired } from "../middlewares/authRequired.js";

const r = Router();

r.post("/signup", signup);
r.post("/login", login);
r.post("/google", googleAuth);
r.get("/me", authRequired, me);

export const authRoutes = r;
