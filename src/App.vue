<script setup lang="ts">
import { ref } from 'vue'
import { createQrArtifact, qrColorOptions, type QrArtifact, type QrColor } from './qrService'

const input = ref('')
const includeLogo = ref(true)
const qrColor = ref<QrColor>('#1b3e4a')
const generating = ref(false)
const errorMessage = ref('')
const artifact = ref<QrArtifact | null>(null)

async function generateQr(): Promise<void> {
  errorMessage.value = ''
  artifact.value = null
  generating.value = true

  try {
    artifact.value = await createQrArtifact(input.value.trim(), includeLogo.value, qrColor.value)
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
    <section class="hero" aria-labelledby="page-title">
      <div class="hero-copy">
        <h1 id="page-title">Beeston Free QR Code Tool</h1>
        <p class="intro">Turn any link into a QR code with the Beeston Free logo</p>

        <form class="generator-card" @submit.prevent="generateQr">
          <label for="url-input">Your destination URL</label>
          <div class="url-field">
            <span class="link-icon" aria-hidden="true">↗</span>
            <input
              id="url-input"
              v-model="input"
              type="text"
              inputmode="url"
              placeholder="example.com"
              autocomplete="url"
              required
            />
          </div>

          <div class="color-selector" role="group" aria-labelledby="color-selector-label">
            <p id="color-selector-label" class="color-selector-label">QR code colour</p>
            <div class="color-options" role="radiogroup" aria-label="QR code colour">
              <label
                v-for="option in qrColorOptions"
                :key="option.value"
                class="color-option"
                :class="{ selected: qrColor === option.value }"
              >
                <input
                  v-model="qrColor"
                  type="radio"
                  name="qr-color"
                  :value="option.value"
                  :aria-label="option.label"
                />
                <span class="color-swatch" :style="{ backgroundColor: option.value }"></span>
                <span>{{ option.label }}</span>
              </label>
            </div>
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
            <div v-else class="preview-placeholder">
              <span>Enter a URL to create your QR code</span>
            </div>
          </div>
          <div v-if="artifact" class="scanability" :class="{ passed: artifact.scannable }" role="status">
            <span>{{ artifact.scannable ? '✓' : '!' }}</span>
            {{ artifact.scanabilityMessage }}
          </div>
          <div class="download-actions">
            <button
              class="download-button"
              type="button"
              :disabled="!artifact?.scannable"
              @click="artifact && download(artifact.png, 'beeston-free-qr.png')"
            >
              Download PNG
              <span aria-hidden="true">↓</span>
              <span class="resolution">(1200 × 1200 PX)</span>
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
      <span>2026</span>
    </footer>
  </main>
</template>
