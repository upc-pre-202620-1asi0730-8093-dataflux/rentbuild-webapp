<script setup>
import { ref, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { resolve } from "../../../../shared/infrastructure/services.js";
import { IntegrationApi } from "../../../../shared/infrastructure/integration-api.js";
const { t } = useI18n(),
  route = useRoute(),
  password = ref(""),
  confirm = ref(""),
  busy = ref(false),
  success = ref(false),
  error = ref(false);
let request;
onBeforeUnmount(() => request?.unsubscribe());
function submit() {
  if (busy.value || password.value !== confirm.value) return;
  busy.value = true;
  error.value = false;
  request = resolve(IntegrationApi)
    .reset(String(route.query.token || ""), password.value)
    .subscribe({
      next: () => {
        busy.value = false;
        success.value = true;
        password.value = "";
        confirm.value = "";
      },
      error: () => {
        busy.value = false;
        error.value = true;
      },
    });
}
</script>
<template>
  <main id="main-content" class="auth-page">
    <section class="brand-panel">
      <img src="/rentbuild-logo.png" alt="RentBuild" class="logo" />
    </section>
    <section class="auth-panel">
      <section class="auth-card">
        <h1>{{ t("integrations.reset.title") }}</h1>
        <p v-if="error" role="alert">{{ t("integrations.reset.error") }}</p>
        <p v-if="success" role="status">
          {{ t("integrations.reset.success") }}
        </p>
        <form v-else @submit.prevent="submit">
          <fieldset :disabled="busy">
            <label for="reset-password"
              >{{ t("iam.sign-in.password")
              }}<input
                id="reset-password"
                v-model="password"
                type="password"
                minlength="8"
                maxlength="72"
                autocomplete="new-password"
                required /></label
            ><label for="reset-confirm"
              >{{ t("integrations.reset.confirm")
              }}<input
                id="reset-confirm"
                v-model="confirm"
                type="password"
                minlength="8"
                maxlength="72"
                autocomplete="new-password"
                required /></label
            ><button :disabled="password !== confirm">
              {{ t("common.save") }}
            </button>
          </fieldset>
        </form>
        <RouterLink to="/iam/sign-in">{{
          t("iam.recovery.back-to-sign-in")
        }}</RouterLink>
      </section>
    </section>
  </main>
</template>
