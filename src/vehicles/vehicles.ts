/** A vehicle from the game's Progress menu (scripts/sync-vehicles.ts). Its photo is vehicles/<id>.webp. */
export type Vehicle = {
  id: string;
  /** As the game shows it in Portuguese. */
  name: string;
  /** The English name, when it differs. The map's locations use the English ones. */
  en?: string;
  type: string;
  class: string;
  /** One of the one-off vehicles, each found in a single place. */
  standout?: true;
  /** The regular model a one-off is made from. */
  based?: string;
  text: string;
  price?: number;
  /** Speed, acceleration, asphalt, off-road and strength, out of 10; null where the menu has none. */
  stats: (number | null)[];
};
