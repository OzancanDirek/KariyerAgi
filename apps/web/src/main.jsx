import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import './i18n.js';
import "./index.css";
const legacyNestedScreen = window.location.pathname.match(/^\/(?:privacy|account-deletion)\/(dashboard|profile-overview|profile-edit|career-goals|cv-analysis|cv-builder|skill-map|roadmap|learning-resources|resource-management|quiz-management|records-[a-z-]+|company|employer-jobs|employer-candidates|company-review|candidate-jobs|interview-practice)$/);
if (legacyNestedScreen) {
  window.history.replaceState(null, '', `/${legacyNestedScreen[1]}${window.location.search}${window.location.hash}`);
}
if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1));
}
const legalPath = ['/privacy', '/account-deletion'].find((path) => window.location.pathname === path);
if (legalPath && !window.location.hash.startsWith('#access_token=')) {
  window.location.replace(`${legalPath}.html`);
} else {
  createRoot(document.getElementById("root")).render(<App />);
}
