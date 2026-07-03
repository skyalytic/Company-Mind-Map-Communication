import type { NextConfig } from 'next';

const nextConfig = {
  // outputFileTracingRoot: path.resolve(__dirname, '../../'),  // Uncomment and add 'import path from "path"' if needed
  /* config options here */
  devIndicators: false,
  allowedDevOrigins: ['*.dev.coze.site'],
  // 允许上传大文件 (FormData 解析需要足够大的 body 限制)
  middlewareClientMaxBodySize: '50mb',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
        pathname: '/**',
      },
    ],
  },
} as NextConfig;

export default nextConfig;
