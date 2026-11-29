import { NextResponse } from "next/server";
import prisma from "@/app/libs/prismadb";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const stkCallback = payload?.Body?.stkCallback;

    if (!stkCallback?.CheckoutRequestID) {
      return NextResponse.json({ received: true });
    }

    const checkoutRequestId = String(stkCallback.CheckoutRequestID);
    const resultCode = Number(stkCallback.ResultCode);
    const newStatus = resultCode === 0 ? "PAID" : "FAILED";

    await prisma.reservation.updateMany({
      where: { paymentReference: checkoutRequestId },
      data: { paymentStatus: newStatus },
    });

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Processed" });
  }
}
