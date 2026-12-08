<script setup lang="ts">
import { ref } from 'vue'
import { createQrArtifact, type QrArtifact } from './qrService'
import logoUrl from './assets/logo.svg'

const input = ref('')
const includeLogo = ref(true)
const generating = ref(false)
const errorMessage = ref('')
const artifact = ref<QrArtifact | null>(null)

async function generateQr(): Promise<void> {
  errorMessage.value = ''
  artifact.value = null
  generating.value = true

  try {
    artifact.value = await createQrArtifact(input.value.trim(), includeLogo.value)
  } catch (error) {
    errorMessage.value = error instanceof Error
      ? error.message
      : 'Something went wrong while generating your QR code.'
  } finally {
    generating.value = false
  }
}

function download(data: string, filename: string): void {
  const link = document.createElement('a')
  link.href = data
  link.download = filename
  link.click()
}
</script>

<template>
  <main class="page-shell">
    <header class="topbar">
      <a class="brand" href="/" aria-label="Beeston Free QR home">
        <img :src="logoUrl" alt="" />
        <span>beeston<span class="brand-light">free</span>qr</span>
      </a>
      <span class="topbar-note">FREE FOREVER · NO SIGN-UP</span>
    </header>

    <section class="hero" aria-labelledby="page-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot"></span> SIMPLE. FREE. YOURS.</p>
        <h1 id="page-title">Make a QR.<br /><span>Make it yours.</span></h1>
        <p class="intro">
          Turn any link into a QR code that’s ready to share. Add your logo,
          test it, and download in a tap.
        </p>

        <form class="generator-card" @submit.prevent="generateQr">
          <label for="url-input">Your destination URL</label>
          <div class="url-field">
            <span class="link-icon" aria-hidden="true">↗</span>
            <input
              id="url-input"
              v-model="input"
              type="url"
              inputmode="url"
              placeholder="https://yourwebsite.com"
              autocomplete="url"
              required
            />
          </div>

          <label class="logo-toggle" for="logo-toggle">
            <span class="toggle-copy">
              <span class="toggle-title">Include your logo</span>
              <span class="toggle-description">Adds the Beeston Free logo to the centre</span>
            </span>
            <input id="logo-toggle" v-model="includeLogo" type="checkbox" role="switch" />
            <span class="switch" aria-hidden="true"></span>
          </label>

          <button class="generate-button" type="submit" :disabled="generating">
            <span v-if="generating" class="spinner" aria-hidden="true"></span>
            {{ generating ? 'Making your QR…' : 'Make my QR code' }}
            <span v-if="!generating" aria-hidden="true">↗</span>
          </button>
          <p v-if="errorMessage" class="error-message" role="alert">{{ errorMessage }}</p>
        </form>

        <div class="trust-note">
          <span aria-hidden="true">✓</span>
          <p>Every code is scan-tested before you download.</p>
        </div>
      </div>

      <aside class="preview-column" aria-label="QR code preview">
        <div class="preview-halo"></div>
        <div class="preview-card">
          <div class="preview-heading">
            <span>YOUR QR CODE</span>
            <span class="preview-status" :class="{ 'is-ready': artifact?.scannable }">
              <span></span>{{ artifact ? (artifact.scannable ? 'SCAN-TESTED' : 'REVIEW') : 'PREVIEW' }}
            </span>
          </div>
          <div class="qr-preview">
            <img
              v-if="artifact"
              :src="artifact.png"
              alt="Generated QR code"
              class="generated-qr"
            />
            <div v-else class="sample-qr" aria-hidden="true">
              <svg viewBox="0 0 240 240" fill="none">
                <rect width="240" height="240" fill="white" />
                <path
                  d="M24 24h66v66H24zM34 34v46h46V34H34zm14 14h18v18H48zM150 24h66v66h-66zM160 34v46h46V34h-46zm14 14h18v18h-18zM24 150h66v66H24zM34 160v46h46v-46H34zm14 14h18v18H48zM108 24h14v14h-14zM108 52h14v14h-14zM108 80h14v14h-14zM136 108h14v14h-14zM164 108h14v14h-14zM192 108h24v14h-24zM108 136h14v28h-14zM136 150h14v14h-14zM164 136h14v14h-14zM192 150h24v14h-24zM108 178h14v38h-14zM136 178h28v14h-28zM178 178h14v14h-14zM206 178h10v38h-10zM150 206h28v10h-28zM192 192h14v14h-14z"
                  fill="#17221e"
                />
              </svg>
              <img :src="logoUrl" alt="" class="sample-logo" />
            </div>
          </div>
          <div v-if="artifact" class="scanability" :class="{ passed: artifact.scannable }" role="status">
            <span>{{ artifact.scannable ? '✓' : '!' }}</span>
            {{ artifact.scanabilityMessage }}
          </div>
          <div v-else class="preview-caption">
            <span>YOUR LINK, MADE SCANNABLE</span>
            <span>1200 × 1200 PX</span>
          </div>
          <div class="download-actions">
            <button
              class="download-button"
              type="button"
              :disabled="!artifact?.scannable"
              @click="artifact && download(artifact.png, 'beeston-free-qr.png')"
            >
              Download PNG <span aria-hidden="true">↓</span>
            </button>
            <button
              class="svg-button"
              type="button"
              :disabled="!artifact?.scannable"
              @click="artifact && download(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(artifact.svg)}`, 'beeston-free-qr.svg')"
            >
              SVG
            </button>
          </div>
        </div>
        <p class="preview-footnote">
          <span aria-hidden="true">✦</span> HIGH RESOLUTION · PRINT READY
        </p>
      </aside>
    </section>

    <footer class="footer">
      <span>Made for sharing good things.</span>
      <span>BEESTON FREE QR <span aria-hidden="true">·</span> 2026</span>
    </footer>
  </main>
</template>
