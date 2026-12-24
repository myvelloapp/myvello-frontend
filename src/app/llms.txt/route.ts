import { NextResponse } from "next/server";

export const dynamic = "force-static";
export const revalidate = 86400; // Cache 24 hours

export async function GET() {
  const content = `# MyVello app
> MyVello app (https://myvello.app) is a private, India-first personal and family record management platform for tracking EMIs, loans, vehicle records, subscriptions, and important document expiries in one place.

## Core Modules
- **EMI & Loan Tracker**: Track bank and NBFC loan EMIs (SBI, HDFC, ICICI, Axis, Kotak, Bajaj Finserv, etc.), repayment schedules, and due-date reminders.
- **Vehicle Garage**: Track Indian vehicle RC, Insurance, PUC, and service renewals with smart document OCR scanning.
- **Document Vault**: Securely store and track expiry dates for passports, visas, policies, and family documents.
- **Subscription Tracker**: Monitor recurring OTT, SaaS, utility, and membership renewal dates and monthly spend.
- **Family Groups**: Share selected EMI schedules and records with family members while keeping private records encrypted and separate.

## Key Public Pages
- [Home](https://myvello.app): Overview of MyVello app features, supported banks, and security promise.
- [Pricing & Plans](https://myvello.app/pricing): Subscription plans and free tier details.
- [Install App](https://myvello.app/install): Install MyVello app as a Progressive Web App on Android and iOS.
- [Privacy Policy](https://myvello.app/privacy): How MyVello app protects user data.
- [Terms & Conditions](https://myvello.app/terms): Terms of service.

## Contact
- Website: https://myvello.app
- Support Email: myvelloapp@gmail.com
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
