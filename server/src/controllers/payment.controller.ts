import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import Stripe from "stripe";

import stripe from "../config/stripe.js";
import { getPaymentCollection } from "../repositories/payment.repository.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";
import type { PaymentRecord } from "../types/payment.types.js";
import {
  createNotification,
  notifyAdmins,
} from "../services/notification.service.js";

// -----------------------------------------------------------------------------
// CREATE STRIPE CHECKOUT SESSION
// -----------------------------------------------------------------------------

export const createCheckoutSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  let claimedRequestId: ObjectId | null = null;
  let customerIdForCleanup: string | null = null;
  let insertedPaymentId: ObjectId | null = null;

  try {
    const customerId = req.user?.id;

    const { requestId } = req.body as {
      requestId?: string;
    };

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!requestId || !ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "A valid waste request ID is required.",
      });
      return;
    }

    const requestObjectId = new ObjectId(requestId);

    const wasteRequestCollection = getWasteRequestCollection();
    const paymentCollection = getPaymentCollection();

    const wasteRequest = await wasteRequestCollection.findOne({
      _id: requestObjectId,
      customerId,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Waste request not found.",
      });
      return;
    }

    if (
      wasteRequest.status !== "AWAITING_PAYMENT" ||
      wasteRequest.paymentStatus === "PAID"
    ) {
      res.status(400).json({
        success: false,
        message: "This waste request is not available for payment.",
      });
      return;
    }

    const amount = Number(wasteRequest.finalFee);

    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({
        success: false,
        message: "The final payment amount is invalid.",
      });
      return;
    }

    const amountInCents = Math.round(amount * 100);

    // -------------------------------------------------------------------------
    // CHECK FOR AN EXISTING PENDING PAYMENT
    // -------------------------------------------------------------------------

    const existingPayment = await paymentCollection.findOne({
      requestId: requestObjectId,
      customerId,
      status: "PENDING",
    });

    if (existingPayment) {
      if (!existingPayment.stripeCheckoutSessionId) {
        res.status(409).json({
          success: false,
          message:
            "Your payment session is being prepared. Please try again shortly.",
        });
        return;
      }

      let existingSession: Stripe.Checkout.Session;

      try {
        existingSession =
          await stripe.checkout.sessions.retrieve(
            existingPayment.stripeCheckoutSessionId
          );
      } catch (error) {
        console.error(
          "Unable to retrieve existing Stripe session:",
          error
        );

        res.status(500).json({
          success: false,
          message:
            "Unable to verify your existing payment session. Please try again.",
        });
        return;
      }

      if (
        existingSession.status === "open" &&
        existingSession.url
      ) {
        // Never reuse a session with a different payment amount.
        if (
          existingPayment.amount !== amount ||
          existingSession.amount_total !== amountInCents
        ) {
          res.status(409).json({
            success: false,
            message:
              "The payment amount has changed. Please contact support before retrying.",
          });
          return;
        }

        res.status(200).json({
          success: true,
          message: "Your existing payment session is ready.",
          checkoutUrl: existingSession.url,
          paymentId: existingPayment._id?.toString(),
        });
        return;
      }

      if (existingSession.status === "complete") {
        res.status(409).json({
          success: false,
          message:
            "This payment session has already been completed. Please refresh your payment history.",
        });
        return;
      }

      // The old session is expired. Release its payment record.
      const expiredPaymentUpdate = await paymentCollection.updateOne(
        {
          _id: existingPayment._id,
          status: "PENDING",
        },
        {
          $set: {
            status: "CANCELLED",
            failureReason: "Stripe Checkout Session expired.",
            updatedAt: new Date(),
          },
        }
      );

      await wasteRequestCollection.updateOne(
        {
          _id: requestObjectId,
          customerId,
          status: "AWAITING_PAYMENT",
          paymentStatus: "PENDING",
        },
        {
          $set: {
            paymentStatus: "FAILED",
            updatedAt: new Date(),
          },
        }
      );

      // Stripe confirmed that the previous Checkout Session expired.
      if (expiredPaymentUpdate.modifiedCount === 1) {
        await createNotification({
          recipientId: customerId,
          recipientRole: "customer",
          type: "PAYMENT_EXPIRED",
          title: "Payment session expired",
          message: `Your payment session for request ${existingPayment.requestNumber} has expired. You can start a new payment from your payment history.`,
          link: "/customer/dashboard/payments",
          eventKey: `payment-expired:${existingPayment._id?.toString()}`,
          metadata: {
            paymentId: existingPayment._id?.toString(),
            requestId: requestObjectId.toString(),
            requestNumber: existingPayment.requestNumber,
            amount: existingPayment.amount,
          },
        });
      }
    }

    // -------------------------------------------------------------------------
    // ATOMICALLY CLAIM THE REQUEST FOR PAYMENT
    // -------------------------------------------------------------------------

    const claimResult = await wasteRequestCollection.updateOne(
      {
        _id: requestObjectId,
        customerId,
        status: "AWAITING_PAYMENT",
        paymentStatus: {
          $in: ["UNPAID", "FAILED"],
        },
      },
      {
        $set: {
          paymentStatus: "PENDING",
          updatedAt: new Date(),
        },
      }
    );

    if (claimResult.modifiedCount !== 1) {
      res.status(409).json({
        success: false,
        message:
          "A payment is already being processed for this request. Please wait and refresh your payment history.",
      });
      return;
    }

    claimedRequestId = requestObjectId;
    customerIdForCleanup = customerId;

    // -------------------------------------------------------------------------
    // CREATE A PAYMENT RECORD
    // -------------------------------------------------------------------------

    const now = new Date();

    const paymentRecord: PaymentRecord = {
      requestId: requestObjectId,
      requestNumber:
        wasteRequest.requestNumber || requestObjectId.toString(),
      customerId,
      amount,
      currency: "usd",
      status: "PENDING",
      stripeCheckoutSessionId: "",
      createdAt: now,
      updatedAt: now,
    };

    const insertResult =
      await paymentCollection.insertOne(paymentRecord);

    insertedPaymentId = insertResult.insertedId;

    // -------------------------------------------------------------------------
    // CREATE STRIPE CHECKOUT SESSION
    // -------------------------------------------------------------------------

    const clientURL = (
      process.env.CLIENT_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",

        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amountInCents,
              product_data: {
                name: `EcoCycle Waste Collection - ${
                  wasteRequest.requestNumber || requestId
                }`,
                description: "Waste collection service payment",
              },
            },
          },
        ],

        metadata: {
          paymentRecordId: insertedPaymentId.toString(),
          requestId,
          customerId,
          requestNumber:
            wasteRequest.requestNumber || requestId,
        },

        success_url:
          `${clientURL}/customer/dashboard/payments/success` +
          "?session_id={CHECKOUT_SESSION_ID}",

        cancel_url:
          `${clientURL}/customer/dashboard/payments?cancelled=1`,
      },
      {
        idempotencyKey:
          `ecocycle-checkout-${insertedPaymentId.toString()}`,
      }
    );

    if (!session.url) {
      throw new Error(
        "Stripe did not return a Checkout URL."
      );
    }

    const sessionUpdate = await paymentCollection.updateOne(
      {
        _id: insertedPaymentId,
        status: "PENDING",
      },
      {
        $set: {
          stripeCheckoutSessionId: session.id,
          updatedAt: new Date(),
        },
      }
    );

    if (sessionUpdate.modifiedCount !== 1) {
      try {
        await stripe.checkout.sessions.expire(session.id);
      } catch (expireError) {
        console.error(
          "Unable to expire unlinked Checkout Session:",
          expireError
        );
      }

      throw new Error(
        "Unable to save the Stripe Checkout Session."
      );
    }

    res.status(201).json({
      success: true,
      message: "Stripe checkout session created successfully.",
      checkoutUrl: session.url,
      paymentId: insertedPaymentId.toString(),
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    // Release the request lock if checkout creation failed.
    if (claimedRequestId && customerIdForCleanup) {
      try {
        await getWasteRequestCollection().updateOne(
          {
            _id: claimedRequestId,
            customerId: customerIdForCleanup,
            status: "AWAITING_PAYMENT",
            paymentStatus: "PENDING",
          },
          {
            $set: {
              paymentStatus: "FAILED",
              updatedAt: new Date(),
            },
          }
        );
      } catch (cleanupError) {
        console.error(
          "Unable to release payment lock:",
          cleanupError
        );
      }
    }

    if (insertedPaymentId) {
      try {
        await getPaymentCollection().updateOne(
          {
            _id: insertedPaymentId,
            status: "PENDING",
          },
          {
            $set: {
              status: "FAILED",
              failureReason:
                "Unable to create Stripe checkout session.",
              updatedAt: new Date(),
            },
          }
        );
      } catch (cleanupError) {
        console.error(
          "Unable to update failed payment record:",
          cleanupError
        );
      }
    }

    res.status(500).json({
      success: false,
      message: "Unable to start the payment process.",
    });
  }
};

// -----------------------------------------------------------------------------
// GET CUSTOMER PAYMENT HISTORY
// -----------------------------------------------------------------------------

export const getMyPaymentHistory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const payments = await getPaymentCollection()
      .find({ customerId })
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Payment history retrieved successfully.",
      payments,
    });
  } catch (error) {
    console.error("Get payment history error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve payment history.",
    });
  }
};

// -----------------------------------------------------------------------------
// STRIPE WEBHOOK
// -----------------------------------------------------------------------------

export const handleStripeWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    res.status(400).json({
      success: false,
      message:
        "Stripe webhook signature configuration is missing.",
    });
    return;
  }

  let event: Stripe.Event;

  // Verify Stripe's signature against the original raw request body.
  try {
    if (!Buffer.isBuffer(req.body)) {
      res.status(400).json({
        success: false,
        message: "Invalid webhook request body.",
      });
      return;
    }

    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error(
      "Stripe webhook signature verification failed:",
      error
    );

    res.status(400).json({
      success: false,
      message: "Invalid Stripe webhook signature.",
    });
    return;
  }

  try {
    const supportedEvents = [
      "checkout.session.completed",
      "checkout.session.async_payment_failed",
      "checkout.session.expired",
    ];

    if (!supportedEvents.includes(event.type)) {
      res.status(200).json({
        received: true,
      });
      return;
    }

    const session = event.data.object as Stripe.Checkout.Session;

    const paymentRecordId = session.metadata?.paymentRecordId;

    if (
      !paymentRecordId ||
      !ObjectId.isValid(paymentRecordId)
    ) {
      res.status(400).json({
        received: false,
        message: "Invalid payment record metadata.",
      });
      return;
    }

    const paymentCollection = getPaymentCollection();
    const wasteRequestCollection = getWasteRequestCollection();

    const paymentObjectId = new ObjectId(paymentRecordId);

    const paymentRecord = await paymentCollection.findOne({
      _id: paymentObjectId,
      stripeCheckoutSessionId: session.id,
    });

    if (!paymentRecord) {
      // Return an error so Stripe can retry if the record is not
      // yet visible because checkout creation is still completing.
      res.status(500).json({
        received: false,
        message: "Associated payment record was not found.",
      });
      return;
    }

    const metadataMatches =
      session.metadata?.requestId ===
        paymentRecord.requestId.toString() &&
      session.metadata?.customerId ===
        paymentRecord.customerId &&
      session.metadata?.paymentRecordId ===
        paymentObjectId.toString();

    if (!metadataMatches) {
      res.status(400).json({
        received: false,
        message: "Stripe payment metadata does not match.",
      });
      return;
    }

    const request = await wasteRequestCollection.findOne({
      _id: paymentRecord.requestId,
      customerId: paymentRecord.customerId,
    });

    if (!request) {
      res.status(500).json({
        received: false,
        message: "Associated waste request was not found.",
      });
      return;
    }

    // -------------------------------------------------------------------------
    // SUCCESSFUL PAYMENT
    // -------------------------------------------------------------------------

    if (event.type === "checkout.session.completed") {
      const expectedAmount = Math.round(
        paymentRecord.amount * 100
      );

      const paymentIsValid =
        session.mode === "payment" &&
        session.payment_status === "paid" &&
        session.amount_total === expectedAmount &&
        session.currency === paymentRecord.currency;

      if (!paymentIsValid) {
        console.error(
          "Stripe payment verification failed.",
          {
            eventId: event.id,
            sessionId: session.id,
            expectedAmount,
            receivedAmount: session.amount_total,
            expectedCurrency: paymentRecord.currency,
            receivedCurrency: session.currency,
            paymentStatus: session.payment_status,
          }
        );

        res.status(400).json({
          received: false,
          message:
            "Stripe payment verification failed.",
        });
        return;
      }

      // A previously successful webhook is safe to acknowledge.
      // Notifications are also attempted here so a webhook retry can
      // recover if notification creation previously failed.
      if (paymentRecord.status === "PAID") {
        await Promise.all([
          createNotification({
            recipientId: paymentRecord.customerId,
            recipientRole: "customer",
            type: "PAYMENT_SUCCESS",
            title: "Payment successful",
            message: `Your payment of $${paymentRecord.amount.toFixed(2)} for request ${paymentRecord.requestNumber} was successful.`,
            link: "/customer/dashboard/payments",
            eventKey: `payment-success:${paymentObjectId.toString()}`,
            metadata: {
              paymentId: paymentObjectId.toString(),
              requestId: paymentRecord.requestId.toString(),
              requestNumber: paymentRecord.requestNumber,
              amount: paymentRecord.amount,
              currency: paymentRecord.currency,
            },
          }),
          notifyAdmins({
            type: "PAYMENT_SUCCESS",
            title: "Payment received",
            message: `Payment of $${paymentRecord.amount.toFixed(2)} received for request ${paymentRecord.requestNumber}.`,
            link: "/admin/requests",
            eventKey: `payment-success:${paymentObjectId.toString()}`,
            metadata: {
              paymentId: paymentObjectId.toString(),
              requestId: paymentRecord.requestId.toString(),
              requestNumber: paymentRecord.requestNumber,
              customerId: paymentRecord.customerId,
              amount: paymentRecord.amount,
              currency: paymentRecord.currency,
            },
          }),
        ]);

        res.status(200).json({
          received: true,
          message: "Payment was already processed.",
        });
        return;
      }

      if (paymentRecord.status !== "PENDING") {
        res.status(409).json({
          received: false,
          message:
            "Payment is not in a valid state for successful completion.",
        });
        return;
      }

      // Update the waste request first. If the payment record update
      // subsequently fails, Stripe's retry can finish that update.
      if (
        request.status === "AWAITING_PAYMENT" &&
        request.paymentStatus === "PENDING"
      ) {
        const requestUpdate =
          await wasteRequestCollection.updateOne(
            {
              _id: paymentRecord.requestId,
              customerId: paymentRecord.customerId,
              status: "AWAITING_PAYMENT",
              paymentStatus: "PENDING",
            },
            {
              $set: {
                status: "PAID",
                paymentStatus: "PAID",
                updatedAt: new Date(),
              },
            }
          );

        if (requestUpdate.modifiedCount !== 1) {
          res.status(409).json({
            received: false,
            message:
              "Waste request payment state changed. Stripe will retry verification.",
          });
          return;
        }
      } else if (
        request.status !== "PAID" ||
        request.paymentStatus !== "PAID"
      ) {
        res.status(409).json({
          received: false,
          message:
            "Waste request is not ready to accept this payment.",
        });
        return;
      }

      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      // Finish the payment record update.
      const paymentUpdate = await paymentCollection.updateOne(
        {
          _id: paymentObjectId,
          stripeCheckoutSessionId: session.id,
          status: "PENDING",
        },
        {
          $set: {
            status: "PAID",
            stripePaymentIntentId: paymentIntentId,
            stripeCustomerId:
              typeof session.customer === "string"
                ? session.customer
                : session.customer?.id,
            paymentMethod: "card",
            transactionId: paymentIntentId,
            paidAt: new Date(),
            updatedAt: new Date(),
          },
        }
      );

      if (paymentUpdate.modifiedCount !== 1) {
        const refreshedPayment =
          await paymentCollection.findOne({
            _id: paymentObjectId,
          });

        if (refreshedPayment?.status !== "PAID") {
          throw new Error(
            "Unable to finalize the successful payment record."
          );
        }
      }

      // Notify the customer and all administrators.
      // The event key prevents duplicate notifications on Stripe retries.
      await Promise.all([
        createNotification({
          recipientId: paymentRecord.customerId,
          recipientRole: "customer",
          type: "PAYMENT_SUCCESS",
          title: "Payment successful",
          message: `Your payment of $${paymentRecord.amount.toFixed(2)} for request ${paymentRecord.requestNumber} was successful.`,
          link: "/customer/dashboard/payments",
          eventKey: `payment-success:${paymentObjectId.toString()}`,
          metadata: {
            paymentId: paymentObjectId.toString(),
            requestId: paymentRecord.requestId.toString(),
            requestNumber: paymentRecord.requestNumber,
            amount: paymentRecord.amount,
            currency: paymentRecord.currency,
          },
        }),
        notifyAdmins({
          type: "PAYMENT_SUCCESS",
          title: "Payment received",
          message: `Payment of $${paymentRecord.amount.toFixed(2)} received for request ${paymentRecord.requestNumber}.`,
          link: "/admin/requests",
          eventKey: `payment-success:${paymentObjectId.toString()}`,
          metadata: {
            paymentId: paymentObjectId.toString(),
            requestId: paymentRecord.requestId.toString(),
            requestNumber: paymentRecord.requestNumber,
            customerId: paymentRecord.customerId,
            amount: paymentRecord.amount,
            currency: paymentRecord.currency,
          },
        }),
      ]);
    }

    // -------------------------------------------------------------------------
    // FAILED ASYNCHRONOUS PAYMENT
    // -------------------------------------------------------------------------

    if (
      event.type === "checkout.session.async_payment_failed"
    ) {
      if (paymentRecord.status === "PENDING") {
        // Release the request lock first. If the payment update fails,
        // a webhook retry can safely finish it.
        await wasteRequestCollection.updateOne(
          {
            _id: paymentRecord.requestId,
            customerId: paymentRecord.customerId,
            status: "AWAITING_PAYMENT",
            paymentStatus: "PENDING",
          },
          {
            $set: {
              paymentStatus: "FAILED",
              updatedAt: new Date(),
            },
          }
        );

        await paymentCollection.updateOne(
          {
            _id: paymentObjectId,
            status: "PENDING",
          },
          {
            $set: {
              status: "FAILED",
              failureReason:
                "Stripe reported that the payment failed.",
              updatedAt: new Date(),
            },
          }
        );
      }

      // This event is sent by Stripe only after an asynchronous
      // payment attempt has been confirmed as failed.
      if (
        paymentRecord.status === "PENDING" ||
        paymentRecord.status === "FAILED"
      ) {
        await Promise.all([
          createNotification({
            recipientId: paymentRecord.customerId,
            recipientRole: "customer",
            type: "PAYMENT_FAILED",
            title: "Payment failed",
            message: `Your payment for request ${paymentRecord.requestNumber} could not be completed. You can try again from your payment history.`,
            link: "/customer/dashboard/payments",
            eventKey: `payment-failed:${paymentObjectId.toString()}`,
            metadata: {
              paymentId: paymentObjectId.toString(),
              requestId: paymentRecord.requestId.toString(),
              requestNumber: paymentRecord.requestNumber,
              amount: paymentRecord.amount,
              currency: paymentRecord.currency,
            },
          }),
          notifyAdmins({
            type: "PAYMENT_FAILED",
            title: "Payment failed",
            message: `The payment for request ${paymentRecord.requestNumber} failed.`,
            link: "/admin/requests",
            eventKey: `payment-failed:${paymentObjectId.toString()}`,
            metadata: {
              paymentId: paymentObjectId.toString(),
              requestId: paymentRecord.requestId.toString(),
              requestNumber: paymentRecord.requestNumber,
              customerId: paymentRecord.customerId,
              amount: paymentRecord.amount,
              currency: paymentRecord.currency,
            },
          }),
        ]);
      }
    }

    // -------------------------------------------------------------------------
    // EXPIRED CHECKOUT SESSION
    // -------------------------------------------------------------------------

    if (event.type === "checkout.session.expired") {
      if (paymentRecord.status === "PENDING") {
        await wasteRequestCollection.updateOne(
          {
            _id: paymentRecord.requestId,
            customerId: paymentRecord.customerId,
            status: "AWAITING_PAYMENT",
            paymentStatus: "PENDING",
          },
          {
            $set: {
              paymentStatus: "FAILED",
              updatedAt: new Date(),
            },
          }
        );

        await paymentCollection.updateOne(
          {
            _id: paymentObjectId,
            status: "PENDING",
          },
          {
            $set: {
              status: "CANCELLED",
              failureReason:
                "Stripe Checkout Session expired.",
              updatedAt: new Date(),
            },
          }
        );
      }

      // Notify the customer that the Checkout Session expired.
      if (
        paymentRecord.status === "PENDING" ||
        paymentRecord.status === "CANCELLED"
      ) {
        await createNotification({
          recipientId: paymentRecord.customerId,
          recipientRole: "customer",
          type: "PAYMENT_EXPIRED",
          title: "Payment session expired",
          message: `Your payment session for request ${paymentRecord.requestNumber} has expired. You can start a new payment from your payment history.`,
          link: "/customer/dashboard/payments",
          eventKey: `payment-expired:${paymentObjectId.toString()}`,
          metadata: {
            paymentId: paymentObjectId.toString(),
            requestId: paymentRecord.requestId.toString(),
            requestNumber: paymentRecord.requestNumber,
            amount: paymentRecord.amount,
            currency: paymentRecord.currency,
          },
        });
      }
    }

    res.status(200).json({
      received: true,
    });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);

    // A non-2xx response lets Stripe retry transient processing failures.
    res.status(500).json({
      success: false,
      message: "Unable to process Stripe webhook.",
    });
  }
};