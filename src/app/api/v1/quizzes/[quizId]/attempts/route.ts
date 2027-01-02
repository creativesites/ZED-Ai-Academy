import { endpoint } from "@/server/endpoint";
import { answerQuiz } from "@/server/learning/progress";

export const POST = endpoint("answerQuiz", ({ db, userId, params, body }) => answerQuiz(db, userId, params.quizId, body.answers));
