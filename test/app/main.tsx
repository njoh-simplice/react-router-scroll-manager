import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Outlet,
  Route,
  RouterProvider,
  Routes,
  createBrowserRouter,
} from "test-router"; // see vite.config.ts
import { useScrollManager } from "react-router-scroll-manager";

// The tests choose the setup: "window", "data-router" or "container".
const setup = sessionStorage.getItem("setup") ?? "window";

function Nav() {
  return (
    <nav>
      <Link to="/">Home</Link> <Link to="/about">About</Link>{" "}
      <Link to="/short">Short</Link> <Link to="/late">Late</Link>{" "}
      <Link to="/about#section">Section</Link>{" "}
      <Link to="/late#section">Late section</Link>{" "}
      <Link to="?tab=2" state={{ preserveScroll: true }}>
        Tab 2
      </Link>
    </nav>
  );
}

function TallPage({ title }: { title: string }) {
  return (
    <div style={{ height: 5000, paddingTop: 50 }}>
      <h1>{title}</h1>
      <h2 id="section" style={{ marginTop: 2000 }}>
        Section
      </h2>
    </div>
  );
}

function LatePage() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 600);
    return () => clearTimeout(timer);
  }, []);
  return loaded ? <TallPage title="Late" /> : <h1>Loading</h1>;
}

const routes = [
  { path: "/", element: <TallPage title="Home" /> },
  { path: "/about", element: <TallPage title="About" /> },
  { path: "/short", element: <h1>Short</h1> },
  { path: "/late", element: <LatePage /> },
];

function App() {
  useScrollManager();
  return (
    <>
      <Nav />
      <Routes>
        {routes.map((route) => (
          <Route key={route.path} {...route} />
        ))}
      </Routes>
    </>
  );
}

function Layout() {
  const mainRef = useRef<HTMLElement>(null);
  const isContainer = setup === "container";
  useScrollManager(isContainer ? mainRef : undefined);
  return (
    <>
      <Nav />
      <main
        ref={mainRef}
        style={isContainer ? { height: "100vh", overflowY: "auto" } : {}}
      >
        <Outlet />
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {setup === "window" ? (
      <BrowserRouter>
        <App />
      </BrowserRouter>
    ) : (
      <RouterProvider
        router={createBrowserRouter([
          { element: <Layout />, children: routes },
        ])}
      />
    )}
  </StrictMode>,
);
