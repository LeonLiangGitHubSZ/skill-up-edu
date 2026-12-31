// 图解：点一下放大看（图是按手机宽度画的，放大后可以左右拖动）
import { useState } from "react";
import { figureUrl, type GuideFigure } from "../data/guides";

export function Figure({ fig }: { fig: GuideFigure }) {
  const [zoom, setZoom] = useState(false);
  const url = figureUrl(fig.id);
  if (!url) return null;
  return (
    <>
      <figure className="fig">
        <button className="fig-img" onClick={() => setZoom(true)} aria-label={`放大：${fig.title}`}>
          <img src={url} alt={fig.title} loading="lazy" />
        </button>
        <figcaption>
          <b>{fig.title}</b>
          {fig.caption}
        </figcaption>
      </figure>
      {zoom && <FigureZoom fig={fig} url={url} onClose={() => setZoom(false)} />}
    </>
  );
}

/** 答题反馈里的“看图解”链接：点开直接放大 */
export function FigureLink({ fig }: { fig: GuideFigure }) {
  const [zoom, setZoom] = useState(false);
  const url = figureUrl(fig.id);
  if (!url) return null;
  return (
    <>
      <button className="link" onClick={() => setZoom(true)}>🖼 看图解</button>
      {zoom && <FigureZoom fig={fig} url={url} onClose={() => setZoom(false)} />}
    </>
  );
}

function FigureZoom({ fig, url, onClose }: { fig: GuideFigure; url: string; onClose: () => void }) {
  return (
    <div className="fig-zoom" onClick={onClose}>
      <div className="fig-zoom-scroll" onClick={(e) => e.stopPropagation()}>
        <img src={url} alt={fig.title} />
      </div>
      <div className="fig-zoom-cap" onClick={(e) => e.stopPropagation()}>
        <div>
          <b>{fig.title}</b> {fig.caption}
        </div>
        <div className="muted-light">图比屏幕宽，可以左右拖动</div>
        <button className="btn" onClick={onClose}>关 闭</button>
      </div>
    </div>
  );
}
