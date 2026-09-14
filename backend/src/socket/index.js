import { clerkClient, verifyToken } from "@clerk/express";
import { query } from "../db/pool.js";
import { limitsFor } from "../utils/subscriptionLimits.js";

// meetingCode -> Map<socketId, { userId, displayName, dbUserId }>
const rooms = new Map();

// meetingCode -> array of stroke objects, so someone who joins mid-meeting
// sees what's already been drawn. Lives in memory only — the board resets
// once everyone leaves, same as the call itself.
const whiteboards = new Map();

function getRoom(code) {
  if (!rooms.has(code)) rooms.set(code, new Map());
  return rooms.get(code);
}

async function authenticateSocket(socket) {
  const token = socket.handshake.auth?.token;
  if (!token) throw new Error("Missing auth token");
  const payload = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
  const clerkUser = await clerkClient.users.getUser(payload.sub);
  const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? `${payload.sub}@unknown.local`;

  const { rows } = await query(
    `INSERT INTO users (clerk_user_id, email, first_name, last_name, avatar_url)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (clerk_user_id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [payload.sub, email, clerkUser.firstName, clerkUser.lastName, clerkUser.imageUrl]
  );
  return rows[0];
}

export function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    let currentMeetingCode = null;
    let dbUser = null;

    // --- Join a meeting room --------------------------------------------
    socket.on("join-meeting", async ({ meetingCode, displayName }, ack) => {
      try {
        dbUser = await authenticateSocket(socket);

        const meetingRes = await query("SELECT * FROM meetings WHERE meeting_code = $1", [meetingCode]);
        if (meetingRes.rows.length === 0) return ack?.({ error: "Meeting not found" });
        const meeting = meetingRes.rows[0];
        if (meeting.status === "ended") return ack?.({ error: "Meeting has ended" });

        const room = getRoom(meetingCode);
        if (room.size >= meeting.max_participants) {
          return ack?.({ error: "Meeting is full" });
        }

        currentMeetingCode = meetingCode;
        socket.join(meetingCode);

        const isHost = meeting.host_id === dbUser.id;
        const name = displayName || dbUser.email;

        const participantRes = await query(
          `INSERT INTO meeting_participants (meeting_id, user_id, display_name, role)
           VALUES ($1, $2, $3, $4) RETURNING id`,
          [meeting.id, dbUser.id, name, isHost ? "host" : "participant"]
        );

        if (meeting.status === "scheduled") {
          await query(`UPDATE meetings SET status = 'live', started_at = now() WHERE id = $1`, [meeting.id]);
        }

        const existingPeers = Array.from(room.entries()).map(([socketId, p]) => ({
          socketId,
          displayName: p.displayName,
        }));

        room.set(socket.id, {
          userId: dbUser.id,
          displayName: name,
          participantRowId: participantRes.rows[0].id,
          isHost,
        });

        // Tell the newcomer who is already in the room so they can initiate
        // WebRTC offers to each existing peer (mesh topology). Also hand
        // them whatever's already on the whiteboard so they're caught up.
        ack?.({ ok: true, peers: existingPeers, isHost, whiteboard: whiteboards.get(meetingCode) || [] });

        // Tell everyone else a new peer joined.
        socket.to(meetingCode).emit("peer-joined", { socketId: socket.id, displayName: name });
      } catch (err) {
        console.error("join-meeting error", err);
        ack?.({ error: "Failed to join meeting" });
      }
    });

    // --- WebRTC signaling relay ------------------------------------------
    // Peer-to-peer mesh: clients exchange SDP offers/answers and ICE
    // candidates through the server, but media never touches the server.
    socket.on("webrtc-offer", ({ to, offer }) => {
      io.to(to).emit("webrtc-offer", { from: socket.id, offer });
    });
    socket.on("webrtc-answer", ({ to, answer }) => {
      io.to(to).emit("webrtc-answer", { from: socket.id, answer });
    });
    socket.on("webrtc-ice-candidate", ({ to, candidate }) => {
      io.to(to).emit("webrtc-ice-candidate", { from: socket.id, candidate });
    });

    // --- Media state (mute/camera) ---------------------------------------
    socket.on("media-state", ({ audio, video }) => {
      if (!currentMeetingCode) return;
      socket.to(currentMeetingCode).emit("peer-media-state", { socketId: socket.id, audio, video });
    });

    // --- Screen share ------------------------------------------------------
    // Just a state flag for the "Presenting" badge — the actual screen
    // pixels travel over the existing WebRTC video track (see useWebRTC's
    // replaceTrack), never through the server.
    socket.on("screen-share-state", ({ sharing }) => {
      if (!currentMeetingCode) return;
      socket.to(currentMeetingCode).emit("peer-screen-share-state", { socketId: socket.id, sharing });
    });

    // --- Whiteboard ----------------------------------------------------------
    socket.on("whiteboard-stroke", (stroke) => {
      if (!currentMeetingCode) return;
      const strokes = whiteboards.get(currentMeetingCode) || [];
      strokes.push(stroke);
      whiteboards.set(currentMeetingCode, strokes);
      socket.to(currentMeetingCode).emit("whiteboard-stroke", stroke);
    });

    socket.on("whiteboard-clear", () => {
      if (!currentMeetingCode) return;
      whiteboards.set(currentMeetingCode, []);
      io.to(currentMeetingCode).emit("whiteboard-clear");
    });

    // --- Chat --------------------------------------------------------------
    socket.on("chat-message", async ({ body }, ack) => {
      try {
        if (!currentMeetingCode || !dbUser) return ack?.({ error: "Not in a meeting" });
        const room = getRoom(currentMeetingCode);
        const me = room.get(socket.id);
        const meetingRes = await query("SELECT id FROM meetings WHERE meeting_code = $1", [currentMeetingCode]);
        const meetingId = meetingRes.rows[0].id;

        const inserted = await query(
          `INSERT INTO chat_messages (meeting_id, user_id, display_name, body)
           VALUES ($1, $2, $3, $4) RETURNING id, display_name, body, created_at`,
          [meetingId, dbUser.id, me?.displayName ?? dbUser.email, body]
        );

        const message = inserted.rows[0];
        io.to(currentMeetingCode).emit("chat-message", message);
        ack?.({ ok: true });
      } catch (err) {
        console.error("chat-message error", err);
        ack?.({ error: "Failed to send message" });
      }
    });

    // --- Leave / disconnect -------------------------------------------------
    async function handleLeave() {
      if (!currentMeetingCode) return;
      const room = getRoom(currentMeetingCode);
      const me = room.get(socket.id);
      room.delete(socket.id);
      socket.to(currentMeetingCode).emit("peer-left", { socketId: socket.id });

      if (me) {
        await query(`UPDATE meeting_participants SET left_at = now() WHERE id = $1`, [me.participantRowId]).catch(() => {});
      }

      if (room.size === 0) {
        rooms.delete(currentMeetingCode);
        whiteboards.delete(currentMeetingCode);
        await query(
          `UPDATE meetings SET status = 'ended', ended_at = now()
           WHERE meeting_code = $1 AND status = 'live'`,
          [currentMeetingCode]
        ).catch(() => {});
      }
      currentMeetingCode = null;
    }

    socket.on("leave-meeting", handleLeave);
    socket.on("disconnect", handleLeave);
  });
}
