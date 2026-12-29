import { endpoint } from "@/server/endpoint";
import { getCertificate } from "@/server/learning/certificate";

export const POST = endpoint("getCertificate", ({ db, userId, params }) => getCertificate(db, userId, params.courseId));
