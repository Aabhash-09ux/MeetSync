import { clerkMiddleware, requireAuth, getAuth, clerkClient } from "@clerk/express";
import { query } from "../db/pool.js";

// Attaches req.auth (Clerk) to every request. Mount globally in index.js.
export const attachClerk = clerkMiddleware();

// Blocks unauthenticated requests. Use on protected routes.
export const requireClerkAuth = requireAuth();

/** Comma-separated allowlist of emails that should have admin access, e.g. "you@example.com,teammate@example.com". */
function isAdminEmail(email) {
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes((email || "").toLowerCase());
}

/**
 * Ensures a local `users` row exists for the currently authenticated Clerk
 * user, creating it on first sight ("just-in-time" provisioning). This means
 * we don't strictly need the Clerk webhook to be configured for the app to
 * work, though the webhook (see routes/users.js) keeps plan info fresher.
 *
 * Also keeps `is_admin` in sync with ADMIN_EMAILS on every request, so
 * adding/removing an email from that env var takes effect on the user's
 * next request without needing to touch the database directly.
 */
export async function syncLocalUser(req, res, next) {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const existing = await query("SELECT * FROM users WHERE clerk_user_id = $1", [userId]);
    if (existing.rows.length > 0) {
      let user = existing.rows[0];
      const shouldBeAdmin = isAdminEmail(user.email);
      if (shouldBeAdmin !== user.is_admin) {
        const updated = await query(
          `UPDATE users SET is_admin = $1, updated_at = now() WHERE id = $2 RETURNING *`,
          [shouldBeAdmin, user.id]
        );
        user = updated.rows[0];
      }
      req.dbUser = user;
      return next();
    }

    const clerkUser = await clerkClient.users.getUser(userId);
    const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? `${userId}@unknown.local`;
    const plan = await resolvePlanForUser(userId);
    const admin = isAdminEmail(email);

    const inserted = await query(
      `INSERT INTO users (clerk_user_id, email, first_name, last_name, avatar_url, plan, is_admin)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (clerk_user_id) DO UPDATE SET email = EXCLUDED.email
       RETURNING *`,
      [userId, email, clerkUser.firstName, clerkUser.lastName, clerkUser.imageUrl, plan, admin]
    );
    req.dbUser = inserted.rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

/** Use after requireClerkAuth + syncLocalUser to restrict a route to admins only. */
export function requireAdmin(req, res, next) {
  if (!req.dbUser?.is_admin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

/**
 * Clerk Billing isn't wired up yet (see Pricing page), so there's no real
 * way for anyone to actually pay for premium right now. Rather than lock
 * people out behind a checkout flow that doesn't exist, every account gets
 * the premium plan by default. Swap the body of this back to a real
 * subscription check once Billing is configured in the Clerk dashboard.
 */
export async function resolvePlanForUser(_clerkUserId) {
  return "premium";
}
