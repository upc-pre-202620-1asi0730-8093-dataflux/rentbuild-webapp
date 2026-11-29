// Empty inbox fixtures for the legacy Fake API. Real notifications use .NET.
module.exports = function registerNotificationFixtures(server) {
  server.get('/api/v1/capabilities',(_req,res)=>res.json({verificationRequired:false,stripeEnabled:false,mapsEnabled:false}));
  for (const source of [
    "iam",
    "profile",
    "inventory",
    "rental",
    "maintenance",
    "subscriptions",
  ]) {
    server.get("/api/v1/" + source + "-notifications", (req, res) => {
      if (!/^Bearer \S+$/.test(req.headers.authorization || ""))
        return res.status(401).json({ message: "Sign in required" });
      res.json([]);
    });
    server.patch("/api/v1/" + source + "-notifications/:id/read", (_req, res) =>
      res.status(404).json({ message: "Notification not found" }),
    );
  }
};
