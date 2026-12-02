import { useMemo, useState } from 'react';
import DetailSection from './DetailSection';
import { resolvePlayback } from '@/utils/videoUrl';

export default function VideoPreview({ video, clickToPlay = false }) {
    const [playing, setPlaying] = useState(false);
    const playback = useMemo(
        () => resolvePlayback(video?.src, { autoplay: clickToPlay && playing }),
        [clickToPlay, playing, video?.src],
    );

    if (!video?.src || !playback.url) return null;

    return (
        <DetailSection title={clickToPlay ? 'Event video' : 'Video'}>
            <div className="overflow-hidden rounded-lg bg-earth-dusk">
                {clickToPlay && !playing ? (
                    <button
                        type="button"
                        onClick={() => setPlaying(true)}
                        className="relative grid aspect-video w-full place-items-center overflow-hidden bg-earth-dusk focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-mustard"
                    >
                        {video.poster ? (
                            <img src={video.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />
                        ) : null}
                        <span className="relative flex items-center gap-2 rounded-full bg-mustard px-4 py-2.5 text-sm font-bold text-olive-950 shadow-lift">
                            <span aria-hidden="true" className="h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-current" />
                            Play video
                        </span>
                    </button>
                ) : playback.kind === 'iframe' ? (
                    <iframe
                        src={playback.url}
                        title={video.title || 'Listing video'}
                        className={clickToPlay && /youtube\.com\/shorts\//i.test(video.src)
                            ? 'mx-auto aspect-[9/16] w-full max-w-[20rem] bg-black'
                            : 'aspect-video w-full bg-black'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                ) : (
                    <video
                        src={playback.url}
                        controls
                        playsInline
                        autoPlay={clickToPlay && playing}
                        className={clickToPlay
                            ? 'mx-auto block max-h-[75svh] max-w-full bg-black object-contain'
                            : 'aspect-video w-full bg-black'}
                    >
                        Your browser does not support embedded video.
                    </video>
                )}
            </div>
        </DetailSection>
    );
}
