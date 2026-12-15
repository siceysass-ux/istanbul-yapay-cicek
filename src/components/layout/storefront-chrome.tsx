"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { SocialProof } from "@/components/marketing/social-proof";
import { ExitIntentModal } from "@/components/marketing/exit-intent-modal";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { MobileNav } from "@/components/layout/mobile-nav";
import { CookieBanner } from "@/components/legal/cookie-banner";
import { ScrollProgress } from "@/components/shared/scroll-progress";
import { FlyingCart } from "@/components/shared/flying-cart";
import type { HeaderNavItem } from "@/lib/header-nav";
import type { SellerInfo } from "@/lib/seller";

export function StorefrontChrome({
  children,
  socialProofEnabled = true,
  headerNavItems = [],
  seller,
}: {
  children: React.ReactNode;
  socialProofEnabled?: boolean;
  headerNavItems?: HeaderNavItem[];
  seller?: SellerInfo;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <ScrollProgress />
      <Header navItems={headerNavItems} />
      <main className="min-h-screen">{children}</main>
      <Footer seller={seller} />
      <CartDrawer />
      {socialProofEnabled && <SocialProof />}
      <ExitIntentModal />
      <WhatsAppButton />
      <MobileNav />
      <CookieBanner />
      <FlyingCart />
    </>
  );
}
