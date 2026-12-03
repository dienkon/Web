import "dotenv/config";
import { initFirebaseAdmin } from "../server/firebaseAdmin.js";
import { syncBuiltinCourseToFirestore } from "../server/services/courseSeedService.js";
import {
  getLichSuHuongSenCourseSeed,
  LICH_SU_HUONG_SEN_COURSE_ID,
} from "../server/data/lichSuHuongSenCourseSeed.js";

async function main() {
  const force = process.argv.includes("--force");
  const { isConfigured } = initFirebaseAdmin();
  const seed = getLichSuHuongSenCourseSeed();

  console.log("[push-lich-su-course] Dataset summary:", seed.stats);

  if (!isConfigured) {
    console.error(
      "[push-lich-su-course] Firebase Admin SDK credentials (FIREBASE_CLIENT_EMAIL & FIREBASE_PRIVATE_KEY) are not configured in .env."
    );
    console.error(
      "[push-lich-su-course] You can either add service-account credentials to .env and re-run this script, OR open /admin/courses (or /student/courses) in DkTEST while signed in as Admin — DkTEST will automatically push the full course to Firestore."
    );
    process.exit(1);
  }

  const res = await syncBuiltinCourseToFirestore(LICH_SU_HUONG_SEN_COURSE_ID, {
    force,
    actorUid: "cli_push_script",
    actorName: "CLI Push Script",
  });

  console.log("[push-lich-su-course] Result:", {
    courseId: res.courseId,
    synced: res.synced,
    alreadyExists: res.alreadyExists,
    skippedDeleted: res.skippedDeleted,
    mode: res.mode,
    lessonCount: res.lessonCount,
    seedVersion: res.seedVersion,
  });
}

main().catch((err) => {
  console.error("[push-lich-su-course] Failed:", err);
  process.exit(1);
});
