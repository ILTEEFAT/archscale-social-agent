import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import SocialRoutes from "../apps/social/web/SocialRoutes";
import { ToastProvider, Icon } from "@archscaleguidestudio/ui";
import "../apps/social/web/social.css";
import "./shell.css";

const NAV_ITEMS = [
  { id: "home", label: "Start here", icon: "home", path: "/apps/social" },
  {
    id: "audit",
    label: "Audit & competitors",
    icon: "target",
    path: "/apps/social/audit",
  },
  {
    id: "brand",
    label: "Brand kit",
    icon: "colour",
    path: "/apps/social/brand",
  },
  {
    id: "plan",
    label: "Content plan",
    icon: "grid",
    path: "/apps/social/plan",
  },
  {
    id: "studio",
    label: "Create posts",
    icon: "brush",
    path: "/apps/social/studio",
  },
  {
    id: "calendar",
    label: "Calendar & publishing",
    icon: "calendar",
    path: "/apps/social/calendar",
  },
  {
    id: "replies",
    label: "Auto replies",
    icon: "automation",
    path: "/apps/social/replies",
  },
  {
    id: "analytics",
    label: "Results",
    icon: "chart-line",
    path: "/apps/social/analytics",
  },
  {
    id: "accounts",
    label: "Connected accounts",
    icon: "link",
    path: "/apps/social/accounts",
  },
];

function Shell() {
  return (
    <div className="as-shell">
      <aside className="as-sidebar">
        <div className="as-brand">
          <span className="as-brand-mark">A</span>
          <div>
            <div className="as-brand-title">ArchScale</div>
            <div className="as-brand-sub">Social Agent</div>
          </div>
        </div>
        <nav className="as-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === "/apps/social"}
              className={({ isActive }) =>
                `as-nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="as-main">
        <Routes>
          <Route path="/apps/social/*" element={<SocialRoutes />} />
          <Route path="*" element={<Navigate to="/apps/social" replace />} />
        </Routes>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ToastProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </ToastProvider>
  </React.StrictMode>,
);
