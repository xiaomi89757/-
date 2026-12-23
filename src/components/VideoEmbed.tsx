import { useState } from 'react';
import { formatDuration, type VideoItem } from '../lib/content';

// 默认只渲染本地封面，不请求 B 站；点击后才创建 iframe。
export default function VideoEmbed({ video }: { video: VideoItem }) {
  const [played, setPlayed] = useState(false);

  if (played) {
    return (
      <div className="video-embed">
        <iframe
          src={`https://player.bilibili.com/player.html?bvid=${video.bvid}&page=1&autoplay=1&danmaku=0&high_quality=1`}
          title={video.title}
          allowFullScreen
          allow="fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className="video-embed">
      <button type="button" aria-label={`播放视频：${video.title}`} onClick={() => setPlayed(true)}>
        <img src={video.cover} alt="" loading="lazy" width={1280} height={720} />
        <span className="play" aria-hidden="true">▶</span>
        <span className="dur">{formatDuration(video.duration)}</span>
      </button>
    </div>
  );
}
