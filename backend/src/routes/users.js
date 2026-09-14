import { Router } from "express";
import { Webhook } from "svix";
import { requireClerkAuth, syncLocalUser } from "../middleware/auth.js";
import { query } from "../db/pool.js";
import { limitsFor } from "../utils/subscriptionLimits.js";

const router = Router();

// GET /api/users/me — current user + plan + limits
router.get("/me", requireClerkAuth, syncLocalUser, async (req, res) => {
  res.json({ user: req.dbUser, limits: limitsFor(req.dbUser.plan) });
});

// POST /api/users/webhook — Clerk webhook (user + subscription events).
// Configure this URL in the Clerk Dashboard -> Webhooks, subscribed to
// user.created, user.updated, subscription.updated, subscription.deleted.
// NOTE: this route needs the *raw* body, so it's mounted with express.raw()
// in index.js before the JSON body parser.
router.post("/webhook", async (req, res) => {
  try {
    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
    const evt = wh.verify(req.body, {
      "svix-id": req.headers["svix-id"],
      "svix-timestamp": req.headers["svix-timestamp"],
      "svix-signature": req.headers["svix-signature"],
    });

    const { type, data } = evt;

    if (type === "user.created" || type === "user.updated") {
      const email = data.email_addresses?.[0]?.email_address ?? `${data.id}@unknown.local`;
      await query(
        `INSERT INTO users (clerk_user_id, email, first_name, last_name, avatar_url)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (clerk_user_id)
         DO UPDATE SET email = EXCLUDED.email, first_name = EXCLUDED.first_name,
                        last_name = EXCLUDED.last_name, avatar_url = EXCLUDED.avatar_url,
                        updated_at = now()`,
        [data.id, email, data.first_name, data.last_name, data.image_url]
      );
    }

    // Clerk Billing subscription lifecycle events.
    if (type === "subscription.updated" || type === "subscription.created") {
      const premiumSlug = process.env.CLERK_PREMIUM_PLAN_SLUG || "premium";
      const isActivePremium = data.status === "active" && data.plan?.slug === premiumSlug;
      if (isActivePremium) {
        await query(
          `UPDATE users SET plan = 'premium', updated_at = now() WHERE clerk_user_id = $1`,
          [data.payer?.user_id]
        );
      }
    }
    if (type === "subscription.deleted") {
      await query(
        `UPDATE users SET plan = 'free', updated_at = now() WHERE clerk_user_id = $1`,
        [data.payer?.user_id]
      );
    }

    res.status(200).json({ received: true });
  } catch (err) {
    console.error("Webhook verification failed", err);
    res.status(400).json({ error: "Invalid webhook signature" });
  }
});

export default router;
