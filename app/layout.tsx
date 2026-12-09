import type { Metadata } from 'next';
import './globals.css';
import { PreferencesProvider } from '@/components/PreferencesContext';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { getCanonicalBaseUrl } from '@/lib/profile-service';

const baseUrl = getCanonicalBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'VZ Profile · Profil Publik Ekosistem VZ',
    template: '%s · VZ Profile',
  },
  description:
    'Halaman profil publik terpusat di profile.vz.gay untuk menampilkan bio, koleksi kurasi, komunitas, dan layanan ekosistem VZ Anda.',
  applicationName: 'VZ Profile',
  openGraph: {
    type: 'website',
    siteName: 'VZ Profile',
    locale: 'id_ID',
    alternateLocale: ['en_US'],
    title: 'VZ Profile · Profil Publik Ekosistem VZ',
    description:
      'Temukan kreator, koleksi kurasi, dan komunitas publik di ekosistem VZ melalui profile.vz.gay.',
    url: baseUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VZ Profile · Profil Publik Ekosistem VZ',
    description:
      'Temukan kreator, koleksi kurasi, dan komunitas publik di ekosistem VZ melalui profile.vz.gay.',
  },
  alternates: {
    canonical: baseUrl,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col bg-[#F8FAFD] text-[#1F1F1F] dark:bg-[#111318] dark:text-[#E8EAED]"
      >
        <PreferencesProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </PreferencesProvider>
      </body>
    </html>
  );
}
