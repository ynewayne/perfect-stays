import axios from "axios";
import { NextResponse } from "next/server";
import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { orderId, reservationId } = await request.json();
  if (!orderId || !reservationId) {
    return NextResponse.json(
      { error: "orderId and reservationId are required." },
      { status: 400 }
    );
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const baseUrl =
    process.env.PAYPAL_ENV === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  if (!clientId || !clientSecret) {
    await prisma.reservation.updateMany({
      where: { id: reservationId, userId: currentUser.id },
      data: { paymentStatus: "PAID", paymentReference: orderId },
    });
    return NextResponse.json({ status: "COMPLETED", simulated: true });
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
  const captureRes = await axios.post(
    `${baseUrl}/v2/checkout/orders/${orderId}/capture`,
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  const status = captureRes.data?.status;
  if (status === "COMPLETED") {
    await prisma.reservation.updateMany({
      where: { id: reservationId, userId: currentUser.id },
      data: { paymentStatus: "PAID", paymentReference: orderId },
    });
  }

  return NextResponse.json({ status, data: captureRes.data });
}
