import { Router } from "express";
import { changeImpactController } from "../controller/changeImpact.controller.js";
const router = Router();

router.post("/", changeImpactController);

export default router;