import "dotenv/config";
import { initFirebaseAdmin } from "../server/firebaseAdmin.js";
import {
  BUILTIN_COURSE_SEED_IDS,
  getBuiltinCourseSeedById,
  syncBuiltinCourseToFirestore,
} from "../server/services/courseSeedService.js";

async function main() {
  const force = process.argv.includes("--force");
  const requestedArg = process.argv
    .slice(2)
    .find((a) => !a.startsWith("--") && a.trim().length > 0);
  const targetIds = requestedArg
    ? [requestedArg.trim()]
    : [...BUILTIN_COURSE_SEED_IDS];

  const { isConfigured } = initFirebaseAdmin();

  for (const id of targetIds) {
    const seed = getBuiltinCourseSeedById(id);
    if (!seed) {
      console.error(`[push-builtin-courses] Unknown builtin courseId: ${id}`);
      process.exit(1);
    }
    console.log(`[push-builtin-courses] Dataset summary (${id}):`, seed.stats);
  }

  if (!isConfigured) {
    console.error(
      "[push-builtin-courses] Firebase Admin SDK credentials (FIREBASE_CLIENT_EMAIL & FIREBASE_PRIVATE_KEY) are not configured in .env."
    );
    console.error(
      "[push-builtin-courses] You can either add service-account credentials to .env and re-run this script, OR open /admin/courses (or /student/courses) in DkTEST while signed in as Admin — DkTEST will automatically push all built-in courses to Firestore."
    );
    process.exit(1);
  }

  for (const id of targetIds) {
    const res = await syncBuiltinCourseToFirestore(id, {
      force,
      actorUid: "cli_push_script",
      actorName: "CLI Push Script",
    });

    console.log(`[push-builtin-courses] Result (${id}):`, {
      courseId: res.courseId,
      synced: res.synced,
      alreadyExists: res.alreadyExists,
      skippedDeleted: res.skippedDeleted,
      mode: res.mode,
      lessonCount: res.lessonCount,
      seedVersion: res.seedVersion,
    });
  }
}

main().catch((err) => {
  console.error("[push-builtin-courses] Failed:", err);
  process.exit(1);
});
