import { Injectable } from '@angular/core';

export type Theme = 'dark' | 'light' | 'beige';
export type ReaderTextSize = 1 | 2 | 3 | 4 | 5;
export type ReaderFontStyle = 'sans' | 'serif' | 'mono';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  currentTheme: Theme = 'dark';
  readerTextSize: ReaderTextSize = 3;
  readerFontStyle: ReaderFontStyle = 'sans';

  private readonly themeStorageKey = 'theme';
  private readonly readerTextSizeStorageKey = 'reader-text-size';
  private readonly readerFontStyleStorageKey = 'reader-font-style';

  setTheme(theme: Theme) {
    const body = document.body;

    body.classList.remove('theme-dark', 'theme-light', 'theme-beige');
    body.classList.add(`theme-${theme}`);
    this.currentTheme = theme;
    localStorage.setItem(this.themeStorageKey, theme);
  }

  toggleTheme() {
    this.setTheme(this.currentTheme === 'dark' ? 'light' : 'dark');
  }

  setReaderTextSize(size: ReaderTextSize) {
    const scales: Record<ReaderTextSize, number> = {
      1: 0.875,
      2: 0.9375,
      3: 1,
      4: 1.125,
      5: 1.25
    };

    document.documentElement.style.setProperty('--reader-text-scale', `${scales[size]}`);
    this.readerTextSize = size;
    localStorage.setItem(this.readerTextSizeStorageKey, `${size}`);
  }

  setReaderFontStyle(style: ReaderFontStyle) {
    const fonts: Record<ReaderFontStyle, {body: string; heading: string; code: string}> = {
      sans: {
        body: 'var(--font-main)',
        heading: 'var(--font-main)',
        code: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
      },
      serif: {
        body: '"Lora", Georgia, serif',
        heading: '"Playfair Display", Georgia, serif',
        code: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
      },
      mono: {
        body: '"IBM Plex Mono", monospace',
        heading: '"Space Mono", monospace',
        code: '"IBM Plex Mono", monospace'
      }
    };

    const selectedFonts = fonts[style];
    document.documentElement.style.setProperty('--reader-body-font', selectedFonts.body);
    document.documentElement.style.setProperty('--reader-heading-font', selectedFonts.heading);
    document.documentElement.style.setProperty('--reader-code-font', selectedFonts.code);
    this.readerFontStyle = style;
    localStorage.setItem(this.readerFontStyleStorageKey, style);
  }

  initTheme() {
    const saved = localStorage.getItem(this.themeStorageKey);
    const theme: Theme = saved === 'light' || saved === 'beige' || saved === 'dark'
      ? saved
      : 'dark';

    this.setTheme(theme);

    const savedTextSize = Number(localStorage.getItem(this.readerTextSizeStorageKey));
    const textSize: ReaderTextSize = Number.isInteger(savedTextSize) && savedTextSize >= 1 && savedTextSize <= 5
      ? savedTextSize as ReaderTextSize
      : 3;

    this.setReaderTextSize(textSize);

    const savedFontStyle = localStorage.getItem(this.readerFontStyleStorageKey);
    const fontStyle: ReaderFontStyle = savedFontStyle === 'serif' || savedFontStyle === 'mono'
      ? savedFontStyle
      : 'sans';

    this.setReaderFontStyle(fontStyle);
  }
}
