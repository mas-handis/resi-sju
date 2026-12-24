import React, { useLayoutEffect, useRef } from 'react';
import { FRAGILE_STICKER_DATA_URL } from '../assets/fragileDataUrl';
import {
  getBottomRowHeightPx,
  getKelompokColor,
  getResiBottomRows,
  isRegionalResiPreset,
} from '../constants';
import { ResiItem, SenderHeader } from '../types';
import { SuaraMuhammadiyahLogo } from './SuaraMuhammadiyahLogo';

interface ResiCardPrintProps {
  item: ResiItem;
  sender: SenderHeader;
  isExport?: boolean;
}

function getCodeFontSize(value: string, rowCount = 1): number {
  const len = value.trim().length;
  const scale = rowCount >= 3 ? 0.84 : rowCount === 2 ? 0.92 : 1;
  let base = 17;
  if (len <= 3) base = 38;
  else if (len <= 5) base = 30;
  else if (len <= 7) base = 22;
  return Math.round(base * scale);
}

function formatPhoneDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (/^(no\.?\s*hp|hp|telp|wa)/i.test(trimmed)) {
    return trimmed;
  }
  return `No. HP: ${trimmed}`;
}

const LEFT_LABEL_WIDTH = 66;
const RIGHT_COL_WIDTH = 144;

export const ResiCardPrint: React.FC<ResiCardPrintProps> = React.memo(({
  item,
  sender,
  isExport = false,
}) => {
  const kepadaLines = item.kepada.split('\n');
  const firstLine = kepadaLines[0] ?? '';
  const restLines = kepadaLines.slice(1).join('\n');
  const hasKepada = item.kepada.trim().length > 0;
  const hasNoHp = item.noHp.trim().length > 0;
  const bottomRows = getResiBottomRows(item);
  const bottomRowHeight = getBottomRowHeightPx(bottomRows.length);
  const bottomRowsSignature = bottomRows
    .map((r) => `${r.colorId}|${r.namaBarang}|${r.qty}`)
    .join(';;');

  // Detect "<number>" or "<number> KOLI" in `dari` so "KOLI" always renders automatically below the number
  const dariTrimmed = item.dari.trim();
  const koliMatch = dariTrimmed.match(/^(\d+)(?:\s*koli)?$/i);

  // Refs for auto-fitting Kop Pengirim text lines cleanly
  const kopBoxRef = useRef<HTMLDivElement | null>(null);
  const kopTitleRef = useRef<HTMLDivElement | null>(null);
  const kopAddrRef = useRef<HTMLDivElement | null>(null);
  const kopContactRef = useRef<HTMLDivElement | null>(null);

  // Refs for auto-fitting Regional (HIMPAUDI / IGABA) Pengirim & Koli boxes
  const regionalLeftBoxRef = useRef<HTMLDivElement | null>(null);
  const regionalTitleRef = useRef<HTMLDivElement | null>(null);
  const regionalPhoneRef = useRef<HTMLDivElement | null>(null);
  const regionalKoliBoxRef = useRef<HTMLDivElement | null>(null);
  const regionalKoliTextRef = useRef<HTMLSpanElement | null>(null);
  const regionalDariBoxRef = useRef<HTMLDivElement | null>(null);
  const regionalDariTextRef = useRef<HTMLSpanElement | null>(null);

  // Refs for auto-fitting Kepada + Alamat + No HP to fill available space safely
  const kepadaBoxRef = useRef<HTMLDivElement | null>(null);
  const kepadaContentRef = useRef<HTMLDivElement | null>(null);
  const firstLineRef = useRef<HTMLDivElement | null>(null);
  const restLinesRef = useRef<HTMLDivElement | null>(null);
  const noHpRef = useRef<HTMLDivElement | null>(null);

  // Refs for auto-fitting 1–3 colored bottom rows (Pesanan & QTY)
  const barangBoxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barangTextRefs = useRef<(HTMLDivElement | null)[]>([]);
  const qtyBoxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const qtyTextRefs = useRef<(HTMLDivElement | null)[]>([]);

  useLayoutEffect(() => {
    const box = kepadaBoxRef.current;
    const content = kepadaContentRef.current;
    if (!box || !content || (!hasKepada && !hasNoHp)) return;

    const availH = box.clientHeight;
    const availW = box.clientWidth;
    if (availH <= 0 || availW <= 0) return;

    const applySize = (baseSize: number) => {
      const firstSize = Math.round(baseSize * 1.12);
      const gapSmall = Math.max(2, Math.round(baseSize * 0.14));
      const gapPhone = Math.max(3, Math.round(baseSize * 0.2));

      if (firstLineRef.current) {
        firstLineRef.current.style.fontSize = `${firstSize}px`;
      }
      if (restLinesRef.current) {
        restLinesRef.current.style.fontSize = `${baseSize}px`;
        restLinesRef.current.style.marginTop = `${gapSmall}px`;
      }
      if (noHpRef.current) {
        noHpRef.current.style.fontSize = `${baseSize}px`;
        noHpRef.current.style.marginTop = hasKepada ? `${gapPhone}px` : '0px';
      }
    };

    const minSize = 9;
    const maxSize = 32;

    let low = minSize;
    let high = maxSize;
    let best = minSize;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      applySize(mid);

      // Leave a 10px vertical safety buffer so descenders never clip in print
      const fitsHeight = content.scrollHeight <= availH - 10;
      const fitsWidth = content.scrollWidth <= availW;

      if (fitsHeight && fitsWidth) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    applySize(best);
  }, [
    item.kepada,
    item.noHp,
    hasKepada,
    hasNoHp,
    bottomRows.length,
    sender.presetId,
    sender.logoDataUrl,
  ]);

  useLayoutEffect(() => {
    const fitSingleBox = (
      box: HTMLDivElement | null,
      textEl: HTMLDivElement | null,
      minSize: number,
      maxSize: number,
      extraReserveH = 6
    ) => {
      if (!box || !textEl) return;
      const style = getComputedStyle(box);
      const padH = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const padW = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const availH = box.clientHeight - padH - extraReserveH;
      const availW = box.clientWidth - padW;
      if (availH <= 0 || availW <= 0) return;

      let low = minSize;
      let high = maxSize;
      let best = minSize;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        textEl.style.fontSize = `${mid}px`;
        if (textEl.scrollHeight <= availH && textEl.scrollWidth <= availW) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      textEl.style.fontSize = `${best}px`;
    };

    const rowCount = bottomRows.length;
    const barangMax = rowCount >= 3 ? 15 : rowCount === 2 ? 18 : 24;
    const barangMin = rowCount >= 3 ? 9 : 10;
    const qtyMax = rowCount >= 3 ? 13 : rowCount === 2 ? 16 : 22;
    const qtyMin = rowCount >= 3 ? 9 : 10;
    const qtyReserve = rowCount >= 3 ? 10 : rowCount === 2 ? 12 : 16;

    bottomRows.forEach((row, idx) => {
      if (row.namaBarang.trim()) {
        fitSingleBox(
          barangBoxRefs.current[idx],
          barangTextRefs.current[idx],
          barangMin,
          barangMax,
          rowCount >= 3 ? 3 : 6
        );
      }
      if (row.qty.trim()) {
        fitSingleBox(
          qtyBoxRefs.current[idx],
          qtyTextRefs.current[idx],
          qtyMin,
          qtyMax,
          qtyReserve
        );
      }
    });
  }, [bottomRowsSignature, bottomRows.length]);

  useLayoutEffect(() => {
    const box = kopBoxRef.current;
    if (!box) return;
    const availW = box.clientWidth;
    if (availW <= 0) return;

    const fitLineToWidth = (
      el: HTMLDivElement | null,
      minSize: number,
      maxSize: number
    ) => {
      if (!el) return;
      let low = minSize;
      let high = maxSize;
      let best = minSize;
      while (low <= high) {
        const mid = (low + high) / 2;
        el.style.fontSize = `${mid}px`;
        if (el.scrollWidth <= availW) {
          best = mid;
          low = mid + 0.5;
        } else {
          high = mid - 0.5;
        }
        if (high - low < 0.4) break;
      }
      el.style.fontSize = `${Math.floor(best * 10) / 10}px`;
    };

    fitLineToWidth(kopTitleRef.current, 12, 25);
    fitLineToWidth(kopAddrRef.current, 10, 17.5);
    fitLineToWidth(kopContactRef.current, 9, 14);
  }, [sender.title, sender.address, sender.phone, sender.email, sender.presetId, sender.logoDataUrl]);

  useLayoutEffect(() => {
    const box = regionalLeftBoxRef.current;
    if (!box) return;
    const availW = box.clientWidth - 16;
    if (availW <= 0) return;

    const fitLineToWidth = (
      el: HTMLDivElement | null,
      minSize: number,
      maxSize: number
    ) => {
      if (!el) return;
      let low = minSize;
      let high = maxSize;
      let best = minSize;
      while (low <= high) {
        const mid = (low + high) / 2;
        el.style.fontSize = `${mid}px`;
        if (el.scrollWidth <= availW) {
          best = mid;
          low = mid + 0.5;
        } else {
          high = mid - 0.5;
        }
        if (high - low < 0.4) break;
      }
      el.style.fontSize = `${Math.floor(best * 10) / 10}px`;
    };

    fitLineToWidth(regionalTitleRef.current, 12, 26);
    fitLineToWidth(regionalPhoneRef.current, 11, 20);
  }, [sender.title, sender.phone, sender.presetId, bottomRows.length]);

  useLayoutEffect(() => {
    const fitSubCell = (
      box: HTMLDivElement | null,
      textEl: HTMLSpanElement | null
    ) => {
      if (!box || !textEl) return;
      const availH = box.clientHeight - 8;
      const availW = box.clientWidth - 8;
      if (availH <= 0 || availW <= 0) return;

      let low = 8;
      let high = 20;
      let best = 8;
      while (low <= high) {
        const mid = (low + high) / 2;
        textEl.style.fontSize = `${mid}px`;
        if (textEl.scrollHeight <= availH && textEl.scrollWidth <= availW) {
          best = mid;
          low = mid + 0.5;
        } else {
          high = mid - 0.5;
        }
        if (high - low < 0.4) break;
      }
      textEl.style.fontSize = `${Math.floor(best * 10) / 10}px`;
    };

    fitSubCell(regionalKoliBoxRef.current, regionalKoliTextRef.current);
    fitSubCell(regionalDariBoxRef.current, regionalDariTextRef.current);
  }, [item.koliKe, item.dari, sender.presetId, bottomRows.length]);

  const hasContactLine = Boolean(sender.phone || sender.email);
  const isRegional = isRegionalResiPreset(sender.presetId);
  const hasAnyBottomContent = bottomRows.some(
    (r) => r.namaBarang.trim().length > 0 || (r.useQty !== false && r.qty.trim().length > 0)
  );
  const showBottomRows = !isRegional || !isExport || hasAnyBottomContent;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        border: '2px solid #000000',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        fontFamily: 'Calibri, "Carlito", Arial, Helvetica, sans-serif',
        color: '#000000',
        overflow: 'hidden',
      }}
    >
      {isRegional ? (
        /* Regional Lembaga Layout (HIMPAUDI / IGABA) */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Top Header Row: PENGIRIM : | KEPADA : */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              borderBottom: '1.5px solid #000000',
              height: '24px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: '39%',
                borderRight: '1.5px solid #000000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13.5px',
                fontWeight: 900,
                letterSpacing: '0.03em',
              }}
            >
              PENGIRIM :
            </div>
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13.5px',
                fontWeight: 900,
                letterSpacing: '0.03em',
              }}
            >
              KEPADA :
            </div>
          </div>

          {/* Main 2-Column Body */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'row',
            }}
          >
            {/* Left Column: Logo + Lembaga Daerah + Phone */}
            <div
              ref={regionalLeftBoxRef}
              style={{
                width: '39%',
                flexShrink: 0,
                borderRight: '1.5px solid #000000',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px 8px',
                textAlign: 'center',
                boxSizing: 'border-box',
                gap: '3px',
                overflow: 'hidden',
              }}
            >
              <SuaraMuhammadiyahLogo
                presetId={sender.presetId}
                logoDataUrl={sender.logoDataUrl}
                height={bottomRows.length >= 3 ? 68 : bottomRows.length === 2 ? 82 : 102}
                maxWidth={190}
              />
              <div
                ref={regionalTitleRef}
                style={{
                  fontSize: '21px',
                  fontWeight: 900,
                  lineHeight: 1.12,
                  color: sender.presetId === 'igaba' ? '#1B4D2E' : '#000000',
                  whiteSpace: 'nowrap',
                }}
              >
                {sender.title}
              </div>
              {sender.phone && (
                <div
                  ref={regionalPhoneRef}
                  style={{
                    fontSize: '17px',
                    fontWeight: 800,
                    lineHeight: 1.15,
                    color: '#000000',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {sender.phone}
                </div>
              )}
              {sender.address && (
                <div
                  style={{
                    fontSize: '9.5px',
                    fontWeight: 600,
                    lineHeight: 1.15,
                    color: '#374151',
                  }}
                >
                  {sender.address}
                </div>
              )}
            </div>

            {/* Right Column: Recipient Centered + Sub-Row (FRAGILE | KOLI KE | DARI) */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                ref={kepadaBoxRef}
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  textAlign: 'center',
                  padding: '6px 10px',
                  boxSizing: 'border-box',
                }}
              >
                {hasKepada || hasNoHp ? (
                  <div
                    ref={kepadaContentRef}
                    style={{
                      width: '100%',
                      textAlign: 'center',
                    }}
                  >
                    {hasKepada && (
                      <>
                        <div
                          ref={firstLineRef}
                          style={{
                            fontSize: '18px',
                            fontWeight: 800,
                            lineHeight: 1.22,
                            color: '#000000',
                            wordBreak: 'break-word',
                          }}
                        >
                          {firstLine}
                        </div>
                        {restLines.length > 0 && (
                          <div
                            ref={restLinesRef}
                            style={{
                              fontSize: '15px',
                              fontWeight: 700,
                              lineHeight: 1.25,
                              color: '#111827',
                              marginTop: '2px',
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                            }}
                          >
                            {restLines}
                          </div>
                        )}
                      </>
                    )}
                    {hasNoHp && (
                      <div
                        ref={noHpRef}
                        style={{
                          fontSize: '15px',
                          fontWeight: 800,
                          lineHeight: 1.25,
                          color: '#000000',
                          marginTop: hasKepada ? '3px' : '0px',
                          wordBreak: 'break-word',
                        }}
                      >
                        {item.noHp.trim()}
                      </div>
                    )}
                  </div>
                ) : !isExport ? (
                  <div
                    style={{
                      fontSize: '13px',
                      fontStyle: 'italic',
                      color: '#94A3B8',
                    }}
                  >
                    Nama penerima &amp; alamat lengkap...
                  </div>
                ) : null}
              </div>

              {/* Sub-row: FRAGILE | KOLI KE ... | DARI... */}
              <div
                style={{
                  height: bottomRows.length >= 3 ? '44px' : '54px',
                  borderTop: '1.5px solid #000000',
                  display: 'flex',
                  flexDirection: 'row',
                  flexShrink: 0,
                }}
              >
                {/* FRAGILE sticker */}
                <div
                  style={{
                    width: '36%',
                    borderRight: '1.5px solid #000000',
                    padding: '2px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={FRAGILE_STICKER_DATA_URL}
                    alt="FRAGILE"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                </div>

                {/* KOLI KE ... */}
                <div
                  style={{
                    flex: 1,
                    borderRight: '1.5px solid #000000',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      borderBottom: '1px solid #000000',
                      padding: '2px 4px',
                      textAlign: 'center',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      flexShrink: 0,
                    }}
                  >
                    KOLI KE ...
                  </div>
                  <div
                    ref={regionalKoliBoxRef}
                    style={{
                      flex: 1,
                      minHeight: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '3px 4px',
                      overflow: 'hidden',
                    }}
                  >
                    {item.koliKe.trim() ? (
                      <span
                        ref={regionalKoliTextRef}
                        style={{
                          fontSize: '18px',
                          fontWeight: 900,
                          lineHeight: 1,
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.koliKe}
                      </span>
                    ) : !isExport ? (
                      <span style={{ fontSize: '16px', fontWeight: 700, color: '#CBD5E1' }}>
                        —
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* DARI... */}
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      borderBottom: '1px solid #000000',
                      padding: '2px 4px',
                      textAlign: 'center',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      flexShrink: 0,
                    }}
                  >
                    DARI...
                  </div>
                  <div
                    ref={regionalDariBoxRef}
                    style={{
                      flex: 1,
                      minHeight: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '3px 4px',
                      overflow: 'hidden',
                    }}
                  >
                    {dariTrimmed ? (
                      <span
                        ref={regionalDariTextRef}
                        style={{
                          fontSize: '17px',
                          fontWeight: 900,
                          lineHeight: 1,
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {koliMatch ? `${koliMatch[1]} KOLI` : dariTrimmed}
                      </span>
                    ) : !isExport ? (
                      <span style={{ fontSize: '16px', fontWeight: 700, color: '#CBD5E1' }}>
                        —
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Upper Main Body: Left ([DARI | Kop] + [KEPADA | Recipient]) & Right Corner ([KOLI KE] + [DARI]) */
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'row',
        }}
      >
        {/* Left Section */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Row 1: Kolom Kiri "DARI" + Logo & Kop Pengirim */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'stretch',
              borderBottom: '1.5px solid #000000',
              backgroundColor: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            {/* Left Label Column: DARI */}
            <div
              style={{
                width: `${LEFT_LABEL_WIDTH}px`,
                flexShrink: 0,
                borderRight: '1.5px solid #000000',
                backgroundColor: '#F3F4F6',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px 6px',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.05em',
                color: '#111827',
                boxSizing: 'border-box',
              }}
            >
              DARI
            </div>

            {/* Logo + Kop Details */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 10px',
              }}
            >
              <SuaraMuhammadiyahLogo
                presetId={sender.presetId}
                logoDataUrl={sender.logoDataUrl}
                height={sender.presetId === 'sju' ? 36 : 46}
                maxWidth={sender.presetId === 'sju' ? 160 : 112}
              />
              <div
                style={{
                  width: '1.5px',
                  alignSelf: 'stretch',
                  backgroundColor: '#D1D5DB',
                  margin: '1px 0',
                  flexShrink: 0,
                }}
              />
              <div
                ref={kopBoxRef}
                style={{
                  minWidth: 0,
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'center',
                }}
              >
                <div
                  ref={kopTitleRef}
                  style={{
                    fontSize: '21px',
                    fontWeight: 900,
                    letterSpacing: '0.015em',
                    lineHeight: 1.18,
                    color: '#000000',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {sender.title}
                </div>
                <div
                  ref={kopAddrRef}
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    lineHeight: 1.24,
                    color: '#111827',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {sender.address}
                </div>
                {hasContactLine && (
                  <div
                    ref={kopContactRef}
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 600,
                      lineHeight: 1.26,
                      color: '#374151',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {sender.phone ? `Telp. ${sender.phone}` : ''}
                    {sender.phone && sender.email ? ' | ' : ''}
                    {sender.email ? `Email: ${sender.email}` : ''}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Kolom Kiri "KEPADA" + Penerima & Alamat & No HP */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'stretch',
              overflow: 'hidden',
            }}
          >
            {/* Left Label Column: KEPADA (aligned vertically with DARI above) */}
            <div
              style={{
                width: `${LEFT_LABEL_WIDTH}px`,
                flexShrink: 0,
                borderRight: '1.5px solid #000000',
                backgroundColor: '#F3F4F6',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.04em',
                color: '#111827',
                boxSizing: 'border-box',
              }}
            >
              KEPADA
            </div>

            <div
              ref={kepadaBoxRef}
              style={{
                flex: 1,
                minWidth: 0,
                height: '100%',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '6px 12px',
                boxSizing: 'border-box',
              }}
            >
              {hasKepada || hasNoHp ? (
                <div
                  ref={kepadaContentRef}
                  style={{
                    width: '100%',
                    paddingTop: '2px',
                    paddingBottom: '4px',
                  }}
                >
                  {hasKepada && (
                    <>
                      <div
                        ref={firstLineRef}
                        style={{
                          fontSize: '22px',
                          fontWeight: 800,
                          lineHeight: 1.24,
                          color: '#000000',
                          wordBreak: 'break-word',
                        }}
                      >
                        {firstLine}
                      </div>
                      {restLines.length > 0 && (
                        <div
                          ref={restLinesRef}
                          style={{
                            fontSize: '19px',
                            fontWeight: 700,
                            lineHeight: 1.28,
                            color: '#111827',
                            marginTop: '3px',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {restLines}
                        </div>
                      )}
                    </>
                  )}

                  {hasNoHp && (
                    <div
                      ref={noHpRef}
                      style={{
                        fontSize: '19px',
                        fontWeight: 800,
                        lineHeight: 1.28,
                        color: '#000000',
                        marginTop: hasKepada ? '4px' : '0px',
                        wordBreak: 'break-word',
                      }}
                    >
                      {formatPhoneDisplay(item.noHp)}
                    </div>
                  )}
                </div>
              ) : !isExport ? (
                <div
                  style={{
                    fontSize: '13.5px',
                    fontStyle: 'italic',
                    color: '#94A3B8',
                  }}
                >
                  Nama instansi/penerima &amp; alamat lengkap...
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right Corner Column — Row 1: KOLI KE, Row 2: DARI */}
        <div
          style={{
            width: `${RIGHT_COL_WIDTH}px`,
            flexShrink: 0,
            borderLeft: '2px solid #000000',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Corner Row 1: KOLI KE */}
          <div
            style={{
              flex: 1,
              borderBottom: '1.5px solid #000000',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                borderBottom: '1px solid #000000',
                backgroundColor: '#F3F4F6',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                padding: '4px 6px',
                textAlign: 'center',
                fontSize: '10.5px',
                fontWeight: 800,
                letterSpacing: '0.09em',
                color: '#000000',
                flexShrink: 0,
              }}
            >
              KOLI KE
            </div>
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px 6px',
              }}
            >
              {item.koliKe.trim() ? (
                <span
                  style={{
                    display: 'block',
                    fontSize: `${getCodeFontSize(item.koliKe, bottomRows.length)}px`,
                    fontWeight: 900,
                    lineHeight: 1,
                    color: '#000000',
                    fontVariantNumeric: 'tabular-nums',
                    textAlign: 'center',
                  }}
                >
                  {item.koliKe}
                </span>
              ) : !isExport ? (
                <span style={{ fontSize: '22px', fontWeight: 700, color: '#CBD5E1' }}>—</span>
              ) : null}
            </div>
          </div>

          {/* Corner Row 2: DARI */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                borderBottom: '1px solid #000000',
                backgroundColor: '#F3F4F6',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact',
                padding: '4px 6px',
                textAlign: 'center',
                fontSize: '10.5px',
                fontWeight: 800,
                letterSpacing: '0.09em',
                color: '#000000',
                flexShrink: 0,
              }}
            >
              DARI
            </div>
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px',
                padding: '4px 6px',
              }}
            >
              {dariTrimmed ? (
                koliMatch ? (
                  <>
                    <span
                      style={{
                        display: 'block',
                        fontSize: `${getCodeFontSize(koliMatch[1], bottomRows.length)}px`,
                        fontWeight: 900,
                        lineHeight: 0.95,
                        color: '#000000',
                        fontVariantNumeric: 'tabular-nums',
                        textAlign: 'center',
                      }}
                    >
                      {koliMatch[1]}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: bottomRows.length >= 3 ? '9px' : '10px',
                        fontWeight: 800,
                        lineHeight: 1,
                        letterSpacing: '0.12em',
                        color: '#1F2937',
                        textAlign: 'center',
                      }}
                    >
                      KOLI
                    </span>
                  </>
                ) : (
                  <span
                    style={{
                      display: 'block',
                      fontSize: `${getCodeFontSize(dariTrimmed, bottomRows.length)}px`,
                      fontWeight: 900,
                      lineHeight: 1,
                      color: '#000000',
                      fontVariantNumeric: 'tabular-nums',
                      textAlign: 'center',
                      wordBreak: 'break-word',
                    }}
                  >
                    {dariTrimmed}
                  </span>
                )
              ) : !isExport ? (
                <span style={{ fontSize: '22px', fontWeight: 700, color: '#CBD5E1' }}>—</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Bottom Rows: 1 to 3 stacked color-coded rows (Kelompok A/B/KB/Tanpa Kelompok) */}
      {showBottomRows && (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {bottomRows.map((row, idx) => {
          const colorCfg = getKelompokColor(row.colorId);
          const hasRowBarang = row.namaBarang.trim().length > 0;
          const useRowQty = row.useQty !== false;
          const hasRowQty = useRowQty && row.qty.trim().length > 0;
          const qtyLabelFontSize =
            bottomRows.length >= 3 ? '7.5px' : bottomRows.length === 2 ? '8px' : '9px';

          return (
            <div
              key={row.id}
              style={{
                borderTop: '1.5px solid #000000',
                display: 'flex',
                flexDirection: 'row',
                height: `${bottomRowHeight}px`,
                flexShrink: 0,
              }}
            >
              <div
                ref={(el) => {
                  barangBoxRefs.current[idx] = el;
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: colorCfg.hex,
                  WebkitPrintColorAdjust: 'exact',
                  printColorAdjust: 'exact',
                  padding: bottomRows.length >= 3 ? '2px 10px' : '4px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
              >
                {hasRowBarang ? (
                  <div
                    ref={(el) => {
                      barangTextRefs.current[idx] = el;
                    }}
                    style={{
                      width: '100%',
                      fontSize: bottomRows.length >= 3 ? '14px' : bottomRows.length === 2 ? '17px' : '22px',
                      fontWeight: 900,
                      letterSpacing: '0.02em',
                      lineHeight: 1.15,
                      color: colorCfg.textHex,
                      textTransform: 'uppercase',
                      textAlign: 'center',
                      wordBreak: 'break-word',
                    }}
                  >
                    {row.namaBarang}
                  </div>
                ) : !isExport ? (
                  <div
                    style={{
                      width: '100%',
                      color: colorCfg.placeholderHex,
                      opacity: 0.72,
                      fontWeight: 700,
                      fontStyle: 'italic',
                      fontSize: bottomRows.length >= 3 ? '12px' : '14px',
                      textAlign: 'center',
                    }}
                  >
                    {`Pesanan (${colorCfg.label})...`}
                  </div>
                ) : (
                  '\u00A0'
                )}
              </div>

              {/* Corner QTY cell matching row color */}
              {(!isRegional || useRowQty) && (
              <div
                ref={(el) => {
                  qtyBoxRefs.current[idx] = el;
                }}
                style={{
                  width: `${RIGHT_COL_WIDTH}px`,
                  flexShrink: 0,
                  borderLeft: '2px solid #000000',
                  backgroundColor: colorCfg.hex,
                  WebkitPrintColorAdjust: 'exact',
                  printColorAdjust: 'exact',
                  padding: bottomRows.length >= 3 ? '2px 8px' : '3px 8px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: bottomRows.length >= 3 ? '1px' : '2px',
                  textAlign: 'center',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
              >
                {useRowQty ? (
                  <>
                    <span
                      style={{
                        display: 'block',
                        fontSize: qtyLabelFontSize,
                        fontWeight: 800,
                        letterSpacing: '0.1em',
                        lineHeight: 1,
                        color: colorCfg.textHex,
                      }}
                    >
                      QTY
                    </span>
                    {hasRowQty ? (
                      <div
                        ref={(el) => {
                          qtyTextRefs.current[idx] = el;
                        }}
                        style={{
                          width: '100%',
                          fontSize: bottomRows.length >= 3 ? '13px' : bottomRows.length === 2 ? '16px' : '21px',
                          fontWeight: 900,
                          letterSpacing: '0.02em',
                          lineHeight: 1,
                          color: colorCfg.textHex,
                          fontVariantNumeric: 'tabular-nums',
                          textAlign: 'center',
                          wordBreak: 'break-word',
                        }}
                      >
                        {row.qty}
                      </div>
                    ) : !isExport ? (
                      <span
                        style={{
                          color: colorCfg.placeholderHex,
                          opacity: 0.65,
                          fontWeight: 700,
                          fontStyle: 'italic',
                          fontSize: bottomRows.length >= 3 ? '11px' : '13px',
                          lineHeight: 1.05,
                        }}
                      >
                        —
                      </span>
                    ) : (
                      <span style={{ lineHeight: 1 }}>{'\u00A0'}</span>
                    )}
                  </>
                ) : (
                  <span style={{ lineHeight: 1 }}>{'\u00A0'}</span>
                )}
              </div>
              )}
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
});
