import { connectDatabase, disconnectDatabase } from "../config/database";
import { env } from "../config/env";
import { DiplomaModel } from "../modules/diploma/diploma.model";
import { QuizModel } from "../modules/quiz/quiz.model";

async function seedQuiz(): Promise<void> {
  await connectDatabase(env.MONGO_URI);

  let diploma = await DiplomaModel.findOne({ deletedAt: null });

  if (!diploma) {
    diploma = await DiplomaModel.create({
      title: "Full-Stack Web Development Diploma",
      description:
        "A comprehensive diploma covering frontend and backend web development fundamentals.",
      imageUrl: "https://placehold.co/600x400?text=Web+Dev+Diploma",
      isActive: true,
      quizzesCount: 0,
    });
    console.info(
      `[Seed] No diploma found. Created dummy diploma: "${diploma.title}" (${diploma._id.toString()})`,
    );
  }

  const dummyQuiz = {
    diplomaId: diploma._id,
    title: "JavaScript Fundamentals Quiz",
    description:
      "Test your understanding of core JavaScript concepts including variables, closures, promises, and ES6+ features.",
    category: "Frontend",
    imageUrl: "https://placehold.co/600x400?text=JS+Quiz",
    durationMinutes: 30,
    passingScorePercentage: 60,
    instructions: [
      "Read each question carefully before selecting an answer.",
      "You have 30 minutes to complete this quiz.",
      "You need at least 60% to pass.",
    ],
    isPublished: true,
    questionsCount: 0,
    totalPoints: 0,
    isArchived: false,
  };

  const existing = await QuizModel.findOne({
    diplomaId: dummyQuiz.diplomaId,
    title: dummyQuiz.title,
    isArchived: false,
  });

  if (existing) {
    console.info(
      `[Seed] Dummy quiz already exists: "${existing.title}" (${existing._id.toString()})`,
    );
    return;
  }

  const created = await QuizModel.create(dummyQuiz);
  await DiplomaModel.updateOne(
    { _id: diploma._id },
    { $inc: { quizzesCount: 1 } },
  );

  console.info(
    `[Seed] Dummy quiz created: "${created.title}" (${created._id.toString()}) under diploma "${diploma.title}" (${diploma._id.toString()})`,
  );
}

seedQuiz()
  .catch((err: unknown) => {
    console.error("[Seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    void disconnectDatabase();
  });
