import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { AuthProvider } from "@/modules/authentication/AuthContext";
import { WorkspaceProvider, type AppModuleTheme } from "@/context/WorkspaceContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { ToastProvider } from "@/context/ToastContext";
import { NavigationProvider } from "@/context/NavigationContext";
import { AppTitleManager } from "@/components/common/AppTitleManager";
import { CapacitorBridge } from "@/components/common/CapacitorBridge";
import { SiteScripts } from "@/components/seo/SiteScripts";
import { UpgradePlanModal } from "@/components/common/UpgradePlanModal";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://myvello.app"
  ),
  title: {
    default: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents in One Place",
    template: "%s | MyVello app",
  },
  description:
    "Private personal and family platform to track loan EMIs, vehicle RC & insurance expiries, recurring subscriptions, and important documents with timely reminders.",
  keywords: [
    "EMI tracker app India",
    "loan EMI reminder",
    "vehicle insurance expiry reminder",
    "PUC expiry tracker",
    "family document vault",
    "subscription tracker India",
    "MyVello app",
  ],
  applicationName: "MyVello app",
  manifest: "/manifest.json",
  alternates: {
    canonical: "https://myvello.app",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MyVello",
  },
  icons: {
    icon: [
      { url: "/images/favicon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=2", sizes: "16x16", type: "image/png" },
      { url: "/icons/icon-192x192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/images/favicon.svg?v=2",
  },
  openGraph: {
    title: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents",
    description:
      "Private personal and family platform for EMIs, loan schedules, vehicle renewals, subscriptions, and important document expiries.",
    url: "https://myvello.app",
    siteName: "MyVello app",
    images: [
      {
        url: "/images/og.jpg",
        width: 1200,
        height: 630,
        alt: "MyVello app — Your Life. Your Records. One Place.",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MyVello app — Track EMIs, Vehicles, Subscriptions & Documents",
    description:
      "Private personal and family platform for EMIs, loan schedules, vehicle renewals, subscriptions, and important document expiries.",
    images: ["/images/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#EDF8F2",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get("myvello_module_theme")?.value;
  const initialModuleTheme: AppModuleTheme | undefined =
    rawTheme === "vehicle" ||
    rawTheme === "emi" ||
    rawTheme === "subscription" ||
    rawTheme === "document" ||
    rawTheme === "dashboard"
      ? rawTheme
      : undefined;

  const bodyBgClass =
    initialModuleTheme === "subscription"
      ? "bg-[#F3EFFC]"
      : initialModuleTheme === "document"
      ? "bg-[#FFFCF5]"
      : initialModuleTheme === "vehicle"
      ? "bg-[#FDF6F7]"
      : initialModuleTheme === "dashboard"
      ? "bg-[#FDFBF7]"
      : "bg-[#EDF8F2]";
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable} h-full bg-[#EDF8F2]`}>
      <head>
        <meta name="theme-color" content="#EDF8F2" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="msapplication-navbutton-color" content="#EDF8F2" />
        <meta name="apple-mobile-web-app-title" content="Myvello" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var token = localStorage.getItem('myvello_token');
                if (token && !document.cookie.includes('myvello_token=')) {
                  var maxAge = 315360000;
                  var expires = new Date(Date.now() + maxAge * 1000).toUTCString();
                  document.cookie = 'myvello_token=' + encodeURIComponent(token) + '; path=/; max-age=' + maxAge + '; expires=' + expires + '; SameSite=Lax';
                }

                // If running in installed mobile app mode (standalone) on root path '/' or '/install', immediately bypass landing page
                if (window.location.pathname === '/' || window.location.pathname === '/install') {
                  var isApp = window.matchMedia('(display-mode: standalone)').matches ||
                              window.matchMedia('(display-mode: minimal-ui)').matches ||
                              window.navigator.standalone === true;
                  if (isApp) {
                    window.location.replace(token ? '/dashboard' : '/register');
                  }
                }
              } catch (e) {}

              // Prevent iOS Safari auto-zoom on input focus while maintaining standard sleek text size
              if (typeof window !== 'undefined') {
                document.addEventListener('touchstart', function(e) {
                  var t = e.target;
                  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
                    if (t.type !== 'checkbox' && t.type !== 'radio' && t.type !== 'range' && t.type !== 'button' && t.type !== 'submit') {
                      var prev = t.style.fontSize;
                      t.style.fontSize = '16px';
                      setTimeout(function() {
                        t.style.fontSize = prev;
                      }, 100);
                    }
                  }
                }, { passive: true });
              }
              // Register background service worker for lock-screen push notifications
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function() {});
                });
              }
            `,
          }}
        />
      </head>
      <body className={`min-h-full flex flex-col font-sans ${bodyBgClass} text-slate-900 antialiased selection:bg-indigo-500 selection:text-white`}>
        <AuthProvider>
          <WorkspaceProvider initialModuleTheme={initialModuleTheme}>
            <ToastProvider>
              <NavigationProvider>
                <NotificationProvider>
                  <AppTitleManager />
                  <CapacitorBridge />
                  <SiteScripts />
                  <UpgradePlanModal />
                  {children}
                </NotificationProvider>
              </NavigationProvider>
            </ToastProvider>
          </WorkspaceProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
