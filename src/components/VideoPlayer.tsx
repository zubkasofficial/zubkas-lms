import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { VideoEntry } from '@/lib/videoEmbed';

/**
 * Responsive 16:9 embedded video player with optional source tabs
 * (shown only when more than one video exists) and an "Open in new tab"
 * link for YouTube/Vimeo.
 */
export default function VideoPlayer({ videos }: { videos: VideoEntry[] }) {
  const [activeKey, setActiveKey] = useState(videos[0].key);
  const active = videos.find((v) => v.key === activeKey) ?? videos[0];

  return (
    <div className="w-full">
      <div
        className="relative w-full overflow-hidden rounded-xl bg-black shadow-md"
        style={{ aspectRatio: '16 / 9' }}
      >
        <iframe
          src={active.embedUrl}
          title={active.label}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen;"
          allowFullScreen
          loading="lazy"
        />
      </div>
      {videos.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Video source">
          {videos.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={v.key === active.key}
              onClick={() => setActiveKey(v.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                v.key === active.key
                  ? 'bg-brand-600 text-white shadow-sm hover:bg-brand-700'
                  : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      {active.watchUrl && (
        <a
          href={active.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-gray-500 transition hover:text-brand-700"
        >
          Open in new tab
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
