/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // swcMinify: true,
  // output: 'export',

  UrImages: {
    unoptimized: false,
  },
  images: {
    domains: ['urbanranch.irarealty.in'],
    disableStaticImages: false
  },
};
// module.exports = {
//   output: 'export',
// }
export default nextConfig;
