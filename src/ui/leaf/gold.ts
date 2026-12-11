const full = new Intl.NumberFormat("ru-RU");
const thousands = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

export const gold = (amount: number): string => full.format(amount);

/** Thousands as "к", the way players write them: 40к, 1,5к. */
export const shortGold = (amount: number): string =>
  Math.abs(amount) >= 1000 ? `${thousands.format(amount / 1000)}к` : full.format(amount);
