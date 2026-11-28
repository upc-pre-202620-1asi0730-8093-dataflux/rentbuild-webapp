import { describe, it, expect, vi, afterEach } from "vitest";
import { shallowRef } from "vue";
import { of, Subject, throwError } from "rxjs";
import { NotificationInboxStore } from "./notification-inbox.store.js";
const stores = [];
function setup() {
  const api = { list: vi.fn(), markRead: vi.fn() },
    iam = { isSignedIn: shallowRef(true), currentUserId: shallowRef(1) };
  const store = new NotificationInboxStore(api, iam);
  stores.push(store);
  return { api, iam, store };
}
const item = (source, id = 1, read = false) => ({
  source,
  id,
  read,
  title: source,
  occurredAt: "2026-11-27T12:00:00Z",
});
afterEach(() => stores.splice(0).forEach((s) => s.clear()));
describe("Private notification inbox", () => {
  it("retains successful sources when one endpoint fails and keeps composite IDs distinct", () => {
    const { api, store } = setup();
    api.list.mockReturnValueOnce(
      of([
        { source: "iam", items: [item("iam")] },
        { source: "rentals", items: [item("rentals")] },
      ]),
    );
    store.start("en");
    expect(store.unreadCount.value).toBe(2);
    api.list.mockReturnValueOnce(
      of([
        { source: "iam", items: null },
        { source: "rentals", items: [] },
      ]),
    );
    store.refresh();
    expect(store.items.value).toHaveLength(1);
    expect(store.failedSources.value).toEqual(["iam"]);
  });
  it("marks only the matching source and does not mark locally on failure", () => {
    const { api, store } = setup();
    api.list.mockReturnValue(
      of([
        { source: "iam", items: [item("iam")] },
        { source: "rentals", items: [item("rentals")] },
      ]),
    );
    store.start("es");
    api.markRead.mockReturnValueOnce(throwError(() => Error("offline")));
    store.markRead(item("iam"));
    expect(store.unreadCount.value).toBe(2);
    expect(store.writeError.value).toBe(true);
    api.markRead.mockReturnValueOnce(of(item("iam", 1, true)));
    store.markRead(item("iam"));
    expect(store.unreadCount.value).toBe(1);
    expect(store.items.value.find((n) => n.source === "rentals").read).toBe(
      false,
    );
  });
  it("cancels old account requests and clears private items on logout", () => {
    const { api, iam, store } = setup(),
      old = new Subject();
    api.list.mockReturnValueOnce(old);
    store.start("en");
    iam.currentUserId.value = 2;
    api.list.mockReturnValueOnce(
      of([{ source: "iam", items: [item("iam", 2)] }]),
    );
    store.start("en");
    old.next([{ source: "iam", items: [item("iam", 1)] }]);
    expect(store.items.value.map((n) => n.id)).toEqual([2]);
    iam.isSignedIn.value = false;
    store.clear();
    expect(store.items.value).toEqual([]);
    expect(store.loading.value).toBe(false);
  });
  it("clears the previous language and prevents duplicate concurrent refreshes", () => {
    const { api, store } = setup(),
      pending = new Subject();
    api.list.mockReturnValueOnce(pending);
    store.start("en");
    store.refresh();
    expect(api.list).toHaveBeenCalledTimes(1);
    api.list.mockReturnValueOnce(of([{ source: "iam", items: [] }]));
    store.start("es");
    expect(api.list).toHaveBeenLastCalledWith("es");
    expect(store.items.value).toEqual([]);
  });
});
