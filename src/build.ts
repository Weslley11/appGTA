// Addresses of the files the build prepares, set in vite.config.ts.
declare const __DATA_URL__: string;
declare const __DETAILS_URL__: string;
declare const __ICONS_URL__: string;
declare const __TILES_VERSION__: string;
declare const __VEHICLES_VERSION__: string;
declare const __BASEMAP_VERSION__: string;
/** Locations, districts and categories, ready to use (scripts/app-bundle.ts). */
export const DATA_URL = __DATA_URL__;
/** Their descriptions, photos and real-world places, for the map (Data.loadDetails). */
export const DETAILS_URL = __DETAILS_URL__;
/** Every category icon in one file. */
export const ICONS_URL = __ICONS_URL__;
/** Tile links carry these, so a tile stays cached until the drawing changes. */
export const TILES_VERSION = __TILES_VERSION__;
/** A vehicle's photo (public/vehicles, scripts/sync-vehicles.ts). */
export const vehiclePhoto = (id: string) => `vehicles/${id}.webp?v=${__VEHICLES_VERSION__}`;
export const BASEMAP_VERSION = __BASEMAP_VERSION__;
