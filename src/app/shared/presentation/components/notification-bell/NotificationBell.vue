<script setup>
import { ref, watch, onUnmounted, useId } from "vue";
import { useI18n } from "vue-i18n";
import { useServices } from "../../../../app.services.js";
const { iam, notifications: inbox } = useServices();
const { t, locale } = useI18n();
const open = ref(false),
  panel = ref(null),
  bell = ref(null),
  id = useId();
const { items, loading, failedSources, writeError, unreadCount } = inbox;
watch(
  [iam.currentUserId, iam.isSignedIn, iam.currentToken, locale],
  () => {
    open.value = false;
    inbox.start(locale.value);
  },
  { immediate: true, flush: "sync" },
);
function dismiss(event) {
  if (!panel.value?.contains(event.target)) open.value = false;
}
function escape() {
  open.value = false;
  bell.value?.focus();
}
document.addEventListener("pointerdown", dismiss);
onUnmounted(() => {
  inbox.clear();
  document.removeEventListener("pointerdown", dismiss);
});
function date(value) {
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
</script>
<template>
  <div ref="panel" class="notification-bell" @keydown.esc.stop.prevent="escape">
    <button
      ref="bell"
      type="button"
      class="secondary notification-toggle"
      data-testid="notification-toggle"
      :aria-label="t('notifications.title') + ' (' + unreadCount + ')'"
      :aria-expanded="open"
      :aria-controls="id"
      @click="open = !open"
    >
      <span class="pi pi-bell" aria-hidden="true"></span>
      <span v-if="unreadCount" class="notification-count" aria-live="polite">{{
        unreadCount > 99 ? "99+" : unreadCount
      }}</span>
    </button>
    <section
      v-if="open"
      :id="id"
      class="notification-panel"
      :aria-label="t('notifications.title')"
      :aria-busy="loading"
      data-testid="notification-panel"
    >
      <div class="notification-heading">
        <h2>{{ t("notifications.title") }}</h2>
        <button type="button" :disabled="loading" @click="inbox.refresh()">
          {{ t("notifications.refresh") }}
        </button>
      </div>
      <p v-if="failedSources.length || writeError" role="alert">
        {{ t("notifications.error") }}
      </p>
      <p v-if="loading" role="status">{{ t("common.loading") }}</p>
      <p v-if="!loading && !items.length && !failedSources.length">
        {{ t("notifications.empty") }}
      </p>
      <ul class="notification-list">
        <li
          v-for="item in items"
          :key="item.source + ':' + item.id"
          :class="{ 'notification-unread': !item.read }"
        >
          <small
            >{{ t("notifications.sources." + item.source) }} ·
            <time :datetime="item.occurredAt">{{
              date(item.occurredAt)
            }}</time></small
          >
          <strong>{{ item.title }}</strong>
          <p>{{ item.message }}</p>
          <button
            v-if="!item.read"
            type="button"
            :disabled="loading"
            @click="inbox.markRead(item)"
          >
            {{ t("notifications.markRead") }}
          </button>
          <small v-else>{{ t("notifications.read") }}</small>
        </li>
      </ul>
    </section>
  </div>
</template>
<style scoped>
.notification-bell {
  position: relative;
}
.notification-toggle {
  position: relative;
  min-width: 44px;
  min-height: 44px;
}
.notification-count {
  position: absolute;
  right: -5px;
  top: -7px;
  min-width: 20px;
  border-radius: 15px;
  padding: 2px 5px;
  background: #b42318;
  color: #fff;
  font-size: 12px;
}
.notification-panel {
  position: absolute;
  right: 0;
  top: calc(100% + 12px);
  width: min(420px, calc(100vw - 32px));
  max-height: 70vh;
  overflow: auto;
  z-index: 60;
  background: var(--surface-card, #fff);
  color: var(--text-color, #17212b);
  border: 1px solid #ccd4de;
  border-radius: 12px;
  box-shadow: 0 12px 40px #0003;
  padding: 18px;
}
.notification-heading {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}
.notification-heading h2 {
  font-size: 18px;
  margin: 0;
}
.notification-panel button {
  min-height: 36px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #b9c4d0;
  background: #fff;
  color: #164e63;
  cursor: pointer;
}
.notification-panel button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.notification-list {
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
}
.notification-list li {
  padding: 12px;
  border-top: 1px solid #dae1e8;
}
.notification-list strong,
.notification-list small {
  display: block;
}
.notification-list p {
  margin: 6px 0;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.notification-list small {
  font-size: 12px;
  color: #526070;
}
.notification-unread {
  background: #edf7ff;
  border-left: 3px solid #1261a0;
}
.notification-toggle:focus-visible,
.notification-panel button:focus-visible {
  outline: 3px solid #0078d4;
  outline-offset: 2px;
}
@media (max-width: 640px) {
  .notification-panel {
    position: fixed;
    left: 16px;
    right: 16px;
    top: 90px;
    width: auto;
    max-height: calc(100dvh - 115px);
  }
}
</style>
