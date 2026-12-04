import { NextResponse } from "next/server";

import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";

interface RouteParams {
  params: Promise<{ listingId: string }>;
}

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  return trimmed.length <= maxLength ? trimmed || null : undefined;
}

function coordinate(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to view arrival details." }, { status: 401 });
  }

  const { listingId } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, userId: true },
  });

  if (!listing) {
    return NextResponse.json({ error: "Stay not found." }, { status: 404 });
  }

  const isOwner = listing.userId === currentUser.id;
  const reservation = isOwner
    ? null
    : await prisma.reservation.findFirst({
        where: {
          listingId,
          userId: currentUser.id,
          paymentStatus: { in: ["PENDING", "PAID"] },
          endDate: { gte: new Date() },
        },
        select: { id: true },
      });

  if (!isOwner && !reservation) {
    return NextResponse.json({ error: "Arrival details are for booked guests." }, { status: 403 });
  }

  const details = await prisma.listingAccessDetails.findUnique({
    where: { listingId },
  });

  return NextResponse.json(
    details
      ? {
          id: details.id,
          arrivalNotes: details.arrivalNotes,
          accessNotes: details.accessNotes,
          pinLatitude: details.pinLatitude,
          pinLongitude: details.pinLongitude,
          wifiNetwork: details.wifiNetwork,
          wifiPassword: details.wifiPassword,
          powerNotes: details.powerNotes,
          updatedAt: details.updatedAt.toISOString(),
        }
      : null
  );
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to update arrival details." }, { status: 401 });
  }

  const { listingId } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, userId: true },
  });

  if (!listing) {
    return NextResponse.json({ error: "Stay not found." }, { status: 404 });
  }

  if (listing.userId !== currentUser.id) {
    return NextResponse.json({ error: "Only the host can update arrival details." }, { status: 403 });
  }

  const body = await request.json();
  const arrivalNotes = optionalText(body?.arrivalNotes, 4000);
  const accessNotes = optionalText(body?.accessNotes, 4000);
  const wifiNetwork = optionalText(body?.wifiNetwork, 120);
  const wifiPassword = optionalText(body?.wifiPassword, 256);
  const powerNotes = optionalText(body?.powerNotes, 2000);
  const pinLatitude = coordinate(body?.pinLatitude);
  const pinLongitude = coordinate(body?.pinLongitude);

  if (
    arrivalNotes === undefined ||
    accessNotes === undefined ||
    wifiNetwork === undefined ||
    wifiPassword === undefined ||
    powerNotes === undefined ||
    pinLatitude === undefined ||
    pinLongitude === undefined ||
    (pinLatitude !== null && (pinLatitude < -90 || pinLatitude > 90)) ||
    (pinLongitude !== null && (pinLongitude < -180 || pinLongitude > 180)) ||
    ((pinLatitude === null) !== (pinLongitude === null))
  ) {
    return NextResponse.json(
      { error: "Check the arrival notes, Wi-Fi details, and map coordinates." },
      { status: 400 }
    );
  }

  const details = await prisma.listingAccessDetails.upsert({
    where: { listingId },
    create: {
      listingId,
      arrivalNotes,
      accessNotes,
      pinLatitude,
      pinLongitude,
      wifiNetwork,
      wifiPassword,
      powerNotes,
    },
    update: {
      arrivalNotes,
      accessNotes,
      pinLatitude,
      pinLongitude,
      wifiNetwork,
      wifiPassword,
      powerNotes,
    },
  });

  return NextResponse.json({
    id: details.id,
    arrivalNotes: details.arrivalNotes,
    accessNotes: details.accessNotes,
    pinLatitude: details.pinLatitude,
    pinLongitude: details.pinLongitude,
    wifiNetwork: details.wifiNetwork,
    wifiPassword: details.wifiPassword,
    powerNotes: details.powerNotes,
    updatedAt: details.updatedAt.toISOString(),
  });
}
