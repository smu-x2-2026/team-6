import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 작업 규칙은 우리 조의 AGENTS.md와 CLAUDE.md만 쓴다 (Next.js가 자동으로 덧붙이지 않게 함)
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false, // 휴대폰 크기에서 버튼을 가려서 끔
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
