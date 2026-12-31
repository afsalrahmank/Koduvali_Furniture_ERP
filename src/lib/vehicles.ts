import { DEMO_MODE } from "@/lib/demo/config";

/** Frequently used delivery vehicles, picked on the sales bill. Stored in the browser (per device). */
const KEY = 'kf.vehicleNumbers';

/** Sample numbers, for the demo only. */
export const DEFAULT_VEHICLES = ['KL 57 A 1001', 'KL 57 B 2002', 'KL 11 C 3003', 'KL 11 D 4004'];

const SAMPLES = DEMO_MODE ? DEFAULT_VEHICLES : [];

export const cleanVehicle = (v: string) => v.trim().toUpperCase().replace(/\s+/g, ' ');

export function getVehicles(): string[] {
  if (typeof window === 'undefined') return SAMPLES;
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    return Array.isArray(list) ? list.filter((v) => typeof v === 'string') : SAMPLES;
  } catch {
    return SAMPLES;
  }
}

export function setVehicles(list: string[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
}

/** Adds a number to the list (once) and returns the new list. */
export function addVehicle(value: string): string[] {
  const v = cleanVehicle(value);
  const list = getVehicles();
  if (!v || list.includes(v)) return list;
  setVehicles([...list, v]);
  return [...list, v];
}
