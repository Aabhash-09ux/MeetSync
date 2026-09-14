import { Router } from "express";
import { requireClerkAuth, syncLocalUser } from "../middleware/auth.js";
import {
  createMeeting,
  getMeetingByCode,
  endMeeting,
  listMyMeetingHistory,
  getMeetingDetail,
} from "../controllers/meetingController.js";

const router = Router();

router.use(requireClerkAuth, syncLocalUser);

router.post("/", createMeeting);
router.get("/history", listMyMeetingHistory);
router.get("/:code", getMeetingByCode);
router.get("/:code/detail", getMeetingDetail);
router.post("/:code/end", endMeeting);

export default router;
