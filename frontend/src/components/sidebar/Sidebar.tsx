import { NavLink } from "react-router-dom";
import { useLogout } from "../../hooks/useLogout";

export default function Sidebar() {
  const logoutMutation = useLogout();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      "flex items-center gap-4 rounded-[10px] px-4 py-2.5 text-base font-semibold transition",
      isActive
        ? "bg-[#4461F2] text-white shadow-sm"
        : "text-[#696F79] hover:bg-[#4461F2]/10 hover:text-[#4461F2]",
    ].join(" ");

  return (
    <aside className="flex w-64 shrink-0 flex-col justify-between bg-[#FBF9F9] px-8 py-10">
      <div>
        {/* Elevate Brand */}
        <div className="mb-14 flex items-center gap-2 px-2">
          <img
            src="/elevate_logo.png"
            alt="Elevate"
            className="h-7 w-auto object-contain"
          />
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-4" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            {({ isActive }) => (
              <>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M7 19H3C1.9 19 1 18.1 1 17V3C1 1.9 1.9 1 3 1H7C8.1 1 9 1.9 9 3V17C9 18.1 8.1 19 7 19ZM13 19H17C18.1 19 19 18.1 19 17V12C19 10.9 18.1 10 17 10H13C11.9 10 11 10.9 11 12V17C11 18.1 11.9 19 13 19ZM19 6V3C19 1.9 18.1 1 17 1H13C11.9 1 11 1.9 11 3V6C11 7.1 11.9 8 13 8H17C18.1 8 19 7.1 19 6Z"
                    fill={isActive ? "#FFFFFF" : "#4461F2"}
                  />
                </svg>
                <span>Dashboard</span>
              </>
            )}
          </NavLink>

          <NavLink to="/history" className={navLinkClass}>
            {({ isActive }) => (
              <>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isActive ? "#FFFFFF" : "#4461F2"}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  ELEVATE
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>Quiz History</span>
              </>
            )}
          </NavLink>
        </nav>
      </div>

      <button
        type="button"
        disabled={logoutMutation.isPending}
        onClick={() => logoutMutation.mutate()}
        className="mt-2 flex items-center gap-4 rounded-[10px] px-4 py-2.5 text-left text-base font-semibold text-[#696F79] transition hover:bg-red-50 hover:text-[#F04438] disabled:opacity-60"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-[#4461F2]"
          aria-hidden="true"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span>{logoutMutation.isPending ? "Logging out..." : "Log Out"}</span>
      </button>
    </aside>
  );
}
