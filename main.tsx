import React from "react";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{padding:16,fontFamily:"Inter,system-ui,sans-serif"}}>
      <h2>Pflege-Kopilot – Standalone ✅</h2>
      <p>Vite + React + Electron laufen.</p>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
