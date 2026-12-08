import QRCode from 'qrcode'
import jsQR from 'jsqr'
import logoSvg from './assets/logo.svg?raw'

const OUTPUT_SIZE = 1200
const NAVY = '#1b3e4a'
const MIN_LOGO_CLEARANCE_MODULES = 1
const LOGO_CLEARANCE_RATIO = 0.0

export interface QrArtifact {
  svg: string
  png: string
  scannable: boolean
  scanabilityMessage: string
}

export const qrColorOptions = [
  { value: NAVY, label: 'Navy on White', backgroundColor: '#ffffff' },
  { value: '#000000', label: 'Black on White', backgroundColor: '#ffffff' },
  { value: '#ffffff', label: 'White on Navy', backgroundColor: NAVY },
] as const

export type QrColor = (typeof qrColorOptions)[number]['value']

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function addLogo(svg: string, backgroundColor: string, logoColor: string): string {
  const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
  if (!viewBox) {
    throw new Error('The QR generator returned an SVG without a viewBox.')
  }

  const width = Number(viewBox[1])
  const height = Number(viewBox[2])
  const targetLogoSize = Math.min(width, height) * 0.2 * 0.9
  const targetClearanceModules = Math.max(
    MIN_LOGO_CLEARANCE_MODULES,
    targetLogoSize * LOGO_CLEARANCE_RATIO,
  )
  const backingSize = Math.ceil(
    targetLogoSize + targetClearanceModules * 2,
  )
  const logoSizeWithRatio = backingSize / (1 + 2 * LOGO_CLEARANCE_RATIO)
  const logoSize = LOGO_CLEARANCE_RATIO * logoSizeWithRatio >= MIN_LOGO_CLEARANCE_MODULES
    ? logoSizeWithRatio
    : backingSize - MIN_LOGO_CLEARANCE_MODULES * 2
  const backingX = Math.floor((width - backingSize) / 2)
  const backingY = Math.floor((height - backingSize) / 2)
  const centerX = backingX + backingSize / 2
  const centerY = backingY + backingSize / 2
  const tintedLogoSvg = logoSvg.replace(
    /(fill:)\s*#[\da-f]{3,8}/gi,
    `$1${logoColor}`,
  )
  const overlay = `
    <rect x="${backingX}" y="${backingY}"
      width="${backingSize}" height="${backingSize}"
      fill="${backgroundColor}" stroke="${backgroundColor}" stroke-width="0.1"/>
    <image x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}"
      width="${logoSize}" height="${logoSize}" href="${svgDataUri(tintedLogoSvg)}"
      preserveAspectRatio="xMidYMid meet"/>
  `

  return svg.replace('</svg>', `${overlay}</svg>`)
}

function imageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The generated QR image could not be loaded.'))
    image.src = dataUrl
  })
}

export async function createQrArtifact(
  input: string,
  includeLogo: boolean,
  qrColor: QrColor,
): Promise<QrArtifact> {
  const inputWithProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(input)
    ? input
    : `https://${input}`

  let url: URL
  try {
    url = new URL(inputWithProtocol)
  } catch {
    throw new Error('Enter a valid website address, such as example.com.')
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Enter a URL that starts with http:// or https://.')
  }

  const colorOption = qrColorOptions.find((option) => option.value === qrColor)
  if (!colorOption) {
    throw new Error('Choose a supported QR code color.')
  }

  const backgroundColor = colorOption.backgroundColor
  const logoColor = qrColor
  let svg = await QRCode.toString(url.href, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 4,
    width: OUTPUT_SIZE,
    color: {
      dark: qrColor,
      light: backgroundColor,
    },
  })

  if (includeLogo) {
    svg = addLogo(svg, backgroundColor, logoColor)
  }

  const png = await rasterizeSvg(svg, backgroundColor)

  let scannable = false
  let scanabilityMessage = 'Scan test failed — the QR code could not be decoded.'
  try {
    const image = await imageFromDataUrl(png)
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT_SIZE
    canvas.height = OUTPUT_SIZE
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('This browser does not support scanability testing.')
    }

    context.drawImage(image, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
    const imageData = context.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    })
    scannable = decoded?.data === url.href
    scanabilityMessage = scannable
      ? 'Scan test passed — the downloaded image decodes to your URL.'
      : decoded
        ? 'Scan test failed — the image decoded to different content.'
        : 'Scan test failed — the QR code could not be decoded.'
  } catch (error) {
    scanabilityMessage = error instanceof Error
      ? `Scan test failed — ${error.message}`
      : 'Scan test failed — the QR code could not be decoded.'
  }

  return {
    svg,
    png,
    scannable,
    scanabilityMessage,
  }
}

async function rasterizeSvg(svg: string, backgroundColor: string): Promise<string> {
  const image = await imageFromDataUrl(svgDataUri(svg))
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser does not support PNG rendering.')
  }

  context.fillStyle = backgroundColor
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.drawImage(image, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  return canvas.toDataURL('image/png')
}
