<script setup lang="ts">
import { computed } from 'vue'
import { GUIDE_VIDEOS, type GuideVideo } from '../videos'

const props = defineProps<{
  id: GuideVideo['key']
}>()

const video = computed(() => GUIDE_VIDEOS[props.id])
const isPortrait = computed(() => video.value.aspect === '9:16')
const embedUrl = computed(() =>
  video.value.youtubeId
    ? `https://www.youtube-nocookie.com/embed/${video.value.youtubeId}?rel=0&modestbranding=1`
    : ''
)
const watchUrl = computed(() =>
  video.value.watchUrl || (video.value.youtubeId ? `https://youtu.be/${video.value.youtubeId}` : '')
)
</script>

<template>
  <div class="yt-guide" :class="{ 'yt-guide--portrait': isPortrait }">
    <div class="yt-guide__meta">
      <span class="yt-guide__badge">{{ video.role }}</span>
      <span class="yt-guide__duration">{{ video.duration }}</span>
    </div>

    <div v-if="embedUrl" class="yt-guide__frame">
      <iframe
        :src="embedUrl"
        :title="video.title"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
      />
    </div>

    <div v-else class="yt-guide__placeholder">
      <div class="yt-guide__placeholder-title">{{ video.title }}</div>
      <div class="yt-guide__placeholder-sub">
        YouTube video link pending — add the Unlisted YouTube ID in
        <code>docs/.vitepress/theme/videos.ts</code>.
      </div>
    </div>

    <div v-if="watchUrl" class="yt-guide__footer">
      <a :href="watchUrl" target="_blank" rel="noopener noreferrer">
        Watch on YouTube ↗
      </a>
    </div>
  </div>
</template>

<style scoped>
.yt-guide {
  margin: 1rem 0 1.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 0.85rem;
  background: var(--vp-c-bg-soft);
}

.yt-guide--portrait {
  max-width: 390px;
  margin-left: auto;
  margin-right: auto;
}

.yt-guide__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
  font-size: 0.82rem;
}

.yt-guide__badge {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.yt-guide__duration {
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.yt-guide__frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  overflow: hidden;
  background: #0f172a;
}

.yt-guide--portrait .yt-guide__frame {
  aspect-ratio: 9 / 16;
}

.yt-guide__frame iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.yt-guide__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.5rem;
  min-height: 200px;
  padding: 1.5rem;
  border-radius: 8px;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
}

.yt-guide__placeholder-title {
  font-weight: 700;
  font-size: 1.05rem;
}

.yt-guide__placeholder-sub {
  font-size: 0.85rem;
  color: #cbd5e1;
  max-width: 38ch;
}

.yt-guide__placeholder-sub code {
  color: #67e8f9;
  background: rgba(15, 23, 42, 0.6);
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

.yt-guide__footer {
  margin-top: 0.6rem;
  text-align: right;
  font-size: 0.82rem;
}
</style>
