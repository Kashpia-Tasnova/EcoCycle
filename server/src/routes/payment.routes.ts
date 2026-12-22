
import express, { Router } from "express";

import {
  createCheckoutSession,
  getMyPaymentHistory,
  handleStripeWebhook,
} from "../controllers/payment.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

// -----------------------------------------------------------------------------
// STRIPE WEBHOOK
// Must be registered before JSON body parsing.
// -----------------------------------------------------------------------------

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

// Parse JSON for authenticated payment endpoints.
router.use(express.json());

const { requireAuth, requireRole } = createAuthMiddleware();

// -----------------------------------------------------------------------------
// CUSTOMER PAYMENT ROUTES
// -----------------------------------------------------------------------------

router.post(
  "/checkout-session",
  requireAuth,
  requireRole("customer"),
  createCheckoutSession
);

router.get(
  "/history",
  requireAuth,
  requireRole("customer"),
  getMyPaymentHistory
);

export default router;
