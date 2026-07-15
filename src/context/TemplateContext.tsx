import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { TemplateState } from '../types';
import { DEFAULT_TEMPLATE, STORAGE_KEY } from '../constants';

interface TemplateContextValue {
  template: TemplateState;
  setTemplate: (updater: Partial<TemplateState> | ((prev: TemplateState) => TemplateState)) => void;
  resetTemplate: () => void;
}

const TemplateContext = createContext<TemplateContextValue | null>(null);

function loadInitial(): TemplateState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TEMPLATE;
    const parsed = JSON.parse(raw) as Partial<TemplateState>;
    // Mescla com o padrão para tolerar versões antigas/campos ausentes.
    return {
      ...DEFAULT_TEMPLATE,
      ...parsed,
      nameBox: { ...DEFAULT_TEMPLATE.nameBox, ...parsed.nameBox },
      nameStyle: { ...DEFAULT_TEMPLATE.nameStyle, ...parsed.nameStyle },
      companyStyle: { ...DEFAULT_TEMPLATE.companyStyle, ...parsed.companyStyle },
      faixa: {
        ...DEFAULT_TEMPLATE.faixa,
        ...parsed.faixa,
        style: { ...DEFAULT_TEMPLATE.faixa.style, ...parsed.faixa?.style },
      },
    };
  } catch {
    return DEFAULT_TEMPLATE;
  }
}

export function TemplateProvider({ children }: { children: ReactNode }) {
  const [template, setTemplateState] = useState<TemplateState>(loadInitial);

  // Persiste no localStorage sempre que o template muda.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(template));
    } catch {
      // Ignora erros de cota (ex.: imagem muito grande).
    }
  }, [template]);

  const value = useMemo<TemplateContextValue>(
    () => ({
      template,
      setTemplate: (updater) =>
        setTemplateState((prev) =>
          typeof updater === 'function'
            ? (updater as (p: TemplateState) => TemplateState)(prev)
            : { ...prev, ...updater },
        ),
      resetTemplate: () => setTemplateState(DEFAULT_TEMPLATE),
    }),
    [template],
  );

  return (
    <TemplateContext.Provider value={value}>
      {children}
    </TemplateContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTemplate(): TemplateContextValue {
  const ctx = useContext(TemplateContext);
  if (!ctx) {
    throw new Error('useTemplate deve ser usado dentro de <TemplateProvider>.');
  }
  return ctx;
}
