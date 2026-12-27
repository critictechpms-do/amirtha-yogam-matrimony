import type { NextConfig } from "next";

const repoName = "amirtha-yogam-matrimony";

const isGitHubActions = process.env.GITHUB_ACTIONS === "true";

const nextConfig: NextConfig = {
  ...(isGitHubActions ? { output: "export" as const } : {}),

  basePath: isGitHubActions ? `/${repoName}` : "",

  env: {
    NEXT_PUBLIC_BASE_PATH: isGitHubActions
      ? `/${repoName}`
      : "",
  },

  trailingSlash: true,

  images: {
    unoptimized: true,
  },
};

export default nextConfig;