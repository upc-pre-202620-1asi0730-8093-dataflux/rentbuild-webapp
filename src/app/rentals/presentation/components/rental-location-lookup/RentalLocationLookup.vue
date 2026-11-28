<script setup>
import { ref, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";
import { resolve } from "../../../../shared/infrastructure/services.js";
import { IntegrationApi } from "../../../../shared/infrastructure/integration-api.js";
const props = defineProps({ rentalId: { type: Number, required: true } }),
  { t } = useI18n(),
  address = ref(""),
  busy = ref(false),
  error = ref(false),
  result = ref(null);
let request;
onBeforeUnmount(() => request?.unsubscribe());
function search() {
  if (busy.value) return;
  busy.value = true;
  error.value = false;
  result.value = null;
  request = resolve(IntegrationApi)
    .lookup(props.rentalId, address.value.trim())
    .subscribe({
      next: (value) => {
        result.value = value;
        busy.value = false;
      },
      error: () => {
        busy.value = false;
        error.value = true;
      },
    });
}
</script>
<template>
  <section class="card" :aria-label="t('integrations.location.title')">
    <h2>{{ t("integrations.location.title") }}</h2>
    <p>{{ t("integrations.location.description") }}</p>
    <form @submit.prevent="search">
      <label for="rental-address"
        >{{ t("integrations.location.address")
        }}<input
          id="rental-address"
          v-model="address"
          required
          minlength="3"
          maxlength="300"
          autocomplete="street-address" /></label
      ><button type="submit" :disabled="busy">{{ t("common.search") }}</button>
    </form>
    <p v-if="busy" role="status">{{ t("common.loading") }}</p>
    <p v-if="error" role="alert">{{ t("integrations.location.error") }}</p>
    <div v-if="result" role="status">
      <strong>{{ result.formattedAddress }}</strong>
      <p>{{ result.latitude }}, {{ result.longitude }}</p>
      <a
        v-if="result.mapsUrl?.startsWith('https://www.google.com/maps/')"
        :href="result.mapsUrl"
        target="_blank"
        rel="noopener noreferrer"
        >{{ t("integrations.location.open") }}</a
      >
    </div>
  </section>
</template>
