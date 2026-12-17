import { MediaItem } from '../types/media';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

interface AniListMediaNode {
  id: number;
  title: {
    romaji?: string;
    english?: string;
    native?: string;
  };
  seasonYear?: number;
  startDate?: { year?: number };
  episodes?: number;
  duration?: number;
  genres?: string[];
  description?: string;
  averageScore?: number;
  isAdult?: boolean;
  coverImage?: {
    extraLarge?: string;
    large?: string;
  };
  bannerImage?: string;
  trailer?: {
    id?: string;
    site?: string;
  };
  studios?: {
    nodes?: Array<{ name: string }>;
  };
}

function stripHtml(html?: string): string {
  if (!html) return 'No synopsis available.';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .trim();
}

function mapAniListNode(node: AniListMediaNode): MediaItem {
  const title =
    node.title.english || node.title.romaji || node.title.native || 'Untitled Anime';
  const originalTitle =
    node.title.romaji && node.title.romaji !== title
      ? node.title.romaji
      : node.title.native;
  const trailerId =
    node.trailer?.site === 'youtube' && node.trailer.id ? node.trailer.id : undefined;
  const studio = node.studios?.nodes?.[0]?.name || 'AniList';
  const poster =
    node.coverImage?.extraLarge || node.coverImage?.large || '';
  const backdrop = node.bannerImage || poster;

  return {
    id: `anilist-${node.id}`,
    title,
    originalTitle,
    kind: 'anime',
    year: node.seasonYear || node.startDate?.year || 2024,
    rating: node.isAdult ? 'TV-MA' : 'TV-14',
    score: node.averageScore ? Number((node.averageScore / 10).toFixed(1)) : undefined,
    duration: node.episodes
      ? `${node.episodes} eps${node.duration ? ` · ${node.duration}m` : ''}`
      : node.duration
        ? `${node.duration}m`
        : 'Series',
    totalEpisodes: node.episodes,
    genres: (node.genres && node.genres.length > 0 ? node.genres : ['Anime']).slice(0, 4),
    synopsis: stripHtml(node.description),
    posterUrl: poster,
    backdropUrl: backdrop,
    trailerYoutubeId: trailerId,
    streamUrl: trailerId
      ? `https://www.youtube.com/embed/${trailerId}?autoplay=1&rel=0`
      : undefined,
    streamType: trailerId ? 'youtube' : undefined,
    license: 'Official Trailer & Metadata',
    sourceLabel: studio,
    isKidFriendly: !node.isAdult && !(node.genres || []).includes('Horror'),
  };
}

const ANIME_QUERY = `
query ($page: Int, $perPage: Int, $sort: [MediaSort], $search: String, $genre: String, $isAdult: Boolean) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, sort: $sort, search: $search, genre: $genre, isAdult: $isAdult) {
      id
      title {
        romaji
        english
        native
      }
      seasonYear
      startDate {
        year
      }
      episodes
      duration
      genres
      description(asHtml: false)
      averageScore
      isAdult
      coverImage {
        extraLarge
        large
      }
      bannerImage
      trailer {
        id
        site
      }
      studios(isMain: true) {
        nodes {
          name
        }
      }
    }
  }
}
`;

export async function fetchAniListAnime(options: {
  sort?: 'TRENDING_DESC' | 'POPULARITY_DESC' | 'SCORE_DESC';
  search?: string;
  genre?: string;
  perPage?: number;
  signal?: AbortSignal;
}): Promise<MediaItem[]> {
  const {
    sort = 'TRENDING_DESC',
    search,
    genre,
    perPage = 16,
    signal,
  } = options;

  const variables: Record<string, unknown> = {
    page: 1,
    perPage,
    sort: [sort],
    isAdult: false,
  };

  if (search && search.trim()) {
    variables.search = search.trim();
  }
  if (genre && genre !== 'All') {
    variables.genre = genre;
  }

  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query: ANIME_QUERY,
      variables,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`AniList API returned ${response.status}`);
  }

  const payload = (await response.json()) as {
    data?: { Page?: { media?: AniListMediaNode[] } };
  };
  const nodes = payload.data?.Page?.media ?? [];
  return nodes.map(mapAniListNode);
}
