/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  serverExternalPackages: ['web-push', 'mongodb']
};
export default nextConfig;
