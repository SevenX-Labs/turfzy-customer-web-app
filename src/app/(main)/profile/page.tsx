"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, FormEvent } from "react";
import { profileService, authService } from "@/services";
import { getToken } from "@/lib/api";
import type { UserProfile } from "@/types/domain";
import { Button, Field } from "@/components/ui";
import {
  User,
  Calendar,
  Settings,
  HelpCircle,
  MapPin,
  Mail,
  Phone,
  ChevronRight,
  ShieldCheck,
  Edit3,
  Trophy,
  Check,
  RefreshCw,
  AlertCircle,
  LogIn,
  Loader2,
} from "lucide-react";

type ProfileState = "LOADING" | "READY" | "INCOMPLETE" | "ERROR" | "UNAUTHENTICATED";

export default function ProfilePage() {
  const router = useRouter();
  const [state, setState] = useState<ProfileState>("LOADING");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  // Form edit fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [preferredSport, setPreferredSport] = useState<"FOOTBALL" | "CRICKET">("FOOTBALL");

  const loadProfile = async () => {
    setState("LOADING");
    setErrorMsg("");
    setSaveSuccess("");

    const token = getToken();
    if (!token) {
      setState("UNAUTHENTICATED");
      return;
    }

    try {
      // 1. Try to fetch profile directly
      const res = await profileService.get();
      if (res && res.data) {
        populateProfile(res.data);
        setState("READY");
        return;
      }
    } catch (caughtError: any) {
      if (caughtError?.status === 401) {
        setState("UNAUTHENTICATED");
        return;
      }
    }

    // 2. Fallback to auth getMe to inspect user account
    try {
      const meRes = await authService.getMe();
      const meData = meRes?.data;
      if (meData?.phone) {
        setPhone(meData.phone);
      }

      if (meData?.profile) {
        populateProfile(meData.profile);
        setState("READY");
      } else {
        // User is logged in but hasn't created a profile yet
        setState("INCOMPLETE");
      }
    } catch (meError: any) {
      if (meError?.status === 401) {
        setState("UNAUTHENTICATED");
      } else {
        setErrorMsg(meError?.message || "Could not load profile. Please verify your internet connection.");
        setState("ERROR");
      }
    }
  };

  const populateProfile = (p: UserProfile) => {
    setProfile(p);
    setName(p.name || "");
    setUsername(p.username || "");
    setEmail(p.email || "");
    setCity(p.city || "");
    setStateName(p.state || "");
    setPincode(p.pincode || "");
    if (p.phone) setPhone(p.phone);
    if (p.preferredSport === "CRICKET" || p.preferredSport === "FOOTBALL") {
      setPreferredSport(p.preferredSport);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSaveSuccess("");

    try {
      if (state === "INCOMPLETE") {
        // Create new profile
        const createRes = await profileService.create({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          city: city.trim() || undefined,
          state: stateName.trim() || undefined,
          pincode: pincode.trim() || undefined,
          preferredSport,
          phone: phone || undefined,
        });

        if (createRes?.data) {
          populateProfile(createRes.data);
        }
        setState("READY");
        setIsEditing(false);
        setSaveSuccess("Profile created successfully!");
      } else {
        // Update existing profile
        const updateRes = await profileService.update({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          city: city.trim() || undefined,
          state: stateName.trim() || undefined,
          pincode: pincode.trim() || undefined,
          preferredSport,
        });

        if (updateRes?.data) {
          populateProfile(updateRes.data);
        } else if (profile) {
          setProfile({
            ...profile,
            name: name.trim(),
            username: username.trim(),
            email: email.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
            preferredSport,
          });
        }
        setIsEditing(false);
        setSaveSuccess("Profile details updated successfully!");
      }
    } catch (saveErr: any) {
      setErrorMsg(saveErr?.message || "Failed to save profile. Please check your inputs.");
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // STATE 1: LOADING
  // =========================================================
  if (state === "LOADING") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E5E7E3] bg-white p-8 shadow-2xs animate-pulse">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[#E5E7E3]" />
            <div className="space-y-2 flex-1">
              <div className="h-5 w-40 rounded bg-[#E5E7E3]" />
              <div className="h-3 w-28 rounded bg-[#E5E7E3]" />
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="h-10 rounded-xl bg-[#E5E7E3]/60" />
            <div className="h-10 rounded-xl bg-[#E5E7E3]/60" />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // STATE 2: UNAUTHENTICATED
  // =========================================================
  if (state === "UNAUTHENTICATED") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF7E3] text-[#174E36] mb-4">
          <LogIn className="h-6 w-6 stroke-[1.8]" />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#1C1C1C]">
          Sign in required
        </h2>
        <p className="mt-2 text-sm text-[#525252] leading-relaxed">
          You need an active session to view and manage your player profile and match passes.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-6 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b]"
        >
          <span>Go to Sign In</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  // =========================================================
  // STATE 3: ERROR WITH RETRY
  // =========================================================
  if (state === "ERROR") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626] mb-4">
          <AlertCircle className="h-6 w-6 stroke-[1.8]" />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#1C1C1C]">
          Could not retrieve profile
        </h2>
        <p className="mt-2 text-sm text-[#525252] leading-relaxed">
          {errorMsg || "We were unable to communicate with the player service. Please retry."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={loadProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  // Quick navigation items
  const navLinks = [
    {
      title: "My Bookings",
      desc: "Upcoming match passes and game history",
      href: "/bookings",
      icon: Calendar,
    },
    {
      title: "Player Arena & Ranks",
      desc: "City leaderboard, active streak and points",
      href: "/leaderboard",
      icon: Trophy,
    },
    {
      title: "Account Settings",
      desc: "Notification preferences and legal terms",
      href: "/settings",
      icon: Settings,
    },
    {
      title: "Support & FAQs",
      desc: "Get help with venues or booking queries",
      href: "/support",
      icon: HelpCircle,
    },
  ];

  const initials = profile?.name ? profile.name.slice(0, 1).toUpperCase() : "P";

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7E3] pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#174E36]">
            <User className="h-3.5 w-3.5 text-[#16803C]" />
            <span>Player Account</span>
          </div>
          <h1 className="mt-1 font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
            {state === "INCOMPLETE" ? "Complete Your Profile" : "Profile & Preferences"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#525252] leading-relaxed">
            {state === "INCOMPLETE"
              ? "Set up your player nickname and details to start booking sports turfs."
              : "Manage your personal player details, city location, and contact information."}
          </p>
        </div>

        {state === "READY" && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1C1C] shadow-2xs hover:bg-[#F7F8F6] active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#174E36]" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {/* Success Notification Banner */}
      {saveSuccess && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#16803C]/20 bg-[#EAF7E3] p-3 text-xs font-semibold text-[#16803C]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Error Feedback */}
      {errorMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* PROFILE CARD (VIEW MODE)                                  */}
      {/* ========================================================= */}
      {state === "READY" && !isEditing && (
        <div className="mt-6 rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-2xs">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt=""
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-2 ring-[#E5E7E3]"
                />
              ) : (
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl bg-[#174E36] font-heading text-2xl font-bold text-white shadow-2xs">
                  {initials}
                </div>
              )}

              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E3] border border-[#16803C]/20 px-2.5 py-0.5 text-xs font-bold text-[#16803C]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Verified Player</span>
                </div>

                <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[#1C1C1C] truncate">
                  {profile?.name}
                </h2>
                <p className="text-sm font-medium text-[#525252]">
                  @{profile?.username}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#525252]">
                  {profile?.email && (
                    <span className="flex items-center gap-1.5 font-medium">
                      <Mail className="h-3.5 w-3.5 text-[#174E36]" />
                      <span>{profile.email}</span>
                    </span>
                  )}
                  {phone && (
                    <span className="flex items-center gap-1.5 font-medium tabular-nums font-data">
                      <Phone className="h-3.5 w-3.5 text-[#174E36]" />
                      <span>+91 {phone}</span>
                    </span>
                  )}
                  {(profile?.city || profile?.state) && (
                    <span className="flex items-center gap-1.5 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-[#43B512]" />
                      <span>
                        {[profile.city, profile.state].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsEditing(true)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Details</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* INLINE EDIT / PROFILE CREATION FORM                       */}
      {/* ========================================================= */}
      {(isEditing || state === "INCOMPLETE") && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 rounded-2xl border border-[#E5E7E3] bg-white p-5 sm:p-7 shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-[#E5E7E3] pb-4 mb-5">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#1C1C1C]">
                {state === "INCOMPLETE" ? "Player Registration" : "Edit Personal Details"}
              </h2>
              <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                Fields marked with an asterisk (*) are required.
              </p>
            </div>
            {state === "READY" && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs sm:text-sm font-semibold text-[#525252] hover:text-[#1C1C1C]"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Full Name */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                Full Name *
              </label>
              <Field
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Rahul Sharma"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                Username *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#525252]">
                  @
                </span>
                <Field
                  className="pl-8"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="rahul_plays"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                Email Address *
              </label>
              <Field
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="rahul@example.com"
              />
            </div>

            {/* Preferred Sport */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                Primary Sport
              </label>
              <select
                value={preferredSport}
                onChange={(e) => setPreferredSport(e.target.value as "FOOTBALL" | "CRICKET")}
                className="w-full rounded-xl border border-[#E5E7E3] bg-white px-3.5 py-2.5 text-sm font-normal text-[#1C1C1C] focus:border-[#174E36] focus:outline-none focus:ring-3 focus:ring-[#EAF7E3]"
              >
                <option value="FOOTBALL">Football</option>
                <option value="CRICKET">Cricket / Box Cricket</option>
              </select>
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                City / Region
              </label>
              <Field
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Thane, Mumbai, Pune"
              />
            </div>

            {/* State */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                State
              </label>
              <Field
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Maharashtra"
              />
            </div>

            {/* Pincode */}
            <div>
              <label className="block text-xs font-semibold text-[#525252] mb-1.5">
                Postal Pincode
              </label>
              <Field
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="400612"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E5E7E3] pt-4">
            {state === "READY" && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-10 rounded-xl border border-[#E5E7E3] px-4 text-sm font-semibold text-[#1C1C1C] hover:bg-[#F7F8F6] transition"
              >
                Cancel
              </button>
            )}
            <Button
              type="submit"
              disabled={saving || !name.trim() || !username.trim() || !email.trim()}
              className="h-10 px-6 text-sm font-semibold"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </span>
              ) : state === "INCOMPLETE" ? (
                "Create Player Profile"
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* QUICK ACCOUNT NAVIGATION TILES                            */}
      {/* ========================================================= */}
      <div className="mt-7">
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#525252] mb-3 px-1">
          Account Shortcuts
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs transition-all hover:border-[#174E36]/30 hover:bg-[#F7F8F6] active:scale-[0.99]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36] transition group-hover:bg-[#174E36] group-hover:text-white">
                    <Icon className="h-5 w-5 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading text-sm sm:text-[15px] font-bold text-[#1C1C1C] group-hover:text-[#174E36] transition">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#525252] truncate">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#525252]/40 group-hover:translate-x-0.5 group-hover:text-[#174E36] transition" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
