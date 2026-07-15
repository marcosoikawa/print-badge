import { useState } from 'react';
import { TemplateProvider } from './context/TemplateContext';
import { ArtTab } from './components/ArtTab';
import { BatchTab } from './components/BatchTab';
import { BADGE_HEIGHT_MM, BADGE_WIDTH_MM } from './constants';

type Tab = 'art' | 'batch';

export default function App() {
  const [tab, setTab] = useState<Tab>('art');

  return (
    <TemplateProvider>
      <div className="app">
        <header className="app-header">
          <h1>Crachás de Credenciamento</h1>
          <span className="subtitle">
            {BADGE_WIDTH_MM} × {BADGE_HEIGHT_MM} mm · pronto para impressão
          </span>
        </header>

        <nav className="tabs">
          <button
            className={tab === 'art' ? 'tab active' : 'tab'}
            onClick={() => setTab('art')}
          >
            1 · Arte
          </button>
          <button
            className={tab === 'batch' ? 'tab active' : 'tab'}
            onClick={() => setTab('batch')}
          >
            2 · Geração em lote
          </button>
        </nav>

        <main className="app-main">
          {tab === 'art' ? <ArtTab /> : <BatchTab />}
        </main>
      </div>
    </TemplateProvider>
  );
}
