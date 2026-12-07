import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import ConsentChip from "./components/ConsentChip.tsx";
import CookieCornerButton from "./components/CookieCornerButton.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <CookieCornerButton />
    <ConsentChip />
  </StrictMode>
);
