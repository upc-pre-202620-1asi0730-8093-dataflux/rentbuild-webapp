import { timeout } from "rxjs";
import { BaseApi } from "./base-api.js";
import { environment } from "../../../environments/environment.js";
export class IntegrationApi extends BaseApi {
  get(path) {
    return this.http
      .get(environment.platformProviderApiBaseUrl + path)
      .pipe(timeout(12000));
  }
  post(path, body, timeoutMs = 12000) {
    return this.http
      .post(environment.platformProviderApiBaseUrl + path, body)
      .pipe(timeout(timeoutMs));
  }
  capabilities() {
    return this.get("/capabilities");
  }
  verify(token, password) {
    return this.post("/authentication/verify-email", { token, password });
  }
  resend(email) {
    return this.post("/authentication/resend-email-verification", { email });
  }
  reset(token, password) {
    return this.post("/authentication/reset-password", { token, password });
  }
  checkout(planId) {
    return this.post("/subscription-checkouts", { planId }, 32000);
  }
  confirm(reference) {
    return this.post(
      "/subscription-checkouts/" + encodeURIComponent(reference) + "/confirm",
      {},
    );
  }
  lookup(rentalId, address) {
    return this.get(
      "/rentals/" +
        rentalId +
        "/locations?address=" +
        encodeURIComponent(address),
    );
  }
}
export function checkoutRedirect(url) {
  const value = new URL(url);
  if (
    value.protocol !== "https:" ||
    value.hostname !== "checkout.stripe.com" ||
    value.port ||
    value.username ||
    value.password
  )
    throw Error("Invalid checkout destination");
  return value.href;
}
