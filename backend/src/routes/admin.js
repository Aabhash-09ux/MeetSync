import { Router } from "express";
import { requireClerkAuth, syncLocalUser, requireAdmin } from "../middleware/auth.js";
import { query } from "../db/pool.js";

const router = Router();

router.use(requireClerkAuth, syncLocalUser, requireAdmin);

// GET /api/admin/users — every user on the platform, with their meeting count.
router.get("/users", async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.plan, u.is_admin, u.created_at,
              (SELECT COUNT(*)::int FROM meetings m WHERE m.host_id = u.id) AS meetings_hosted
       FROM users u
       ORDER BY u.created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/meetings — every meeting on the platform, regardless of host.
router.get("/meetings", async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT m.*, u.email AS host_email, u.first_name AS host_first_name, u.last_name AS host_last_name,
              (SELECT COUNT(*)::int FROM meeting_participants mp WHERE mp.meeting_id = m.id) AS participant_count,
              (SELECT COUNT(*)::int FROM chat_messages cm WHERE cm.meeting_id = m.id) AS chat_count
       FROM meetings m
       JOIN users u ON u.id = m.host_id
       ORDER BY m.created_at DESC
       LIMIT 200`
    );
    res.json({ meetings: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/meetings/:code/detail — participants + chat for ANY meeting (no ownership check).
router.get("/meetings/:code/detail", async (req, res, next) => {
  try {
    const { code } = req.params;
    const meetingRes = await query("SELECT * FROM meetings WHERE meeting_code = $1", [code]);
    if (meetingRes.rows.length === 0) return res.status(404).json({ error: "Meeting not found" });
    const meeting = meetingRes.rows[0];

    const participantsRes = await query(
      `SELECT id, display_name, role, joined_at, left_at
       FROM meeting_participants WHERE meeting_id = $1 ORDER BY joined_at ASC`,
      [meeting.id]
    );
    const chatRes = await query(
      `SELECT id, display_name, body, created_at
       FROM chat_messages WHERE meeting_id = $1 ORDER BY created_at ASC`,
      [meeting.id]
    );

    res.json({ meeting, participants: participantsRes.rows, chat: chatRes.rows });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/plan — set any user's plan to 'free' or 'premium'.
router.patch("/users/:id/plan", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { plan } = req.body;

    if (!["free", "premium"].includes(plan)) {
      return res.status(400).json({ error: "plan must be 'free' or 'premium'" });
    }

    const { rows } = await query(
      `UPDATE users SET plan = $1, updated_at = now() WHERE id = $2
       RETURNING id, email, first_name, last_name, plan, is_admin, created_at`,
      [plan, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "User not found" });

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
