import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import './styles/tokens.css';
import './styles/animations.css';
import './styles/layout.css';
import { AppStoreProvider } from './store/AppStore';
import { App } from './App';
import { registerAssetCacheWorker } from './engine/imageCache';

gsap.registerPlugin(useGSAP);
registerAssetCacheWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStoreProvider>
      <App />
    </AppStoreProvider>
  </StrictMode>
);
