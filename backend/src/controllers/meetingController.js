import { customAlphabet } from "nanoid";
import { query } from "../db/pool.js";
import { limitsFor } from "../utils/subscriptionLimits.js";

// Human-friendly meeting codes like "abc-defg-hij" (Meet-style).
const alphabet = "abcdefghijkmnpqrstuvwxyz23456789"; // no confusing chars
const nanoid = customAlphabet(alphabet, 4);
function generateMeetingCode() {
  return `${nanoid()}-${nanoid()}${nanoid().slice(0, 3)}-${nanoid()}`;
}

export async function createMeeting(req, res, next) {
  try {
    const user = req.dbUser;
    const { title } = req.body;
    const limits = limitsFor(user.plan);

    if (limits.maxActiveMeetingsPerDay) {
      const { rows } = await query(
        `SELECT COUNT(*)::int AS count FROM meetings
         WHERE host_id = $1 AND created_at > now() - interval '1 day'`,
        [user.id]
      );
      if (rows[0].count >= limits.maxActiveMeetingsPerDay) {
        return res.status(403).json({
          error: `Free plan allows ${limits.maxActiveMeetingsPerDay} meetings per day. Upgrade to premium for unlimited meetings.`,
          code: "MEETING_LIMIT_REACHED",
        });
      }
    }

    let meetingCode = generateMeetingCode();
    // Extremely unlikely collision, but guard anyway.
    for (let i = 0; i < 5; i++) {
      const { rows } = await query("SELECT 1 FROM meetings WHERE meeting_code = $1", [meetingCode]);
      if (rows.length === 0) break;
      meetingCode = generateMeetingCode();
    }

    const { rows } = await query(
      `INSERT INTO meetings (meeting_code, host_id, title, max_participants, status)
       VALUES ($1, $2, $3, $4, 'scheduled')
       RETURNING *`,
      [meetingCode, user.id, title || "Untitled meeting", limits.maxParticipants]
    );

    res.status(201).json({ meeting: rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function getMeetingByCode(req, res, next) {
  try {
    const { code } = req.params;
    const { rows } = await query(
      `SELECT m.*, u.first_name AS host_first_name, u.last_name AS host_last_name
       FROM meetings m JOIN users u ON u.id = m.host_id
       WHERE m.meeting_code = $1`,
      [code]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Meeting not found" });

    const meeting = rows[0];
    if (meeting.status === "ended") {
      return res.status(410).json({ error: "This meeting has ended" });
    }

    const countRes = await query(
      `SELECT COUNT(*)::int AS count FROM meeting_participants
       WHERE meeting_id = $1 AND left_at IS NULL`,
      [meeting.id]
    );
    if (countRes.rows[0].count >= meeting.max_participants) {
      return res.status(403).json({ error: "Meeting is full", code: "MEETING_FULL" });
    }

    res.json({ meeting });
  } catch (err) {
    next(err);
  }
}

export async function endMeeting(req, res, next) {
  try {
    const { code } = req.params;
    const user = req.dbUser;
    const { rows } = await query("SELECT * FROM meetings WHERE meeting_code = $1", [code]);
    if (rows.length === 0) return res.status(404).json({ error: "Meeting not found" });
    if (rows[0].host_id !== user.id) return res.status(403).json({ error: "Only the host can end this meeting" });

    await query(
      `UPDATE meetings SET status = 'ended', ended_at = now() WHERE meeting_code = $1`,
      [code]
    );
    await query(
      `UPDATE meeting_participants SET left_at = now()
       WHERE meeting_id = $1 AND left_at IS NULL`,
      [rows[0].id]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listMyMeetingHistory(req, res, next) {
  try {
    const user = req.dbUser;
    const { rows } = await query(
      `SELECT DISTINCT m.*,
              (m.host_id = $1) AS was_host,
              (SELECT COUNT(*)::int FROM meeting_participants mp2 WHERE mp2.meeting_id = m.id) AS participant_count,
              (SELECT COUNT(*)::int FROM chat_messages cm WHERE cm.meeting_id = m.id) AS chat_count
       FROM meetings m
       LEFT JOIN meeting_participants mp ON mp.meeting_id = m.id
       WHERE m.host_id = $1 OR mp.user_id = $1
       ORDER BY m.created_at DESC
       LIMIT 50`,
      [user.id]
    );
    res.json({ meetings: rows });
  } catch (err) {
    next(err);
  }
}

export async function getMeetingDetail(req, res, next) {
  try {
    const { code } = req.params;
    const user = req.dbUser;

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

    const isParticipant =
      meeting.host_id === user.id ||
      participantsRes.rows.some((p) => p.display_name === user.email);
    if (!isParticipant) return res.status(403).json({ error: "Not authorized to view this meeting" });

    res.json({ meeting, participants: participantsRes.rows, chat: chatRes.rows });
  } catch (err) {
    next(err);
  }
}
