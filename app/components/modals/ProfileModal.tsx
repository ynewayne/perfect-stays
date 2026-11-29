"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";

import { SafeUser } from "@/app/types";
import useProfileModal from "@/app/hooks/useProfileModal";
import Modal from "./Modal";
import Heading from "../Heading";

interface ProfileModalProps {
  currentUser?: SafeUser | null;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ currentUser }) => {
  const router = useRouter();
  const profileModal = useProfileModal();

  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setPhone(currentUser?.phone || "");
  }, [currentUser?.phone]);

  const onSubmit = () => {
    const clean = phone.trim();
    if (!clean) {
      toast.error("Please enter your mobile number.");
      return;
    }

    setIsLoading(true);
    axios
      .patch("/api/profile", {
        phone: clean,
        verify: true,
      })
      .then(() => {
        toast.success("Phone saved and verified!");
        profileModal.onClose();
        router.refresh();
      })
      .catch((err) => {
        toast.error(err?.response?.data?.error || "Could not update phone.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const bodyContent = (
    <div className="flex flex-col gap-5">
      <Heading
        title="Arrival & M-Pesa Contact"
        subtitle="Keep a verified number on file for smooth host check-in and instant M-Pesa checkout"
      />

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Mobile Number (e.g. 254712345678)
        </label>
        <input
          type="tel"
          disabled={isLoading}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="254712345678"
          className="
            w-full px-3.5 py-2.5 rounded-lg border border-neutral-300
            text-sm outline-none focus:border-neutral-900 transition
          "
        />
      </div>

      <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 flex items-center justify-between">
        <span>Verification status</span>
        <span
          className={
            "px-2.5 py-0.5 rounded-full font-semibold " +
            (currentUser?.phoneVerified
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800")
          }
        >
          {currentUser?.phoneVerified ? "Phone Verified" : "Not Verified Yet"}
        </span>
      </div>
    </div>
  );

  return (
    <Modal
      disabled={isLoading}
      isOpen={profileModal.isOpen}
      title="Profile & Phone Verification"
      actionLabel="Save & Verify Phone"
      onClose={profileModal.onClose}
      onSubmit={onSubmit}
      body={bodyContent}
    />
  );
};

export default ProfileModal;
