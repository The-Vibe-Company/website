// Draws the 1200x630 social cards of the Data Hub from content/data, so a card
// never holds a figure of its own. Name the datasets by their French id, and the
// page that lists them `hub`:
//
//   bun run data-og:generate hub coding-agents
//
// Writes public/og/<locale>/data.jpg or public/og/<locale>/data/<slug>.jpg for
// both languages. The figure of a dataset, its label and its source are those of
// the row `cardStat` picks in src/lib/data-hub.ts, which is the last release for
// the release calendar; the hub counts every figure (`hubFigure`). The alt text of
// the card reads the same ones. Geist comes from Google Fonts, so this needs the
// network. What each card was drawn with goes to src/generated/data-og.json, to
// commit with the images: data:freshness-check fails when the data has moved since.
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { DATASETS } from '../src/lib/data-hub'
import { cards, record, type CardProps } from './data-og-record'

const [INK, PAPER, BRAND] = ['#0c0c0d', '#f4f2ec', '#f27313']
const WEIGHTS = [400, 500, 700] as const

async function geist(weight: (typeof WEIGHTS)[number]) {
  const css = await fetch(`https://fonts.googleapis.com/css2?family=Geist:wght@${weight}`)
  const url = /url\((\S+?\.ttf)\)/.exec(await css.text())?.[1]
  if (!url) throw new Error(`No Geist ${weight} on Google Fonts`)
  const font = await fetch(url)
  if (!font.ok) throw new Error(`Geist ${weight}: HTTP ${font.status}`)
  return { name: 'Geist', data: await font.arrayBuffer(), weight, style: 'normal' as const }
}

// Words are placed one by one and measured without their kerning, which leaves
// uneven gaps between them: a line set whole has none to place.
const whole = (text: string) => text.replaceAll(' ', '\u00a0')
/** A label in lines the card can hold, and their size: over two lines, it is set smaller. */
function lines(text: string): [lines: string[], size: number] {
  const large = text.match(/\S.{0,65}(?=\s|$)/g)!
  return large.length > 2 ? [text.match(/\S.{0,114}(?=\s|$)/g)!, 21] : [large, 33]
}

function Card(props: CardProps) {
  // A short figure stands on one line, a longer one on two, cut at its comma.
  const size = props.size ?? (props.figure.length <= 18 ? 100 : 62)
  const [label, labelSize] = lines(props.label)
  return (
    <div style={{ width: 1200, height: 630, display: 'flex', background: PAPER, color: INK, fontFamily: 'Geist', letterSpacing: '-0.012em' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 244, background: INK }} />
      <div style={{ position: 'absolute', left: 64, top: 56, width: 18, height: 18, background: BRAND }} />
      <div style={{ position: 'absolute', left: 102, top: 50, fontSize: 24, fontWeight: 500, color: PAPER }}>
        {whole('THE VIBE COMPANY / DATA')}
      </div>
      <div style={{ position: 'absolute', left: 1102, top: 50, fontSize: 24, fontWeight: 500, color: PAPER }}>
        {props.locale.toUpperCase()}
      </div>
      <div style={{ position: 'absolute', left: 64, top: 114, fontSize: 76, fontWeight: 700, color: PAPER }}>
        {whole(props.title)}
      </div>
      <div style={{ position: 'absolute', left: 64, top: 298, width: 9, height: 125, background: BRAND }} />
      <div
        style={{
          position: 'absolute', left: 101, top: 290, width: 1036, height: 133, display: 'flex',
          alignItems: 'center', fontSize: size, lineHeight: 1.08, fontWeight: 700,
          whiteSpace: 'pre-wrap',
        }}
      >
        {size > 62 ? whole(props.figure) : props.figure.replace(', ', ',\n')}
      </div>
      <div
        style={{
          position: 'absolute', left: 64, top: 450, width: 1073, height: 76, display: 'flex',
          flexDirection: 'column', justifyContent: 'center', fontSize: labelSize, lineHeight: 1.1,
        }}
      >
        {label.map((line) => (
          <div key={line}>{whole(line)}</div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 64, top: 553, width: 1073, height: 1, background: '#b9b8b3' }} />
      <div style={{ position: 'absolute', left: 63, top: 574, fontSize: 23, fontWeight: 500, color: '#454543' }}>
        {whole(`Source · ${props.source}`)}
      </div>
    </div>
  )
}

const ids = process.argv.slice(2)
if (!ids.length || ids.some((id) => id !== 'hub' && !DATASETS[id])) {
  console.error(`Name one or more cards: hub, ${Object.keys(DATASETS).join(', ')}`)
  process.exit(1)
}

const fonts = await Promise.all(WEIGHTS.map(geist))
for (const id of ids)
  for (const [out, props] of cards(id)) {
    const card = new ImageResponse(<Card {...props} />, { width: 1200, height: 630, fonts })
    await sharp(Buffer.from(await card.arrayBuffer()))
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toFile(out)
    record(out, props)
    console.log(`${out}  ${props.figure}`)
  }
