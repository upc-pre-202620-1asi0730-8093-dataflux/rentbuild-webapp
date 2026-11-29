import { shallowRef, computed } from "vue";
import { finalize } from "rxjs";
import { resolve } from "../infrastructure/services.js";
import { NotificationInboxApi } from "../infrastructure/notification-inbox-api.js";
import { IamStore } from "../../iam/application/iam.store.js";
const key = (item) => item.source + ":" + item.id;
const sort = (items) =>
  [...items].sort(
    (a, b) =>
      Date.parse(b.occurredAt) - Date.parse(a.occurredAt) ||
      key(a).localeCompare(key(b)),
  );

// All requests belong to one account/language generation; stale responses cannot repopulate another session.
export class NotificationInboxStore {
  items = shallowRef([]);
  loading = shallowRef(false);
  failedSources = shallowRef([]);
  writeError = shallowRef(false);
  unreadCount = computed(
    () => this.items.value.filter((item) => !item.read).length,
  );
  #generation = 0;
  #subscription;
  #timer;
  #owner;
  #language = "en";
  constructor(api = resolve(NotificationInboxApi), iam = resolve(IamStore)) {
    this.api = api;
    this.iam = iam;
  }
  start(language) {
    this.clear();
    if (!this.iam.isSignedIn.value || !this.iam.currentUserId.value) return;
    this.#owner = this.iam.currentUserId.value;
    this.#language = language;
    this.refresh();
    this.#timer = setInterval(() => this.refresh(), 30000);
  }
  #current(version) {
    return (
      version === this.#generation &&
      this.iam.isSignedIn.value &&
      this.#owner === this.iam.currentUserId.value
    );
  }
  refresh() {
    if (this.loading.value || !this.#owner || !this.#current(this.#generation))
      return;
    const version = this.#generation;
    this.loading.value = true;
    this.#subscription = this.api
      .list(this.#language)
      .pipe(
        finalize(() => {
          if (this.#current(version)) this.loading.value = false;
        }),
      )
      .subscribe({
        next: (results) => {
          if (!this.#current(version)) return;
          const previous = this.items.value;
          this.items.value = sort(
            results.flatMap(
              (r) =>
                r.items ?? previous.filter((item) => item.source === r.source),
            ),
          );
          this.failedSources.value = results
            .filter((r) => r.items === null)
            .map((r) => r.source);
        },
        error: () => {
          if (this.#current(version)) this.failedSources.value = ["all"];
        },
      });
  }
  markRead(item) {
    if (
      this.loading.value ||
      !this.#current(this.#generation) ||
      !this.items.value.some((n) => key(n) === key(item) && !n.read)
    )
      return;
    const version = this.#generation;
    this.loading.value = true;
    this.writeError.value = false;
    this.#subscription = this.api
      .markRead(item.source, item.id, this.#language)
      .pipe(
        finalize(() => {
          if (this.#current(version)) this.loading.value = false;
        }),
      )
      .subscribe({
        next: (updated) => {
          if (this.#current(version))
            this.items.value = sort(
              this.items.value.map((n) =>
                key(n) === key(updated) ? updated : n,
              ),
            );
        },
        error: () => {
          if (this.#current(version)) this.writeError.value = true;
        },
      });
  }
  clear() {
    ++this.#generation;
    clearInterval(this.#timer);
    this.#subscription?.unsubscribe();
    this.#owner = null;
    this.items.value = [];
    this.failedSources.value = [];
    this.writeError.value = false;
    this.loading.value = false;
  }
}
