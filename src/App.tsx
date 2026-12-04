import { useEffect } from "react";
import { loadCatalog } from "./services/catalogLoader";
import "./App.css";
import { useAppStore } from "./stores/store";

function App() {
  const dispatch = useAppStore((s) => s.dispatch);
  const status = useAppStore((s) => s.catalog.status);

  useEffect(() => {
    if (useAppStore.getState().catalog.status !== "idle") return;
    loadCatalog(new URL("/data/data.csv", window.location.href).href, dispatch);
  }, [dispatch]);

  return <>Meal Planner</>;
}

export default App;
