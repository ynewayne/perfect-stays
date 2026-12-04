"use client";

import { Range } from "react-date-range";
import Link from "next/link";

import Button from "../Button";
import Calendar from "../inputs/Calendar";

export type PaymentMethod = "MPESA" | "CARD" | "PAYPAL" | "PAYSTACK";

interface ListingReservationProps {
  listingId: string;
  price: number;
  dateRange: Range;
  totalPrice: number;
  numberOfNights: number;
  onChangeDate: (value: Range) => void;
  onSubmit: () => void;
  disabled?: boolean;
  disabledDates: Date[];
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  mpesaPhone: string;
  onChangeMpesaPhone: (phone: string) => void;
}

const ListingReservation: React.FC<ListingReservationProps> = ({
  listingId,
  price,
  dateRange,
  totalPrice,
  numberOfNights,
  onChangeDate,
  onSubmit,
  disabled,
  disabledDates,
  paymentMethod,
  onChangePaymentMethod,
  mpesaPhone,
  onChangeMpesaPhone,
}) => {
  const methods: { id: PaymentMethod; label: string; hint: string }[] = [
    { id: "MPESA", label: "M-Pesa", hint: "STK Push PIN prompt" },
    { id: "CARD", label: "Visa / Mastercard", hint: "Global & local cards" },
    { id: "PAYPAL", label: "PayPal", hint: "PayPal wallet & balance" },
    { id: "PAYSTACK", label: "Paystack", hint: "Bank, card & mobile" },
  ];

  return (
    <div
      className="
        bg-white
        rounded-xl
        border-[1px]
        border-neutral-200
        overflow-hidden
      "
    >
      <div
        className="
          flex flex-row items-center gap-1 p-4
        "
      >
        <div className="text-2xl font-semibold">$ {price}</div>
        <div className="font-light text-neutral-600">night</div>
      </div>
      <hr />
      <Calendar
        value={dateRange}
        disabledDates={disabledDates}
        onChange={(value) => onChangeDate(value.selection)}
      />
      <hr />
      <div className="flex flex-col gap-2 p-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-neutral-600">
            $ {price} × {numberOfNights} {numberOfNights === 1 ? "night" : "nights"}
          </span>
          <span className="font-medium text-neutral-800">$ {totalPrice}</span>
        </div>
        <div className="flex items-center justify-between gap-3 text-neutral-600">
          <span>Cleaning and service fees</span>
          <span>None listed</span>
        </div>
        <p className="text-xs leading-relaxed text-neutral-500">
          Cancellation terms have not been provided for this stay. Please{" "}
          <Link
            href={`/listings/${listingId}#contact-host`}
            className="font-medium text-neutral-800 underline underline-offset-2"
          >
            confirm them with the host
          </Link>{" "}
          before booking.
        </p>
      </div>
      <hr />
      <div className="p-4 flex flex-col gap-2.5">
        <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Choose payment method
        </div>
        <div className="grid grid-cols-2 gap-2">
          {methods.map((m) => {
            const selected = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={disabled}
                onClick={() => onChangePaymentMethod(m.id)}
                className={
                  "p-2.5 rounded-lg border text-left transition cursor-pointer " +
                  (selected
                    ? "border-accent-500 bg-accent-500 text-white"
                    : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-500")
                }
              >
                <div className="text-xs font-semibold">{m.label}</div>
                <div
                  className={
                    "text-[10px] leading-tight mt-0.5 " +
                    (selected ? "text-neutral-300" : "text-neutral-500")
                  }
                >
                  {m.hint}
                </div>
              </button>
            );
          })}
        </div>

        {paymentMethod === "MPESA" && (
          <div className="mt-1 flex flex-col gap-1">
            <label className="text-xs font-medium text-neutral-600">
              M-Pesa Number (2547XXXXXXXX)
            </label>
            <input
              type="tel"
              disabled={disabled}
              value={mpesaPhone}
              onChange={(e) => onChangeMpesaPhone(e.target.value)}
              placeholder="254712345678"
              className="
                w-full px-3 py-2 rounded-lg border border-neutral-300
                text-sm outline-none focus:border-neutral-800
              "
            />
          </div>
        )}
      </div>
      <hr />
      <div className="p-4">
        <Button
          disabled={disabled}
          label={
            paymentMethod === "MPESA"
              ? "Pay with M-Pesa & Reserve"
              : paymentMethod === "CARD"
              ? "Pay with Visa / Mastercard"
              : paymentMethod === "PAYPAL"
              ? "Continue with PayPal"
              : "Continue with Paystack"
          }
          onClick={onSubmit}
        />
      </div>
      <hr />
      <div
        className="
          p-4
          flex
          flex-row
          items-center
          justify-between
          font-semibold
          text-lg
        "
      >
        <div>Total</div>
        <div>$ {totalPrice}</div>
      </div>
      <div className="px-4 pb-3.5 text-[11px] text-neutral-400">
        Local guides, rides & nearby spots can be explored gently after booking.
      </div>
    </div>
  );
};

export default ListingReservation;
