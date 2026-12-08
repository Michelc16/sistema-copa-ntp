import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/admin/formularios/**": ["./database/forms.sql"],
    "/api/setup": ["./database/forms.sql", "./database/schema.sql"],
  },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
