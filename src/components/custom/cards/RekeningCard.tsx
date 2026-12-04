'use client';

import * as React from 'react';
import clsx from 'clsx';

/**
 * RekeningCard
 * Kartu debit/kredit dengan dua ukuran: "mini" & "large"
 *
 * Props:
 * - bank: nama bank (BCA / Mandiri / dst)
 * - name: nama pemilik kartu
 * - number: nomor rekening (boleh angka polos / sudah dipisah spasi)
 * - type: "debit" | "credit" (default: "debit")
 * - size: "mini" | "large" (default: "large")
 * - maskLast: boolean (default: true) → menyamarkan 4 digit terakhir
 * - className: tambahan kelas
 */

type Props = {
  bank: string;
  name: string;
  number: string;
  type?: 'debit' | 'credit';
  size?: 'mini' | 'large';
  maskLast?: boolean;
  className?: string;
};

function chunk4(n: string): string[] {
  const digits = (n ?? '').replace(/\D+/g, '');
  const groups: string[] = digits.match(/.{1,4}/g) ?? (digits ? [digits] : []);
  while (groups.length < 4) groups.push('••••');
  return groups.slice(0, 4);
}
function maybeMaskLast(groups: string[], on = true) {
  if (!on) return groups;
  const g = [...groups];
  g[g.length - 1] = '••••';
  return g;
}

export default function RekeningCard({
  bank,
  name,
  number,
  type = 'debit',
  size = 'large',
  maskLast = true,
  className,
}: Props) {
  const groups = maybeMaskLast(chunk4(number), maskLast);

  return (
    <div className={clsx('rcard', size === 'mini' ? 'rcard--mini' : 'rcard--large', className)}>
      <div className="rcard__info">
        <div className="rcard__logo">{bank}</div>

        <div className="rcard__chip" aria-hidden>
          <svg
            className="rcard__chip-lines"
            role="img"
            width="20"
            height="20"
            viewBox="0 0 100 100"
            aria-label="Chip"
          >
            <g opacity="0.8">
              <polyline points="0,50 35,50" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="0,20 20,20 35,35" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="50,0 50,35" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="65,35 80,20 100,20" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="100,50 65,50" fill="none" stroke="#000" strokeWidth="2" />
              <polyline
                points="35,35 65,35 65,65 35,65 35,35"
                fill="none"
                stroke="#000"
                strokeWidth="2"
              />
              <polyline points="0,80 20,80 35,65" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="50,100 50,65" fill="none" stroke="#000" strokeWidth="2" />
              <polyline points="65,65 80,80 100,80" fill="none" stroke="#000" strokeWidth="2" />
            </g>
          </svg>
          <div className="rcard__chip-texture" />
        </div>

        <div className="rcard__type">{type}</div>

        <div className="rcard__number">
          {groups.map((g, i) => (
            <span key={i} className="rcard__digit-group">
              {g}
            </span>
          ))}
        </div>

        <div className="rcard__valid-thru" aria-hidden>
          Valid
          <br />
          thru
        </div>
        <div className="rcard__exp-date">
          <time dateTime="2030-12">12/30</time>
        </div>

        <div className="rcard__name">{name}</div>

        <div className="rcard__vendor" role="img" aria-labelledby="rcard-vendor">
          <span id="rcard-vendor" className="rcard__vendor-sr">
            Mastercard
          </span>
        </div>

        <div className="rcard__texture" />
      </div>

      {/* CSS scoped */}
      <style jsx>{`
        .rcard,
        .rcard__chip {
          overflow: hidden;
          position: relative;
        }

        .rcard,
        .rcard__chip-texture,
        .rcard__texture {
          animation-duration: 3s;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }

        .rcard {
          --primary: #2a2a72;
          animation-name: rotate_500;
          background-color: var(--primary);
          background-image:
            radial-gradient(
              circle at 100% 0%,
              hsla(0, 0%, 100%, 0.08) 29.5%,
              hsla(0, 0%, 100%, 0) 30%
            ),
            radial-gradient(
              circle at 100% 0%,
              hsla(0, 0%, 100%, 0.08) 39.5%,
              hsla(0, 0%, 100%, 0) 40%
            ),
            radial-gradient(
              circle at 100% 0%,
              hsla(0, 0%, 100%, 0.08) 49.5%,
              hsla(0, 0%, 100%, 0) 50%
            );
          border-radius: 1.2rem;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
          color: #fff;
          transform: translate3d(0, 0, 0);
          max-width: 100%;
        }

        /* ukuran kartu */
        .rcard--large {
          width: 540px;
          height: 320px;
        }
        .rcard--mini {
          width: 320px;
          height: 190px;
        }

        .rcard__info,
        .rcard__chip-texture,
        .rcard__texture {
          position: absolute;
        }

        .rcard__chip-texture,
        .rcard__texture {
          animation-name: texture;
          top: 0;
          left: 0;
          width: 200%;
          height: 100%;
        }

        .rcard__info {
          font:
            1em/1 'DM Sans',
            system-ui,
            sans-serif;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          padding: 1.2rem;
          inset: 0;
        }

        .rcard__logo,
        .rcard__number {
          width: 100%;
        }

        .rcard__logo {
          font-weight: 800;
          font-style: italic;
          letter-spacing: 0.25px;
        }

        /* chip lebih besar */
        .rcard__chip {
          background-image: linear-gradient(hsl(0, 0%, 70%), hsl(0, 0%, 90%));
          border-radius: 0.35rem;
          box-shadow: 0 0 0 0.07rem hsla(0, 0%, 0%, 0.5) inset;
          width: 2.2rem;
          height: 2.2rem;
        }

        .rcard__chip-lines {
          width: 100%;
          height: auto;
        }

        .rcard__chip-texture {
          background-image: linear-gradient(
            -80deg,
            hsla(0, 0%, 100%, 0),
            hsla(0, 0%, 100%, 0.6) 48% 52%,
            hsla(0, 0%, 100%, 0)
          );
        }

        .rcard__type {
          align-self: flex-end;
          margin-left: auto;
          text-transform: uppercase;
          font-size: 0.85rem;
          opacity: 0.9;
        }

        .rcard__digit-group,
        .rcard__exp-date,
        .rcard__name {
          background: linear-gradient(
            hsl(0, 0%, 100%),
            hsl(0, 0%, 85%) 15% 55%,
            hsl(0, 0%, 70%) 70%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          font-family:
            ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace;
          filter: drop-shadow(0 0.05rem hsla(0, 0%, 0%, 0.25));
        }

        .rcard__number {
          font-size: 1.35rem;
          display: flex;
          justify-content: space-between;
          margin-top: 0.4rem;
          letter-spacing: 2px;
        }

        .rcard--mini .rcard__number {
          font-size: 1rem;
        }

        .rcard__valid-thru,
        .rcard__name {
          text-transform: uppercase;
        }

        .rcard__valid-thru,
        .rcard__exp-date {
          margin-bottom: 0.25rem;
          width: 50%;
        }

        .rcard__valid-thru {
          font-size: 0.65rem;
          padding-right: 0.25rem;
          text-align: right;
          opacity: 0.9;
        }

        .rcard__exp-date,
        .rcard__name {
          font-size: 1rem;
        }

        .rcard__exp-date {
          padding-left: 0.25rem;
        }

        .rcard__name {
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          width: 18rem;
          font-weight: 600;
          letter-spacing: 0.3px;
        }

        .rcard--mini .rcard__name {
          width: 12rem;
          font-size: 0.8rem;
        }

        .rcard__vendor,
        .rcard__vendor:before,
        .rcard__vendor:after {
          position: absolute;
        }

        .rcard__vendor {
          right: 1rem;
          bottom: 1rem;
          width: 3.2rem;
          height: 2rem;
        }

        .rcard__vendor:before,
        .rcard__vendor:after {
          border-radius: 50%;
          content: '';
          display: block;
          top: 0;
          width: 1.8rem;
          height: 1.8rem;
        }

        .rcard__vendor:before {
          background-color: #e71d1a;
        }

        .rcard__vendor:after {
          background-color: #fa5e03;
          box-shadow: -1.2rem 0 0 #f59d1a inset;
          right: 0;
        }

        .rcard__vendor-sr {
          clip: rect(1px, 1px, 1px, 1px);
          overflow: hidden;
          position: absolute;
          width: 1px;
          height: 1px;
        }

        .rcard__texture {
          animation-name: texture;
          background-image: linear-gradient(
            -80deg,
            hsla(0, 0%, 100%, 0.3) 25%,
            hsla(0, 0%, 100%, 0) 45%
          );
        }

        /* animasi */
        @keyframes rotate_500 {
          from,
          to {
            animation-timing-function: ease-in;
            box-shadow:
              0 0 0 hsl(0, 0%, 80%),
              0.1rem 0 0 hsl(0, 0%, 100%),
              -0.2rem 0 0.75rem 0 hsla(0, 0%, 0%, 0.2);
            transform: rotateY(-10deg);
          }
          25%,
          75% {
            animation-timing-function: ease-out;
            box-shadow:
              0 0 0 hsl(0, 0%, 80%),
              0 0 0 hsl(0, 0%, 100%),
              -0.25rem -0.05rem 1rem 0.15rem hsla(0, 0%, 0%, 0.25);
            transform: rotateY(0deg);
          }
          50% {
            animation-timing-function: ease-in;
            box-shadow:
              -0.1rem 0 0 hsl(0, 0%, 80%),
              0 0 0 hsl(0, 0%, 100%),
              -0.3rem -0.1rem 1.5rem 0.3rem hsla(0, 0%, 0%, 0.3);
            transform: rotateY(10deg);
          }
        }

        @keyframes texture {
          from,
          to {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(-50%, 0, 0);
          }
        }
      `}</style>
    </div>
  );
}
