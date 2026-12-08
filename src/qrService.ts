import QRCode from 'qrcode'
import jsQR from 'jsqr'
import logoSvg from './assets/logo.svg?raw'

const OUTPUT_SIZE = 1200

export interface QrArtifact {
  svg: string
  png: string
  scannable: boolean
  scanabilityMessage: string
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function addLogo(svg: string): string {
  const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
  if (!viewBox) {
    throw new Error('The QR generator returned an SVG without a viewBox.')
  }

  const width = Number(viewBox[1])
  const height = Number(viewBox[2])
  const backingSize = Math.min(width, height) * 0.25
  const logoSize = backingSize * 0.72
  const centerX = width / 2
  const centerY = height / 2
  const overlay = `
    <rect x="${centerX - backingSize / 2}" y="${centerY - backingSize / 2}"
      width="${backingSize}" height="${backingSize}" rx="${backingSize * 0.12}"
      fill="#ffffff"/>
    <image x="${centerX - logoSize / 2}" y="${centerY - logoSize / 2}"
      width="${logoSize}" height="${logoSize}" href="${svgDataUri(logoSvg)}"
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
): Promise<QrArtifact> {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    throw new Error('Enter a complete URL, such as https://example.com.')
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Enter a URL that starts with http:// or https://.')
  }

  let svg = await QRCode.toString(url.href, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 4,
    width: OUTPUT_SIZE,
    color: {
      dark: '#17221e',
      light: '#ffffff',
    },
  })

  if (includeLogo) {
    svg = addLogo(svg)
  }

  const png = await rasterizeSvg(svg)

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

async function rasterizeSvg(svg: string): Promise<string> {
  const image = await imageFromDataUrl(svgDataUri(svg))
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser does not support PNG rendering.')
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.drawImage(image, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  return canvas.toDataURL('image/png')
}
