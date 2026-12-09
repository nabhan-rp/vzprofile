import { ImageResponse } from 'next/og';

export const alt = 'VZ Profile · Profil Publik Ekosistem VZ';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F8FAFD',
          padding: '64px 72px',
          color: '#1F1F1F',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              backgroundColor: '#0B0D11',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            VZ
          </div>
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
            VZ Profile
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              maxWidth: 960,
            }}
          >
            Satu profil publik untuk karya, koleksi, dan komunitas Anda.
          </div>
          <div
            style={{
              fontSize: 26,
              color: '#444746',
              maxWidth: 880,
              lineHeight: 1.4,
            }}
          >
            Temukan kreator, koleksi kurasi, dan komunitas publik di seluruh ekosistem vz.gay.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #E0E2E0',
            paddingTop: 24,
            fontSize: 22,
            color: '#0B57D0',
            fontWeight: 600,
          }}
        >
          <span>profile.vz.gay</span>
          <span style={{ color: '#444746', fontWeight: 400 }}>vz.gay Ecosystem</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
