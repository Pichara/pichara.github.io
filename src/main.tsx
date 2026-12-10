import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./PicharaStudio/components/ErrorBoundary";
import "./index.css";

// Lazy-loaded: the portfolio never downloads diagram editor code until the
// user navigates to /diagram.
const DiagramStudio = lazy(
  () => import("./PicharaStudio/components/DiagramStudio")
);
const JwtInspector = lazy(() => import("./MiniTools"));
const Games = lazy(() => import("./Games"));
const CyberToolKitPage = lazy(() => import("./CyberToolKit"));
const TimelinePage = lazy(() => import("./Timeline"));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route
          path="/diagram"
          element={
            <ErrorBoundary>
              <Suspense
                fallback={
                  <div className="studio-loading">
                    Loading Pichara Studio…
                  </div>
                }
              >
                <DiagramStudio />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route
          path="/tools/jwt"
          element={
            <Suspense
              fallback={
                <div
                  className="grid min-h-screen place-items-center font-mono text-[var(--accent)]"
                  role="status"
                >
                  Loading JWT Inspector…
                </div>
              }
            >
              <JwtInspector />
            </Suspense>
          }
        />
        <Route
          path="/Games/*"
          element={
            <Suspense fallback={<div className="studio-loading" role="status">Loading games…</div>}>
              <Games />
            </Suspense>
          }
        />
        <Route
          path="/cybertoolkit"
          element={
            <Suspense fallback={<div className="studio-loading" role="status">Loading CyberToolKit…</div>}>
              <CyberToolKitPage />
            </Suspense>
          }
        />
        <Route
          path="/timeline"
          element={
            <Suspense fallback={<div className="studio-loading" role="status">Loading timeline…</div>}>
              <TimelinePage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
