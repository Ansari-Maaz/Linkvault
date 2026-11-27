import { useId, type ReactNode } from "react";

import { DEFAULT_LOGO } from "@/lib/logo-presets";
import { cn } from "@/lib/utils";

type MarkProps = { id: string; mono: boolean };

function tileFill(id: string, mono: boolean) {
  return mono ? "var(--foreground)" : "url(#" + id + ")";
}

function strokeClass(mono: boolean) {
  return mono
    ? "logo-stroke stroke-background"
    : "logo-stroke stroke-foreground dark:stroke-primary-foreground";
}

function fillClass(mono: boolean) {
  return mono
    ? "logo-fill fill-background"
    : "logo-fill fill-foreground dark:fill-primary-foreground";
}

/** Ink for marks that sit directly on the page, so they inherit the local text colour. */
function inkStroke(mono: boolean) {
  return mono ? "logo-stroke stroke-background" : "logo-stroke stroke-current";
}

function inkFill(mono: boolean) {
  return mono ? "logo-fill fill-background" : "logo-fill fill-current";
}

function Tile({
  id,
  mono,
  rx = 12.5,
  children,
}: MarkProps & { rx?: number; children?: ReactNode }) {
  return (
    <>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx={rx}
        className="logo-tile"
        fill={tileFill(id, mono)}
      />
      {!mono && (
        <>
          <rect x="1" y="1" width="38" height="38" rx={rx} fill={"url(#" + id + "-sheen)"} />
          <rect
            x="1.5"
            y="1.5"
            width="37"
            height="37"
            rx={rx - 0.5}
            stroke="#fff"
            strokeOpacity="0.22"
          />
        </>
      )}
      {children}
    </>
  );
}

/** The original vault lens: rings around a single V. */
function ApertureMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <circle
        cx="20"
        cy="20"
        r="13"
        strokeWidth="1"
        className={stroke}
        fill="none"
        strokeOpacity={mono ? 0.18 : 0.22}
      />
      <circle
        cx="20"
        cy="20"
        r="9.25"
        strokeWidth="1"
        className={stroke}
        fill="none"
        strokeOpacity={mono ? 0.28 : 0.3}
        strokeDasharray="2 3.2"
      />
      <path
        d="M13.4 14.6 20 27.2l6.6-12.6"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="10.2" r="1.35" className={fill} />
    </Tile>
  );
}

/** A porthole with bolts, a machined rim and the keyway V. */
function VaultMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono} rx={19}>
      <circle
        cx="20"
        cy="20"
        r="12.4"
        strokeWidth="1.5"
        className={stroke}
        fill="none"
        opacity="0.9"
      />
      <circle
        cx="20"
        cy="20"
        r="9.2"
        strokeWidth="1"
        className={stroke}
        fill="none"
        opacity="0.38"
        strokeDasharray="1.4 3.1"
      />
      <circle cx="30.96" cy="9.04" r="1.15" className={fill} />
      <circle cx="30.96" cy="30.96" r="1.15" className={fill} />
      <circle cx="9.04" cy="30.96" r="1.15" className={fill} />
      <circle cx="9.04" cy="9.04" r="1.15" className={fill} />
      <path
        d="M15.4 15.4 20 24.6l4.6-9.2"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="20" r="1.15" className={fill} />
    </Tile>
  );
}

/** A bookmark ribbon, with the V tucked into the fold. */
function BookmarkMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  const ribbon = "M4 8a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v28.5l-16-7.6-16 7.6V8Z";
  return (
    <>
      <path d={ribbon} className="logo-tile" fill={tileFill(id, mono)} />
      {!mono && (
        <>
          <path d={ribbon} fill={"url(#" + id + "-sheen)"} />
          <path d={ribbon} stroke="#fff" strokeOpacity="0.18" />
        </>
      )}
      <path
        d="M14.2 13.2 20 24.2l5.8-11"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="9.3" r="1.25" className={fill} />
    </>
  );
}

/** A single orbit, two nodes, and the V at the centre. */
function OrbitMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <ellipse
        cx="20"
        cy="20"
        rx="13.5"
        ry="6.6"
        transform="rotate(-28 20 20)"
        strokeWidth="1.3"
        className={stroke}
        fill="none"
        opacity="0.9"
      />
      <circle cx="31.9" cy="13.7" r="1.8" className={fill} />
      <circle cx="8.1" cy="26.3" r="1.1" className={fill} />
      <path
        d="M13.8 14.4 20 26.4l6.2-12"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="20.6" r="1.15" className={fill} />
    </Tile>
  );
}

/** A geometric L and V, cut with the same stroke weight. */
function MonogramMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <path
        d="M11.5 11.5v17h7"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M20.2 11.5 24.4 28.5 28.6 11.5"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </Tile>
  );
}

/** A lit doorway: the arch is the vault, the V is the threshold. */
function PortalMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <path d="M12.5 32V20a7.5 7.5 0 0 1 15 0v12Z" fill="#000" fillOpacity="0.22" />
      <path
        d="M12.5 32V20a7.5 7.5 0 0 1 15 0v12"
        strokeWidth="1.2"
        className={stroke}
        fill="none"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <path
        d="M15.5 17.5 20 28l4.5-10.5"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="32" r="1" className={fill} />
    </Tile>
  );
}

/** Three V's, stacked like saved cards. */
function StackMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <path
        d="M13 10 20 21 27 10"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
        opacity="0.32"
      />
      <path
        d="M13 16 20 27 27 16"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
        opacity="0.62"
      />
      <path
        d="M13 22 20 33 27 22"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </Tile>
  );
}

/** A compass rose with the V as its needle. */
function CompassMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <circle
        cx="20"
        cy="20"
        r="13"
        strokeWidth="0.9"
        className={stroke}
        fill="none"
        opacity="0.35"
      />
      <path
        d="M20 6.5v3M20 30.5v3M6.5 20h3M30.5 20h3"
        strokeWidth="1.2"
        className={stroke}
        fill="none"
        opacity="0.65"
      />
      <path
        d="M14 12 20 29 26 12"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="20.2" r="1.25" className={fill} />
    </Tile>
  );
}

/** A diamond tile and a sparkle, for the lighter side of the brand. */
function SparkMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  return (
    <>
      <g transform="rotate(45 20 20)">
        <rect
          x="6.5"
          y="6.5"
          width="27"
          height="27"
          rx="8"
          className="logo-tile"
          fill={tileFill(id, mono)}
        />
        {!mono && (
          <>
            <rect x="6.5" y="6.5" width="27" height="27" rx="8" fill={"url(#" + id + "-sheen)"} />
            <rect x="7" y="7" width="26" height="26" rx="7.5" stroke="#fff" strokeOpacity="0.2" />
          </>
        )}
      </g>
      <path
        d="M15 14 20 25l5-11"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** Two links, overlapped into a V-shaped lens. */
function ChainMark({ id, mono }: MarkProps) {
  const stroke = strokeClass(mono);
  const fill = fillClass(mono);
  return (
    <Tile id={id} mono={mono}>
      <circle cx="15.3" cy="20" r="7.2" strokeWidth="2.5" className={stroke} fill="none" />
      <circle
        cx="24.7"
        cy="20"
        r="7.2"
        strokeWidth="2.5"
        className={stroke}
        fill="none"
        opacity="0.55"
      />
      <circle cx="20" cy="20" r="1.3" className={fill} />
    </Tile>
  );
}

/** A single, oversized V with nothing around it. */
function VGlyphMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <path
      d="M7.6 7.6 20 32.8 32.4 7.6"
      strokeWidth="5.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={stroke}
      fill="none"
    />
  );
}

/** Lowercase letters with a soft ligature, drawn as one continuous thought. */
function LowercaseMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <g transform="translate(-2.5 0)">
      <path
        d="M12 7.5v18.9c0 2.3 1.9 4.1 4.1 4.1h2"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M20.2 16.2 26 30l5.8-13.8"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </g>
  );
}

/** A V held inside a pair of typographic brackets. */
function BracketMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <>
      <path
        d="M13.8 7.5H8.5v25h5.3"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
        opacity="0.55"
      />
      <path
        d="M26.2 7.5h5.3v25h-5.3"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
        opacity="0.55"
      />
      <path
        d="M15.4 12 20 27.2 24.6 12"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A keyhole cut straight out of the tile: the vault as a secret, not a letter. */
function KeyholeMark({ id, mono }: MarkProps) {
  const outer =
    "M13.5 1H26.5A12.5 12.5 0 0 1 39 13.5V26.5A12.5 12.5 0 0 1 26.5 39H13.5A12.5 12.5 0 0 1 1 26.5V13.5A12.5 12.5 0 0 1 13.5 1Z";
  const keyhole = "M20 11.2a5.2 5.2 0 0 1 3.1 9.4V29h-6.2v-8.4a5.2 5.2 0 0 1 3.1-9.4Z";
  return (
    <>
      <path
        d={outer + " " + keyhole}
        fillRule="evenodd"
        className="logo-tile"
        fill={tileFill(id, mono)}
      />
      {!mono && (
        <rect x="1.5" y="1.5" width="37" height="37" rx="12" stroke="#fff" strokeOpacity="0.22" />
      )}
    </>
  );
}

/** A key: ring, shaft, teeth. No letter needed. */
function KeyMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <g transform="rotate(-16 20 20)">
      <circle cx="14.1" cy="20" r="6.1" strokeWidth="2.5" className={stroke} fill="none" />
      <path
        d="M20.2 20H33.5"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M27 20v6M31.2 20v4.2"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={stroke}
        fill="none"
      />
      <circle cx="14.1" cy="20" r="1.25" className={fill} />
    </g>
  );
}

/** A folder with the V cut out of it, like a record removed from its sleeve. */
function FolderMark({ id, mono }: MarkProps) {
  const folder =
    "M5.5 13.5a5 5 0 0 1 5-5h5.8l3.2 4.2H31a3.5 3.5 0 0 1 3.5 3.5v12.3a3.5 3.5 0 0 1-3.5 3.5H9a3.5 3.5 0 0 1-3.5-3.5V13.5Z";
  const maskId = id + "-folder";
  return (
    <>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
          <path d={folder} fill="#fff" />
          <path d="M13.2 13.5h13.6L20 27 13.2 13.5Z" fill="#000" />
        </mask>
      </defs>
      <path d={folder} className={inkFill(mono)} mask={"url(#" + maskId + ")"} />
    </>
  );
}

/** An isometric archive box: a container for containers. */
function ArchiveMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <path d="M20 6.5 34 14 20 21.5 6 14Z" className={fill} opacity="0.15" />
      <path d="M6 14v12.5l14 7.5V21.5Z" className={fill} opacity="0.08" />
      <path d="M34 14v12.5l-14 7.5V21.5Z" className={fill} opacity="0.04" />
      <path
        d="M20 6.5 34 14 20 21.5 6 14Z"
        strokeWidth="2"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M6 14v12.5l14 7.5 14-7.5V14M20 21.5V34"
        strokeWidth="2"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** The padlock, drawn simply enough to survive a favicon. */
function PadlockMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <path
        d="M13.5 17.5v-3.6a6.5 6.5 0 0 1 13 0v3.6"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={stroke}
        fill="none"
      />
      <rect
        x="9"
        y="17"
        width="22"
        height="16.5"
        rx="4.2"
        strokeWidth="2.5"
        className={stroke}
        fill="none"
      />
      <circle cx="20" cy="24" r="2.1" className={fill} />
      <path
        d="M20 25.7v3.1"
        strokeWidth="2.2"
        strokeLinecap="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A horseshoe magnet: keep the things that pull you in. */
function MagnetMark({ mono }: MarkProps) {
  return <path d="M9 8h6v14a5 5 0 0 0 10 0V8h6v14a11 11 0 0 1-22 0V8Z" className={inkFill(mono)} />;
}

/** Two saved cards, one carrying a cut-out V. */
function CardsMark({ id, mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  const front = "M16 9H28A4 4 0 0 1 32 13V30A4 4 0 0 1 28 34H16A4 4 0 0 1 12 30V13A4 4 0 0 1 16 9Z";
  const maskId = id + "-cards";
  return (
    <>
      <g transform="rotate(-8 20 22)">
        <rect
          x="9.5"
          y="9"
          width="21"
          height="25"
          rx="4"
          strokeWidth="1.7"
          className={stroke}
          fill="none"
          opacity="0.4"
        />
      </g>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
          <path d={front} fill="#fff" />
          <path d="M14 9h12l-6 15-6-15Z" fill="#000" />
        </mask>
      </defs>
      <path d={front} className={fill} mask={"url(#" + maskId + ")"} />
    </>
  );
}

/** Three isometric layers, stacked with air between them. */
function LayersMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <path d="M20 6.5 34 14 20 21.5 6 14Z" className={fill} opacity="0.15" />
      <path
        d="M20 6.5 34 14 20 21.5 6 14Z"
        strokeWidth="2"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M6 20.2 20 27.7 34 20.2M6 26.4 20 33.9 34 26.4"
        strokeWidth="2"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A four-part mosaic: three saved tiles and one still waiting. */
function MosaicMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <rect x="6.5" y="6.5" width="12" height="12" rx="3.4" className={fill} />
      <rect x="21.5" y="6.5" width="12" height="12" rx="3.4" className={fill} opacity="0.55" />
      <rect x="6.5" y="21.5" width="12" height="12" rx="3.4" className={fill} opacity="0.55" />
      <rect
        x="21.5"
        y="21.5"
        width="12"
        height="12"
        rx="3.4"
        strokeWidth="2"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A constellation of saved things, joined into a V. */
function ConstellationMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <path
        d="M7.5 10.5 14.5 21 20 29.5 25.5 21 32.5 10.5"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
        opacity="0.45"
      />
      <path
        d="M14.5 21h11"
        strokeWidth="1.2"
        strokeLinecap="round"
        className={stroke}
        fill="none"
        opacity="0.22"
      />
      <circle cx="7.5" cy="10.5" r="1.8" className={fill} />
      <circle cx="14.5" cy="21" r="1.3" className={fill} />
      <circle cx="20" cy="29.5" r="2.2" className={fill} />
      <circle cx="25.5" cy="21" r="1.3" className={fill} />
      <circle cx="32.5" cy="10.5" r="1.8" className={fill} />
    </>
  );
}

/** A ribbon folding into a V, with two quieter echoes behind it. */
function RibbonMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <path
      d="M7.5 30.5c0-10.7 6.3-19 14-19 6.5 0 11 4.3 11 9.6 0 4.5-3.5 7.8-7.8 7.8-3.4 0-6.2-2.5-6.2-5.7 0-2.6 2-4.6 4.6-4.6 2 0 3.6 1.5 3.6 3.4 0 1.5-1.2 2.7-2.7 2.7"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={stroke}
      fill="none"
    />
  );
}

/** A single continuous lemniscate: links without an end. */
function LoopMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <path
      d="M20 20C14 8.5 6.5 9 6.5 20s8 11 13.5 0 13.5-11 13.5 0-8 11-13.5 0Z"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={stroke}
      fill="none"
    />
  );
}

/** A shield with the V cut out: security without a padlock cliché. */
function ShieldMark({ id, mono }: MarkProps) {
  const shield =
    "M20 5.5 32.5 10v9.5c0 7.8-4.8 12.6-12.5 15.5-7.7-2.9-12.5-7.7-12.5-15.5V10L20 5.5Z";
  const maskId = id + "-shield";
  return (
    <>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
          <path d={shield} fill="#fff" />
          <path d="M14 14 20 26.5 26 14Z" fill="#000" />
        </mask>
      </defs>
      <path d={shield} className={inkFill(mono)} mask={"url(#" + maskId + ")"} />
    </>
  );
}

/** A hexagonal badge, precise and technical. */
function HexMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <>
      <path
        d="M20 5.5 33 12.5v15L20 34.5 7 27.5v-15L20 5.5Z"
        strokeWidth="2"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M14 15 20 27 26 15"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A solid roundel with a V knocked out of it. */
function RoundelMark({ id, mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  const maskId = id + "-roundel";
  return (
    <>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
          <circle cx="20" cy="20" r="15" fill="#fff" />
          <path d="M13 14 20 27 27 14Z" fill="#000" />
        </mask>
      </defs>
      <circle cx="20" cy="20" r="15" className={fill} mask={"url(#" + maskId + ")"} />
      <circle
        cx="20"
        cy="20"
        r="15"
        strokeWidth="1.4"
        className={stroke}
        fill="none"
        opacity="0.35"
      />
    </>
  );
}

/** A ticket with two notches, a perforation and a V. */
function TicketMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  return (
    <>
      <path
        d="M5.5 9.5h29v6.5a4.5 4.5 0 0 0 0 9v6.5h-29v-6.5a4.5 4.5 0 0 0 0-9V9.5Z"
        strokeWidth="2.1"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <path
        d="M14.5 9.5v22"
        strokeWidth="1.1"
        strokeDasharray="1.8 3"
        strokeLinecap="round"
        className={stroke}
        fill="none"
        opacity="0.4"
      />
      <path
        d="M18 15 23 24.5 28 15"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
    </>
  );
}

/** A luggage tag with a hole: name it and keep it. */
function TagMark({ mono }: MarkProps) {
  const stroke = inkStroke(mono);
  const fill = inkFill(mono);
  return (
    <>
      <path
        d="M10 7.5h10l13 12.5-13 12.5H10a3 3 0 0 1-3-3v-19a3 3 0 0 1 3-3Z"
        strokeWidth="2.1"
        strokeLinejoin="round"
        className={stroke}
        fill="none"
      />
      <circle cx="11.5" cy="20" r="1.6" className={fill} />
    </>
  );
}

const MARKS: Record<string, (props: MarkProps) => ReactNode> = {
  aperture: ApertureMark,
  vault: VaultMark,
  bookmark: BookmarkMark,
  orbit: OrbitMark,
  monogram: MonogramMark,
  portal: PortalMark,
  stack: StackMark,
  compass: CompassMark,
  spark: SparkMark,
  chain: ChainMark,
  vglyph: VGlyphMark,
  lowercase: LowercaseMark,
  bracket: BracketMark,
  keyhole: KeyholeMark,
  key: KeyMark,
  folder: FolderMark,
  archive: ArchiveMark,
  padlock: PadlockMark,
  magnet: MagnetMark,
  cards: CardsMark,
  layers: LayersMark,
  mosaic: MosaicMark,
  constellation: ConstellationMark,
  ribbon: RibbonMark,
  loop: LoopMark,
  shield: ShieldMark,
  hex: HexMark,
  roundel: RoundelMark,
  ticket: TicketMark,
  tag: TagMark,
};

export function LogoMark({
  className,
  mono = false,
  variant,
}: {
  className?: string;
  mono?: boolean;
  variant?: string;
}) {
  const active = variant ?? DEFAULT_LOGO;
  const raw = useId();
  const id = "lv-mark-" + raw.replace(/[^a-zA-Z0-9]/g, "");
  const Mark = MARKS[active] ?? HexMark;

  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("size-9", className)}
      aria-hidden="true"
      fill="none"
      data-mark={active}
    >
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--aurora-1)" />
          <stop offset="0.55" stopColor="var(--aurora-2)" />
          <stop offset="1" stopColor="var(--aurora-3)" />
        </linearGradient>
        <linearGradient
          id={id + "-sheen"}
          x1="6"
          y1="2"
          x2="26"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Mark id={id} mono={mono} />
    </svg>
  );
}

export function Logo({
  className,
  collapsed = false,
}: {
  className?: string;
  collapsed?: boolean;
}) {
  return (
    <span className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative inline-flex shrink-0">
        <span
          aria-hidden
          className="absolute inset-0 rounded-[12px] bg-primary/40 opacity-0 blur-lg transition-opacity duration-500 group-hover:opacity-100"
        />
        <LogoMark className="relative size-9 transition-transform duration-500 ease-out group-hover:-rotate-6 group-hover:scale-105" />
      </span>
      {!collapsed && (
        <span className="font-display text-[1.22rem] font-semibold leading-none tracking-[-0.045em]">
          Link<span className="text-gradient-violet">Vault</span>
        </span>
      )}
    </span>
  );
}
