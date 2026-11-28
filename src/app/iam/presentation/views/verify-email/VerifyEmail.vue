<script setup>
import { ref, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { resolve } from "../../../../shared/infrastructure/services.js";
import { IntegrationApi } from "../../../../shared/infrastructure/integration-api.js";
import LanguageSwitcher from "../../../../shared/presentation/components/language-switcher/LanguageSwitcher.vue";
const { t } = useI18n(),
  route = useRoute(),
  api = resolve(IntegrationApi);
const email = ref(""),
  password = ref(""),
  busy = ref(false),
  success = ref(false),
  message = ref("");
let subscription;
onBeforeUnmount(() => subscription?.unsubscribe());
function submit() {
  if (busy.value) return;
  busy.value = true;
  message.value = "";
  success.value = false;
  subscription = (
    route.query.token
      ? api.verify(String(route.query.token), password.value)
      : api.resend(email.value.trim())
  ).subscribe({
    next: () => {
      busy.value = false;
      success.value = true;
      message.value = route.query.token
        ? "integrations.verification.verified"
        : "integrations.verification.sent";
      password.value = "";
    },
    error: () => {
      busy.value = false;
      message.value = "integrations.verification.error";
    },
  });
}
</script>
<template>
  <main id="main-content" class="auth-page" tabindex="-1">
    <section class="brand-panel">
      <img src="/rentbuild-logo.png" alt="RentBuild" class="logo" />
      <h1>RentBuild</h1>
    </section>
    <section class="auth-panel">
      <LanguageSwitcher />
      <section class="auth-card">
        <h2>{{ t("integrations.verification.title") }}</h2>
        <p>
          {{
            t(
              route.query.token
                ? "integrations.verification.instructions"
                : "integrations.verification.resend",
            )
          }}
        </p>
        <p v-if="message" role="status" :class="success ? 'success' : 'error'">
          {{ t(message) }}
        </p>
        <form
          v-if="!success || !route.query.token"
          @submit.prevent="submit"
          :aria-busy="busy"
        >
          <fieldset :disabled="busy">
            <label v-if="route.query.token" for="verify-password"
              >{{ t("iam.sign-in.password")
              }}<input
                id="verify-password"
                v-model="password"
                type="password"
                required
                autocomplete="current-password"
                maxlength="72"
            /></label>
            <label v-else for="verify-email"
              >{{ t("iam.sign-in.email")
              }}<input
                id="verify-email"
                v-model="email"
                type="email"
                required
                autocomplete="email"
                maxlength="254"
            /></label>
            <button type="submit">
              {{
                t(
                  route.query.token
                    ? "integrations.verification.confirm"
                    : "integrations.verification.send",
                )
              }}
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
