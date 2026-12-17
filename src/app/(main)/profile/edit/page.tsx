"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { authService, profileService } from "@/services";
import {
  emitProfileUpdated,
  extractAvatarUrl,
  withAvatarCacheBust,
} from "@/services/profile.service";
import type { UserProfile } from "@/types/domain";
import { PlayerAvatar, Spinner } from "@/components/ui";
import { ArrowLeft, Camera, Check, Loader2, Trash2, AlertCircle } from "lucide-react";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function EditProfilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredSport, setPreferredSport] = useState<"FOOTBALL" | "CRICKET">("FOOTBALL");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    let active = true;
    const bustSeed = Date.now();
    Promise.allSettled([profileService.get(bustSeed), authService.getMe(bustSeed)])
      .then(([profileRes, meRes]) => {
        if (!active) return;
        const p: Partial<UserProfile> | undefined =
          profileRes.status === "fulfilled"
            ? profileRes.value.data
            : meRes.status === "fulfilled"
            ? meRes.value.data?.profile
            : undefined;
        const mePhone =
          meRes.status === "fulfilled" ? meRes.value.data?.phone : undefined;

        if (p) {
          setName(p.name || "");
          setUsername(p.username || "");
          setEmail(p.email || "");
          setCity(p.city || p.currentCity || "");
          setStateName(p.state || "");
          setPincode(p.pincode || "");
          setAvatarUrl(p.avatarUrl || null);
          if (p.preferredSport === "CRICKET" || p.preferredSport === "FOOTBALL") {
            setPreferredSport(p.preferredSport);
          }
          if (p.phone) setPhone(p.phone);
        }
        if (mePhone) setPhone(mePhone);
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setError("Please select a JPG, PNG, or WEBP image.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError("Image must be 5 MB or smaller.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const previousAvatar = avatarUrl;
    const localPreview = URL.createObjectURL(file);

    setUploadingAvatar(true);
    setError("");
    setSaved("");
    setAvatarUrl(localPreview);

    try {
      const uploadRes = await profileService.uploadAvatar(file);
      let resolvedUrl = extractAvatarUrl(uploadRes);

      // Fallback fetch if upload response omitted avatarUrl
      if (!resolvedUrl) {
        const refreshed = await profileService.get().catch(() => null);
        resolvedUrl = refreshed?.data?.avatarUrl ?? null;
      }

      const finalUrl = resolvedUrl ? withAvatarCacheBust(resolvedUrl) : localPreview;
      setAvatarUrl(finalUrl);
      emitProfileUpdated({ avatarUrl: finalUrl });
      setSaved("Photo updated.");
    } catch (err: unknown) {
      setAvatarUrl(previousAvatar);
      setError((err as { message?: string })?.message || "Failed to upload photo.");
    } finally {
      if (localPreview.startsWith("blob:")) {
        window.setTimeout(() => URL.revokeObjectURL(localPreview), 5000);
      }
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    const previousAvatar = avatarUrl;
    setUploadingAvatar(true);
    setError("");
    setSaved("");
    try {
      await profileService.deleteAvatar();
      setAvatarUrl(null);
      emitProfileUpdated({ avatarUrl: null });
      setSaved("Photo removed.");
    } catch (err: unknown) {
      setAvatarUrl(previousAvatar);
      setError((err as { message?: string })?.message || "Could not remove photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved("");
    setError("");
    setSaving(true);
    try {
      const payload = {
        username: username.trim(),
        name: name.trim(),
        email: email.trim(),
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        pincode: pincode.trim() || undefined,
        preferredSport,
      };
      const res = await profileService.update(payload);
      emitProfileUpdated({
        ...(res?.data ?? {}),
        ...payload,
        ...(avatarUrl ? { avatarUrl } : {}),
      });
      setSaved("Changes saved.");
    } catch (err: unknown) {
      setError((err as { message?: string })?.message || "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (busy) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 pb-28 sm:px-6 lg:px-8 lg:pb-24">
      {/* Top Bar */}
      <div className="flex items-center gap-3 pb-4">
        <Link
          href="/profile"
          aria-label="Back to Profile"
          className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
        </Link>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Edit Profile
        </h1>
      </div>

      {saved && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-brand/30 bg-brand-soft p-3.5 text-xs sm:text-sm font-semibold text-brand-deep">
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{saved}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-2xl border border-error/25 bg-error/10 p-3.5 text-xs sm:text-sm font-semibold text-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Avatar Upload Section */}
      <div className="mb-5 flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingAvatar}
          className="relative shrink-0 group active:scale-95 transition-transform"
          aria-label="Upload profile photo"
        >
          <PlayerAvatar
            src={avatarUrl}
            name={name || "Player"}
            size="xl"
            highlight={!avatarUrl}
            className="h-18 w-18 text-2xl"
          />
          {uploadingAvatar && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55">
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            </span>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[#000000] ring-2 ring-surface">
            <Camera className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={handleAvatarSelected}
          className="hidden"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink truncate">{name || "Player Photo"}</p>
          <p className="text-xs text-ink-muted">JPG, PNG or WEBP up to 5 MB</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="min-h-[36px] rounded-full border border-line bg-surface-2 px-3.5 text-xs font-semibold text-ink hover:bg-line/40 disabled:opacity-50"
            >
              {uploadingAvatar ? "Uploading..." : "Change Photo"}
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={uploadingAvatar}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-error hover:bg-error/10 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Form Fields */}
      <form id="edit-profile-form" onSubmit={submit} className="space-y-4">
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Full Name *
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Rahul Sharma"
              className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Username *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-muted">
                @
              </span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="rahul_plays"
                className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 pl-8 pr-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Email *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@domain.com"
              className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>

          {phone && (
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Phone
              </label>
              <input
                type="tel"
                value={`+91 ${phone}`}
                disabled
                className="min-h-[46px] w-full rounded-xl border border-line bg-canvas px-3.5 text-base sm:text-sm text-ink-muted tabular-nums font-data"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Primary Sport
            </label>
            <div
              role="radiogroup"
              aria-label="Primary sport"
              className="grid min-h-[46px] grid-cols-2 gap-1 rounded-xl border border-line bg-canvas dark:bg-[#18181B] p-1"
            >
              {(
                [
                  { value: "FOOTBALL", label: "Football" },
                  { value: "CRICKET", label: "Cricket" },
                ] as const
              ).map((opt) => {
                const active = preferredSport === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPreferredSport(opt.value)}
                    className={`rounded-lg text-sm font-semibold transition-colors ${
                      active
                        ? "bg-brand text-[#000000]"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                City
              </label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                State
              </label>
              <input
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Maharashtra"
                className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Pincode
              </label>
              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                inputMode="numeric"
                placeholder="400612"
                className="min-h-[46px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand focus:bg-surface focus:outline-none tabular-nums font-data"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Sticky Bottom Save Bar */}
      <footer className="fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 lg:left-[260px] z-30 border-t border-line bg-surface dark:bg-[#0A0A0C] px-4 py-3 sm:px-6 lg:pb-safe">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Link
            href="/profile"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-5 text-sm font-semibold text-ink hover:bg-line/40 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            form="edit-profile-form"
            disabled={saving || !name.trim() || !username.trim() || !email.trim()}
            className="inline-flex h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#000000]" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
