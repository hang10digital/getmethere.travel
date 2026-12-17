import { createContext, useContext } from 'react';

/**
 * How squeezed the phone filter line is, so it always stays on one line (PhoneFilterBar in explore-ui.tsx).
 * 0: everything as normal. 1: ✨ Ask AI and Filters drop their words, chips get narrower. 2: search chips also drop
 * their icon and shrink, cutting long text short.
 */
export type BarTight = 0 | 1 | 2;
export const BarTightContext = createContext<BarTight>(0);
export const useBarTight = () => useContext(BarTightContext);
