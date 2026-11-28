// import { StrictMode } from "react";
// import { createRoot } from "react-dom/client";
// import "@fontsource-variable/inter";
// import "@fontsource-variable/space-grotesk";
// import "@fontsource-variable/jetbrains-mono";
// import "./index.css";
// import App from "./App";

// createRoot(document.getElementById("root")!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// );


import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        background: "#f8fafc",
        color: "#1e293b",
        fontFamily: "Arial, sans-serif",
        textAlign: "center",
        padding: "20px",
      }}
    >
      <h1 style={{ fontSize: "90px", margin: "0", color: "#2563eb" }}>
        404
      </h1>

      <h2 style={{ fontSize: "26px", marginBottom: "10px" }}>
        Page Not Found
      </h2>

      <p style={{ color: "#64748b", fontSize: "16px" }}>
        Sorry, the page you are looking for could not be found.
      </p>

      <p style={{ color: "#94a3b8", fontSize: "13px", marginTop: "25px" }}>
        HTTP ERROR 404
      </p>

      <p style={{ color: "#94a3b8", fontSize: "12px", marginTop: "12px" }}>
        This is only for the college project.
      </p>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <NotFound />
  </StrictMode>
);
