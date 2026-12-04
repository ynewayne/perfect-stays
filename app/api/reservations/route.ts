import axios from "axios";
import { NextResponse } from "next/server";

import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";
import { checkRateLimit } from "@/app/libs/rateLimit";

function normalizeMpesaPhone(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if ((digits.startsWith("07") || digits.startsWith("01")) && digits.length === 10) {
    return "254" + digits.slice(1);
  }
  return null;
}

async function initiateMpesaStk(params: {
  phone: string;
  amount: number;
  accountReference: string;
}) {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  const shortCode = process.env.MPESA_SHORTCODE;
  const passKey = process.env.MPESA_PASSKEY;
  const callbackUrl = process.env.MPESA_CALLBACK_URL;
  const baseUrl =
    process.env.MPESA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

  if (!key || !secret || !shortCode || !passKey || !callbackUrl) {
    return {
      configured: false,
      reference: `MPESA_PENDING_${Date.now()}`,
      message: "Reservation saved. Add MPESA_* env vars to trigger live STK Push.",
    };
  }

  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const tokenRes = await axios.get(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  );
  const accessToken = tokenRes.data.access_token;

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const timestamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

  const password = Buffer.from(`${shortCode}${passKey}${timestamp}`).toString(
    "base64"
  );

  const stkRes = await axios.post(
    `${baseUrl}/mpesa/stkpush/v1/processrequest`,
    {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.max(1, Math.round(params.amount)),
      PartyA: params.phone,
      PartyB: shortCode,
      PhoneNumber: params.phone,
      CallBackURL: callbackUrl,
      AccountReference: params.accountReference.slice(0, 12),
      TransactionDesc: "Perfect Stays Booking",
    },
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  return {
    configured: true,
    reference: stkRes.data.CheckoutRequestID || `MPESA_${Date.now()}`,
    message: "M-Pesa PIN prompt sent to your phone!",
  };
}

async function initiatePaystack(params: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
}) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return {
      configured: false,
      checkoutUrl: null,
      reference: params.reference,
      message: "Reservation saved. Add PAYSTACK_SECRET_KEY to redirect to Paystack.",
    };
  }

  const currency = process.env.PAYSTACK_CURRENCY || "KES";
  const res = await axios.post(
    "https://api.paystack.co/transaction/initialize",
    {
      email: params.email,
      amount: Math.max(100, Math.round(params.amount * 100)),
      currency,
      reference: params.reference,
      callback_url: params.callbackUrl,
    },
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
    }
  );

  return {
    configured: true,
    checkoutUrl: res.data?.data?.authorization_url || null,
    reference: res.data?.data?.reference || params.reference,
    message: "Redirecting to Paystack checkout...",
  };
}

async function initiateStripe(params: {
  listingTitle: string;
  amount: number;
  reservationId: string;
  origin: string;
}) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return {
      configured: false,
      checkoutUrl: null,
      reference: `STRIPE_PENDING_${params.reservationId}`,
      message: "Reservation saved. Add STRIPE_SECRET_KEY to redirect to Stripe Checkout.",
    };
  }

  const StripeMod = await import("stripe");
  const stripe = new StripeMod.default(secretKey);
  const currency = (process.env.STRIPE_CURRENCY || "usd").toLowerCase();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency,
          product_data: { name: `Perfect Stays — ${params.listingTitle}` },
          unit_amount: Math.max(50, Math.round(params.amount * 100)),
        },
        quantity: 1,
      },
    ],
    metadata: { reservationId: params.reservationId },
    success_url: `${params.origin}/trips?payment=success&reservationId=${params.reservationId}`,
    cancel_url: `${params.origin}/trips?payment=cancelled&reservationId=${params.reservationId}`,
  });

  return {
    configured: true,
    checkoutUrl: session.url,
    reference: session.id,
    message: "Redirecting to Stripe Checkout...",
  };
}

async function initiatePaypal(params: {
  amount: number;
  reservationId: string;
  origin: string;
}) {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const baseUrl =
    process.env.PAYPAL_ENV === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";
  const currency = (process.env.PAYPAL_CURRENCY || "USD").toUpperCase();

  if (!clientId || !clientSecret) {
    return {
      configured: false,
      checkoutUrl: null,
      reference: `PAYPAL_PENDING_${params.reservationId}`,
      message: "Reservation saved. Add PAYPAL_CLIENT_ID & PAYPAL_CLIENT_SECRET to redirect to PayPal.",
    };
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenRes = await axios.post(
    `${baseUrl}/v1/oauth2/token`,
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  const accessToken = tokenRes.data.access_token;
  const orderRes = await axios.post(
    `${baseUrl}/v2/checkout/orders`,
    {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.reservationId,
          amount: {
            currency_code: currency,
            value: Math.max(1, Number(params.amount)).toFixed(2),
          },
        },
      ],
      application_context: {
        return_url: `${params.origin}/trips?payment=paypal&reservationId=${params.reservationId}`,
        cancel_url: `${params.origin}/trips?payment=cancelled&reservationId=${params.reservationId}`,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  const approveLink = Array.isArray(orderRes.data?.links)
    ? orderRes.data.links.find((l: any) => l.rel === "approve")?.href
    : null;

  return {
    configured: true,
    checkoutUrl: approveLink || null,
    reference: orderRes.data?.id || `PAYPAL_${params.reservationId}`,
    message: "Redirecting to PayPal...",
  };
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`res:${currentUser.id}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many booking attempts. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await request.json();
  const {
    listingId,
    startDate,
    endDate,
    totalPrice,
    paymentProvider = "MPESA",
    mpesaPhone,
  } = body;

  if (!listingId || !startDate || !endDate || !totalPrice) {
    return NextResponse.json(
      { error: "Missing reservation details." },
      { status: 400 }
    );
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const provider = ["MPESA", "CARD", "PAYPAL", "PAYSTACK", "STRIPE"].includes(paymentProvider)
    ? paymentProvider
    : "MPESA";

  const parsedStart = new Date(startDate);
  const parsedEnd = new Date(endDate);
  if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
    return NextResponse.json({ error: "Invalid reservation dates." }, { status: 400 });
  }

  const existingOwnPending = await prisma.reservation.findFirst({
    where: {
      userId: currentUser.id,
      listingId,
      startDate: parsedStart,
      endDate: parsedEnd,
      paymentStatus: "PENDING",
    },
  });

  const overlapping = await prisma.reservation.findFirst({
    where: {
      listingId,
      ...(existingOwnPending ? { id: { not: existingOwnPending.id } } : {}),
      paymentStatus: { in: ["PENDING", "PAID"] },
      AND: [
        { startDate: { lt: parsedEnd } },
        { endDate: { gt: parsedStart } },
      ],
    },
  });

  if (overlapping) {
    return NextResponse.json(
      { error: "Those dates are already reserved. Please select different dates." },
      { status: 409 }
    );
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const nightCount = Math.max(1, Math.round((parsedEnd.getTime() - parsedStart.getTime()) / msPerDay));
  const computedTotalPrice = nightCount * listing.price;

  const reservation = existingOwnPending
    ? await prisma.reservation.update({
        where: { id: existingOwnPending.id },
        data: {
          totalPrice: computedTotalPrice,
          paymentProvider: provider,
        },
      })
    : await prisma.reservation.create({
        data: {
          userId: currentUser.id,
          listingId,
          startDate: parsedStart,
          endDate: parsedEnd,
          totalPrice: computedTotalPrice,
          paymentProvider: provider,
          paymentStatus: "PENDING",
        },
      });

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    request.headers.get("origin") ||
    "http://localhost:3000";

  let paymentResult: {
    configured: boolean;
    checkoutUrl?: string | null;
    reference: string;
    message: string;
  };

  if (provider === "MPESA") {
    const normalizedPhone = normalizeMpesaPhone(mpesaPhone || currentUser.phone || "");
    if (!normalizedPhone && process.env.MPESA_CONSUMER_KEY) {
      return NextResponse.json(
        { error: "Enter a valid M-Pesa phone number (e.g. 254712345678)." },
        { status: 400 }
      );
    }
    paymentResult = await initiateMpesaStk({
      phone: normalizedPhone || "254708374149",
      amount: computedTotalPrice,
      accountReference: reservation.id,
    });
  } else if (provider === "PAYPAL") {
    paymentResult = await initiatePaypal({
      amount: computedTotalPrice,
      reservationId: reservation.id,
      origin,
    });
  } else if (provider === "CARD") {
    paymentResult = process.env.STRIPE_SECRET_KEY
      ? await initiateStripe({
          listingTitle: listing.title,
          amount: computedTotalPrice,
          reservationId: reservation.id,
          origin,
        })
      : await initiatePaystack({
          email: currentUser.email || "guest@perfectstays.africa",
          amount: computedTotalPrice,
          reference: `CARD_${reservation.id}_${Date.now()}`,
          callbackUrl: `${origin}/trips?payment=card&reservationId=${reservation.id}`,
        });
  } else if (provider === "PAYSTACK") {
    paymentResult = await initiatePaystack({
      email: currentUser.email || "guest@perfectstays.africa",
      amount: computedTotalPrice,
      reference: `PS_${reservation.id}_${Date.now()}`,
      callbackUrl: `${origin}/trips?payment=paystack&reservationId=${reservation.id}`,
    });
  } else {
    paymentResult = await initiateStripe({
      listingTitle: listing.title,
      amount: computedTotalPrice,
      reservationId: reservation.id,
      origin,
    });
  }

  await prisma.reservation.update({
    where: { id: reservation.id },
    data: { paymentReference: paymentResult.reference },
  });

  return NextResponse.json({
    reservationId: reservation.id,
    paymentProvider: provider,
    paymentReference: paymentResult.reference,
    checkoutUrl: paymentResult.checkoutUrl || null,
    message: paymentResult.message,
  });
}
