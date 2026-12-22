
import { Router } from "express";

import { chatWithAI } from "../controllers/ai.controller.js";

const router = Router();

// Public AI chat endpoint.
// The API key and Gemini communication stay on the backend.
router.post("/chat", chatWithAI);

export default router;
