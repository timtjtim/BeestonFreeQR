import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { toUnicode } from 'punycode'
import tlds from 'tlds'
import logoSvg from './assets/logo.svg?raw'

const OUTPUT_SIZE = 1200
const QR_MARGIN_MODULES = 4
const QR_CORNER_RADIUS_PERCENT = 2.25
const NAVY = '#1b3e4a'
const MIN_LOGO_CLEARANCE_MODULES = 1
const LOGO_CLEARANCE_RATIO = 0.0
const recognizedTlds = new Set(tlds.map((tld) => tld.toLowerCase()))

export interface QrArtifact {
  svg: string
  scannable: boolean
  scanabilityMessage: string
}

export const qrColorOptions = [
  { value: NAVY, label: 'Navy' },
  { value: '#000000', label: 'Black' },
  { value: '#ffffff', label: 'White' },
] as const

export const backgroundColorOptions = [
  { value: 'transparent', label: 'Transparent' },
  { value: '#ffffff', label: 'White' },
  { value: NAVY, label: 'Navy' },
] as const

export type QrColor = (typeof qrColorOptions)[number]['value']
export type QrBackgroundColor = (typeof backgroundColorOptions)[number]['value']

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function getLogoGeometry(gridSize: number) {
  const targetLogoSize = gridSize * 0.2 * 0.9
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
  const backingX = Math.floor((gridSize - backingSize) / 2)
  const backingY = Math.floor((gridSize - backingSize) / 2)
  const centerX = backingX + backingSize / 2
  const centerY = backingY + backingSize / 2

  return {
    backingSize,
    backingX,
    backingY,
    logoSize,
    centerX,
    centerY,
  }
}

function createQrSvg(
  modules: Uint8Array,
  moduleCount: number,
  qrColor: QrColor,
  backgroundColor: QrBackgroundColor,
  includeLogo: boolean,
): string {
  const gridSize = moduleCount + QR_MARGIN_MODULES * 2
  const logo = includeLogo ? getLogoGeometry(gridSize) : null
  let modulePath = ''

  for (let row = 0; row < moduleCount; row += 1) {
    let column = 0
    while (column < moduleCount) {
      const inLogoArea = logo !== null &&
        column + QR_MARGIN_MODULES >= logo.backingX &&
        column + QR_MARGIN_MODULES < logo.backingX + logo.backingSize &&
        row + QR_MARGIN_MODULES >= logo.backingY &&
        row + QR_MARGIN_MODULES < logo.backingY + logo.backingSize

      if (inLogoArea || modules[row * moduleCount + column] !== 1) {
        column += 1
        continue
      }

      const runStart = column
      while (column < moduleCount) {
        const inLogoArea = logo !== null &&
          column + QR_MARGIN_MODULES >= logo.backingX &&
          column + QR_MARGIN_MODULES < logo.backingX + logo.backingSize &&
          row + QR_MARGIN_MODULES >= logo.backingY &&
          row + QR_MARGIN_MODULES < logo.backingY + logo.backingSize
        if (inLogoArea || modules[row * moduleCount + column] !== 1) {
          break
        }
        column += 1
      }

      const runLength = column - runStart
      modulePath += `M${runStart + QR_MARGIN_MODULES} ${row + QR_MARGIN_MODULES}h${runLength}v1h-${runLength}z`
    }
  }

  const logoColorSvg = logoSvg.replace(
    /(fill:)\s*#[\da-f]{3,8}/gi,
    `$1${qrColor}`,
  )
  const logoOverlay = logo
    ? `
      ${backgroundColor === 'transparent' ? '' : `<rect x="${logo.backingX}" y="${logo.backingY}"
        width="${logo.backingSize}" height="${logo.backingSize}"
        fill="${backgroundColor}"/>`}
      <image x="${logo.centerX - logo.logoSize / 2}" y="${logo.centerY - logo.logoSize / 2}"
        width="${logo.logoSize}" height="${logo.logoSize}" href="${svgDataUri(logoColorSvg)}"
        preserveAspectRatio="xMidYMid meet"/>
    `
    : ''

  const background = backgroundColor === 'transparent'
    ? ''
    : `<rect width="${gridSize}" height="${gridSize}" rx="${QR_CORNER_RADIUS_PERCENT}%" ry="${QR_CORNER_RADIUS_PERCENT}%" fill="${backgroundColor}"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OUTPUT_SIZE}" height="${OUTPUT_SIZE}" viewBox="0 0 ${gridSize} ${gridSize}" shape-rendering="crispEdges">${background}<path fill="${qrColor}" d="${modulePath}"/>${logoOverlay}</svg>`
}

function imageFromSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The generated QR SVG could not be loaded.'))
    image.src = svgDataUri(svg)
  })
}

export async function createPngDataUrl(svg: string): Promise<string> {
  const image = await imageFromSvg(svg)
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser does not support PNG rendering.')
  }
  context.drawImage(image, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  return canvas.toDataURL('image/png')
}

export function validateUrl(input: string): URL {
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

  const hostname = url.hostname.replace(/\.$/, '').toLowerCase()
  const hostnameLabels = hostname.split('.')
  const tld = toUnicode(hostnameLabels.at(-1) ?? '').toLowerCase()
  const hostnameIsValid = hostname.length <= 253 &&
    hostnameLabels.length > 1 &&
    hostnameLabels.every((label) =>
      label.length <= 63 && /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label),
    )
  if (!hostnameIsValid || !recognizedTlds.has(tld)) {
    throw new Error('Enter a valid website address with a recognized domain extension, such as example.com.')
  }

  return url
}

export async function createQrArtifact(
  input: string,
  includeLogo: boolean,
  qrColor: QrColor,
  backgroundColor: QrBackgroundColor,
): Promise<QrArtifact> {
  const url = validateUrl(input)

  const qrColorIsValid = qrColorOptions.some((option) => option.value === qrColor)
  const backgroundColorIsValid = backgroundColorOptions.some((option) => option.value === backgroundColor)
  if (!qrColorIsValid || !backgroundColorIsValid || qrColor === backgroundColor) {
    throw new Error('Choose a supported QR code color.')
  }

  const qrCode = QRCode.create(url.href, {
    errorCorrectionLevel: 'H',
  })
  const svg = createQrSvg(
    qrCode.modules.data,
    qrCode.modules.size,
    qrColor,
    backgroundColor,
    includeLogo,
  )

  let scannable = false
  let scanabilityMessage = 'Scan test failed — the QR code could not be decoded.'
  try {
    const image = await imageFromSvg(svg)
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT_SIZE
    canvas.height = OUTPUT_SIZE
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('This browser does not support scanability testing.')
    }

    const scanBackground = backgroundColor === 'transparent'
      ? qrColor === '#ffffff' ? NAVY : '#ffffff'
      : backgroundColor
    context.fillStyle = scanBackground
    context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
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
    scannable,
    scanabilityMessage,
  }
}
