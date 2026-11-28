import { Router, type IRouter } from "express";
import { checkAdminPassword, isAdminRequired } from "../middlewares/admin";

const router: IRouter = Router();

router.get("/admin/status", (_req, res) => {
  res.json({ required: isAdminRequired() });
});

router.post("/admin/login", (req, res) => {
  if (checkAdminPassword(req.body?.password)) {
    res.json({ ok: true });
    return;
  }
  res.status(401).json({ error: "Пароль дұрыс емес" });
});

export default router;
