import { api, request } from "@/lib/api";
import type { ApiEnvelope } from "@/types/api";
import type { UserProfile } from "@/types/domain";

export const PROFILE_UPDATED_EVENT = "turfzy-profile-updated";

export function emitProfileUpdated(profile: Partial<UserProfile>) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<Partial<UserProfile>>(PROFILE_UPDATED_EVENT, {
      detail: profile,
    })
  );
}

export function withAvatarCacheBust(url: string, version?: string | number): string {
  if (!url || url.startsWith("blob:") || url.startsWith("data:")) return url;
  const cleaned = url
    .replace(/([?&])(t|v)=[^&]*(&|$)/g, (_, p1, _k, p3) => (p3 === "&" ? p1 : ""))
    .replace(/[?&]$/, "");
  const sep = cleaned.includes("?") ? "&" : "?";
  const token = version ?? Date.now();
  return `${cleaned}${sep}v=${encodeURIComponent(String(token))}`;
}

export function extractAvatarUrl(res: unknown): string | null {
  if (!res || typeof res !== "object") return null;
  const r = res as Record<string, unknown>;
  const data =
    r.data && typeof r.data === "object"
      ? (r.data as Record<string, unknown>)
      : null;
  const nestedProfile =
    data?.profile && typeof data.profile === "object"
      ? (data.profile as Record<string, unknown>)
      : null;

  const candidates = [
    r.avatarUrl,
    r.avatar,
    r.profilePicture,
    r.profileImage,
    r.url,
    data?.avatarUrl,
    data?.avatar,
    data?.profilePicture,
    data?.profileImage,
    data?.url,
    nestedProfile?.avatarUrl,
    nestedProfile?.avatar,
    nestedProfile?.profilePicture,
    nestedProfile?.profileImage,
  ];

  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return null;
}

export function normalizeProfileAvatar(
  profile: UserProfile,
  bustSeed?: string | number
): UserProfile {
  const rawAvatar =
    profile.avatarUrl ||
    profile.avatar ||
    profile.profilePicture ||
    profile.profileImage ||
    null;

  if (!rawAvatar) return profile;

  const parsedUpdated = profile.updatedAt ? Date.parse(profile.updatedAt) : NaN;
  const version =
    bustSeed ?? (!Number.isNaN(parsedUpdated) ? parsedUpdated : Date.now());

  return {
    ...profile,
    avatarUrl: withAvatarCacheBust(rawAvatar, version),
  };
}

export type ProfileInput = {
  username: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  dob?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
  preferredSport?: "FOOTBALL" | "CRICKET";
  city?: string;
  state?: string;
  pincode?: string;
  currentLat?: number;
  currentLng?: number;
};

export const profileService = {
  checkUsername: (username: string) =>
    api<{ available: boolean; message: string }>(
      `/api/v3/user-profile/check-availability?username=${encodeURIComponent(username)}`
    ),
  create: async (body: ProfileInput) => {
    const res = await request<ApiEnvelope<UserProfile>>("/api/v3/user-profile", "POST", body);
    return res?.data ? { ...res, data: normalizeProfileAvatar(res.data) } : res;
  },
  get: async (bustSeed?: string | number) => {
    const res = await api<ApiEnvelope<UserProfile>>("/api/v3/user-profile");
    return res?.data ? { ...res, data: normalizeProfileAvatar(res.data, bustSeed) } : res;
  },
  update: async (body: Partial<ProfileInput>) => {
    const res = await request<ApiEnvelope<UserProfile>>("/api/v3/user-profile", "PATCH", body);
    return res?.data ? { ...res, data: normalizeProfileAvatar(res.data) } : res;
  },
  updateAddress: (body: {
    houseNumber?: string;
    societyName?: string;
    landmark?: string;
    roadName?: string;
  }) => request("/api/v3/user-profile/address", "PATCH", body),
  updateLocation: (lat: number, lng: number, city?: string) =>
    request("/api/v3/user-profile/location", "POST", { lat, lng, city }),
  savePaymentDetails: (upiId: string) =>
    request("/api/v3/user-profile/payment-details", "POST", { upiId }),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<unknown>("/api/v3/user-profile/upload-avatar", "POST", form);
  },
  deleteAvatar: () => request("/api/v3/user-profile/upload-avatar", "DELETE"),
};
