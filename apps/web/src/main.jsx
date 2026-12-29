import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ErrorBoundary } from './shared/ui/ErrorBoundary.jsx';
import './i18n.js';
import "./index.css";
const legacyNestedScreen = window.location.pathname.match(/^\/(?:privacy|account-deletion)\/(dashboard|profile-overview|profile-edit|career-goals|cv-analysis|cv-builder|skill-map|roadmap|learning-resources|resource-management|quiz-management|records-[a-z-]+|company|employer-jobs|employer-candidates|company-review|candidate-jobs|interview-practice)$/);
if (legacyNestedScreen) {
  window.history.replaceState(null, '', `/${legacyNestedScreen[1]}${window.location.search}${window.location.hash}`);
}
if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1));
}
createRoot(document.getElementById("root")).render(<ErrorBoundary><App /></ErrorBoundary>);
