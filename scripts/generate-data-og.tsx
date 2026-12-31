// Draws the 1200x630 social cards of the Data Hub from content/data, so a card
// never holds a figure of its own. Name the datasets by their French id, and the
// page that lists them `hub`:
//
//   bun run data-og:generate hub coding-agents
//
// Writes public/og/<locale>/data.jpg or public/og/<locale>/data/<slug>.jpg for
// both languages. The figure of a dataset, its label and its source are those of
// the row `cardStat` picks in src/lib/data-hub.ts; the hub counts every figure
// (`hubFigure`). The alt text of the card reads the same ones. Geist comes from
// Google Fonts, so this needs the network.
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { DATASETS, cardStat, hubFigure } from '../src/lib/data-hub'
import { DATA_HUBS, SITE_NAME } from '../src/lib/site'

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
/** A sentence in lines the card can hold. */
const lines = (text: string) => text.match(/\S.{0,65}(?=\s|$)/g)!.map(whole)

type CardProps = {
  locale: string
  title: string
  figure: string
  label: string
  source: string
  /** Size at which a long figure still stands on one line. */
  size?: number
}

function Card(props: CardProps) {
  // A short figure stands on one line, a longer one on two, cut at its comma.
  const size = props.size ?? (props.figure.length <= 18 ? 100 : 62)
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
          flexDirection: 'column', justifyContent: 'center', fontSize: 33, lineHeight: 1.1,
        }}
      >
        {lines(props.label).map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 64, top: 553, width: 1073, height: 1, background: '#b9b8b3' }} />
      <div style={{ position: 'absolute', left: 63, top: 574, fontSize: 23, fontWeight: 500, color: '#454543' }}>
        {whole(`Source · ${props.source}`)}
      </div>
    </div>
  )
}

/** Both languages of a card, by page address. */
function cards(id: string): [slug: string, CardProps][] {
  if (id === 'hub')
    return Object.values(DATA_HUBS).map(({ slug, locale, title, seoDescription }) => [
      slug,
      {
        locale, title, figure: hubFigure(locale), label: seoDescription, source: SITE_NAME,
        size: locale === 'fr' ? 95 : 88,
      },
    ])
  return Object.entries(DATASETS[id]).map(([locale, data]) => {
    const { title } = DATA_HUBS[locale as keyof typeof DATA_HUBS].pages.find((page) => page.id === id)!
    const { figure, label, source } = cardStat(data)
    return [data.slug, { locale, title, figure, label, source }]
  })
}

const ids = process.argv.slice(2)
if (!ids.length || ids.some((id) => id !== 'hub' && !DATASETS[id])) {
  console.error(`Name one or more cards: hub, ${Object.keys(DATASETS).join(', ')}`)
  process.exit(1)
}

const fonts = await Promise.all(WEIGHTS.map(geist))
for (const id of ids)
  for (const [slug, props] of cards(id)) {
    const card = new ImageResponse(<Card {...props} />, { width: 1200, height: 630, fonts })
    const out = `public/og${slug}.jpg`
    await sharp(Buffer.from(await card.arrayBuffer()))
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toFile(out)
    console.log(`${out}  ${props.figure}`)
  }
