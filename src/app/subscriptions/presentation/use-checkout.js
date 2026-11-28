import { ref, onMounted, onBeforeUnmount, watch } from "vue";
import { useRoute } from "vue-router";
import { firstValueFrom } from "rxjs";
import { resolve } from "../../shared/infrastructure/services.js";
import {
  IntegrationApi,
  checkoutRedirect,
} from "../../shared/infrastructure/integration-api.js";
export function useCheckout(iam, subscriptions) {
  const api = resolve(IntegrationApi),
    route = useRoute(),
    available = ref(false),
    ready = ref(false),
    busy = ref(false),
    error = ref(false),
    status = ref("");
  let generation = 0;
  watch(iam.currentUserId, () => {
    ++generation;
    busy.value = false;
    status.value = "";
  });
  onBeforeUnmount(() => {
    ++generation;
  });
  async function confirm() {
    if (!route.query.checkout || busy.value) return;
    const version = ++generation,
      owner = iam.currentUserId.value;
    busy.value = true;
    error.value = false;
    try {
      const result = await firstValueFrom(
        api.confirm(String(route.query.checkout)),
      );
      if (version !== generation) return;
      status.value = result.status;
      if (result.status === "PAID")
        subscriptions.loadCurrentSubscription(owner);
    } catch {
      if (version === generation) error.value = true;
    } finally {
      if (version === generation) busy.value = false;
    }
  }
  onMounted(async () => {
    const version = generation;
    try {
      const capabilities = await firstValueFrom(api.capabilities());
      if (version !== generation) return;
      available.value = capabilities.stripeEnabled;
      ready.value = true;
      if (available.value && route.query.checkout) await confirm();
    } catch {
      if (version === generation) {
        error.value = true;
        ready.value = true;
      }
    }
  });
  async function start(planId) {
    if (busy.value || !available.value) return;
    const version = ++generation;
    busy.value = true;
    error.value = false;
    try {
      const result = await firstValueFrom(api.checkout(planId));
      if (version !== generation) return;
      status.value = result.status;
      if (result.status === "PAID")
        subscriptions.loadCurrentSubscription(iam.currentUserId.value);
      else if (result.checkoutUrl)
        window.location.assign(checkoutRedirect(result.checkoutUrl));
    } catch {
      if (version === generation) error.value = true;
    } finally {
      if (version === generation) busy.value = false;
    }
  }
  return { available, ready, busy, error, status, start, confirm };
}
