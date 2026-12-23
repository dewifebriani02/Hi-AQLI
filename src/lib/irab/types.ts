export interface IrabWordItem {
  word: string;
  wordArab: string;
  trans: string;
  meaning: string;
  irab: string;
  irabArab: string;
  irabIndo: string;
  irabExplanation: string;
  shorof: string;
  function: string;
  color: string;
}

export interface IrabAyatItem {
  key: string;
  surah: string;
  surahArab: string;
  surahMeaning: string;
  surahId: string;
  ayat: number;
  totalAyatInSurah: number;
  translation: string;
  words: IrabWordItem[];
}

export interface IrabSurahInfo {
  id: string;
  name: string;
  nameArab: string;
  meaning: string;
  totalAyat: number;
  revelation: "Makkiyah" | "Madaniyah";
  juz: number;
}
