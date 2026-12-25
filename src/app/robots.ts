import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { appMode } from "@/config/app-mode";

export default function robots(): MetadataRoute.Robots {
  if (!appMode.features.marketing) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  const baseUrl = siteConfig.url;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard/*", "/api/*", "/onboarding/*", "/admin/*"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
