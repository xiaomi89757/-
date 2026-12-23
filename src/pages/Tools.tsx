import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/usePageTitle';

const SAMPLE_M3U = `#EXTM3U
#EXTINF:-1 group-title="新闻",演示频道 A
https://example.invalid/live/a.m3u8
#EXTINF:-1 group-title="新闻",演示频道 B
http://example.invalid/live/b.m3u8
#EXTINF:-1 group-title="体育",演示频道 A
https://example.invalid/live/a.m3u8
#EXTINF:-1 group-title="体育",坏行示例
not-a-url
`;

function ImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ url: string; size: number; w: number; h: number; name: string } | null>(null);
  const urlRef = useRef<string | null>(null);

  async function process() {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
      let source: CanvasImageSource;
      let srcW: number;
      let srcH: number;
      if (bitmap) {
        source = bitmap;
        srcW = bitmap.width;
        srcH = bitmap.height;
      } else {
        const img = new Image();
        const src = URL.createObjectURL(file);
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('图片读取失败'));
          img.src = src;
        }).finally(() => URL.revokeObjectURL(src));
        source = img;
        srcW = img.naturalWidth;
        srcH = img.naturalHeight;
      }
      const scale = Math.min(1, maxWidth / srcW);
      const w = Math.max(1, Math.round(srcW * scale));
      const h = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('浏览器不支持 canvas');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      if (bitmap) bitmap.close?.();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!blob) throw new Error('导出失败');
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      const base = file.name.replace(/\.[^.]+$/, '');
      setResult({ url, size: blob.size, w, h, name: `${base}-clean.jpg` });
    } catch (e) {
      setError(e instanceof Error ? e.message : '处理失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-card">
      <div className="tool-head">
        <h2>图片压缩 + 清除 EXIF</h2>
        <div className="tool-badges">
          <span className="tool-badge">本地处理</span>
          <span className="tool-badge">不上传</span>
        </div>
      </div>
      <p>发隐患照片、现场图前，先去掉定位和设备信息，顺手把尺寸压下来。图片只在当前浏览器里重绘，不会离开这台设备。</p>
      <label className="field">
        选择图片（JPG / PNG / WebP）
        <input type="file" accept="image/*" onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); setError(''); }} />
      </label>
      <label className="field">
        最长边上限：{maxWidth}px
        <input type="range" min={640} max={2560} step={80} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))} />
      </label>
      <label className="field">
        压缩质量：{Math.round(quality * 100)}%
        <input type="range" min={0.4} max={0.95} step={0.01} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
      </label>
      <div className="tool-actions">
        <button type="button" className="btn btn-dark" disabled={!file || busy} onClick={process}>
          {busy ? '处理中…' : '清除信息并压缩'}
        </button>
        {file && <span className="mono muted">原图 {(file.size / 1024).toFixed(0)} KB</span>}
      </div>
      {error && <p className="tool-result warn-text">{error}</p>}
      {result && (
        <div className="tool-result">
          <h3>处理结果</h3>
          <p>
            {result.w} × {result.h} · {(result.size / 1024).toFixed(0)} KB
            {file && <span className="ok-text">（原图 {(file.size / 1024).toFixed(0)} KB）</span>}
          </p>
          <img src={result.url} alt="处理后的预览" />
          <div>
            <a className="dl" href={result.url} download={result.name}>下载处理后的图片 ↓</a>
          </div>
        </div>
      )}
    </div>
  );
}

type M3uReport = {
  urls: number;
  groups: number;
  dup: string[];
  bad: string[];
  names: number;
};

function analyze(text: string): M3uReport {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set<string>();
  const dup = new Set<string>();
  const bad: string[] = [];
  const groups = new Set<string>();
  let urls = 0;
  let names = 0;
  for (const line of lines) {
    if (line.startsWith('#EXTM3U') || line.startsWith('#EXTINF')) {
      if (line.startsWith('#EXTINF')) {
        names++;
        const m = line.match(/group-title="([^"]*)"/);
        if (m && m[1]) groups.add(m[1]);
      }
      continue;
    }
    if (line.startsWith('#')) continue;
    if (/^https?:\/\/\S+$/i.test(line)) {
      urls++;
      if (seen.has(line)) dup.add(line);
      seen.add(line);
    } else if (/^[^,]+,\s*https?:\/\/\S+/i.test(line)) {
      // TXT 源格式：分组,名称,地址
      urls++;
      names++;
      const u = line.split(',').pop()!.trim();
      if (seen.has(u)) dup.add(u);
    } else {
      bad.push(line);
    }
  }
  return { urls, groups: groups.size, dup: [...dup], bad, names };
}

function M3uTool() {
  const [text, setText] = useState('');
  const report = useMemo(() => analyze(text), [text]);
  return (
    <div className="tool-card">
      <div className="tool-head">
        <h2>直播源 M3U 格式检查</h2>
        <div className="tool-badges">
          <span className="tool-badge">本地解析</span>
          <span className="tool-badge">不回传地址</span>
        </div>
      </div>
      <p>检查列表里的重复地址、非法行和分组数量。只在浏览器里解析，不联网、不保存、不回传任何地址。</p>
      <label className="field">
        粘贴 M3U 内容
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="#EXTM3U ..." spellCheck={false} />
      </label>
      <div className="tool-actions">
        <button type="button" className="btn btn-ghost" onClick={() => setText(SAMPLE_M3U)}>填入假地址示例</button>
        <button type="button" className="btn btn-ghost" onClick={() => setText('')}>清空</button>
      </div>
      <div className="tool-result">
        <h3>检查结果</h3>
        {text.trim() === '' ? (
          <p className="muted">粘贴内容后这里会显示统计。</p>
        ) : (
          <>
            <p>
              频道条目 <b>{report.urls}</b> · 分组 <b>{report.groups}</b> · 重复地址 <b className={report.dup.length ? 'warn-text' : 'ok-text'}>{report.dup.length}</b> · 非法行 <b className={report.bad.length ? 'warn-text' : 'ok-text'}>{report.bad.length}</b>
            </p>
            {report.dup.length > 0 && (
              <ul>
                {report.dup.slice(0, 5).map((u) => <li key={u}>重复：{u}</li>)}
                {report.dup.length > 5 && <li>…还有 {report.dup.length - 5} 条重复</li>}
              </ul>
            )}
            {report.bad.length > 0 && (
              <ul>
                {report.bad.slice(0, 5).map((u, i) => <li key={i}>非法行：{u.slice(0, 80)}</li>)}
                {report.bad.length > 5 && <li>…还有 {report.bad.length - 5} 行</li>}
              </ul>
            )}
            {report.dup.length === 0 && report.bad.length === 0 && <p className="ok-text">没有发现重复或非法行。真正的可用性还需要测延迟和分辨率。</p>}
          </>
        )}
      </div>
    </div>
  );
}

export default function Tools() {
  usePageTitle('工具箱');
  return (
    <>
      <header className="wrap page-head">
        <div className="crumbs"><Link to="/">首页</Link> / 工具箱</div>
        <h1>工具箱</h1>
        <p className="lead">只放纯前端、不留数据的小工具：数据不离开浏览器，不上传、不存历史、不需要登录。下面两个工具的计算都在你的设备上完成。</p>
      </header>
      <section className="wrap tools-page">
        <div className="tool-grid">
          <ImageTool />
          <M3uTool />
        </div>
        <p className="note-box">
          计划中但暂未上线：材料敏感信息检查（本地规则查手机号、身份证、内网 IP）、公众号 Markdown 预览。
          这里不会出现任何能访问内网、NAS 或真实台账的入口。
        </p>
      </section>
    </>
  );
}
