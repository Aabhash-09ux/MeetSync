import { io } from "socket.io-client";

let socket = null;

// Creates (or reuses) a single Socket.IO connection authenticated with the
// current Clerk session token. Call disconnectSocket() when leaving a
// meeting room to free the connection.
export function getSocket(token) {
  if (socket && socket.connected) return socket;
  socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
    auth: { token },
    autoConnect: true,
    transports: ["websocket"],
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
