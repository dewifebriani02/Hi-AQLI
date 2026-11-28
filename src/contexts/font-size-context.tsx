"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';

interface FontSizeContextType {
  fontSize: number;
  setFontSize: React.Dispatch<React.SetStateAction<number>>;
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
}

const FontSizeContext = createContext<FontSizeContextType>({
  fontSize: 28,
  setFontSize: () => {},
  increaseFontSize: () => {},
  decreaseFontSize: () => {},
});

export const FONT_SIZE_STORAGE_KEY = 'hiaqli_global_font_size';
export const LEGACY_MUSHAF_FONT_SIZE_KEY = 'aqli_mushaf_font_size';

export function FontSizeProvider({ children }: { children: React.ReactNode }) {
  const [fontSize, setFontSizeState] = useState<number>(28);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(FONT_SIZE_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_MUSHAF_FONT_SIZE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 12 && parsed <= 64) {
          setFontSizeState(parsed);
          document.documentElement.style.setProperty('--global-arabic-font-size', `${parsed}px`);
        }
      } else {
        document.documentElement.style.setProperty('--global-arabic-font-size', '28px');
      }
    } catch (e) {
      console.error('Failed to load font size from localStorage', e);
    }
  }, []);

  const setFontSize: React.Dispatch<React.SetStateAction<number>> = (action) => {
    setFontSizeState((prev) => {
      const next = typeof action === 'function' ? action(prev) : action;
      const clamped = Math.max(12, Math.min(64, next));
      try {
        localStorage.setItem(FONT_SIZE_STORAGE_KEY, clamped.toString());
        localStorage.setItem(LEGACY_MUSHAF_FONT_SIZE_KEY, clamped.toString());
        if (typeof document !== 'undefined') {
          document.documentElement.style.setProperty('--global-arabic-font-size', `${clamped}px`);
        }
      } catch (e) {
        console.error('Failed to save font size', e);
      }
      return clamped;
    });
  };

  const increaseFontSize = () => {
    setFontSize((f) => Math.min(64, f + 2));
  };

  const decreaseFontSize = () => {
    setFontSize((f) => Math.max(12, f - 2));
  };

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize, increaseFontSize, decreaseFontSize }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  const context = useContext(FontSizeContext);
  if (!context) {
    throw new Error('useFontSize must be used within a FontSizeProvider');
  }
  return context;
}
