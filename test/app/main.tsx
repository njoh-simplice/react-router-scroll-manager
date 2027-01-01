import { StrictMode, Suspense, lazy, useEffect, useRef, useState } from "react";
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

// The tests choose the setup: "window", "data-router", "container" or
// "late-container", where the container appears after a loading screen.
const setup = sessionStorage.getItem("setup") ?? "window";

function Nav() {
  return (
    <nav>
      <Link to="/">Home</Link> <Link to="/about">About</Link>{" "}
      <Link to="/short">Short</Link> <Link to="/late">Late</Link>{" "}
      <Link to="/lazy">Lazy</Link> <Link to="/about#section">Section</Link>{" "}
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

function useLoaded(delay: number) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  return loaded;
}

function LatePage() {
  return useLoaded(600) ? <TallPage title="Late" /> : <h1>Loading</h1>;
}

const LazyPage = lazy(async () => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { default: () => <TallPage title="Lazy" /> };
});

const routes = [
  { path: "/", element: <TallPage title="Home" /> },
  { path: "/about", element: <TallPage title="About" /> },
  { path: "/short", element: <h1>Short</h1> },
  { path: "/late", element: <LatePage /> },
  { path: "/lazy", element: <LazyPage /> },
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
  const isContainer = setup.endsWith("container");
  const loaded = useLoaded(100);
  useScrollManager(isContainer ? mainRef : undefined);

  if (setup === "late-container" && !loaded) return <p>Loading app</p>;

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
    {/* Above the hook on purpose: React hides the whole app while it waits. */}
    <Suspense fallback={<p>Loading page</p>}>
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
    </Suspense>
  </StrictMode>,
);
