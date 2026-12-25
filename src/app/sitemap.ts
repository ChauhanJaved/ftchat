import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { appMode } from "@/config/app-mode";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!appMode.features.marketing) {
    return [];
  }

  const baseUrl = siteConfig.url;
  const lastModified = new Date();

  return [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    ...(appMode.features.billing
      ? [
          {
            url: `${baseUrl}/pricing`,
            lastModified,
            changeFrequency: "weekly" as const,
            priority: 0.9,
          },
        ]
      : []),
    {
      url: `${baseUrl}/login`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/signup`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/reset-password`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
