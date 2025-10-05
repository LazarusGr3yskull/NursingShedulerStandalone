import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./ui/design.css";
import "./ui/quantum.css";

createRoot(document.getElementById("root")!).render(<App />);

