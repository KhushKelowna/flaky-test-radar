import Constants from "expo-constants";
import { createApi } from "./api";

const fromAppJson = (Constants.expoConfig?.extra as { radarUrl?: string } | undefined)?.radarUrl;

/** The radar to read from: EXPO_PUBLIC_RADAR_URL, else `extra.radarUrl` in app.json (the live demo). */
export const RADAR_URL: string = process.env.EXPO_PUBLIC_RADAR_URL || fromAppJson || "https://flaky-test-radar.vercel.app";

export const api = createApi(RADAR_URL);
