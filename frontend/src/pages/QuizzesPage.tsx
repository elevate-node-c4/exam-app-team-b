import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";

interface QuizItem {
  id: string;
  title: string;
  questions: number;
  minutes: number;
  category: "Front-End Quiz" | "Framework Quiz";
  badgeBg: string;
  badgeText: string;
  badgeLabel: string;
}

const QUIZZES: QuizItem[] = [
  {
    id: "html",
    title: "HTML",
    questions: 20,
    minutes: 15,
    category: "Front-End Quiz",
    badgeBg: "#E14E1D",
    badgeText: "#FFFFFF",
    badgeLabel: "5",
  },
  {
    id: "css",
    title: "CSS",
    questions: 20,
    minutes: 15,
    category: "Front-End Quiz",
    badgeBg: "#0277BD",
    badgeText: "#FFFFFF",
    badgeLabel: "3",
  },
  {
    id: "bootstrap",
    title: "Bootstrap",
    questions: 20,
    minutes: 15,
    category: "Front-End Quiz",
    badgeBg: "#7952B3",
    badgeText: "#FFFFFF",
    badgeLabel: "B",
  },
  {
    id: "javascript",
    title: "JavaScript",
    questions: 20,
    minutes: 15,
    category: "Front-End Quiz",
    badgeBg: "#F0DB4F",
    badgeText: "#101828",
    badgeLabel: "JS",
  },
  {
    id: "angular",
    title: "Angular",
    questions: 20,
    minutes: 15,
    category: "Framework Quiz",
    badgeBg: "#DD0031",
    badgeText: "#FFFFFF",
    badgeLabel: "A",
  },
  {
    id: "react",
    title: "React",
    questions: 20,
    minutes: 15,
    category: "Framework Quiz",
    badgeBg: "#20232A",
    badgeText: "#61DAFB",
    badgeLabel: "⚛",
  },
];

const CATEGORIES: Array<QuizItem["category"]> = [
  "Front-End Quiz",
  "Framework Quiz",
];

export default function QuizzesPage() {
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState<string | null>(null);

  const initials = useMemo(() => {
    if (!user) return "U";
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }, [user]);

  const filteredQuizzes = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return QUIZZES;
    return QUIZZES.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(query) ||
        quiz.category.toLowerCase().includes(query),
    );
  }, [search]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
      {/* Top Search Bar + Start Quiz + Avatar */}
      <header className="flex flex-wrap items-center gap-5">
        <div className="relative min-w-60 flex-1">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#1935CA"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Quiz"
            aria-label="Search Quiz"
            className="h-14 w-full rounded-[20px] bg-white pr-5 pl-14 text-base text-[#101828] shadow-[0_15px_40px_rgba(0,0,0,0.06)] outline-none placeholder:text-[#696F79] focus:ring-2 focus:ring-[#4461F2]/30"
          />
        </div>

        <button
          type="button"
          onClick={() => setSelectedQuiz("Front-End Quiz")}
          className="h-14 rounded-[20px] bg-[#4461F2] px-8 text-base font-semibold text-white shadow-[0_15px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3451E0]"
        >
          Start Quiz
        </button>

        <div
          title={
            user ? `${user.firstName} ${user.lastName} (${user.email})` : ""
          }
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#4461F2] text-base font-bold text-white shadow-md"
        >
          {initials}
        </div>
      </header>

      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="text-sm font-medium text-[#4461F2] hover:underline"
        >
          &larr; Back to Dashboard
        </Link>
      </div>

      {selectedQuiz ? (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-[#4461F2]/25 bg-[#4461F2]/5 px-5 py-3 text-sm text-[#101828]"
        >
          <span>
            <strong>{selectedQuiz}</strong> exam screen will connect once the
            Quiz Engine API is wired.
          </span>
          <button
            type="button"
            onClick={() => setSelectedQuiz(null)}
            className="ml-4 font-semibold text-[#4461F2] hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Quiz Sections */}
      <div className="flex flex-col gap-10">
        {CATEGORIES.map((category) => {
          const items = filteredQuizzes.filter((q) => q.category === category);
          if (items.length === 0) return null;

          return (
            <section key={category} className="flex flex-col gap-5">
              <h2 className="text-lg font-semibold text-[#0F0F0F]">
                {category}
              </h2>

              <div className="flex flex-col gap-5">
                {items.map((quiz) => (
                  <article
                    key={quiz.id}
                    className="flex items-center justify-between gap-4 rounded-[10px] bg-[#F9F9F9] px-6 py-4 shadow-[0_15px_40px_rgba(42,41,41,0.05)] transition hover:shadow-[0_15px_40px_rgba(68,97,242,0.1)]"
                  >
                    <div className="flex items-center gap-6">
                      <div
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-xl font-extrabold shadow-xs"
                        style={{
                          backgroundColor: quiz.badgeBg,
                          color: quiz.badgeText,
                        }}
                      >
                        {quiz.badgeLabel}
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-[#0F0F0F]">
                          {quiz.title}
                        </h3>
                        <p className="mt-1 text-sm text-[#535353]">
                          {quiz.questions} Question
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm text-[#0F0F0F]">
                        {quiz.minutes} Minutes
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedQuiz(quiz.title)}
                        className="rounded-[10px] bg-[#4461F2] px-6 py-1.5 text-xs font-medium text-white transition hover:bg-[#3451E0]"
                      >
                        Start
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}

        {filteredQuizzes.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#696F79]">
            No quizzes match &ldquo;{search}&rdquo;.
          </p>
        ) : null}
      </div>
    </div>
  );
}
