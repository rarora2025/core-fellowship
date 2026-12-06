import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep a page the browser has just shown for 30 seconds, so flipping between
    // the board's tabs is instant. Anything that saves calls router.refresh(),
    // which throws the kept pages away, so nothing saved here is ever shown stale.
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
