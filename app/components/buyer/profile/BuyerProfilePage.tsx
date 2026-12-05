"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useCurrentUser } from "@/hooks/use-auth";
import { walletApi } from "@/lib/api/wallet-api";

function readStoredUser() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem("user_data");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function BuyerProfilePage({ profileType = "Buyer" }: { profileType?: "Buyer" | "Seller" }) {
  const { data: userData } = useCurrentUser();
  const currentUser = userData?.user ?? readStoredUser();

  const [activeTab, setActiveTab] = useState<"profile" | "security" | "legal">("profile");
  const [securityAction, setSecurityAction] = useState<"pin" | "password" | null>(null);
  const [pinOtp, setPinOtp] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinOtpSent, setPinOtpSent] = useState(false);
  const [pinResetPending, setPinResetPending] = useState(false);
  const [pinResetSuccess, setPinResetSuccess] = useState(false);
  const [pinResetError, setPinResetError] = useState("");
  const [profile, setProfile] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    lga?: string;
    streetAddress?: string;
  }>({});
  const phoneNumber = String(
    currentUser?.phone ?? currentUser?.mobile ?? currentUser?.phone_number ?? "",
  );

  const handleSendPinOtp = async () => {
    if (!phoneNumber) {
      setPinResetError("Add a phone number to your profile before resetting your PIN.");
      return;
    }

    setPinResetPending(true);
    setPinResetError("");
    try {
      const response = await walletApi.requestOtp(phoneNumber);
      const responseCode = response?.response_code ?? response?.data?.response_code;
      if (
        response?.success === false ||
        response?.status === false ||
        (responseCode != null && !["00", "0"].includes(String(responseCode).trim()))
      ) {
        throw new Error(
          response?.response_message || response?.message || "Unable to send a verification code.",
        );
      }
      setPinOtpSent(true);
    } catch (error) {
      setPinResetError(error instanceof Error ? error.message : "Unable to send a verification code.");
    } finally {
      setPinResetPending(false);
    }
  };

  const handleResetPin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinResetError("");
    if (newPin.length !== 6 || confirmPin.length !== 6) {
      setPinResetError("Enter and confirm a 6-digit PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      setPinResetError("The PINs do not match.");
      return;
    }

    setPinResetPending(true);
    try {
      const response = await walletApi.resetPin(newPin, pinOtp);
      const responseCode = response?.response_code ?? response?.data?.response_code;
      if (
        response?.success === false ||
        response?.status === false ||
        (responseCode != null && !["00", "0"].includes(String(responseCode).trim()))
      ) {
        throw new Error(response?.response_message || response?.message || "Unable to reset your PIN.");
      }
      setPinResetSuccess(true);
    } catch (error) {
      setPinResetError(error instanceof Error ? error.message : "Unable to reset your PIN.");
    } finally {
      setPinResetPending(false);
    }
  };

  const openPinReset = () => {
    setSecurityAction("pin");
    setPinOtp("");
    setNewPin("");
    setConfirmPin("");
    setPinOtpSent(false);
    setPinResetSuccess(false);
    setPinResetError("");
  };

  const tabItems = [
    { key: "profile", label: "Profile Information" },
    { key: "security", label: "Security Settings" },
    { key: "legal", label: "Legal & Policy" },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f5f5f5] px-4 py-8 sm:px-6 lg:px-8 xl:px-12">
      <div className="mx-auto max-w-[1200px]">
        <h1 className="mb-8 text-[33px] font-bold leading-none text-[#1b1b1b]">Profile</h1>

        <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="rounded-[20px] bg-[#f4f4f4] p-6 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.02)]">
            <div className="flex flex-col items-center">
              <div className="relative h-[120px] w-[120px] overflow-hidden rounded-full border-[4px] border-[#d8d8d8] bg-[#f0f0f0] shadow-md">
                <Image
                  src="/images/profile_image.jpg"
                  alt="Profile"
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </div>

              <h2 className="mt-5 text-[22px] font-bold text-[#1b1b1b]">{profile.fullName}</h2>
              <div className="mt-2 flex items-center gap-2 text-[15px] text-[#404040]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7acb5d]" />
                <span>{profileType} Profile</span>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {tabItems.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key);
                      if (tab.key !== "security") setSecurityAction(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-[16px] font-medium transition ${
                      active
                        ? "bg-[#1a4d42] text-white shadow-md"
                        : "bg-[#e7e7e7] text-[#2d2d2d] hover:bg-[#e1e1e1]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </aside>

          <main className="rounded-[20px] bg-[#f4f4f4] p-6 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.02)]">
            {activeTab === "profile" && (
              <div className="rounded-[18px] bg-[#f4f4f4] p-1">
                <div className="mb-6 text-[22px] font-bold text-[#1b1b1b]">Profile Information</div>

                <div className="space-y-5">
                  <label className="block text-[15px] font-medium text-[#2d2d2d]">
                    <span className="mb-2 block">Full Name</span>
                    <input
                      value={profile.fullName ?? currentUser?.name ?? currentUser?.username ?? ""}
                      onChange={(event) => setProfile((prev) => ({ ...prev, fullName: event.target.value }))}
                      className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                    />
                  </label>

                  <label className="block text-[15px] font-medium text-[#2d2d2d]">
                    <span className="mb-2 block">Phone Number</span>
                    <input
                      value={profile.phone ?? currentUser?.phone ?? currentUser?.mobile ?? currentUser?.phone_number ?? ""}
                      onChange={(event) => setProfile((prev) => ({ ...prev, phone: event.target.value }))}
                      className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                    />
                  </label>

                  <label className="block text-[15px] font-medium text-[#2d2d2d]">
                    <span className="mb-2 block">Email Address</span>
                    <input
                      type="email"
                      value={profile.email ?? currentUser?.email ?? ""}
                      onChange={(event) => setProfile((prev) => ({ ...prev, email: event.target.value }))}
                      className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                    />
                  </label>

                  <label className="block text-[15px] font-medium text-[#2d2d2d]">
                    <span className="mb-2 block">LGA</span>
                    <input
                      type="text"
                      value={profile.lga ?? currentUser?.lga ?? ""}
                      onChange={(event) => setProfile((prev) => ({ ...prev, lga: event.target.value }))}
                      className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                    />
                  </label>

                  <label className="block text-[15px] font-medium text-[#2d2d2d]">
                    <span className="mb-2 block">Street Address</span>
                    <input
                      value={profile.streetAddress ?? currentUser?.address ?? ""}
                      onChange={(event) => setProfile((prev) => ({ ...prev, streetAddress: event.target.value }))}
                      className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className="mt-8 w-full rounded-xl bg-[#bfe788] px-6 py-4 text-center text-[17px] font-bold text-[#1b1b1b] shadow-sm transition hover:bg-[#b0e270]"
                >
                  Save Changes
                </button>
              </div>
            )}

            {activeTab === "security" && !securityAction && (
              <div className="rounded-[18px] bg-[#f4f4f4] p-1">
                <div className="mb-6 text-[22px] font-bold text-[#1b1b1b]">Security Settings</div>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={openPinReset}
                    className="flex w-full items-center justify-between rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-5 py-4 text-left text-[15px] font-medium text-[#1f1f1f] shadow-sm transition hover:bg-[#efefef]"
                  >
                    <span>Change Transaction PIN</span>
                    <span className="text-xl text-[#5a5a5a]">›</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSecurityAction("password")}
                    className="flex w-full items-center justify-between rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-5 py-4 text-left text-[15px] font-medium text-[#1f1f1f] shadow-sm transition hover:bg-[#efefef]"
                  >
                    <span>Reset Password</span>
                    <span className="text-xl text-[#5a5a5a]">›</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === "security" && securityAction === "pin" && (
              <div className="rounded-[18px] bg-[#f4f4f4] p-1">
                <div className="mb-2 text-[22px] font-bold text-[#1b1b1b]">Reset Transaction PIN</div>
                <p className="mb-6 text-sm text-[#5a5a5a]">
                  We&apos;ll send a verification code to the phone number on your wallet
                  {phoneNumber ? ` ending in ${phoneNumber.slice(-4)}` : ""}.
                </p>

                {pinResetSuccess ? (
                  <div className="space-y-5">
                    <p className="rounded-xl bg-green-50 p-4 text-sm text-green-800" role="status">
                      Your transaction PIN has been reset successfully.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSecurityAction(null)}
                      className="w-full rounded-xl bg-[#bfe788] px-6 py-4 text-center text-[17px] font-bold text-[#1b1b1b] shadow-sm transition hover:bg-[#b0e270]"
                    >
                      Back to Security Settings
                    </button>
                  </div>
                ) : (
                  <>
                    {!pinOtpSent ? (
                      <button
                        type="button"
                        onClick={handleSendPinOtp}
                        disabled={pinResetPending || !phoneNumber}
                        className="w-full rounded-xl bg-[#bfe788] px-6 py-4 text-center text-[17px] font-bold text-[#1b1b1b] shadow-sm transition hover:bg-[#b0e270] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {pinResetPending ? "Sending code..." : "Send Verification Code"}
                      </button>
                    ) : (
                      <form onSubmit={handleResetPin} className="space-y-5">
                        <label className="block text-[15px] font-medium text-[#2d2d2d]">
                          <span className="mb-2 block">6-digit verification code</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={pinOtp}
                            onChange={(event) => setPinOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            required
                            className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                          />
                        </label>
                        <label className="block text-[15px] font-medium text-[#2d2d2d]">
                          <span className="mb-2 block">New 6-digit PIN</span>
                          <input
                            type="password"
                            inputMode="numeric"
                            autoComplete="new-password"
                            maxLength={6}
                            value={newPin}
                            onChange={(event) => setNewPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            required
                            className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                          />
                        </label>
                        <label className="block text-[15px] font-medium text-[#2d2d2d]">
                          <span className="mb-2 block">Confirm new PIN</span>
                          <input
                            type="password"
                            inputMode="numeric"
                            autoComplete="new-password"
                            maxLength={6}
                            value={confirmPin}
                            onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            required
                            className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                          />
                        </label>
                        {pinResetError && (
                          <p className="text-sm text-red-600" role="alert">{pinResetError}</p>
                        )}
                        <button
                          type="submit"
                          disabled={pinResetPending || pinOtp.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6}
                          className="w-full rounded-xl bg-[#bfe788] px-6 py-4 text-center text-[17px] font-bold text-[#1b1b1b] shadow-sm transition hover:bg-[#b0e270] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {pinResetPending ? "Resetting PIN..." : "Reset PIN"}
                        </button>
                        <button
                          type="button"
                          onClick={handleSendPinOtp}
                          disabled={pinResetPending}
                          className="w-full text-sm font-medium text-[#1a4d42] underline disabled:opacity-60"
                        >
                          Resend verification code
                        </button>
                      </form>
                    )}
                    {pinResetError && !pinOtpSent && (
                      <p className="mt-4 text-sm text-red-600" role="alert">{pinResetError}</p>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "security" && securityAction === "password" && (
              <div className="rounded-[18px] bg-[#f4f4f4] p-1">
                <div className="mb-6 text-[22px] font-bold text-[#1b1b1b]">Reset Password</div>

                <div className="space-y-5">
                  {[
                    { label: "New Password", value: "New Password" },
                    { label: "Confirm New Password", value: "Confirm New Password" },
                  ].map((field) => (
                    <label key={field.label} className="block text-[15px] font-medium text-[#2d2d2d]">
                      <span className="mb-2 block">{field.label}</span>
                      <div className="relative">
                        <input
                          type="password"
                          value={field.value}
                          placeholder={field.value}
                          className="w-full rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] px-4 py-3 pr-12 text-[16px] text-[#1f1f1f] outline-none transition focus:border-[#1a4d42]"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5c5c5c]">◌</span>
                      </div>
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  className="mt-8 w-full rounded-xl bg-[#bfe788] px-6 py-4 text-center text-[17px] font-bold text-[#1b1b1b] shadow-sm transition hover:bg-[#b0e270]"
                >
                  Reset Password
                </button>
              </div>
            )}

            {activeTab === "legal" && (
              <div className="rounded-[18px] bg-[#f4f4f4] p-1">
                <div className="mb-6 text-[22px] font-bold text-[#1b1b1b]">Legal & Policy</div>
                <div className="rounded-xl border border-[#d9d9d9] bg-[#f7f7f7] p-5 text-[15px] text-[#4b4b4b]">
                  This section is reserved for policy and legal information.
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
