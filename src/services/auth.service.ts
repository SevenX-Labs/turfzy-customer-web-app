import { api, request } from "@/lib/api";
import type { ApiEnvelope } from "@/types/api";
import type { UserProfile } from "@/types/domain";
import { normalizeProfileAvatar } from "@/services/profile.service";

type OtpResponse = { success: boolean; message: string; expiresIn?: number };
type VerifyOtpResponse = OtpResponse & {
  accessToken: string;
  refreshToken?: string;
  role: "USER";
  isNewUser: boolean;
  auth: { id: string; phone: string; role: "USER" };
};

export const authService = {
  login: (phone: string) =>
    request<OtpResponse>("/api/v3/auth/user/login", "POST", { phone }),
  verifyOtp: (phone: string, otp: string) =>
    request<VerifyOtpResponse>("/api/v3/auth/user/verify-otp", "POST", { phone, otp }),
  resendOtp: (phone: string) =>
    request<OtpResponse>("/api/v3/auth/user/resend-otp", "POST", { phone }),
  refresh: (refreshToken: string) =>
    request<{ accessToken: string; refreshToken?: string }>("/api/v3/auth/refresh", "POST", {
      refreshToken,
    }),
  getMe: async (bustSeed?: string | number) => {
    const res = await api<
      ApiEnvelope<{
        id: string;
        phone: string;
        role: "USER";
        profile?: UserProfile;
        payment?: unknown;
      }>
    >("/api/v3/auth/get-me");
    if (res?.data?.profile) {
      return {
        ...res,
        data: {
          ...res.data,
          profile: normalizeProfileAvatar(res.data.profile, bustSeed),
        },
      };
    }
    return res;
  },
  logout: () => api<{ success: boolean; message?: string }>("/api/v3/auth/logout"),
  deleteAccount: (sessionToken: string) =>
    request<{ success: boolean; message: string }>("/api/v3/auth/delete-account", "DELETE", {
      sessionToken,
    }),
  requestPhoneChange: (newPhone: string) =>
    request("/api/v3/auth/request-phone-change", "POST", { newPhone }),
  verifyPhoneChange: (body: { sessionToken: string; newPhone: string; otp: string }) =>
    request("/api/v3/auth/verify-phone-change", "POST", body),
  createMpin: (mpin: string, confirmMpin = mpin) =>
    request("/api/v3/auth/create-mpin", "POST", { mpin, confirmMpin }),
  verifyMpin: (mpin: string) =>
    request("/api/v3/auth/verify-mpin", "POST", { mpin }),
  changeMpin: (currentMpin: string, newMpin: string, confirmMpin = newMpin) =>
    request("/api/v3/auth/change-mpin", "PATCH", { currentMpin, newMpin, confirmMpin }),
  resetMpin: (newMpin: string, confirmMpin = newMpin) =>
    request("/api/v3/auth/reset-mpin", "POST", { newMpin, confirmMpin }),
};
