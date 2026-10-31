"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { profileService } from "@/services";
import type { UserProfile } from "@/types/domain";
import { Button, Field, Spinner } from "@/components/ui";
import { ArrowLeft, Check, User, Mail, MapPin, Loader2 } from "lucide-react";

export default function EditProfilePage() {
  const [profile, setProfile] = useState<Partial<UserProfile>>({});
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    profileService
      .get()
      .then((r) => setProfile(r.data))
      .finally(() => setBusy(false));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved("");
    setSaving(true);
    try {
      await profileService.update({
        username: profile.username,
        name: profile.name,
        email: profile.email,
        city: profile.city ?? undefined,
        state: profile.state ?? undefined,
        pincode: profile.pincode ?? undefined,
      });
      setSaved("Profile details saved successfully.");
    } catch {
      // silently handle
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

  const edit = (key: keyof UserProfile) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfile((p) => ({ ...p, [key]: e.target.value }));
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Back button */}
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition mb-4"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Profile</span>
      </Link>

      <div className="border-b border-zinc-200/80 pb-5">
        <p className="text-[11px] font-black uppercase tracking-widest text-[#10271D]">
          ACCOUNT MANAGEMENT
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-zinc-900">
          Edit Profile Information
        </h1>
        <p className="mt-1 text-xs text-zinc-500 font-medium">
          Update your public nickname, contact address, and personal player details.
        </p>
      </div>

      <form onSubmit={submit} className="mt-6 rounded-3xl border border-zinc-200/90 bg-white p-6 sm:p-8 shadow-xs">
        {saved && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-bold text-emerald-800">
            <Check className="h-4 w-4 text-emerald-600" />
            <span>{saved}</span>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {/* Name */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              Full Name *
            </label>
            <Field
              value={String(profile.name ?? "")}
              onChange={edit("name")}
              required
              placeholder="e.g. Rahul Sharma"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              Username *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">@</span>
              <Field
                className="pl-8"
                value={String(profile.username ?? "")}
                onChange={edit("username")}
                required
                placeholder="username"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              Email Address *
            </label>
            <Field
              type="email"
              value={String(profile.email ?? "")}
              onChange={edit("email")}
              required
              placeholder="you@domain.com"
            />
          </div>

          {/* City */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              City
            </label>
            <Field
              value={String(profile.city ?? "")}
              onChange={edit("city")}
              placeholder="e.g. Pune"
            />
          </div>

          {/* State */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              State
            </label>
            <Field
              value={String(profile.state ?? "")}
              onChange={edit("state")}
              placeholder="e.g. Maharashtra"
            />
          </div>

          {/* Pincode */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
              Pincode / Postal Code
            </label>
            <Field
              value={String(profile.pincode ?? "")}
              onChange={edit("pincode")}
              placeholder="411001"
            />
          </div>
        </div>

        <div className="mt-8 flex items-center justify-end gap-3 border-t border-zinc-100 pt-6">
          <Link
            href="/profile"
            className="rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-bold text-zinc-600 hover:bg-zinc-50 transition"
          >
            Cancel
          </Link>
          <Button
            type="submit"
            disabled={saving}
            className="bg-[#10271D] text-[#C7F36B] hover:bg-[#193B2A] transition px-6"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </span>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
