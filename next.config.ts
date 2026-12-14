import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    '/': ['./public/drivers/*.webp', './public/cars/*.webp'],
  },
};

export default config;
