import type { DirectoryCategory, Locale } from './types';

export const VZ_LINKS = {
  portal: process.env.NEXT_PUBLIC_VZ_PORTAL_URL || 'https://www.vz.gay',
  accounts: process.env.NEXT_PUBLIC_VZ_ACCOUNTS_URL || 'https://accounts.vz.gay',
  myAccount: process.env.NEXT_PUBLIC_VZ_MYACCOUNT_URL || 'https://myaccount.vz.gay',
  editProfile: `${process.env.NEXT_PUBLIC_VZ_MYACCOUNT_URL || 'https://myaccount.vz.gay'}/?section=privacy`,
  support: 'https://support.vz.gay',
  search: 'https://search.vz.gay',
  files: 'https://files.vz.gay',
  terms: 'https://www.vz.gay/legal/terms',
  privacy: 'https://www.vz.gay/legal/privacy',
  abuse: 'https://www.vz.gay/legal/abuse',
  sponsor: 'https://jajanserver.com',
  founder: 'http://nabhanrp.me',
};

export const CATEGORY_LABELS: Record<DirectoryCategory, { id: string; en: string }> = {
  all: { id: 'Semua', en: 'All' },
  creator: { id: 'Kreator & Desain', en: 'Design & Creators' },
  technology: { id: 'Teknologi', en: 'Technology' },
  culture: { id: 'Budaya & Wisata', en: 'Culture & Travel' },
  education: { id: 'Edukasi', en: 'Education' },
  media: { id: 'Musik & Media', en: 'Music & Media' },
};

export const UI_COPY: Record<
  Locale,
  {
    navExplore: string;
    navCollections: string;
    navCommunities: string;
    navEcosystem: string;
    navManageAccount: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    openHandleHint: string;
    featuredLabel: string;
    viewProfile: string;
    directoryHeading: string;
    directorySub: string;
    showingProfiles: (count: number) => string;
    noResultsTitle: string;
    noResultsSub: string;
    resetSearch: string;
    collectionsHeading: string;
    collectionsSub: string;
    communitiesHeading: string;
    communitiesSub: string;
    joinCommunity: string;
    joinedCommunity: string;
    previewDiscussion: string;
    membersLabel: string;
    threadsWeek: string;
    postsLabel: string;
    followersLabel: string;
    followingLabel: string;
    joinedLabel: string;
    followBtn: string;
    followingBtn: string;
    shareBtn: string;
    editProfileBtn: string;
    tabPosts: string;
    tabCollections: string;
    tabCommunities: string;
    tabAbout: string;
    inCollection: string;
    pinnedPost: string;
    followCollection: string;
    followingCollection: string;
    viewCollectionPosts: string;
    showingCollectionFilter: string;
    clearFilter: string;
    aboutStoryTitle: string;
    aboutEcosystemTitle: string;
    aboutLinksTitle: string;
    aboutBasicTitle: string;
    aboutLocation: string;
    aboutJoined: string;
    aboutBirthday: string;
    aboutWebsite: string;
    aboutVzMail: string;
    aboutNoBio: string;
    aboutNoLinks: string;
    shareModalTitle: string;
    shareModalDesc: string;
    copyLink: string;
    copied: string;
    copyHandle: string;
    close: string;
    retiredTitle: string;
    retiredDesc: string;
    retiredCta: string;
    unavailableTitle: string;
    unavailableDesc: string;
    backToDirectory: string;
    tryAnotherHandle: string;
    unlistedNotice: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    footerOrg: string;
    footerUmbrellaNote: string;
    footerTerms: string;
    footerPrivacy: string;
    footerAbuse: string;
    footerMyAccount: string;
    footerSupport: string;
    footerSearch: string;
    footerFiles: string;
    footerSponsor: string;
    footerFounder: string;
    verifiedCreator: string;
    noPostsYet: string;
    communityModalModerator: string;
    communityModalFeatured: string;
  }
> = {
  id: {
    navExplore: 'Jelajah',
    navCollections: 'Koleksi',
    navCommunities: 'Komunitas',
    navEcosystem: 'Ekosistem VZ',
    navManageAccount: 'Kelola Akun VZ',
    heroKicker: 'Identitas Publik Ekosistem VZ',
    heroTitle: 'Satu profil publik untuk karya, koleksi, dan komunitas Anda.',
    heroSubtitle:
      'Temukan kreator, penulis, pendidik, dan komunitas publik di profile.vz.gay. Atur tampilan, privasi, dan layanan terhubung langsung dari Akun VZ Anda.',
    searchPlaceholder: 'Cari nama, topik, atau ketik @username...',
    searchButton: 'Buka / Cari',
    openHandleHint: 'Tekan Enter untuk membuka langsung alamat @username atau menyaring direktori.',
    featuredLabel: 'Profil Pilihan',
    viewProfile: 'Lihat Profil',
    directoryHeading: 'Direktori Profil Publik',
    directorySub:
      'Pengguna yang memilih untuk tampil secara publik di ekosistem VZ. Setiap profil menghormati pengaturan privasi masing-masing pemilik akun.',
    showingProfiles: (count) => `Menampilkan ${count} profil publik`,
    noResultsTitle: 'Belum ada profil yang cocok',
    noResultsSub: 'Coba kata kunci lain atau buka langsung tautan @username yang Anda cari.',
    resetSearch: 'Atur Ulang Pencarian',
    collectionsHeading: 'Koleksi Pilihan',
    collectionsSub:
      'Kumpulan catatan, galeri, dan kurasi topik pilihan yang dirawat langsung oleh para kreator VZ.',
    communitiesHeading: 'Komunitas Publik',
    communitiesSub:
      'Ruang diskusi terbuka lintas minat untuk bertukar gagasan, dokumentasi budaya, desain, dan pembelajaran.',
    joinCommunity: 'Ikuti Komunitas',
    joinedCommunity: 'Mengikuti',
    previewDiscussion: 'Lihat Sorotan',
    membersLabel: 'anggota',
    threadsWeek: 'diskusi pekan ini',
    postsLabel: 'kiriman',
    followersLabel: 'Pengikut',
    followingLabel: 'Mengikuti',
    joinedLabel: 'Bergabung',
    followBtn: 'Ikuti',
    followingBtn: 'Mengikuti',
    shareBtn: 'Bagikan',
    editProfileBtn: 'Edit profil di Akun VZ',
    tabPosts: 'Postingan',
    tabCollections: 'Koleksi',
    tabCommunities: 'Komunitas',
    tabAbout: 'Tentang',
    inCollection: 'Di koleksi',
    pinnedPost: 'Disematkan',
    followCollection: 'Ikuti Koleksi',
    followingCollection: 'Mengikuti Koleksi',
    viewCollectionPosts: 'Lihat Postingan',
    showingCollectionFilter: 'Menampilkan postingan di koleksi',
    clearFilter: 'Tampilkan Semua',
    aboutStoryTitle: 'Kisah & Bio',
    aboutEcosystemTitle: 'Hadir di Ekosistem VZ',
    aboutLinksTitle: 'Tautan & Kontak Publik',
    aboutBasicTitle: 'Informasi Dasar',
    aboutLocation: 'Lokasi',
    aboutJoined: 'Anggota Sejak',
    aboutBirthday: 'Tanggal Lahir',
    aboutWebsite: 'Situs Web',
    aboutVzMail: 'Surel VZ',
    aboutNoBio: 'Pemilik profil ini belum menampilkan bio publik.',
    aboutNoLinks: 'Belum ada tautan publik yang ditampilkan.',
    shareModalTitle: 'Bagikan Profil Publik',
    shareModalDesc: 'Salin tautan singkat profil ini untuk dibagikan ke pesan, jejaring sosial, atau kartu nama digital.',
    copyLink: 'Salin Tautan',
    copied: 'Tersalin',
    copyHandle: 'Salin Handle',
    close: 'Tutup',
    retiredTitle: 'Alamat profil ini telah diperbarui',
    retiredDesc:
      'Pemilik akun telah mengganti alamat profil publiknya ke nama pengguna baru. Tautan lama tidak lagi digunakan agar identitas tetap aman.',
    retiredCta: 'Kunjungi Profil Baru',
    unavailableTitle: 'Profil ini tidak tersedia atau bersifat pribadi',
    unavailableDesc:
      'Tautan profil yang Anda buka mungkin belum terdaftar, telah dinonaktifkan, atau diatur sebagai pribadi oleh pemiliknya.',
    backToDirectory: 'Kembali ke Direktori',
    tryAnotherHandle: 'Cari profil publik lain...',
    unlistedNotice: 'Profil ini hanya dapat diakses melalui tautan langsung dan tidak ditampilkan di pencarian umum.',
    themeSystem: 'Sistem',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    footerOrg: 'vz.gay & jajanserver.com di bawah naungan PT Galeri Langkah Bahagia Yuwana (galbay).',
    footerUmbrellaNote:
      'Portal navigasi utama ekosistem SaaS multi-fitur · PT Galeri Langkah Bahagia Yuwana (galbay)',
    footerTerms: 'Syarat & Ketentuan',
    footerPrivacy: 'Kebijakan Privasi',
    footerAbuse: 'Lapor Abuse / DMCA',
    footerMyAccount: 'MyAccount',
    footerSupport: 'Support',
    footerSearch: 'VZ Search',
    footerFiles: 'VZ Files',
    footerSponsor: 'jajanserver.com (galbay)',
    footerFounder: 'nabhanrp.me',
    verifiedCreator: 'Profil Terverifikasi VZ',
    noPostsYet: 'Belum ada postingan publik untuk koleksi ini.',
    communityModalModerator: 'Moderator Komunitas',
    communityModalFeatured: 'Sorotan Diskusi Terbaru',
  },
  en: {
    navExplore: 'Explore',
    navCollections: 'Collections',
    navCommunities: 'Communities',
    navEcosystem: 'VZ Ecosystem',
    navManageAccount: 'Manage VZ Account',
    heroKicker: 'VZ Ecosystem Public Identity',
    heroTitle: 'One public profile for your work, collections, and communities.',
    heroSubtitle:
      'Discover creators, writers, educators, and public communities on profile.vz.gay. Customize visibility, bio, and connected VZ services from your VZ Account.',
    searchPlaceholder: 'Search people, topics, or type @username...',
    searchButton: 'Open / Search',
    openHandleHint: 'Press Enter to jump directly to an @username or filter the public directory.',
    featuredLabel: 'Featured Profile',
    viewProfile: 'View Profile',
    directoryHeading: 'Public Profile Directory',
    directorySub:
      'People who chose to appear publicly across the VZ ecosystem. Every profile strictly honors its owner’s privacy preferences.',
    showingProfiles: (count) => `Showing ${count} public profiles`,
    noResultsTitle: 'No matching profiles found',
    noResultsSub: 'Try another keyword or jump directly to the @username you are looking for.',
    resetSearch: 'Reset Search',
    collectionsHeading: 'Featured Collections',
    collectionsSub:
      'Curated topic boards, visual notes, and essays maintained directly by VZ creators.',
    communitiesHeading: 'Public Communities',
    communitiesSub:
      'Open spaces to share craft, cultural stories, design notes, and collaborative learning.',
    joinCommunity: 'Follow Community',
    joinedCommunity: 'Following',
    previewDiscussion: 'Preview Topic',
    membersLabel: 'members',
    threadsWeek: 'threads this week',
    postsLabel: 'posts',
    followersLabel: 'Followers',
    followingLabel: 'Following',
    joinedLabel: 'Joined',
    followBtn: 'Follow',
    followingBtn: 'Following',
    shareBtn: 'Share',
    editProfileBtn: 'Edit profile in VZ Account',
    tabPosts: 'Posts',
    tabCollections: 'Collections',
    tabCommunities: 'Communities',
    tabAbout: 'About',
    inCollection: 'In collection',
    pinnedPost: 'Pinned',
    followCollection: 'Follow Collection',
    followingCollection: 'Following Collection',
    viewCollectionPosts: 'View Posts',
    showingCollectionFilter: 'Showing posts in collection',
    clearFilter: 'Show All',
    aboutStoryTitle: 'Story & Bio',
    aboutEcosystemTitle: 'Active Across VZ Ecosystem',
    aboutLinksTitle: 'Public Links & Contact',
    aboutBasicTitle: 'Basic Information',
    aboutLocation: 'Location',
    aboutJoined: 'Member Since',
    aboutBirthday: 'Birthday',
    aboutWebsite: 'Website',
    aboutVzMail: 'VZ Mail',
    aboutNoBio: 'This profile owner has chosen not to display a public bio.',
    aboutNoLinks: 'No public links are currently displayed.',
    shareModalTitle: 'Share Public Profile',
    shareModalDesc: 'Copy this clean profile link to share in messages, social networks, or digital cards.',
    copyLink: 'Copy Link',
    copied: 'Copied',
    copyHandle: 'Copy Handle',
    close: 'Close',
    retiredTitle: 'This profile address has moved',
    retiredDesc:
      'The account owner updated their public profile handle. Previous addresses are retired permanently to protect identity continuity.',
    retiredCta: 'Visit New Profile',
    unavailableTitle: 'This profile is unavailable or private',
    unavailableDesc:
      'The profile link you opened may not exist, may have been deactivated, or is currently set to private by its owner.',
    backToDirectory: 'Back to Directory',
    tryAnotherHandle: 'Look up another public handle...',
    unlistedNotice: 'This profile is reachable by direct link only and is excluded from public search.',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    footerOrg: 'vz.gay & jajanserver.com under PT Galeri Langkah Bahagia Yuwana (galbay).',
    footerUmbrellaNote:
      'Main navigation portal for the multi-feature SaaS ecosystem · PT Galeri Langkah Bahagia Yuwana (galbay)',
    footerTerms: 'Terms of Service',
    footerPrivacy: 'Privacy Policy',
    footerAbuse: 'Abuse / DMCA',
    footerMyAccount: 'MyAccount',
    footerSupport: 'Support',
    footerSearch: 'VZ Search',
    footerFiles: 'VZ Files',
    footerSponsor: 'jajanserver.com (galbay)',
    footerFounder: 'nabhanrp.me',
    verifiedCreator: 'Verified VZ Profile',
    noPostsYet: 'No public posts in this collection yet.',
    communityModalModerator: 'Community Moderator',
    communityModalFeatured: 'Latest Highlighted Thread',
  },
};
