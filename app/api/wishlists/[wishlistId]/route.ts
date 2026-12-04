import { NextResponse } from "next/server";

import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";

interface RouteParams {
  params: Promise<{ wishlistId: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to update this collection." }, { status: 401 });
  }

  const { wishlistId } = await params;
  const body = await request.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name || name.length > 48) {
    return NextResponse.json(
      { error: "Enter a collection name of 1 to 48 characters." },
      { status: 400 }
    );
  }

  const result = await prisma.wishlist.updateMany({
    where: { id: wishlistId, userId: currentUser.id },
    data: { name },
  });

  if (!result.count) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  return NextResponse.json({ id: wishlistId, name });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to delete this collection." }, { status: 401 });
  }

  const { wishlistId } = await params;
  const result = await prisma.wishlist.deleteMany({
    where: { id: wishlistId, userId: currentUser.id },
  });

  if (!result.count) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
