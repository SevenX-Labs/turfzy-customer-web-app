import { api } from "@/lib/api";
import type { Turf } from "@/types/domain";

export type UserHomeSection = {
  sectionType: string;
  title: string;
  turfs: Turf[];
};

export type UserHomeResponse = {
  success: boolean;
  userCity?: string | null;
  sections?: UserHomeSection[];
  data?: {
    userCity?: string | null;
    sections?: UserHomeSection[];
  };
};

export type UserHomeSectionResponse = {
  success: boolean;
  userCity?: string | null;
  section?: UserHomeSection;
  data?: UserHomeSection;
};

export const homeService = {
  get: (params?: Record<string, string | number>) =>
    api<UserHomeResponse>(
      `/api/v3/user-home${
        params
          ? `?${new URLSearchParams(
              Object.entries(params).map(([k, v]) => [k, String(v)])
            ).toString()}`
          : ""
      }`
    ),
  section: (section: string) =>
    api<UserHomeSectionResponse>(`/api/v3/user-home/${section}`),
  topRecommended: () =>
    api<UserHomeSectionResponse>("/api/v3/user-home/top-recommended"),
  mostRated: () => api<UserHomeSectionResponse>("/api/v3/user-home/most-rated"),
  budgetFriendly: () =>
    api<UserHomeSectionResponse>("/api/v3/user-home/budget-friendly"),
  nearby: () => api<UserHomeSectionResponse>("/api/v3/user-home/nearby"),
  mostDemanded: () =>
    api<UserHomeSectionResponse>("/api/v3/user-home/most-demanded"),
  newlyOpened: () =>
    api<UserHomeSectionResponse>("/api/v3/user-home/newly-opened"),
  recentlyViewed: () =>
    api<UserHomeSectionResponse>("/api/v3/user-home/recently-viewed"),
};
