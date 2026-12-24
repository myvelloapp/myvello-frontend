"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { siteConfigService, SeoScriptsConfig } from "@/services/siteConfigService";

const PUBLIC_PATHS = ["/", "/pricing", "/install", "/privacy", "/terms"];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith("/features/")) return true;
  return false;
}

function appendRawHtmlNodes(container: HTMLElement, html: string, marker: string) {
  // Remove previous nodes from same marker to avoid duplicates on re-init
  container.querySelectorAll(`[data-myvello-script="${marker}"]`).forEach((el) => el.remove());

  const tpl = document.createElement("template");
  tpl.innerHTML = html;

  Array.from(tpl.content.childNodes).forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el.tagName.toLowerCase() === "script") {
        const s = document.createElement("script");
        s.setAttribute("data-myvello-script", marker);
        Array.from(el.attributes).forEach((attr) => {
          s.setAttribute(attr.name, attr.value);
        });
        if (el.textContent) {
          s.textContent = el.textContent;
        }
        container.appendChild(s);
      } else {
        const cloned = el.cloneNode(true) as HTMLElement;
        cloned.setAttribute("data-myvello-script", marker);
        container.appendChild(cloned);
      }
    }
  });
}

export function SiteScripts() {
  const pathname = usePathname() || "/";
  const [seo, setSeo] = useState<SeoScriptsConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    siteConfigService
      .getPublic()
      .then((cfg) => {
        if (!cancelled && cfg?.seo) setSeo(cfg.seo);
      })
      .catch(() => {
        // Silent fail: never break the app if config endpoint is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // NEVER run custom scripts on /admin/* routes
  const isAdmin = pathname.startsWith("/admin");
  const shouldInject = Boolean(
    seo &&
      !isAdmin &&
      (seo.scripts_scope === "all_except_admin" || isPublicPath(pathname))
  );

  // Google Search Console meta verification + custom <head> / footer HTML
  useEffect(() => {
    if (!seo || isAdmin) return;

    // GSC verification meta tag (safe on root/public)
    if (seo.gsc_verification_code) {
      const existing = document.querySelector('meta[name="google-site-verification"]');
      if (existing) {
        existing.setAttribute("content", seo.gsc_verification_code);
      } else {
        const meta = document.createElement("meta");
        meta.name = "google-site-verification";
        meta.content = seo.gsc_verification_code;
        document.head.appendChild(meta);
      }
    }

    if (!shouldInject) return;

    if (seo.head_scripts_enabled && seo.custom_head_scripts.trim()) {
      appendRawHtmlNodes(document.head, seo.custom_head_scripts, "head");
    }
    if (seo.footer_scripts_enabled && seo.custom_footer_scripts.trim()) {
      appendRawHtmlNodes(document.body, seo.custom_footer_scripts, "footer");
    }
  }, [seo, isAdmin, shouldInject]);

  if (!seo || !shouldInject) return null;

  return (
    <>
      {/* Google Analytics 4 */}
      {seo.ga4_enabled && seo.ga4_measurement_id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
              seo.ga4_measurement_id
            )}`}
            strategy="afterInteractive"
          />
          <Script id="myvello-ga4" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${seo.ga4_measurement_id.replace(
              /[^a-zA-Z0-9_-]/g,
              ""
            )}');`}
          </Script>
        </>
      )}

      {/* Microsoft Clarity */}
      {seo.clarity_enabled && seo.clarity_project_id && (
        <Script id="myvello-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${seo.clarity_project_id.replace(
            /[^a-zA-Z0-9_-]/g,
            ""
          )}");`}
        </Script>
      )}

      {/* Meta Pixel */}
      {seo.meta_pixel_enabled && seo.meta_pixel_id && (
        <Script id="myvello-meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', '${seo.meta_pixel_id.replace(
            /[^0-9]/g,
            ""
          )}');fbq('track', 'PageView');`}
        </Script>
      )}
    </>
  );
}
