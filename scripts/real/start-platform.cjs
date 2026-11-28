const { spawn } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const dir = path.resolve(".test-runtime");
fs.mkdirSync(dir, { recursive: true });
const child = spawn(
  process.env.DOTNET_EXE || "dotnet",
  [
    "run",
    "--no-build",
    "--no-launch-profile",
    "--project",
    "../rentbuild-platform/RentBuild.Platform",
    "--urls",
    "http://127.0.0.1:5099",
  ],
  {
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: "Testing",
      Database__Provider: "Sqlite",
      Database__InitializeSchema: "true",
      ConnectionStrings__DefaultConnection:
        "Data Source=" + path.join(dir, "real-" + crypto.randomUUID() + ".db"),
      Jwt__Key: "RentBuild-Local-Verification-Only-0123456789-0123456789",
      Cors__Origins__0: "http://127.0.0.1:5199",
      Notifications__EmailEnabled: "true",
      Smtp__Host: "127.0.0.1",
      Smtp__Port: "5125",
      Smtp__EnableSsl: "false",
      Smtp__From: "no-reply@rentbuild.test",
      Verification__Required: process.env.TEST_EXTERNAL_FEATURES || "false",
      Verification__WebAppUrl: "http://127.0.0.1:5199",
      Stripe__Enabled: process.env.TEST_EXTERNAL_FEATURES || "false",
      Stripe__SecretKey: "sk_test_local_contract_only",
      Stripe__WebhookSecret: "whsec_local_contract_only",
      Stripe__WebAppUrl: "http://127.0.0.1:5199",
      Stripe__TestApiUrl: "http://127.0.0.1:5127",
      Maps__Enabled: process.env.TEST_EXTERNAL_FEATURES || "false",
      Maps__ApiKey: "local_contract_only",
      Maps__TestApiUrl: "http://127.0.0.1:5127/v4/geocode/address",
    },
  },
);
const log = fs.createWriteStream(path.join(dir, "platform.log"));
child.stdout.pipe(log);
child.stderr.pipe(log);
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);
child.on("exit", (code) => process.exit(code || 0));
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill());
