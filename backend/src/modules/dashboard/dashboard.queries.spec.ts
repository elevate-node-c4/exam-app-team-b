import { Types } from "mongoose";
import { buildHistoryFilter, buildStudentKpisPipeline, HISTORY_SORT } from "./dashboard.queries";

const studentId = new Types.ObjectId().toString();

describe("buildStudentKpisPipeline (BR-16 / BR-17)", () => {
  const pipeline = buildStudentKpisPipeline(studentId);

  it("starts with a $match scoped to the student and SUBMITTED attempts only", () => {
    const first = pipeline[0] as { $match: { studentId: Types.ObjectId; status: string } };

    expect(first.$match.status).toBe("SUBMITTED");
    expect(first.$match.studentId).toBeInstanceOf(Types.ObjectId);
    expect(first.$match.studentId.toString()).toBe(studentId);
  });

  it("computes the KPIs inside MongoDB with a single $group", () => {
    const group = (pipeline[1] as { $group: Record<string, unknown> }).$group;

    expect(group._id).toBeNull();
    expect(group.quizzesPassed).toEqual({ $sum: { $cond: ["$passed", 1, 0] } });
    expect(group.totalCorrectAnswers).toEqual({ $sum: "$correctCount" });
  });

  it("takes the MIN time only over passed attempts (failed ones become null)", () => {
    const group = (pipeline[1] as { $group: { fastestTimeSeconds: unknown } }).$group;

    expect(group.fastestTimeSeconds).toEqual({
      $min: { $cond: ["$passed", "$timeSpentSeconds", null] },
    });
  });
});

describe("history query", () => {
  it("filters SUBMITTED and EXPIRED attempts of the student", () => {
    const filter = buildHistoryFilter(studentId);

    expect(filter.status).toEqual({ $in: ["SUBMITTED", "EXPIRED"] });
    expect(filter.studentId.toString()).toBe(studentId);
  });

  it("sorts newest first (submittedAt desc, _id desc as tie-breaker)", () => {
    expect(HISTORY_SORT).toEqual({ submittedAt: -1, _id: -1 });
  });
});