import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Фото до 4 МБ плюс запас на остальные поля формы.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
