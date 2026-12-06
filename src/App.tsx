import { useEffect } from "react";
import { startCatalog } from "./services/catalogSearch";
import "./App.css";
import { useAppStore } from "./stores/store";

function App() {
  const dispatch = useAppStore((s) => s.dispatch);

  useEffect(() => {
    if (useAppStore.getState().catalog.status !== "idle") return;
    startCatalog(
      new URL("/data/data.csv", window.location.href).href,
      dispatch,
    );
  }, [dispatch]);

  return <>Meal Planner</>;
}

export default App;
