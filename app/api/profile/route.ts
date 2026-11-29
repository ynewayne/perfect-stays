import { NextResponse } from "next/server";

import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";
import { checkRateLimit } from "@/app/libs/rateLimit";

export async function PATCH(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`profile:${currentUser.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await request.json();
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const verify = Boolean(body.verify);

  if (!rawPhone) {
    return NextResponse.json(
      { error: "Please provide a valid phone number." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: currentUser.id },
    data: {
      phone: rawPhone,
      phoneVerified: verify ? true : currentUser.phoneVerified,
    },
  });

  return NextResponse.json({
    id: updated.id,
    phone: updated.phone,
    phoneVerified: updated.phoneVerified,
  });
}
