// Local SMTP test double: no messages leave this machine.
const net = require("node:net"),
  http = require("node:http");
const messages = [];
let reject = false;
net
  .createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost RentBuild QA\r\n");
    let buffer = "",
      data = false,
      body = [],
      recipient = "";
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (buffer.includes("\r\n")) {
        const end = buffer.indexOf("\r\n"),
          line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data) {
          if (line === ".") {
            data = false;
            messages.push({ recipient, body: body.join("\n") });
            socket.write("250 Message accepted\r\n");
          } else body.push(line.startsWith("..") ? line.slice(1) : line);
        } else if (/^EHLO|^HELO/i.test(line)) socket.write("250 localhost\r\n");
        else if (/^MAIL FROM:/i.test(line))
          socket.write(
            reject ? "451 QA simulated SMTP failure\r\n" : "250 OK\r\n",
          );
        else if (/^RCPT TO:/i.test(line)) {
          recipient = line.slice(8).trim();
          socket.write("250 OK\r\n");
        } else if (/^DATA/i.test(line)) {
          data = true;
          body = [];
          socket.write("354 End with dot\r\n");
        } else if (/^QUIT/i.test(line)) {
          socket.end("221 Bye\r\n");
        } else socket.write("250 OK\r\n");
      }
    });
    socket.on("error", () => {});
  })
  .listen(5125, "127.0.0.1");
http
  .createServer((req, res) => {
    if (req.url === "/fail") reject = true;
    if (req.url === "/accept") reject = false;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(messages));
  })
  .listen(5126, "127.0.0.1");
