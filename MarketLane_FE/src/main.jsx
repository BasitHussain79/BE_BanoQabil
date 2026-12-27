import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AuthState from "./context/authContext/authState.jsx";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthState>
      <App />
    </AuthState>
  </StrictMode>,
);
