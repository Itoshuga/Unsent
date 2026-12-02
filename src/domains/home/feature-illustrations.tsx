import { MessageSquare, GitBranch, Flag } from "lucide-react";
import { BrandMark } from "@/ui/brand-mark";
import type { HomeCopy } from "./copy";
export function PhoneIllustration({ t }: { t: HomeCopy }) {
  return (
    <figure className="home-phone-figure">
      <div className="home-phone-art" aria-hidden="true">
        <div className="home-orbit" />
        <div className="home-phone-preview">
          <div className="preview-phone-brand">
            <BrandMark />
            <span>unsent</span>
          </div>
          <div className="preview-contact">
            <span className="preview-avatar">N</span>
            <span>{t.fictionName}</span>
          </div>
          <div className="preview-conversation">
            <p className="preview-bubble">{t.fictionMessage}</p>
            <p className="preview-bubble">{t.fictionMessage2}</p>
            <p className="preview-bubble preview-outgoing">{t.fictionReply}</p>
          </div>
          <div className="preview-phone-line" />
        </div>
        <span className="phone-art-label">{t.fragment}</span>
      </div>
      <figcaption>{t.fictionCaption}</figcaption>
    </figure>
  );
}
export function StudioIllustration({ t }: { t: HomeCopy }) {
  return (
    <figure className="home-studio-figure">
      <div className="home-canvas-art" role="img" aria-label={t.diagramLabel}>
        <div className="canvas-art-top" aria-hidden="true">
          <span className="canvas-art-mark">
            <BrandMark />
            unsent <small>STUDIO</small>
          </span>
          <span className="canvas-art-dots">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="canvas-art-graph" aria-hidden="true">
          <svg
            className="canvas-art-lines"
            viewBox="0 0 560 390"
            preserveAspectRatio="none"
          >
            <path d="M280 83 V132 M280 210 V237 Q280 250 267 250 H140 Q125 250 125 266 V292 M280 237 Q280 250 293 250 H420 Q435 250 435 266 V292" />
          </svg>
          <div className="art-node art-message">
            <span>
              <MessageSquare size={14} />
              {t.diagramTypeMessage}
            </span>
            <p>{t.diagramMessage}</p>
            <i />
          </div>
          <div className="art-node art-choice">
            <span>
              <GitBranch size={14} />
              {t.diagramTypeChoice}
            </span>
            <p>{t.diagramChoice}</p>
            <div>
              <span>{t.diagramPath1}</span>
              <span>{t.diagramPath2}</span>
            </div>
          </div>
          <div className="art-node art-ending art-ending-left">
            <span>
              <Flag size={14} />
              {t.diagramTypeEnding}
            </span>
            <p>{t.diagramEnd1}</p>
          </div>
          <div className="art-node art-ending art-ending-right">
            <span>
              <Flag size={14} />
              {t.diagramTypeEnding}
            </span>
            <p>{t.diagramEnd2}</p>
          </div>
        </div>
      </div>
      <figcaption>{t.studioCaption}</figcaption>
    </figure>
  );
}
