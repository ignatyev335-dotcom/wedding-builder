import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{
    userAgent: "*",
    allow: "/",
    disallow: ["/admin", "/api/", "/account", "/builder/", "/constructor", "/create", "/dashboard", "/login", "/wedding/", "/team/", "/quiz"],
  }], sitemap: "https://parazovet.ru/sitemap.xml" };
}
