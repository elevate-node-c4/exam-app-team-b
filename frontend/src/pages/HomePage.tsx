import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";

interface DiplomaCard {
  id: string;
  title: string;
  image_url: string;
  description: string;
  gradient: string;
  overlayBg: string;
}

const DIPLOMAS: DiplomaCard[] = [
  {
    id: "frontend",
    image_url: "/front_end_image.png",
    title: "Front-End Web Development",
    description: "HTML, CSS, JavaScript, React & modern UI foundations",
    gradient: "from-[#1E293B] via-[#334155] to-[#0F172A]",
    overlayBg: "bg-[#1935CA]/55",
  },
  {
    id: "android",
    image_url: "/android_image.png",
    title: "Android Development",
    description: "Kotlin, Jetpack Compose & mobile architecture essentials",
    gradient: "from-[#1E1B4B] via-[#312E81] to-[#1D4ED8]",
    overlayBg: "bg-[#1100FF]/45",
  },
  {
    id: "flutter",
    title: "Flutter Development",
    image_url: "/flutter_image.png",
    description: "Cross-platform mobile apps with Dart & Flutter widgets",
    gradient: "from-[#0C4A6E] via-[#0284C7] to-[#1E3A8A]",
    overlayBg: "bg-[#1935CA]/55",
  },
  {
    id: "backend",
    image_url: "/backend_image.png",
    title: "Back-End Development",
    description: "Node.js, Express, MongoDB, REST APIs & security",
    gradient: "from-[#111827] via-[#1F2937] to-[#374151]",
    overlayBg: "bg-[#1935CA]/55",
  },
  {
    id: "uiux",
    title: "AI & ML Development",
    image_url: "/ui_ux_image.png",
    description: "Voluptatem aut ut dignissimos blanditiis",
    gradient: "from-[#312E81] via-[#4F46E5] to-[#6366F1]",
    overlayBg: "bg-[#1100FF]/45",
  },
  {
    id: "AI",
    title: "UI / UX Design",
    image_url: "/ai_image.png",
    description: "Wireframing, prototyping, design systems & usability",
    gradient: "from-[#312E81] via-[#4F46E5] to-[#6366F1]",
    overlayBg: "bg-[#1100FF]/45",
  },
];

export default function HomePage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const fullName = user
    ? `${user.firstName} ${user.lastName}`
    : "Elevate Student";

  const initials = useMemo(() => {
    if (!user) return "ES";
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }, [user]);

  const filteredDiplomas = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query
      ? DIPLOMAS.filter(
          (d) =>
            d.title.toLowerCase().includes(query) ||
            d.description.toLowerCase().includes(query),
        )
      : DIPLOMAS;
    return showAll ? list : list.slice(0, 6);
  }, [search, showAll]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-9">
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
          onClick={() => navigate("/quizzes")}
          className="h-14 rounded-[20px] bg-[#4461F2] px-8 text-base font-semibold text-white shadow-[0_15px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3451E0]"
        >
          Start Quiz
        </button>

        <div
          title={user ? `${fullName} (${user.email})` : ""}
          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#4461F2] text-base font-bold text-white shadow-md ring-2 ring-white"
        >
          {avatarFailed ? (
            initials
          ) : (
            <img
              src="/user_image.png"
              alt={fullName}
              onError={() => setAvatarFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      </header>

      {/* Profile & Progress Card */}
      <section className="flex flex-col gap-6 rounded-[20px] bg-white p-6 shadow-[0_15px_40px_rgba(0,0,0,0.05)] md:flex-row md:items-center md:gap-10 md:p-8">
        {/* Profile Avatar Box */}
        <div className="flex h-44 w-44 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-[#4461F2] to-[#1935CA] text-5xl font-extrabold text-white shadow-md md:h-52 md:w-52">
          {avatarFailed ? (
            initials
          ) : (
            <img
              src="/user_image.png"
              alt={fullName}
              onError={() => setAvatarFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        {/* Name, Subtitle, Progress Bar & Stats */}
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-2xl font-bold text-[#4461F2] sm:text-3xl">
            {fullName}
          </h1>
          <p className="mt-1 truncate text-sm text-[#979CA3]">
            {user?.email ?? "Student"}
          </p>

          {/* Progress Bar */}
          <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-[#F5F5F5]">
            <div
              className="h-full w-[70%] rounded-full bg-[#4461F2] shadow-[0_4px_12px_rgba(68,97,242,0.35)]"
              role="progressbar"
              aria-valuenow={70}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Quiz progress"
            />
          </div>

          {/* 3 Stat Tiles */}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {/* Quiz Passed */}
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.06)]">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#4461F2"
                  aria-hidden="true"
                >
                  <path d="M5 3v18h2v-7h5.6l.4 2h7V6h-5.6L14 4H5z" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#696F79]">27</p>
                <p className="text-sm text-[#696F79]">Quiz Passed</p>
              </div>
            </div>

            {/* Fastest Time */}
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.06)]">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#4461F2"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm3.7 13.7L11 11.4V6h2v4.6l4.1 3.7z" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#696F79]">13 min</p>
                <p className="text-sm text-[#696F79]">Fastest Time</p>
              </div>
            </div>

            {/* Correct Answers */}
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.06)]">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#4461F2"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-1.2 14.2L6.6 12l1.4-1.4 2.8 2.8 5.6-5.6L17.8 9.2z" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#696F79]">200</p>
                <p className="text-sm text-[#696F79]">Correct Answers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quizes / Diplomas Grid Card */}
      <section className="rounded-[20px] bg-white p-6 shadow-[0_15px_40px_rgba(0,0,0,0.05)] md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[#4461F2]">Quizes</h2>
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="text-base font-semibold text-[#4461F2] hover:underline"
          >
            {showAll ? "Show Less" : "View All"}
          </button>
        </div>

        {filteredDiplomas.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#696F79]">
            No quizzes match &ldquo;{search}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDiplomas.map((diploma) => (
              <Link
                key={diploma.id}
                to="/quizzes"
                className={`group relative flex h-64 flex-col justify-end overflow-hidden rounded-[10px] bg-linear-to-br ${diploma.gradient} p-4 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg`}
              >
                <img
                  src={diploma.image_url}
                  alt={diploma.title}
                  className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />

                {/* Frosted glass title overlay matching Figma */}
                <div
                  className={`relative z-10 rounded-lg ${diploma.overlayBg} px-4 py-3 text-white backdrop-blur-md`}
                >
                  <h3 className="text-sm font-bold leading-snug">
                    {diploma.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-white/90">
                    {diploma.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
