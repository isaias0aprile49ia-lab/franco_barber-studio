// Cuando se compila para la app móvil (Capacitor) usamos export estático.
// La web normal (`next build`) no cambia su comportamiento.
const isApp = process.env.BUILD_TARGET === 'app';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(isApp ? { output: 'export' } : {}),
  images: {
    // El export estático no admite la optimización de imágenes de Next.
    unoptimized: isApp,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
      {
        // Foto dei barbieri caricate dal SaaS Apriveit (Supabase Storage)
        protocol: 'https',
        hostname: 'pwhdwkytmervhzsohwch.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
