import { NextResponse } from "next/server";
import prisma from "@/app/libs/prismadb";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature") || "";
  const rawBody = await request.text();

  if (!secretKey || !webhookSecret) {
    return NextResponse.json({ received: true, skipped: true });
  }

  try {
    const StripeMod = await import("stripe");
    const stripe = new StripeMod.default(secretKey);
    const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    if (event.type === "checkout.session.completed") {
      const session: any = event.data.object;
      const reservationId = session?.metadata?.reservationId;

      if (reservationId) {
        await prisma.reservation.updateMany({
          where: { id: String(reservationId) },
          data: {
            paymentStatus: "PAID",
            paymentReference: session.id || undefined,
          },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: `Webhook error: ${err.message}` },
      { status: 400 }
    );
  }
}
