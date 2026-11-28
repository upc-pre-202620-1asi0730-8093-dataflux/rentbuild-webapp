import { forkJoin, catchError, map, of, timeout } from "rxjs";
import { BaseApi } from "./base-api.js";
import { environment } from "../../../environments/environment.js";
export const notificationPaths = Object.freeze({
  iam: "/iam-notifications",
  profiles: "/profile-notifications",
  inventory: "/inventory-notifications",
  rentals: "/rental-notifications",
  maintenance: "/maintenance-notifications",
  subscriptions: "/subscriptions-notifications",
});
export class NotificationInboxApi extends BaseApi {
  list(language) {
    return forkJoin(
      Object.entries(notificationPaths).map(([source, path]) =>
        this.http
          .get(
            environment.platformProviderApiBaseUrl + path + "?limit=500",
            this.options(language),
          )
          .pipe(
            timeout(12000),
            map((items) => ({
              source,
              items: items.map((item) => ({ ...item, source })),
            })),
            catchError(() => of({ source, items: null })),
          ),
      ),
    );
  }
  markRead(source, id, language) {
    if (!notificationPaths[source] || !Number.isSafeInteger(id) || id < 1)
      throw Error("Invalid notification");
    return this.http
      .patch(
        environment.platformProviderApiBaseUrl +
          notificationPaths[source] +
          "/" +
          id +
          "/read",
        null,
        this.options(language),
      )
      .pipe(
        timeout(12000),
        map((item) => ({ ...item, source })),
      );
  }
  options(language) {
    return {
      headers: {
        "Accept-Language": language.startsWith("es") ? "es-PE" : "en",
      },
    };
  }
}
