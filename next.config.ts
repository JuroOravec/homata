import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  typedRoutes: true,
  // Enable server actions for form handling
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb", // For file uploads
    },
  },
};

export default withNextIntl(nextConfig);
