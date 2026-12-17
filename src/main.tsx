import { createRoot } from 'react-dom/client';
import { PublicEntryShell } from './components/PublicEntryShell';
import './index.css';
import { initSchoolTheme } from './utils/themeManager';
import { initSelfHealingListeners } from './utils/selfHealingAgent';
import { GlobalErrorBoundary } from './components/GlobalErrorBoundary';

// Initialize global self-healing & cache-recovery listeners before React mounts
initSelfHealingListeners();

// Initialize school primary theme color, meta tag, and CSS variables immediately
initSchoolTheme();

createRoot(document.getElementById('root')!).render(
  <GlobalErrorBoundary>
    <PublicEntryShell />
  </GlobalErrorBoundary>
);
