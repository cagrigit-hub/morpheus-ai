import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

export const locales = ["en", "tr"] as const;
export const defaultLocale = "en" as const;
export type Locale = (typeof locales)[number];

export default getRequestConfig(async () => {
  // Get locale from cookie first
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("NEXT_LOCALE");

  let locale: Locale = defaultLocale;

  if (localeCookie && locales.includes(localeCookie.value as Locale)) {
    locale = localeCookie.value as Locale;
  } else {
    // If no cookie, check browser's Accept-Language header
    const headersList = await headers();
    const acceptLanguage = headersList.get("accept-language") || "";
    console.log(acceptLanguage);
    // Extract the primary language code from Accept-Language header
    const browserLocale = acceptLanguage
      .split(",")[0]
      .split("-")[0]
      .toLowerCase();
    // Check if browser's locale matches one of our supported locales
    if (locales.includes(browserLocale as Locale)) {
      locale = browserLocale as Locale;
    }
    // Otherwise, default to "en"
  }
  return {
    locale,
    messages: (await import(`../translations/${locale}.json`)).default,
  };
});
