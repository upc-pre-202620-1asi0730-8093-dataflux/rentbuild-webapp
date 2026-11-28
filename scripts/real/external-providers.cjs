// Local contract test servers. They never contact Stripe or Google.
const http = require("node:http"),
  crypto = require("node:crypto");
const sessions = new Map();
http
  .createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    let body = "";
    for await (const chunk of req) body += chunk;
    const url = new URL(req.url, "http://localhost");
    if (req.method === "POST" && url.pathname === "/v1/checkout/sessions") {
      const form = new URLSearchParams(body),
        reference = form.get("client_reference_id");
      let session = [...sessions.values()].find(
        (s) => s.client_reference_id === reference,
      );
      if (!session) {
        const id = "cs_test_" + crypto.randomUUID().replaceAll("-", "");
        session = {
          id,
          client_reference_id: reference,
          amount_total: Number(
            form.get("line_items[0][price_data][unit_amount]"),
          ),
          currency: "pen",
          status: "open",
          payment_status: "unpaid",
          livemode: false,
          mode: "payment",
          url: "https://checkout.stripe.com/c/pay/" + id,
        };
        sessions.set(id, session);
      }
      return res.end(JSON.stringify(session));
    }
    if (url.pathname.startsWith("/v1/checkout/sessions/")) {
      const session = sessions.get(url.pathname.split("/").pop());
      if (!session) {
        res.statusCode = 404;
        return res.end("{}");
      }
      return res.end(JSON.stringify(session));
    }
    if (url.pathname === "/test/sessions")
      return res.end(JSON.stringify([...sessions.values()]));
    if (url.pathname.startsWith("/test/pay/")) {
      const s = sessions.get(url.pathname.split("/").pop());
      if (s) {
        s.status = "complete";
        s.payment_status = "paid";
        s.url = null;
      }
      return res.end(JSON.stringify(s || {}));
    }
    if (url.pathname.startsWith("/test/tamper/")) {
      const s = sessions.get(url.pathname.split("/").pop());
      if (s) s.amount_total++;
      return res.end("{}");
    }
    if (url.pathname.startsWith("/v4/geocode/address/")) {
      const address = decodeURIComponent(url.pathname.split("/").pop());
      if (address === "FAIL") {
        res.statusCode = 503;
        return res.end("{}");
      }
      return res.end(
        JSON.stringify({
          results:
            address === "NORESULT"
              ? []
              : [
                  {
                    formattedAddress: "Plaza Mayor, Lima, Perú",
                    location: { latitude: -12.0464, longitude: -77.0428 },
                    placeId: "QA_LIMA",
                  },
                ],
        }),
      );
    }
    res.end("{}");
  })
  .listen(5127, "127.0.0.1");
