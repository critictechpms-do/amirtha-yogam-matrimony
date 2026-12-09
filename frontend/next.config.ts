
import type { NextConfig } from "next";

const repoName = "amirtha-yogam-matrimony";

const nextConfig: NextConfig = {
  output: "export",

  basePath: process.env.GITHUB_ACTIONS ? `/${repoName}` : "",

  trailingSlash: true,

  images: {
    unoptimized: true,
  },
};

export default nextConfig;
