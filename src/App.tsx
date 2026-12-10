import { useEffect } from "react";
import { startCatalog } from "./services/catalogSearch";
import { toggleSidePanel } from "./stores/actionCreators";
import { useAppStore } from "./stores/store";
import { Layout } from "./views/Layout";
import "./styles.css";

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

function App() {
  const dispatch = useAppStore((s) => s.dispatch);

  // Catalog loaded once by the catalog worker (parsing, index and search off the main thread).
  useEffect(() => {
    if (useAppStore.getState().catalog.status !== "idle") return;
    startCatalog(
      new URL("/data/data.csv", window.location.href).href,
      dispatch,
    );
  }, [dispatch]);

  // Global shortcuts: undo / redo, help, search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") {
        if (isTyping(e.target)) return;
        e.preventDefault();
        if (e.shiftKey) useAppStore.temporal.getState().redo();
        else useAppStore.temporal.getState().undo();
      } else if (mod && k === "y" && !isTyping(e.target)) {
        e.preventDefault();
        useAppStore.temporal.getState().redo();
      } else if (!mod && e.key === "?" && !isTyping(e.target)) {
        toggleSidePanel("help");
      } else if (!mod && k === "s" && !isTyping(e.target)) {
        toggleSidePanel("selection");
      } else if (!mod && e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        if (!useAppStore.getState().ui.visibleTiles.catalog)
          dispatch({ type: "ui/tileToggled", payload: { tile: "catalog" } });
        requestAnimationFrame(() =>
          document.getElementById("catalog-search")?.focus(),
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  return <Layout />;
}

export default App;
