import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

import Navbar from "./components/navbar/Navbar";
import ToasterProvider from "./providers/ToasterProvider";
import RegisterModal from "./components/modals/RegisterModal";
import LoginModal from "./components/modals/LoginModal";
import RentModal from "./components/modals/RentModal";
import SearchModal from "./components/modals/SearchModal";
import ProfileModal from "./components/modals/ProfileModal";
import getCurrentUser from "./actions/getCurrentUser";
import ClientOnly from "./components/ClientOnly";

const font = Nunito({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Perfect Stays",
  description:
    "Thoughtfully kept stays for slower mornings, coastal breaks, and time well spent.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentUser = await getCurrentUser();

  return (
    <html lang="en">
      <body className={font.className}>
        <ClientOnly>
          <ToasterProvider />
          <LoginModal />
          <RegisterModal />
          <RentModal />
          <SearchModal />
          <ProfileModal currentUser={currentUser} />
          <Navbar currentUser={currentUser} />
        </ClientOnly>
        <main className="min-w-0 overflow-x-clip pb-20 pt-28">{children}</main>
      </body>
    </html>
  );
}
