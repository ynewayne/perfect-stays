import crypto from "crypto";
import { NextResponse } from "next/server";
import prisma from "@/app/libs/prismadb";

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const signature = request.headers.get("x-paystack-signature") || "";
  const rawBody = await request.text();

  if (secret) {
    const expected = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  const event = JSON.parse(rawBody || "{}");
  if (event?.event === "charge.success") {
    const reference = event?.data?.reference;
    const reservationId = event?.data?.metadata?.reservationId;

    if (reservationId) {
      await prisma.reservation.updateMany({
        where: { id: String(reservationId) },
        data: {
          paymentStatus: "PAID",
          ...(reference ? { paymentReference: String(reference) } : {}),
        },
      });
    } else if (reference) {
      await prisma.reservation.updateMany({
        where: { paymentReference: String(reference) },
        data: { paymentStatus: "PAID" },
      });
    }
  }

  return NextResponse.json({ received: true });
}
