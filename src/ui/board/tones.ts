const tones: Readonly<Record<string, string>> = {
  temple: "#d9a441",
  necropolis: "#7d8aa8",
  grove: "#5fa65a",
  dungeon: "#a05ac8",
  hive: "#d4572f",
  schism: "#3fa7b5",
};

export const toneOf = (castle: string): string => tones[castle] ?? "#888888";
