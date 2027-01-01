# react-router-scroll-manager

One hook that makes scrolling in React Router apps behave like a normal website.

- **New page:** starts at the top
- **Back, Forward and reload:** return to the previous position
- **`#hash` links:** scroll to the element, even if it renders late
- Works with `<BrowserRouter>`, `createBrowserRouter`, and layouts where an element scrolls instead of the window
- Written in TypeScript, with no dependencies beyond React and React Router

## Install

```sh
npm install react-router-scroll-manager
```

Requires React 18 or later and React Router 6.4, 7 or 8. The package is ESM only.

It uses the React Router version already in your project, including the one that comes with `react-router-dom`.

## Usage

Call the hook once, in a component that is inside the router and wraps every page.

```jsx
import { BrowserRouter, Routes } from "react-router";
import { useScrollManager } from "react-router-scroll-manager";

function App() {
  useScrollManager();
  return <Routes>{/* your routes */}</Routes>;
}

root.render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
```

On React Router 6, import `BrowserRouter` and `Routes` from `react-router-dom`.
With `createBrowserRouter`, call the hook in your root layout.

### When an element scrolls instead of the window

Pass its ref:

```jsx
function Layout() {
  const mainRef = useRef(null);
  useScrollManager(mainRef);

  return (
    <main ref={mainRef} style={{ height: "100vh", overflowY: "auto" }}>
      <Outlet />
    </main>
  );
}
```

### Keep the position on one navigation

Useful for tabs and filters:

```jsx
<Link to="?tab=2" state={{ preserveScroll: true }}>
  Tab 2
</Link>;

navigate("?tab=2", { state: { preserveScroll: true } });
```

## API

### `useScrollManager(containerRef?)`

| Parameter      | Type                             | Default    |
| -------------- | -------------------------------- | ---------- |
| `containerRef` | `RefObject<HTMLElement \| null>` | the window |

## Good to know

- If content loads late, the hook keeps trying to reach the saved position for up to 5 seconds. It stops as soon as the user scrolls, clicks or types.
- Positions are kept in `sessionStorage`, so they last until the tab closes. If storage is blocked, everything except reload still works.
- Don't combine it with React Router's `<ScrollRestoration />`. If you use `createBrowserRouter` and only the window scrolls, `<ScrollRestoration />` may be all you need.
- It is safe to import on the server, but it can only restore the position after your JavaScript has loaded. For server-rendered apps, prefer `<ScrollRestoration />`.
- One scrolling area per app is supported.

## Troubleshooting

### `useLocation() may be used only in the context of a <Router> component`

This error breaks the whole app. It has two common causes:

- **The hook is called outside the router.** Call it in a component rendered inside `<BrowserRouter>`, not in the one that renders `<BrowserRouter>`. With `createBrowserRouter`, call it in your root layout.
- **Two versions of React Router are installed.** This happens, for example, when `react-router` 8 is added to a project that uses `react-router-dom` 7. Check with:

  ```sh
  npm ls react-router
  ```

  If you see two versions, install `react-router` in the same version as your `react-router-dom`, for example `npm install react-router@7.18.8`.

### The position is not restored

- If an element scrolls instead of the window, [pass its ref](#when-an-element-scrolls-instead-of-the-window).
- If the window scrolls, call the hook without a ref.

## Contributing

```sh
npm install
npx playwright install chromium
npm run build
npm test
```

The tests drive a small app in a real browser. The app is in `test/app`.

## License

MIT © [Njoh Simplice Junior](https://heysimplice.com)
