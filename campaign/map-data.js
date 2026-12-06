// The campaign map the game is using. Two versions exist: v1, the first 44-settlement map, kept so
// campaigns started on it play on unchanged, and v2, the current one (tools/campaign-map.mjs writes
// map-data-v2.js). Every table here is filled in place by useCampaignMap(), so modules that imported
// them keep seeing the map in use. New campaigns record opts.cmap = 2; games without it are v1.
import * as V1 from './map-data-v1.js';
import * as V2 from './map-data-v2.js';

export const K = V2.K; export const ORIGIN = V2.ORIGIN;
export const CMAP_W = V2.CMAP_W; export const CMAP_H = V2.CMAP_H; export const CPAD = V2.CPAD;
export const CPLACES = []; export const CPATHS = []; export const SEA_PATHS = []; export const RIVER_PATHS = [];
export const CFORESTS = []; export const CFOREST_NAMES = []; export const CWATER = [];
export const CSTART = {}; export const CROAD_VIA = {}; export const CFOREST_HAB = []; export const CLAIR_KEEP = [];
export let CMAP_VER = 0;
const onSwap = [];
/** Run fn whenever the map changes (caches built from it). */
export function onCampaignMap(fn) { onSwap.push(fn); }
const fill = (arr, src) => { arr.length = 0; arr.push(...JSON.parse(JSON.stringify(src))); };
const fillObj = (obj, src) => { for (const k of Object.keys(obj)) delete obj[k]; Object.assign(obj, JSON.parse(JSON.stringify(src))); };
/** Use campaign map v (1 or 2). */
export function useCampaignMap(v = 2) {
  v = v === 1 ? 1 : 2; if (v === CMAP_VER) return;
  const M = v === 1 ? V1 : V2; CMAP_VER = v;
  fill(CPLACES, M.CPLACES); fill(CPATHS, M.CPATHS); fill(SEA_PATHS, M.SEA_PATHS); fill(RIVER_PATHS, M.RIVER_PATHS);
  fill(CFORESTS, M.CFORESTS); fill(CFOREST_NAMES, M.CFOREST_NAMES); fill(CWATER, M.CWATER);
  fillObj(CSTART, M.CSTART); fillObj(CROAD_VIA, M.CROAD_VIA || {}); fill(CFOREST_HAB, M.CFOREST_HAB || []); fill(CLAIR_KEEP, M.CLAIR_KEEP || []);
  for (const fn of onSwap) fn(v);
}
useCampaignMap(2);
