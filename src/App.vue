<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  backgroundColorOptions,
  createPngDataUrl,
  createQrArtifact,
  qrColorOptions,
  validateUrl,
  type QrArtifact,
  type QrBackgroundColor,
  type QrColor,
} from './qrService'

const input = ref('')
const includeLogo = ref(true)
const qrColor = ref<QrColor>('#1b3e4a')
const backgroundColor = ref<QrBackgroundColor>('transparent')
const invalidColorCombination = computed(() => qrColor.value === backgroundColor.value)
const generating = ref(false)
const downloadingPng = ref(false)
const errorMessage = ref('')
const downloadError = ref('')
const artifact = ref<QrArtifact | null>(null)
let generationId = 0

watch([input, includeLogo, qrColor, backgroundColor], ([url, logo, color, background], _previous, onCleanup) => {
  const currentGenerationId = ++generationId
  const trimmedUrl = url.trim()
  errorMessage.value = ''
  artifact.value = null
  generating.value = Boolean(trimmedUrl)

  if (!trimmedUrl) {
    return
  }

  try {
    validateUrl(trimmedUrl)
  } catch (error) {
    errorMessage.value = error instanceof Error
      ? error.message
      : 'Enter a valid website address.'
    generating.value = false
    return
  }

  if (color === background) {
    generating.value = false
    return
  }

  const timeout = window.setTimeout(async () => {
    if (currentGenerationId !== generationId) {
      return
    }

    generating.value = true
    try {
      const result = await createQrArtifact(trimmedUrl, logo, color, background)
      if (currentGenerationId === generationId) {
        artifact.value = result
      }
    } catch (error) {
      if (currentGenerationId === generationId) {
        errorMessage.value = error instanceof Error
          ? error.message
          : 'Something went wrong while generating your QR code.'
      }
    } finally {
      if (currentGenerationId === generationId) {
        generating.value = false
      }
    }
  }, 300)

  onCleanup(() => window.clearTimeout(timeout))
})

function download(data: string, filename: string): void {
  const link = document.createElement('a')
  link.href = data
  link.download = filename
  link.click()
}

async function downloadPng(): Promise<void> {
  if (!artifact.value?.scannable || downloadingPng.value) {
    return
  }

  downloadingPng.value = true
  downloadError.value = ''
  try {
    const png = await createPngDataUrl(artifact.value.svg)
    download(png, 'beeston-free-qr.png')
  } catch (error) {
    downloadError.value = error instanceof Error
      ? error.message
      : 'The PNG could not be created.'
  } finally {
    downloadingPng.value = false
  }
}
</script>

<template>
  <main class="page-shell">
    <section class="hero" aria-labelledby="page-title">
      <div class="hero-copy">
        <h1 id="page-title">Beeston Free QR Code Tool</h1>
        <p class="intro">Turn any link into a QR code with the Beeston Free logo</p>

        <div class="generator-card">
          <label for="url-input">Your destination URL</label>
          <div class="url-field" :class="{ 'has-error': errorMessage }">
            <span class="link-icon" aria-hidden="true">↗</span>
            <input
              id="url-input"
              v-model="input"
              type="text"
              inputmode="url"
              placeholder="example.com"
              autocomplete="url"
              required
              :aria-invalid="Boolean(errorMessage)"
            />
          </div>
          <p v-if="errorMessage" class="color-warning url-error-message" role="alert">
            {{ errorMessage }}
          </p>

          <div class="color-selector" role="group" aria-label="QR and background colours">
            <fieldset class="color-picker-group">
              <legend class="color-selector-label">QR colour</legend>
              <div class="color-options" role="radiogroup" aria-label="QR colour">
                <label
                  v-for="option in qrColorOptions"
                  :key="option.value"
                  class="color-option"
                  :class="{
                    selected: qrColor === option.value,
                    'invalid-combination': invalidColorCombination && qrColor === option.value,
                  }"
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
            </fieldset>
            <fieldset class="color-picker-group">
              <legend class="color-selector-label">Background colour</legend>
              <div class="color-options" role="radiogroup" aria-label="Background colour">
                <label
                  v-for="option in backgroundColorOptions"
                  :key="option.value"
                  class="color-option"
                  :class="{
                    selected: backgroundColor === option.value,
                    'invalid-combination': invalidColorCombination && backgroundColor === option.value,
                  }"
                >
                  <input
                    v-model="backgroundColor"
                    type="radio"
                    name="background-color"
                    :value="option.value"
                    :aria-label="option.label"
                  />
                  <span
                    class="color-swatch"
                    :class="{ 'transparent-swatch': option.value === 'transparent' }"
                    :style="option.value === 'transparent' ? {} : { backgroundColor: option.value }"
                  ></span>
                  <span>{{ option.label }}</span>
                </label>
              </div>
            </fieldset>
          </div>
          <p v-if="invalidColorCombination" class="color-warning" role="alert">
            QR and background colours must be different.
          </p>

          <label class="logo-toggle" for="logo-toggle">
            <span class="toggle-copy">
              <span class="toggle-title">Include logo</span>
              <span class="toggle-description">Adds the Beeston Free logo to the centre</span>
            </span>
            <input id="logo-toggle" v-model="includeLogo" type="checkbox" role="switch" />
            <span class="switch" aria-hidden="true"></span>
          </label>

        </div>

        <div class="trust-note">
          <span aria-hidden="true">✓</span>
          <p>Updates automatically and is scan-tested before download.</p>
        </div>
      </div>

      <aside class="preview-column" aria-label="QR code preview">
        <div class="preview-halo"></div>
        <div class="preview-card">
          <div class="preview-heading">
            <span>YOUR QR CODE</span>
            <span
              class="preview-status"
              role="status"
              aria-live="polite"
              :title="artifact?.scanabilityMessage"
              :class="{
                'is-ready': artifact?.scannable,
                'is-generating': generating,
                'has-failed': artifact && !artifact.scannable,
              }"
            >
              <span class="preview-status-icon" aria-hidden="true">
                {{ generating ? '' : artifact ? (artifact.scannable ? '✓' : '!') : '—' }}
              </span>
              {{ generating ? 'GENERATING' : artifact && !artifact.scannable ? 'REVIEW' : 'SCAN-TESTED' }}
            </span>
          </div>
          <div
            class="qr-preview"
            :class="{ 'has-transparent-background': backgroundColor === 'transparent' && artifact }"
          >
            <img
              v-if="artifact"
              :src="`data:image/svg+xml;charset=utf-8,${encodeURIComponent(artifact.svg)}`"
              alt="Generated QR code"
              class="generated-qr"
            />
            <div v-else class="preview-placeholder">
              <span v-if="generating" class="status-spinner" aria-hidden="true"></span>
              <span>{{ generating ? 'Generating and scan-testing your QR code' : 'Enter a URL to create your QR code' }}</span>
            </div>
          </div>
          <div class="download-actions">
            <button
              class="download-button"
              type="button"
              :disabled="!artifact?.scannable || downloadingPng"
              @click="downloadPng"
            >
              {{ downloadingPng ? 'Preparing PNG…' : 'Download PNG' }}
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
          <p v-if="downloadError" class="error-message" role="alert">{{ downloadError }}</p>
        </div>
        <p class="preview-footnote">
          <span aria-hidden="true">✦</span> HIGH RESOLUTION · PRINT READY
        </p>
      </aside>
    </section>

    <footer class="footer">
      <span>2026</span>
      <span class="footer-disclaimer">Not affiliated with Beeston Free Church.</span>
    </footer>
  </main>
</template>
