"use client";

import Link from "next/link";
import axios from "axios";
import { useState } from "react";
import { toast } from "react-hot-toast";

import { SafeArrivalDetails } from "@/app/types";

interface ArrivalDetailsProps {
  listingId: string;
  details: SafeArrivalDetails | null;
  isHost: boolean;
}

interface ArrivalForm {
  arrivalNotes: string;
  accessNotes: string;
  pinLatitude: string;
  pinLongitude: string;
  wifiNetwork: string;
  wifiPassword: string;
  powerNotes: string;
}

const emptyForm: ArrivalForm = {
  arrivalNotes: "",
  accessNotes: "",
  pinLatitude: "",
  pinLongitude: "",
  wifiNetwork: "",
  wifiPassword: "",
  powerNotes: "",
};

function toForm(details: SafeArrivalDetails | null): ArrivalForm {
  if (!details) return emptyForm;

  return {
    arrivalNotes: details.arrivalNotes || "",
    accessNotes: details.accessNotes || "",
    pinLatitude: details.pinLatitude?.toString() || "",
    pinLongitude: details.pinLongitude?.toString() || "",
    wifiNetwork: details.wifiNetwork || "",
    wifiPassword: details.wifiPassword || "",
    powerNotes: details.powerNotes || "",
  };
}

const ArrivalDetails: React.FC<ArrivalDetailsProps> = ({
  listingId,
  details: initialDetails,
  isHost,
}) => {
  const [details, setDetails] = useState(initialDetails);
  const [form, setForm] = useState<ArrivalForm>(() => toForm(initialDetails));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const updateField = (key: keyof ArrivalForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const saveDetails = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const latitude = form.pinLatitude.trim() ? Number(form.pinLatitude) : null;
    const longitude = form.pinLongitude.trim() ? Number(form.pinLongitude) : null;

    if (
      (latitude !== null && !Number.isFinite(latitude)) ||
      (longitude !== null && !Number.isFinite(longitude)) ||
      (latitude === null) !== (longitude === null)
    ) {
      toast.error("Enter both map coordinates, or leave both blank.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await axios.patch(`/api/listings/${listingId}/arrival`, {
        ...form,
        pinLatitude: latitude,
        pinLongitude: longitude,
      });
      setDetails(response.data);
      setForm(toForm(response.data));
      setIsEditing(false);
      toast.success("Arrival details saved.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not save arrival details.");
    } finally {
      setIsSaving(false);
    }
  };

  const copyCoordinates = async () => {
    if (details?.pinLatitude == null || details.pinLongitude == null) return;

    try {
      await navigator.clipboard.writeText(
        `${details.pinLatitude}, ${details.pinLongitude}`
      );
      toast.success("Coordinates copied.");
    } catch {
      toast.error("Could not copy coordinates on this device.");
    }
  };

  const hasGuestDetails = Boolean(
    details?.arrivalNotes ||
      details?.accessNotes ||
      details?.wifiNetwork ||
      details?.wifiPassword ||
      details?.powerNotes ||
      (details?.pinLatitude != null && details.pinLongitude != null)
  );

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">
            Arrival details
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            {isHost
              ? "Share the practical details your guests need before they arrive."
              : "Keep these details handy for the day of your stay."}
          </p>
        </div>
        {isHost && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setForm(toForm(details));
              setIsEditing(true);
            }}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {hasGuestDetails ? "Edit details" : "Add details"}
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={saveDetails} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
            Arrival instructions
            <textarea
              rows={3}
              value={form.arrivalNotes}
              onChange={(event) => updateField("arrivalNotes", event.target.value)}
              placeholder="Check-in time, who to meet, or what to do on arrival"
              className="rounded-lg border border-neutral-300 bg-white p-3 font-normal outline-none focus:border-neutral-800"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
            Gate and access notes
            <textarea
              rows={3}
              value={form.accessNotes}
              onChange={(event) => updateField("accessNotes", event.target.value)}
              placeholder="Entrance, gate, key, or access instructions"
              className="rounded-lg border border-neutral-300 bg-white p-3 font-normal outline-none focus:border-neutral-800"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
              Map latitude
              <input
                inputMode="decimal"
                value={form.pinLatitude}
                onChange={(event) => updateField("pinLatitude", event.target.value)}
                placeholder="-1.2921"
                className="rounded-lg border border-neutral-300 p-3 font-normal outline-none focus:border-neutral-800"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
              Map longitude
              <input
                inputMode="decimal"
                value={form.pinLongitude}
                onChange={(event) => updateField("pinLongitude", event.target.value)}
                placeholder="36.8219"
                className="rounded-lg border border-neutral-300 p-3 font-normal outline-none focus:border-neutral-800"
              />
            </label>
          </div>
          <p className="-mt-2 text-xs text-neutral-500">
            These coordinates are only shared with guests who have a reservation.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
              Wi-Fi network
              <input
                value={form.wifiNetwork}
                onChange={(event) => updateField("wifiNetwork", event.target.value)}
                className="rounded-lg border border-neutral-300 p-3 font-normal outline-none focus:border-neutral-800"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
              Wi-Fi password
              <input
                value={form.wifiPassword}
                onChange={(event) => updateField("wifiPassword", event.target.value)}
                className="rounded-lg border border-neutral-300 p-3 font-normal outline-none focus:border-neutral-800"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
            Power notes
            <textarea
              rows={2}
              value={form.powerNotes}
              onChange={(event) => updateField("powerNotes", event.target.value)}
              placeholder="Backup power, switches, or anything guests should know"
              className="rounded-lg border border-neutral-300 bg-white p-3 font-normal outline-none focus:border-neutral-800"
            />
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setForm(toForm(details));
                setIsEditing(false);
              }}
              className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Save arrival details"}
            </button>
          </div>
        </form>
      ) : hasGuestDetails ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {details?.arrivalNotes && (
            <Detail label="Arrival instructions" value={details.arrivalNotes} />
          )}
          {details?.accessNotes && (
            <Detail label="Gate and access" value={details.accessNotes} />
          )}
          {(details?.wifiNetwork || details?.wifiPassword) && (
            <Detail
              label="Wi-Fi"
              value={[
                details.wifiNetwork ? `Network: ${details.wifiNetwork}` : null,
                details.wifiPassword ? `Password: ${details.wifiPassword}` : null,
              ]
                .filter(Boolean)
                .join("\n")}
            />
          )}
          {details?.powerNotes && (
            <Detail label="Power" value={details.powerNotes} />
          )}
          {details?.pinLatitude != null && details.pinLongitude != null && (
            <div className="flex flex-col gap-2 rounded-lg bg-neutral-50 p-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                Map pin
              </span>
              <span className="text-sm text-neutral-800">
                {details.pinLatitude}, {details.pinLongitude}
              </span>
              <div className="flex flex-wrap gap-3 text-sm font-medium">
                <button
                  type="button"
                  onClick={copyCoordinates}
                  className="text-accent-600 underline underline-offset-2"
                >
                  Copy coordinates
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${details.pinLatitude},${details.pinLongitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-600 underline underline-offset-2"
                >
                  Open map
                </a>
              </div>
            </div>
          )}
          {!isHost && (
            <Link
              href={`/listings/${listingId}#contact-host`}
              className="self-start text-sm font-medium text-accent-600 underline underline-offset-2"
            >
              Message your host
            </Link>
          )}
        </div>
      ) : (
        <p className="text-sm text-neutral-600">
          {isHost
            ? "Add arrival notes, access instructions, Wi-Fi, power, and a map pin for your guests."
            : "Your host has not shared arrival details yet. You can message them to ask for what you need."}
        </p>
      )}
    </section>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1 rounded-lg bg-neutral-50 p-3">
    <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
      {label}
    </span>
    <span className="whitespace-pre-line text-sm leading-relaxed text-neutral-800">
      {value}
    </span>
  </div>
);

export default ArrivalDetails;
