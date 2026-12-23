"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { OmniCapture, syncAndroidCapturedEvents } from "@/lib/androidCapture";
import { useAppNavigation } from "@/context/NavigationContext";

export function CapacitorBridge() {
  const pathname = usePathname();
  const { goBack } = useAppNavigation();

  const pathnameRef = useRef(pathname);
  const goBackRef = useRef(goBack);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    goBackRef.current = goBack;
  }, [goBack]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let isDisposed = false;
    const listenerHandles: Array<{ remove: () => Promise<void> }> = [];

    // Detect if running inside native Capacitor Android/iOS shell
    import("@capacitor/core")
      .then(({ Capacitor }) => {
        if (isDisposed || !Capacitor.isNativePlatform()) return;

        document.documentElement.classList.add("capacitor-native");

        // 1. Configure Native Status Bar (Mint background with dark icons, no webview overlap)
        import("@capacitor/status-bar").then(async ({ StatusBar, Style }) => {
          try {
            await StatusBar.setOverlaysWebView({ overlay: false });
            await StatusBar.setBackgroundColor({ color: "#EDF8F2" });
            await StatusBar.setStyle({ style: Style.Dark });
          } catch (e) {
            console.warn("StatusBar setup error:", e);
          }
        });

        // 2. Hide Native Splash Screen smoothly once UI renders
        import("@capacitor/splash-screen").then(({ SplashScreen }) => {
          SplashScreen.hide().catch(() => {});
        });

        // 3. Android Hardware Back Button & Gesture Navigation (registered once, never leaked)
        import("@capacitor/app").then(({ App }) => {
          App.addListener("backButton", () => {
            const openModals = document.querySelectorAll(
              "[role='dialog'], .fixed.inset-0.z-50"
            );
            if (openModals.length > 0) {
              window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "Escape", code: "Escape" })
              );
              return;
            }

            const currentPath = pathnameRef.current || "/";
            const isMainPage =
              currentPath === "/emis" ||
              currentPath === "/dashboard" ||
              currentPath === "/";

            if (isMainPage) {
              App.exitApp();
            } else {
              goBackRef.current();
            }
          })
            .then((handle) => {
              if (isDisposed) {
                handle.remove().catch(() => {});
              } else {
                listenerHandles.push(handle);
              }
            })
            .catch(() => {});

          App.addListener("appStateChange", ({ isActive }) => {
            if (isActive) {
              syncAndroidCapturedEvents()
                .then((count) => {
                  if (count > 0) {
                    window.dispatchEvent(
                      new CustomEvent("myvello:smart-discoveries-updated")
                    );
                  }
                })
                .catch(() => {});
            }
          })
            .then((handle) => {
              if (isDisposed) {
                handle.remove().catch(() => {});
              } else {
                listenerHandles.push(handle);
              }
            })
            .catch(() => {});
        });

        // 4. Sync On-Device Financial Notifications & listen for real-time captures
        syncAndroidCapturedEvents().catch(() => {});
        OmniCapture.addListener("onFinancialEventDetected", () => {
          syncAndroidCapturedEvents()
            .then((count) => {
              if (count > 0) {
                window.dispatchEvent(
                  new CustomEvent("myvello:smart-discoveries-updated")
                );
              }
            })
            .catch(() => {});
        })
          .then((handle) => {
            if (isDisposed) {
              handle.remove().catch(() => {});
            } else {
              listenerHandles.push(handle);
            }
          })
          .catch(() => {});
      })
      .catch(() => {});

    return () => {
      isDisposed = true;
      listenerHandles.forEach((h) => h.remove().catch(() => {}));
    };
  }, []);

  return null;
}
