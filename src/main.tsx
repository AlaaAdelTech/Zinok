import {createRoot} from 'react-dom/client';
// Must be imported before any store module: it migrates legacy storage keys and resolves the
// active persistence scope, and `persist` reads storage the moment a store module is evaluated.
import './store/persistScope';
import './i18n';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
