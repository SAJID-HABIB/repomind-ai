import { NavLink } from "react-router-dom";
import { useState } from "react";
const navigationItems = [
  { name: "Dashboard", icon: "⌂", path: "/", title: "Dashboard" },
  { name: "Analyzer", icon: "⌁", path: "/analyzer", title: "Analyzer" },
  {
    name: "Change Impact",
    icon: "⌘",
    path: "/change-impact",
    title: "Change Impact Analyzer",
  },
  {
    name: "Repositories",
    icon: "▤",
    path: "/repositories",
    title: "Repositories",
  },
  {
    name: "API Tracing",
    icon: "⇄",
    path: "/api-tracing",
    title: "API Tracing",
  },
  { name: "Code Graph", icon: "◎", path: "/code-graph", title: "Code Graph" },
  {
    name: "AI Assistant",
    icon: "✳",
    path: "/ai-assistant",
    title: "AI Assistant",
  },
];

function Sidebar({ isCollapsed, onToggle }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <aside className="flex h-full min-h-screen w-full flex-col bg-slate-950 p-5 text-slate-300">
      {/* Logo and Brand */}
      <div
        className={`mb-10 flex shrink-0 items-center ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggle}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-500"
          >
            {!isHovered && <span className="text-lg font-bold">R</span>}

            {isHovered && (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
                <path d={isCollapsed ? "m14 9 3 3-3 3" : "m15 9-3 3 3 3"} />
              </svg>
            )}
          </button>

          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-lg font-bold text-white">
                RepoMind AI
              </h1>
              <p className="mt-1 text-xs text-slate-500">Code Intelligence</p>
            </div>
          )}
        </div>
      </div>
      {/* Section Heading */}
      {!isCollapsed && (
        <p className="mb-3 shrink-0 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
      )}
      {/* Navigation */}

      <nav className="flex-1 space-y-2">
        {navigationItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `group relative flex min-h-12 items-center ${
                isCollapsed ? "justify-center" : "gap-3"
              } rounded-xl px-3 py-3 text-sm transition ${
                isActive
                  ? "bg-blue-600/15 font-medium text-blue-400"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`
            }
          >
            <span className="flex w-6 shrink-0 items-center justify-center text-lg">
              {item.icon}
            </span>

            {!isCollapsed && (
              <span className="whitespace-nowrap">{item.name}</span>
            )}

            {isCollapsed && (
              <span className="pointer-events-none absolute left-14 top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-800 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
                {item.title}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      {/* Bottom Card */}
      {!isCollapsed && (
        <div className="mt-6 shrink-0 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="text-sm font-medium text-white">RepoMind AI</p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Understand your codebase, one connection at a time.
          </p>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
