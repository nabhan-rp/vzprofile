import { ImageResponse } from 'next/og';
import { lookupPublicProfile } from '@/lib/profile-service';
import { getInitials } from '@/lib/profile-utils';

export const alt = 'VZ Public Profile Card';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ProfileOpenGraphImage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const result = await lookupPublicProfile(handle);

  if (result.status !== 'ok') {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#F8FAFD',
            color: '#1F1F1F',
            fontFamily: 'sans-serif',
            gap: 16,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 700 }}>VZ Profile</div>
          <div style={{ fontSize: 24, color: '#444746' }}>
            Profil publik ekosistem vz.gay
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const { profile } = result;
  const summary = (profile.headline || profile.bio || '').slice(0, 140);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          padding: '60px 72px',
          color: '#1F1F1F',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: '#0B0D11',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              VZ
            </div>
            <span style={{ fontSize: 24, fontWeight: 700 }}>VZ Profile</span>
          </div>
          <span style={{ fontSize: 20, color: '#444746' }}>
            profile.vz.gay/@{profile.publicSlug}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
          <div
            style={{
              width: 136,
              height: 136,
              borderRadius: 999,
              backgroundColor: '#D3E3FD',
              color: '#0842A0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 52,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {getInitials(profile.displayName)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {profile.displayName}
            </div>
            <div style={{ fontSize: 24, color: '#0B57D0', fontWeight: 600 }}>
              @{profile.publicSlug}
              {profile.location ? ` · ${profile.location}` : ''}
            </div>
            {summary && (
              <div style={{ fontSize: 23, color: '#444746', lineHeight: 1.4, maxWidth: 820 }}>
                {summary}
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '1px solid #E0E2E0',
            paddingTop: 22,
            fontSize: 20,
            color: '#444746',
          }}
        >
          <span>
            {profile.followersCount.toLocaleString('id-ID')} Pengikut · {profile.collections.length}{' '}
            Koleksi · {profile.posts.length} Postingan
          </span>
          <span style={{ color: '#0B57D0', fontWeight: 600 }}>profile.vz.gay</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
